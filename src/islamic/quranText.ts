import surahsJson from './data/surahs.json';
import booksJson from './data/hadithBooks.json';
import { SURAH_ALIASES, SURAH_HI } from './surahNames';
import type { HadithBook, Lang, Surah } from './types';

export const SURAHS = surahsJson as Surah[];
export const HADITH_BOOKS = booksJson as HadithBook[];

export const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

/**
 * The Tanzil Uthmani text puts the Bismillah inside verse 1 of every surah except
 * 1 and 9. It is split off and shown once as a heading, in the API's exact wording.
 * Words are compared without their vowel marks, because the order of stacked marks
 * (shadda + fatha) can differ between copies of the same text.
 */
export function splitBismillah(
  text: string,
  surah: number,
  ayah: number,
): { bismillah: string | null; rest: string } {
  if (ayah !== 1 || surah === 1 || surah === 9) return { bismillah: null, rest: text };
  const words = text.split(/\s+/);
  if (words.length > 4 && normalizeArabic(words.slice(0, 4).join(' ')) === normalizeArabic(BISMILLAH)) {
    return { bismillah: words.slice(0, 4).join(' '), rest: words.slice(4).join(' ') };
  }
  return { bismillah: null, rest: text };
}

export function cleanAyahText(text: string, surah: number, ayah: number): string {
  const t = text.replace(/\uFEFF/g, '').trim();
  return splitBismillah(t, surah, ayah).rest;
}

/** Arabic-script readers see the Arabic surah name, Hindi readers its name in Devanagari. */
export function surahTitle(s: Surah, lang: Lang): string {
  if (lang === 'hi') return SURAH_HI[s.n - 1];
  return lang === 'ar' || lang === 'ur' ? s.ar : s.en;
}

export function showsBismillah(surah: number): boolean {
  return surah !== 1 && surah !== 9;
}

/** Drops diacritics and unifies alef forms so typed Arabic matches the Uthmani names. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function normalizeLatin(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Hindi as people type it, so that बक़रा, बकरा and "अल बकरा" are all the same: no nukta, hyphens
 * or spaces, no nasals, long and short i and u alike, double letters as one.
 */
export function normalizeHindi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u093C\u200C\u200D\s-]/g, '')
    .replace(/न्|[ँंः]/g, '')
    .replace(/्/g, '')
    .replace(/ी/g, 'ि')
    .replace(/ू/g, 'ु')
    .replace(/(.)\1+/g, '$1');
}

/** A typed Hindi surah name: "सूरह" before it and a closing ह (फ़ातिहाह) do not count. */
function hindiQuery(q: string): string {
  const name = normalizeHindi(q.replace(/^सूर(ह|त|ा|ाह)\s+/, ''));
  return name.length > 3 ? name.replace(/ह$/, '') : name;
}

export function findSurahs(query: string): Surah[] {
  const q = query.trim();
  if (!q) return SURAHS;
  const latin = normalizeLatin(q);
  const arabic = normalizeArabic(q);
  const hindi = /[ऀ-ॿ]/.test(q) ? hindiQuery(q) : '';
  return SURAHS.filter(s => {
    if (String(s.n) === q) return true;
    if (latin && (normalizeLatin(s.en).includes(latin) || normalizeLatin(s.meaning).includes(latin))) {
      return true;
    }
    const alias = SURAH_ALIASES[s.n] ?? '';
    if (latin.length > 2 && normalizeLatin(alias).includes(latin)) return true;
    if (hindi && normalizeHindi(`${SURAH_HI[s.n - 1]}|${alias}`).includes(hindi)) return true;
    return /[؀-ۿ]/.test(arabic) && normalizeArabic(s.ar).includes(arabic);
  });
}

/** Well-known verses for "Verse of the Day". Only references: the text comes from the API. */
export const DAILY_AYAHS = [
  '2:255', '2:286', '13:28', '94:5', '39:53', '2:152', '2:186', '65:3', '2:201', '14:7',
  '49:13', '3:139', '20:114', '17:24', '25:74', '40:60', '21:87', '3:173', '2:153', '29:45',
  '16:97', '112:1', '3:8', '7:23', '18:10', '28:24', '50:16', '2:216', '57:4', '33:41', '6:162',
];

export function dailyAyahRef(date: Date): string {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  );
  return DAILY_AYAHS[day % DAILY_AYAHS.length];
}
