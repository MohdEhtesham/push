/**
 * The sources a story of the library names: verses of the Quran, hadiths, and books of the
 * Seerah. Kept apart from the books themselves so each book's file builds its list with these.
 */
import { HADITH_BOOKS } from '../quranText';

export type HadithGrade = 'sahih' | 'hasan' | 'hasanSahih';
export type HadithBookKey =
  | 'bukhari'
  | 'muslim'
  | 'abudawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibnmajah';

export type WaqiaRef =
  | { surah: number; from: number; to: number }
  /**
   * A hadith: `no` is the number it is known by (for Muslim, Muhammad Fuad Abdul Baqi's), `n`
   * its number in hadith-api (what the app's Hadith pages open), `section` its chapter there
   * (-1: a chapter the app does not open, so the source is shown but not opened).
   */
  | {
      book: HadithBookKey;
      no: number;
      n: number;
      section: number;
      grade?: HadithGrade;
    }
  /** A book of the Seerah or history, named as it is known (in Hindi). */
  | { text: string };

/** Verses of the Quran: surah, first verse, last verse. */
export const q = (surah: number, from: number, to = from): WaqiaRef => ({
  surah,
  from,
  to,
});

/** The chapter of hadith-api's `book` that holds hadith `n`; -1 when none does. */
export function sectionOf(book: string, n: number): number {
  const b = HADITH_BOOKS.find(x => x.key === book);
  const s = b?.sections.find(x => x.id > 0 && x.first <= n && n <= x.last);
  return s ? s.id : -1;
}

/**
 * A hadith known by `no`. For every book but Muslim, hadith-api numbers them the same way; for
 * Muslim give `n` too (each was looked up in hadith-api's edition, by its arabicnumber).
 */
export const hd = (
  book: HadithBookKey,
  no: number,
  opts: { n?: number; grade?: HadithGrade } = {},
): WaqiaRef => {
  const n = opts.n ?? no;
  return {
    book,
    no,
    n,
    section: sectionOf(book, n),
    ...(opts.grade ? { grade: opts.grade } : {}),
  };
};

export const bukhari = (no: number) => hd('bukhari', no);
export const muslim = (no: number, n: number) => hd('muslim', no, { n });

/** Books of the Seerah, named the same way everywhere. */
export const IBN_HISHAM: WaqiaRef = { text: 'सीरत इब्न हिशाम' };
export const IBN_SAAD: WaqiaRef = { text: 'तबक़ात इब्न साद' };
