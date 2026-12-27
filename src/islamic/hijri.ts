import type { Hijri } from './types';

/**
 * The Hijri calendar on the phone, without internet: the Umm al-Qura calendar, whose months are
 * fixed ahead of time. Where the month begins with the local sighting of the moon it can be a day
 * or two off, so every function takes `adjust`, the days to move it by (settings.hijriAdjust).
 */

/** 1 Muharram 1447 (26 June 2025), as a day number since 1970. */
const FIRST_DAY = 20265;
const FIRST_YEAR = 1447;
/** A year each, 1447 to 1500: bit m is on when month m + 1 has 30 days, off for 29. */
const YEARS = [
  1373, 2778, 1748, 1701, 2855, 2637, 1197, 1389, 2906, 1876, 3913, 3730, 3366,
  2646, 854, 1717, 2986, 2962, 2853, 1675, 2715, 1370, 2778, 1460, 3497, 2898,
  2714, 1334, 630, 1397, 2802, 1748, 1705, 1365, 685, 1213, 2490, 1396, 2921,
  2898, 2709, 1325, 2653, 1242, 2777, 1714, 3733, 3626, 3222, 2350, 2733, 1386,
  3429, 3402,
];

export const RAMADAN = 9;

/** The first day of every month in the table, in order. */
const STARTS: number[] = [];
{
  let day = FIRST_DAY;
  for (const bits of YEARS) {
    for (let m = 0; m < 12; m++) {
      STARTS.push(day);
      day += bits & (1 << m) ? 30 : 29;
    }
  }
  STARTS.push(day);
}

/** The calendar day of `d` on the phone's clock, as a day number since 1970. */
export const dayNumber = (d: Date) =>
  Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

/** Midnight of a day number, on the phone's clock. */
export function dayToDate(n: number): Date {
  const u = new Date(n * 864e5);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
}

/** The Hijri date of a calendar day (days before or after the table show its first or last). */
export function toHijri(date: Date, adjust: number): Hijri {
  const last = STARTS.length - 1;
  const n = Math.min(
    Math.max(dayNumber(date) + adjust, FIRST_DAY),
    STARTS[last] - 1,
  );
  let lo = 0;
  let hi = last - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (STARTS[mid] <= n) lo = mid;
    else hi = mid - 1;
  }
  return {
    day: n - STARTS[lo] + 1,
    month: (lo % 12) + 1,
    year: FIRST_YEAR + Math.floor(lo / 12),
  };
}

/** The day a Hijri month begins, or null outside the table. */
export function monthStart(
  year: number,
  month: number,
  adjust: number,
): Date | null {
  const i = (year - FIRST_YEAR) * 12 + month - 1;
  if (i < 0 || i >= STARTS.length - 1) return null;
  return dayToDate(STARTS[i] - adjust);
}

/**
 * Where the month usually begins a day after the Umm al-Qura calendar, by the moon sighted there
 * (India, Pakistan, Bangladesh, Nepal, Sri Lanka): a day back until the user sets it.
 */
const DAY_LATER = new Set([
  'Asia/Kolkata',
  'Asia/Calcutta',
  'Asia/Karachi',
  'Asia/Dhaka',
  'Asia/Dacca',
  'Asia/Kathmandu',
  'Asia/Katmandu',
  'Asia/Colombo',
]);

export const defaultAdjust = (tz: string | null) =>
  tz && DAY_LATER.has(tz) ? -1 : 0;
