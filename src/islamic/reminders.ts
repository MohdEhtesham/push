import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { isForeignTimezone, prayerName, to12h } from './format';
import { dayNumber, dayToDate, RAMADAN, toHijri } from './hijri';
import type { StringKey } from './i18n';
import {
  CalcSettings,
  clockIn,
  prayerInstants,
  Spot,
  spotOf,
} from './prayerCalc';
import type { ReminderSettings, SalahKey, Settings } from './types';

/**
 * Prayer reminders: the app works out the coming weeks' times and hands them to the phone's own
 * alarms (PrayerAlarms.kt), which ring without internet, with the app closed, and after a
 * restart. The list is made again each day the app is opened and whenever a setting changes.
 */

type Native = {
  /** The reminders to come and the notifications' words, as JSON; no items ends them. */
  set(json: string): void;
  status(): Promise<ReminderStatus>;
  /** While the user is live: reminders come without a sound or a pop-up. */
  setQuiet(on: boolean): void;
  /** Rings one now, as it would at its time; and one after some seconds, by a real alarm. */
  play(sound: ReminderSound, title: string, text: string): void;
  test(secs: number, sound: ReminderSound, title: string, text: string): void;
  stop(): void;
  openExactSettings(): void;
  openNotificationSettings(): void;
  openAppSettings(): void;
};

export type ReminderStatus = {
  /** Android lets the app ring to the minute; without it reminders can come late. */
  exact: boolean;
  /** Notifications are allowed. */
  notifications: boolean;
  /** An azan is sounding. */
  playing: boolean;
};

const Alarms: Native | undefined = NativeModules.PrayerAlarms;

export const remindersSupported = !!Alarms;
export const prayerAlarms = Alarms;

/** The azan, the Fajr azan (with "prayer is better than sleep"), or the phone's own sound. */
export type ReminderSound = 'azan' | 'fajr' | 'notify';

export type ReminderItem = {
  at: number;
  sound: ReminderSound;
  title: string;
  text: string;
};

export const SALAH: SalahKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const REMINDERS_DEFAULT: ReminderSettings = {
  on: false,
  modes: {
    Fajr: 'azan',
    Dhuhr: 'azan',
    Asr: 'azan',
    Maghrib: 'azan',
    Isha: 'azan',
  },
  before: 0,
  sehri: 45,
};

/** How far ahead the phone is told; opening the app once in that time keeps them going. */
export const DAYS_AHEAD = 60;
/** One just due when the list is made again is kept: the phone rings it only if it had not. */
const JUST_DUE_MS = 60 * 1000;

type T = (key: StringKey, vars?: Record<string, string | number>) => string;

export function reminderList(
  r: ReminderSettings,
  spot: Spot,
  calc: CalcSettings,
  lang: Settings['lang'],
  t: T,
  now: Date,
  days = DAYS_AHEAD,
): ReminderItem[] {
  if (!r.on) return [];
  const list: ReminderItem[] = [];
  const add = (
    at: number,
    sound: ReminderSound,
    title: string,
    text: string,
  ) => {
    if (at > now.getTime() - JUST_DUE_MS) list.push({ at, sound, title, text });
  };
  const first = dayNumber(now);
  for (let i = 0; i < days; i++) {
    const date = dayToDate(first + i);
    const at = prayerInstants(spot, date, calc);
    const fasting = toHijri(date, calc.adjust).month === RAMADAN;
    const clock = (d: Date) => to12h(clockIn(spot.tz, d), lang);
    if (fasting && r.sehri > 0) {
      add(
        at.Fajr.getTime() - r.sehri * 60 * 1000,
        'notify',
        t('remSehriTitle'),
        t('remSehriText', { time: clock(at.Fajr) }),
      );
    }
    for (const key of SALAH) {
      const mode = r.modes[key];
      const time = at[key].getTime();
      if (mode === 'off' || isNaN(time)) continue;
      const name = prayerName(key, lang, date);
      if (r.before > 0) {
        add(
          time - r.before * 60 * 1000,
          'notify',
          t('remBeforeTitle', { p: name, n: r.before }),
          t('remAt', { time: clock(at[key]) }),
        );
      }
      const title =
        fasting && key === 'Maghrib'
          ? t('remIftarTitle')
          : t('remTitle', { p: name });
      const text =
        fasting && key === 'Fajr'
          ? t('remSehriOver')
          : t('remAt', { time: clock(at[key]) });
      add(
        time,
        mode === 'notify' ? 'notify' : key === 'Fajr' ? 'fajr' : 'azan',
        title,
        text,
      );
    }
  }
  return list.sort((a, b) => a.at - b.at);
}

/** Keeps the phone's alarms in step with the settings. Runs once, in AppProvider. */
export function useReminders(
  ready: boolean,
  settings: Settings,
  calc: CalcSettings,
  t: T,
  today: string,
) {
  const { reminders, place, lang } = settings;
  const placeKey = JSON.stringify(place);
  const remindersKey = JSON.stringify(reminders);
  useEffect(() => {
    if (!ready || !Alarms) return;
    const id = setTimeout(() => {
      const spot = spotOf(place);
      // In another timezone the saved place is not where the user is: nothing rings.
      const list =
        spot && !isForeignTimezone(spot.tz ?? undefined)
          ? reminderList(reminders, spot, calc, lang, t, new Date())
          : [];
      const labels = {
        reminder: t('remCard'),
        azan: t('remAzan'),
        quiet: t('remQuiet'),
        stop: t('stop'),
      };
      Alarms.set(JSON.stringify({ items: list, labels }));
    }, 600);
    return () => clearTimeout(id);
    // `place` and `reminders` are tracked through their keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, placeKey, remindersKey, calc, lang, t, today]);
}

/** While the user is live, a reminder only shows in the notifications, without a sound. */
export function useQuietReminders(live: boolean) {
  useEffect(() => {
    if (!live) return;
    Alarms?.setQuiet(true);
    return () => Alarms?.setQuiet(false);
  }, [live]);
}

/** Asks for notifications (Android 13 and newer); true if they may be shown. */
export async function askNotifications(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return true;
  const answer = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return answer === PermissionsAndroid.RESULTS.GRANTED;
}

/** What Android allows, looked at again whenever the user comes back from its settings. */
export function useReminderStatus(on: boolean) {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const check = useCallback(() => {
    Alarms?.status().then(setStatus, () => {});
  }, []);
  useEffect(() => {
    if (!on) return;
    check();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [on, check]);
  return { status, check };
}
