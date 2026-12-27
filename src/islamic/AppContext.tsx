import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { dateKey, deviceTimezone } from './format';
import { findCity } from './geocode';
import { defaultAdjust, toHijri } from './hijri';
import { isRtlLang, StringKey, translate } from './i18n';
import { getCurrentCoords, LocationError } from './location';
import { BG_DEFAULT, BG_VOLUME_DEFAULT, knownBgSound } from './nasheeds';
import { CalcSettings, prayerDay, spotOf } from './prayerCalc';
import { EMPTY_LOG } from './ramadan';
import { REMINDERS_DEFAULT, useReminders } from './reminders';
import type {
  HadithLang,
  Hijri,
  Lang,
  Place,
  PrayerData,
  QuranTr,
  Settings,
  StreamTr,
} from './types';

const STORAGE_KEY = 'islamic-app:settings:v1';

/** When the app language changes, Quran and Hadith switch to the matching translation. */
export const DEFAULT_TR: Record<Lang, QuranTr> = {
  en: 'en.sahih',
  hi: 'hi.hindi',
  // Kanz-ul-Iman, Imam Ahmad Raza Khan's translation.
  ur: 'ur.kanzuliman',
  ar: 'none',
};
export const DEFAULT_STREAM_TR: Record<Lang, StreamTr> = {
  en: 'english_saheeh',
  hi: 'hindi_omari',
  ur: 'urdu_kanzuliman',
  ar: 'none',
};
export const DEFAULT_HADITH: Record<Lang, HadithLang> = {
  en: 'eng',
  hi: 'eng',
  ur: 'urd',
  ar: 'ara',
};

const DEFAULTS: Settings = {
  lang: 'en',
  langChosen: false,
  quranTr: 'en.sahih',
  hadithLang: 'eng',
  arabicSize: 28,
  method: 1,
  school: 1,
  place: null,
  hijriAdjust: null,
  kidsDays: {},
  kidsLearnt: [],
  marks: [],
  khatm: { plan: null, finished: [] },
  salah: { days: {}, qaza: {} },
  umrah: { done: [], tawaf: 0, sai: 0 },
  reminders: REMINDERS_DEFAULT,
  ramadan: EMPTY_LOG,
  lastRead: null,
  lastPage: null,
  lastPageIndopak: null,
  mushafStyle: 'indopak',
  readMode: 'list',
  bookTipSeen: false,
  streamMode: false,
  recitationFrom: null,
  streamTr: 'english_saheeh',
  streamView: 'page',
  recitationMode: 'recite',
  screenSecs: 0,
  screenRepeat: true,
  reciteRepeat: false,
  stageColors: false,
  screenSound: null,
  bgSound: BG_DEFAULT,
  bgVolume: BG_VOLUME_DEFAULT,
  liveShape: 'vertical',
  liveScroll: 1,
  liveYoutube: false,
  liveKey: '',
  liveQuality: 'hd',
  videoFiles: [],
  videoFit: 'blur',
  videoPhoneSound: false,
  videoFormat: 'dual',
  liveSource: 'videos',
  screenQuiet: true,
  liveKeyVertical: '',
  tasbih: { dhikr: 0, count: 0, round: 1, total: 0, target: 33 },
  tasbihAuto: false,
  tasbihPace: 1,
  liveVia: 'app',
  liveTo: 'youtube',
  fbKey: '',
  storySize: 20,
  voice: 'male1',
  voices: [],
};

export type PrayerError = 'denied' | 'location' | 'city' | 'network';
export type PrayerState = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  data: PrayerData | null;
  error: PrayerError | null;
};

