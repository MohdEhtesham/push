import indopakIndexJson from './data/indopak-index.json';
import juzJson from './data/juz.json';
import madinaIndexJson from './data/madina-index.json';
import type { MushafStyle, Settings } from './types';

/**
 * The two printed editions shown in the book view, both from DigitalKhatt
 * (github.com/DigitalKhatt/digitalkhatt-js), line for line as printed:
 * - madani: the 604-page, 15-line New Madinah mushaf (data/madina*.json);
 * - indopak: the 610-page, 15-line Indo-Pak mushaf (data/indopak*.json).
 * The *-index files say where pages, surahs and juz start; they are small and loaded at once.
 * The text files are large, so each is loaded the first time it is needed.
 */

/** The Arabic "end of verse" sign; fonts draw it round the digits that follow it. */
export const AYAH_END = String.fromCharCode(0x06dd);

const JUZ = (juzJson as { juz: number[][] }).juz;
/** First verse of a juz (para), in the standard verse count. */
export const juzStart = (juz: number) => ({
  surah: JUZ[juz - 1][0],
  ayah: JUZ[juz - 1][1],
});

const before = (s1: number, a1: number, s2: number, a2: number) =>
  s1 < s2 || (s1 === s2 && a1 <= a2);

/** Where each page, surah and juz starts in one printed edition. Verses are in the standard count. */
export type Layout = {
  style: MushafStyle;
  count: number;
  /** Page on which a verse is printed (every page of both editions ends where a verse ends). */
  pageOf: (surah: number, ayah?: number) => number;
  /** First verse printed on a page. */
  pageStart: (page: number) => { surah: number; ayah: number };
  /** Juz (para) that a page belongs to. */
  juzOfPage: (page: number) => number;
  surahStartPage: (surah: number) => number;
  juzStartPage: (juz: number) => number;
};

type IndexData = {
  pageStart: number[][];
  surahPage: number[];
  juzPage: number[];
};

function makeLayout(style: MushafStyle, index: IndexData): Layout {
  const { pageStart: starts, surahPage, juzPage } = index;
  const count = starts.length;
  const pageStartOf = (page: number) => {
    const [surah, ayah] = starts[Math.min(Math.max(page, 1), count) - 1];
    return { surah, ayah };
  };
  return {
    style,
    count,
    pageOf(surah, ayah = 1) {
      let lo = 0;
      let hi = count - 1;
      while (lo < hi) {
        const mid = Math.floor((lo + hi + 1) / 2);
        const [s, a] = starts[mid];
        if (before(s, a, surah, ayah)) lo = mid;
        else hi = mid - 1;
      }
      return lo + 1;
    },
    pageStart: pageStartOf,
    juzOfPage(page) {
      let juz = 1;
      juzPage.forEach((p, i) => {
        if (p <= page) juz = i + 1;
      });
      return juz;
    },
    surahStartPage: surah => surahPage[surah - 1],
    juzStartPage: juz => juzPage[juz - 1],
  };
}

export const MADANI = makeLayout('madani', madinaIndexJson as IndexData);
export const INDOPAK = makeLayout('indopak', indopakIndexJson as IndexData);
export const layoutFor = (style: MushafStyle): Layout =>
  style === 'indopak' ? INDOPAK : MADANI;

/**
 * The page on which the live recitation's verse is printed. Verse 0 is the Bismillah before a
 * surah: it is on the surah's first page, also where the surah's title closes the page before
 * (as for An-Nisa in the Madinah mushaf).
 */
export const pageOfVerse = (style: MushafStyle, surah: number, ayah: number) =>
  ayah === 0 ? layoutFor(style).surahStartPage(surah) : layoutFor(style).pageOf(surah, ayah);

/** The page the reader last had open in a mushaf style. */
export const savedPage = (
  s: Pick<Settings, 'lastPage' | 'lastPageIndopak'>,
  style: MushafStyle,
) => (style === 'indopak' ? s.lastPageIndopak : s.lastPage);

/* ------------------------------- Text ------------------------------- */

/**
 * A printed line: a surah title, the Bismillah of a surah, or verse text. A verse line carries
 * the edition's number of the verse its first word belongs to. w is the width of each word of t
 * (split on spaces) in thousandths of an em, as the font sets it. r is the width of a line that
 * is printed shorter than a full line, as a fraction of it (the openings, and some surah endings).
 */
export type MushafLine =
  | { h: number }
  | { b: number; t: string; w: number[]; r?: number }
  | { s: number; a: number; t: string; w: number[]; r?: number };
/**
 * pageEm: width of a full line of each page, in em of the font, so that all its lines fit with
 * at least gap em between words.
 */
export type MushafText = {
  pages: MushafLine[][];
  pageEm: number[];
  gap: number;
  surahNames: string[];
};

