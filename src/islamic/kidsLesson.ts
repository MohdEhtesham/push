import texts from './data/kidsArabic.json';
import { DUAS } from './duas';
import type { WaqiaRef } from './library/refs';
import type { Lang } from './types';

/** What a children's lesson is made of, and where its Arabic comes from (kids.ts, kidsMore.ts). */
export type LessonId =
  | 'kalime'
  | 'wuzu'
  | 'namaz'
  | 'azan'
  | 'namaz2'
  | 'duain'
  | 'hadisein'
  | 'adaab'
  | 'buniyad'
  | 'zindagi'
  | 'anbiya'
  | 'sahaba'
  | 'ibadat'
  | 'alfaaz'
  | 'bacho'
  | 'aakhirat';

/** What a card's play button plays: a sound of the app, or verses of the recitation. */
export type Listen =
  | { sound: 'azan' | 'fajr' }
  | { surah: number; ayahs: number[] };

export type LessonCard = {
  title: string;
  /** Arabic to learn, and how it is read, in Hindi letters. */
  ar?: string;
  say?: string;
  /** How many times it is said. */
  times?: number;
  text: string[];
  refs?: WaqiaRef[];
  listen?: Listen;
};

export type Lesson = {
  id: LessonId;
  title: Record<Lang, string>;
  sub: Record<Lang, string>;
  art: string;
  /** Said above the cards. */
  note?: string;
  /** The cards are numbered: steps in order, or a list to count. */
  steps?: boolean;
  /** A table of the day's prayers under the cards. */
  rakats?: boolean;
  cards: LessonCard[];
};

/** A part of a dua of duas.ts: its Arabic, word for word. */
export function ar(id: string, seg = 0): string {
  const s = DUAS.find(d => d.id === id)?.segs[seg];
  if (!s) throw new Error(`no dua ${id}/${seg}`);
  return s.ar;
}

/** The sources of a dua of duas.ts (the hadiths and verses of the two have the same shape). */
export const from = (id: string): WaqiaRef[] =>
  (DUAS.find(d => d.id === id)?.sources ?? []) as WaqiaRef[];

/**
 * Arabic cut out of its own text by a program: hadiths (hadith-api), verses (Tanzil), and the
 * creed and qunoot, compared letter by letter with the pages that print them.
 */
export const HADITH_AR: Record<string, string> = texts.hadith;
export const SAY: Record<string, string> = texts.say;
/** Words of the Quran, by "surah:verse:word". */
export const WORDS_AR: Record<string, string> = texts.words;
