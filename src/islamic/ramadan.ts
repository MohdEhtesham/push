import { dayNumber, dayToDate, monthStart, RAMADAN, toHijri } from './hijri';
import { CalcSettings, prayerInstants, Spot } from './prayerCalc';
import type { RamadanLog } from './types';

/** A month is 29 or 30 days, by the moon: the 30th is always shown, as one that may be. */
export const RAMADAN_DAYS = 30;

export type RamadanNow = {
  /** The Ramadan now, or else the next one. */
  year: number;
  start: Date;
  /** Today's fast, 1 to 30, or 0 outside Ramadan. */
  day: number;
  /** Days left until it begins, 0 in Ramadan. */
  daysLeft: number;
};

export function ramadanNow(now: Date, adjust: number): RamadanNow | null {
  const h = toHijri(now, adjust);
  const year = h.month > RAMADAN ? h.year + 1 : h.year;
  const start = monthStart(year, RAMADAN, adjust);
  if (!start) return null;
  const on = h.month === RAMADAN;
  return {
    year,
    start,
    day: on ? h.day : 0,
    daysLeft: on ? 0 : dayNumber(start) - dayNumber(now),
  };
}

/** The Ramadan whose fasts can be marked: this one, or the last that was. */
export function trackedYear(now: Date, adjust: number): number {
  const h = toHijri(now, adjust);
  return h.month >= RAMADAN ? h.year : h.year - 1;
}

export type RamadanDay = { n: number; date: Date; sehri: Date; iftar: Date };

/** Every day of a Ramadan: sehri ends at Fajr, iftar is at Maghrib. */
export function ramadanDays(
  start: Date,
  spot: Spot,
  calc: CalcSettings,
): RamadanDay[] {
  const first = dayNumber(start);
  return Array.from({ length: RAMADAN_DAYS }, (_, i) => {
    const date = dayToDate(first + i);
    const t = prayerInstants(spot, date, calc);
    return { n: i + 1, date, sehri: t.Fajr, iftar: t.Maghrib };
  });
}

/** What the countdown runs to: the end of sehri, or iftar. Null once the last fast is over. */
export function nextFastEvent(
  days: RamadanDay[],
  now: Date,
): { kind: 'sehri' | 'iftar'; at: Date; n: number } | null {
  for (const d of days) {
    if (d.sehri > now) return { kind: 'sehri', at: d.sehri, n: d.n };
    if (d.iftar > now) return { kind: 'iftar', at: d.iftar, n: d.n };
  }
  return null;
}

/* ------------------------------ The user's own record ------------------------------ */

export const EMPTY_LOG: RamadanLog = { years: {}, qaza: 0 };

const yearOf = (log: RamadanLog, year: number) =>
  log.years[year] ?? { fasts: {}, nights: {} };

export const fastMark = (log: RamadanLog, year: number, n: number) =>
  yearOf(log, year).fasts[n];
export const nightMark = (log: RamadanLog, year: number, n: number) =>
  !!yearOf(log, year).nights[n];

/** A tap on a day: kept, then missed (one more to make up), then no mark again. */
export function tapFast(log: RamadanLog, year: number, n: number): RamadanLog {
  const y = yearOf(log, year);
  const fasts = { ...y.fasts };
  if (!fasts[n]) fasts[n] = 'kept';
  else if (fasts[n] === 'kept') fasts[n] = 'missed';
  else delete fasts[n];
  const next = { ...log, years: { ...log.years, [year]: { ...y, fasts } } };
  // A missed fast that was made up and then unmarked must not hide the next one missed.
  return { ...next, qaza: Math.max(next.qaza, -missedIn(next)) };
}

/** A tap on a night: tarawih prayed, or not. */
export function tapNight(log: RamadanLog, year: number, n: number): RamadanLog {
  const y = yearOf(log, year);
  const nights = { ...y.nights };
  if (nights[n]) delete nights[n];
  else nights[n] = true;
  return { ...log, years: { ...log.years, [year]: { ...y, nights } } };
}

export function counts(log: RamadanLog, year: number) {
  const y = yearOf(log, year);
  const marks = Object.values(y.fasts);
  return {
    kept: marks.filter(m => m === 'kept').length,
    missed: marks.filter(m => m === 'missed').length,
    nights: Object.keys(y.nights).length,
  };
}

const missedIn = (log: RamadanLog) =>
  Object.keys(log.years).reduce(
    (sum, y) => sum + counts(log, Number(y)).missed,
    0,
  );

/** Fasts to make up: the missed of every year, and those the user added or has made up (qaza). */
export const qazaLeft = (log: RamadanLog) =>
  Math.max(0, missedIn(log) + log.qaza);

/** One more to make up, or one less (never below none). */
export function changeQaza(log: RamadanLog, by: 1 | -1): RamadanLog {
  if (by < 0 && qazaLeft(log) === 0) return log;
  return { ...log, qaza: log.qaza + by };
}
