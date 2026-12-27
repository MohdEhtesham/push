import { layoutFor } from './mushaf';
import { dateKey } from './format';
import { dayNumber } from './hijri';
import { SURAHS } from './quranText';
import type { Khatm, KhatmPlan, MushafStyle } from './types';

/**
 * Reading the whole Quran in so many days: today's pages are what is left, shared out over the
 * days that are left. A day missed is so spread over the rest, and one read ahead makes the rest
 * lighter; today's share itself does not move while it is being read.
 */
export const KHATM_DAYS = [7, 10, 15, 20, 30, 40, 60, 90];

export const pagesOf = (style: MushafStyle) => layoutFor(style).count;

/** The date of a key, DD-MM-YYYY. */
export function keyDate(key: string): Date {
  const [d, m, y] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** A plan from today, with `read` pages already read. */
export function newPlan(
  style: MushafStyle,
  days: number,
  read: number,
  now: Date,
): KhatmPlan {
  const key = dateKey(now);
  return { style, start: key, days, read, today: { key, from: read } };
}

/** The plan as it stands today: a new day starts from the pages read by then. */
export function onDay(plan: KhatmPlan, now: Date): KhatmPlan {
  const key = dateKey(now);
  return plan.today.key === key
    ? plan
    : { ...plan, today: { key, from: plan.read } };
}

export type KhatmToday = {
  total: number;
  /** Which day of the plan it is, from 1, and the days left with this one. */
  day: number;
  left: number;
  /** Past its last day, with pages still to read. */
  late: boolean;
  /** Today's pages, first and last; the same share stays all day. */
  from: number;
  to: number;
  /** Of today's pages, those already read. */
  readToday: number;
  /** Today's share is read. */
  done: boolean;
  /** Pages read, 0 to 1. */
  part: number;
};

export function khatmToday(given: KhatmPlan, now: Date): KhatmToday {
  const plan = onDay(given, now);
  const total = pagesOf(plan.style);
  const day = dayNumber(now) - dayNumber(keyDate(plan.start)) + 1;
  const left = Math.max(1, plan.days - day + 1);
  const start = plan.today.from;
  const share = Math.ceil((total - start) / left);
  const to = Math.min(total, start + Math.max(1, share));
  return {
    total,
    day: Math.max(1, day),
    left,
    late: day > plan.days,
    from: Math.min(total, start + 1),
    to,
    readToday: Math.max(0, Math.min(plan.read, to) - start),
    done: plan.read >= to,
    part: plan.read / total,
  };
}

/** Read up to this page. The last one finishes the plan. */
export function readTo(k: Khatm, page: number, now: Date): Khatm {
  if (!k.plan) return k;
  const plan = onDay(k.plan, now);
  const total = pagesOf(plan.style);
  const read = Math.max(0, Math.min(total, page));
  return {
    // Set back below where today began: today's share starts there.
    plan: {
      ...plan,
      read,
      today: { ...plan.today, from: Math.min(plan.today.from, read) },
    },
    finished: k.finished,
  };
}

export const isRead = (plan: KhatmPlan) => plan.read >= pagesOf(plan.style);

/** The plan is over: kept among the finished ones. */
export const finish = (k: Khatm, now: Date): Khatm => ({
  plan: null,
  finished: [...k.finished, dateKey(now)],
});

/** A page read well takes at least this long; turned sooner, it was only leafed past. */
export const PAGE_MS = 25 * 1000;

/**
 * A page of the book turned to the next one after `ms` on it: when it was the plan's next page,
 * it counts as read by itself. Null when nothing changes.
 */
export function pageTurned(
  k: Khatm,
  style: MushafStyle,
  from: number,
  to: number,
  ms: number,
  now: Date,
): Khatm | null {
  if (!k.plan || k.plan.style !== style || ms < PAGE_MS) return null;
  return to === from + 1 && from === k.plan.read + 1
    ? readTo(k, from, now)
    : null;
}

type Verse = { surah: number; ayah: number };
const before = ({ surah, ayah }: Verse): Verse =>
  ayah > 1
    ? { surah, ayah: ayah - 1 }
    : { surah: surah - 1, ayah: SURAHS[surah - 2].ayahs };

/** The first verse of page `from`, and the last one of page `to`. */
export function pageVerses(style: MushafStyle, from: number, to: number) {
  const layout = layoutFor(style);
  const last: Verse =
    to >= layout.count
      ? { surah: 114, ayah: 6 }
      : before(layout.pageStart(to + 1));
  return { first: layout.pageStart(from), last };
}