type Ctx = {
  ready: boolean;
  settings: Settings;
  lang: Lang;
  rtl: boolean;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  update: (patch: Partial<Settings>) => void;
  setLang: (lang: Lang) => void;
  prayer: PrayerState;
  /** Today's Hijri date, and how the times and it are worked out. */
  hijri: Hijri;
  calc: CalcSettings;
  locate: () => Promise<void>;
  setCity: (city: string, country: string) => Promise<void>;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  // Looking up where the user, or a typed city, is. The times themselves need no loading.
  const [lookup, setLookup] = useState<{
    busy: boolean;
    error: PrayerError | null;
  }>({ busy: false, error: null });
  const [today, setToday] = useState(() => dateKey(new Date()));
  const reqId = useRef(0);

  // Load saved settings once.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<Settings>;
        setSettings(s => ({
          ...s,
          // Saved before the live recitation existed: its translation follows the app language.
          streamTr: DEFAULT_STREAM_TR[saved.lang ?? s.lang],
          ...saved,
          tasbih: { ...s.tasbih, ...(saved.tasbih ?? {}) },
          reminders: {
            ...s.reminders,
            ...(saved.reminders ?? {}),
            modes: { ...s.reminders.modes, ...(saved.reminders?.modes ?? {}) },
          },
          ramadan: { ...s.ramadan, ...(saved.ramadan ?? {}) },
          // A sound the app no longer has (its nasheeds were changed) falls back to the default.
          bgSound: knownBgSound(saved.bgSound),
        }));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Save shortly after any change.
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings)).catch(
        () => {},
      );
    }, 400);
    return () => clearTimeout(id);
  }, [ready, settings]);

  // Pick up a new day if the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setToday(dateKey(new Date())), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const { place, method, school, hijriAdjust } = settings;
  const placeKey = place ? JSON.stringify(place) : '';
  const adjust = hijriAdjust ?? defaultAdjust(deviceTimezone());
  const calc = useMemo<CalcSettings>(
    () => ({ method, school, adjust }),
    [method, school, adjust],
  );

  // Worked out on the phone, again on every new day (`today`).
  const data = useMemo(() => {
    const spot = spotOf(place);
    return spot ? prayerDay(spot, new Date(), calc) : null;
    // `place` is tracked through placeKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey, calc, today]);
  const hijri = useMemo(
    () => toHijri(new Date(), adjust),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjust, today],
  );
  const prayer = useMemo<PrayerState>(
    () => ({
      status: lookup.busy
        ? 'loading'
        : lookup.error
        ? 'error'
        : data
        ? 'ready'
        : 'idle',
      data,
      error: lookup.error,
    }),
    [lookup, data],
  );

  // A place saved by an older version: find the city once, and note a located place's clock.
  useEffect(() => {
    if (!ready || !place) return;
    if (place.mode === 'gps') {
      const tz = deviceTimezone();
      if (!place.tz && tz)
        setSettings(s =>
          s.place?.mode === 'gps' ? { ...s, place: { ...s.place, tz } } : s,
        );
      return;
    }
    if (place.lat !== undefined) return;
    const id = ++reqId.current;
    setLookup({ busy: true, error: null });
    findCity(place.city, place.country).then(
      at => {
        if (id !== reqId.current) return;
        if (at) setSettings(s => ({ ...s, place: { ...place, ...at } }));
        setLookup({ busy: false, error: at ? null : 'city' });
      },
      () => {
        if (id === reqId.current)
          setLookup({ busy: false, error: 'network' });
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, placeKey, today]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings(s => ({ ...s, ...patch }));
  }, []);

  const setLang = useCallback((lang: Lang) => {
    setSettings(s => ({
      ...s,
      lang,
      langChosen: true,
      quranTr: DEFAULT_TR[lang],
      hadithLang: DEFAULT_HADITH[lang],
      streamTr: DEFAULT_STREAM_TR[lang],
    }));
  }, []);

  const locate = useCallback(async () => {
    const id = ++reqId.current;
    setLookup({ busy: true, error: null });
    try {
      const coords = await getCurrentCoords();
      if (id !== reqId.current) return;
      const tz = deviceTimezone() ?? undefined;
      setSettings(s => ({ ...s, place: { mode: 'gps', ...coords, tz } }));
      setLookup({ busy: false, error: null });
    } catch (e) {
      if (id !== reqId.current) return;
      const denied = e instanceof LocationError && e.kind === 'denied';
      setLookup({ busy: false, error: denied ? 'denied' : 'location' });
    }
  }, []);

  // A typed city is only saved once it has been found, so a typo never replaces a good location.
  const setCity = useCallback(async (city: string, country: string) => {
    const id = ++reqId.current;
    setLookup({ busy: true, error: null });
    try {
      const at = await findCity(city, country);
      if (id !== reqId.current) return;
      if (at) {
        const next: Place = {
          mode: 'city',
          city: city.trim(),
          country: country.trim(),
          ...at,
        };
        setSettings(s => ({ ...s, place: next }));
      }
      setLookup({ busy: false, error: at ? null : 'city' });
    } catch {
      if (id === reqId.current) setLookup({ busy: false, error: 'network' });
    }
  }, []);

  const lang = settings.lang;
  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) =>
      translate(lang, key, vars),
    [lang],
  );

  useReminders(ready, settings, calc, t, today);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      settings,
      lang,
      rtl: isRtlLang(lang),
      t,
      update,
      setLang,
      prayer,
      hijri,
      calc,
      locate,
      setCity,
    }),
    [
      ready,
      settings,
      lang,
      t,
      update,
      setLang,
      prayer,
      hijri,
      calc,
      locate,
      setCity,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
