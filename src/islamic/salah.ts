import { dateKey, hasPassed } from './format';
import type {
  PrayerData,
  QazaKey,
  SalahKey,
  SalahLog,
  SalahMark,
} from './types';

/** The user's own record of the five prayers, and of those to make up. It stays on the phone. */
export const SALAH: SalahKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const QAZA: QazaKey[] = [...SALAH, 'Witr'];

const KEEP_DAYS = 400;
/** Days are named DD-MM-YYYY (dateKey); turned round, they sort by age. */
const turned = (k: string) => k.split('-').reverse().join('');

export const markOn = (log: SalahLog, key: string, p: SalahKey) =>
  log.days[key]?.[p];

const missedIn = (log: SalahLog, p: QazaKey) =>
  p === 'Witr'
    ? 0
    : Object.values(log.days).filter(d => d[p] === 'missed').length;

/** Prayers of this name to make up: the missed ones, and those added or already made up. */
export const qazaOf = (log: SalahLog, p: QazaKey) =>
  Math.max(0, missedIn(log, p) + (log.qaza[p] ?? 0));
export const qazaTotal = (log: SalahLog) =>
  QAZA.reduce((n, p) => n + qazaOf(log, p), 0);

/** Marks a prayer of a day, or takes its mark away (null). */
export function setSalah(
  log: SalahLog,
  key: string,
  p: SalahKey,
  mark: SalahMark | null,
): SalahLog {
  const day = { ...log.days[key] };
  if (mark) day[p] = mark;
  else delete day[p];
  const days = { ...log.days, [key]: day };
  if (!Object.keys(day).length) delete days[key];
  const qaza = { ...log.qaza };
  // Very old days are dropped; what was missed on them still waits to be made up.
  const keys = Object.keys(days).sort((a, b) =>
    turned(a) < turned(b) ? -1 : 1,
  );
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) {
    for (const s of SALAH)
      if (days[k][s] === 'missed') qaza[s] = (qaza[s] ?? 0) + 1;
    delete days[k];
  }
  const next = { days, qaza };
  // One made up and then unmarked must not hide the next one missed.
  const least = -missedIn(next, p);
  if ((qaza[p] ?? 0) < least) qaza[p] = least;
  return next;
}

/** The whole day at once: not due (for women, on the days of their period), or no marks. */
export function setDay(
  log: SalahLog,
  key: string,
  mark: SalahMark | null,
): SalahLog {
  return SALAH.reduce((l, p) => setSalah(l, key, p, mark), log);
}

/** A tap on the home page: prayed, or no mark. */
export const tapSalah = (log: SalahLog, key: string, p: SalahKey): SalahLog =>
  setSalah(log, key, p, markOn(log, key, p) ? null : 'done');

/** Some more to make up, or some made up (never below none). */
export function changeQaza(log: SalahLog, p: QazaKey, by: number): SalahLog {
  const to = Math.max(0, qazaOf(log, p) + by);
  return { ...log, qaza: { ...log.qaza, [p]: to - missedIn(log, p) } };
}

/** Old prayers of so many days, all at once; the witr too for those who make it up. */
export const addDays = (log: SalahLog, days: number, witr: boolean): SalahLog =>
  (witr ? QAZA : SALAH).reduce((l, p) => changeQaza(l, p, days), log);

const midnight = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The last `n` days, the oldest first, today at the end. */
export function lastDays(now: Date, n: number): Date[] {
  return Array.from({ length: n }, (_, i) => {
    const d = midnight(now);
    d.setDate(d.getDate() - n + 1 + i);
    return d;
  });
}

const prayed = (m: SalahMark | undefined) => m === 'done' || m === 'jamaat';
export const prayedOn = (log: SalahLog, key: string) =>
  SALAH.filter(p => prayed(markOn(log, key, p))).length;
/** All five prayed (or not due) on a day. */
const whole = (log: SalahLog, key: string) =>
  SALAH.every(p => {
    const m = markOn(log, key, p);
    return prayed(m) || m === 'excused';
  });

/** Days in a row with all five, up to yesterday, and today once it is full. */
export function fullDays(log: SalahLog, now: Date): number {
  const d = midnight(now);
  if (!whole(log, dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (whole(log, dateKey(d))) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Of the prayers marked in the last `n` days, how many were prayed, in per cent. */
export function percent(log: SalahLog, now: Date, n: number): number | null {
  let all = 0;
  let good = 0;
  for (const d of lastDays(now, n))
    for (const p of SALAH) {
      const m = markOn(log, dateKey(d), p);
      if (!m || m === 'excused') continue;
      all += 1;
      if (prayed(m)) good += 1;
    }
  return all ? Math.round((100 * good) / all) : null;
}

/**
 * The day whose prayers are prayed now: a new one starts with Fajr, not at midnight, so that
 * an Isha prayed late still finds its place. Without a place set, at four in the morning.
 */
export function prayerDay(data: PrayerData | null, now: Date): Date {
  const d = midnight(now);
  const begun = data ? hasPassed(data.timings.Fajr, now) : now.getHours() >= 4;
  if (!begun) d.setDate(d.getDate() - 1);
  return d;
}

/** Has the time of a prayer of that day come? Without a place set, any may be ticked. */
export const isDue = (p: SalahKey, data: PrayerData | null, now: Date) =>
  !data ||
  dateKey(prayerDay(data, now)) !== dateKey(now) ||
  hasPassed(data.timings[p], now);