const texts: Partial<Record<MushafStyle, MushafText>> = {};

export function mushafText(style: MushafStyle): MushafText {
  let text = texts[style];
  if (!text) {
    text = (
      style === 'indopak'
        ? require('./data/indopak.json')
        : require('./data/madina.json')
    ) as MushafText;
    texts[style] = text;
  }
  return text;
}

/**
 * The Indo-Pak mushaf prints the Bismillah of Al-Fatiha without a number and splits its last
 * verse in two, so its verses 1-7 there are 2-7 in the standard count. Everything else matches.
 */
export const toStandard = (style: MushafStyle, surah: number, n: number) =>
  style === 'indopak' && surah === 1 ? Math.min(n + 1, 7) : n;

const ZERO = 0x0660; // ARABIC-INDIC DIGIT ZERO
// A verse number: the end-of-verse sign, or (once, at the disputed end of Al-Fatiha 6 in the
// Indo-Pak text) a right-to-left override, followed by Arabic-Indic digits.
const VERSE_NUMBER = new RegExp(
  `(?:${AYAH_END}|${String.fromCharCode(0x202e)})([${String.fromCharCode(
    ZERO,
  )}-${String.fromCharCode(ZERO + 9)}]+)`,
);

function arabicIndic(s: string) {
  let n = 0;
  for (const ch of s) n = n * 10 + ch.charCodeAt(0) - ZERO;
  return n;
}

/** A word of a verse line, with the verse (standard count) it belongs to and its width in em. */
export type Word = { text: string; ayah: number; mark: boolean; w: number };
/** width: fraction of a full line the row is set to; a Bismillah with none keeps its own width. */
export type Row =
  | { kind: 'title'; surah: number; name: string }
  | {
      kind: 'bismillah';
      surah: number;
      text: string;
      ayah: number | null;
      width: number | null;
      words: Word[];
    }
  | { kind: 'text'; surah: number; width: number; words: Word[] };

const rowCache = new Map<string, Row[]>();

/** The lines of a page, each word tagged with its verse so that it can be tapped. */
export function mushafPage(style: MushafStyle, page: number): Row[] {
  const key = `${style}:${page}`;
  const cached = rowCache.get(key);
  if (cached) return cached;
  const text = mushafText(style);
  const rows = text.pages[page - 1].map((line): Row => {
    if ('h' in line)
      return {
        kind: 'title',
        surah: line.h,
        name: text.surahNames[line.h - 1],
      };
    if ('b' in line) {
      // Only the Indo-Pak Bismillah of Al-Fatiha is a verse of its own (1:1).
      const ayah = style === 'indopak' && line.b === 1 ? 1 : null;
      return {
        kind: 'bismillah',
        surah: line.b,
        text: line.t,
        ayah,
        width: line.r ?? null,
        words: line.t.split(' ').map((t, i) => ({
          text: t,
          ayah: ayah ?? 0,
          mark: false,
          w: line.w[i] / 1000,
        })),
      };
    }
    let current = line.a;
    const words = line.t.split(' ').map((t, i) => {
      const num = VERSE_NUMBER.exec(t);
      const own = num ? arabicIndic(num[1]) : current;
      if (num) current = own + 1;
      return {
        text: t,
        ayah: toStandard(style, line.s, own),
        mark: t.startsWith(AYAH_END),
        w: line.w[i] / 1000,
      };
    });
    return { kind: 'text', surah: line.s, width: line.r ?? 1, words };
  });
  if (rowCache.size >= 40)
    rowCache.delete(rowCache.keys().next().value as string);
  rowCache.set(key, rows);
  return rows;
}

/** Width of a full line of a page, in em of the edition's font. */
export const pageEm = (style: MushafStyle, page: number) =>
  mushafText(style).pageEm[page - 1];

/** The smallest space between two words of an edition, in em. */
export const wordGap = (style: MushafStyle) => mushafText(style).gap;

/** The words of a whole verse (standard count) as printed in an edition. */
export function mushafVerseWords(
  style: MushafStyle,
  surah: number,
  ayah: number,
): Word[] {
  const words: Word[] = [];
  for (const row of mushafPage(style, layoutFor(style).pageOf(surah, ayah))) {
    if (row.surah !== surah) continue;
    if (row.kind === 'bismillah' && row.ayah === ayah) return row.words;
    if (row.kind === 'text')
      for (const w of row.words) if (w.ayah === ayah) words.push(w);
  }
  return words;
}

/** A whole verse (standard count) as printed in an edition. */
export const mushafVerse = (style: MushafStyle, surah: number, ayah: number) =>
  mushafVerseWords(style, surah, ayah)
    .map(w => w.text)
    .join(' ');
