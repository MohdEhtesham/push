import { duaById, versesTitle } from './card';
import { BOOK_NAMES, digits, StringKey } from './i18n';
import { encTopic } from './encHadith';
import { waqiaById } from './library';
import type { Lang, RootStackParamList } from './types';

/**
 * The user's bookmarks: verses, hadiths, duas and stories, the newest first. What the app has
 * itself (a dua, a story) is only named; the start of a verse or a hadith is kept with it, so the
 * list needs no internet.
 */
export type Mark = { at: number } & (
  | { k: 'q'; surah: number; ayah: number; text: string }
  | { k: 'd'; id: string }
  | { k: 'w'; book: string; id: string }
  /** A hadith of a book, by its hadith-api number `n`; `no` is the number it is known by. */
  | {
      k: 'h';
      book: string;
      section: number;
      n: number;
      no: number;
      text: string;
    }
  /** A hadith of a subject, by HadeethEnc's own number. */
  | { k: 'e'; topic: string; id: string; text: string }
);
/** A bookmark about to be made. */
export type NewMark = Mark extends infer M
  ? M extends Mark
    ? Omit<M, 'at'>
    : never
  : never;

export const markKey = (m: NewMark): string => {
  switch (m.k) {
    case 'q':
      return `q/${m.surah}/${m.ayah}`;
    case 'd':
      return `d/${m.id}`;
    case 'w':
      return `w/${m.book}/${m.id}`;
    case 'h':
      return `h/${m.book}/${m.n}`;
    case 'e':
      return `e/${m.id}`;
  }
};

export const hasMark = (list: Mark[], m: NewMark) => {
  const key = markKey(m);
  return list.some(x => markKey(x) === key);
};

const START = 140;
/** The start of a text, cut between two words. */
export function startOf(text: string): string {
  const s = text.replace(/\s+/g, ' ').trim();
  if (s.length <= START) return s;
  const cut = s.lastIndexOf(' ', START);
  return `${s.slice(0, cut > 0 ? cut : START)} …`;
}

const MOST = 1000;
/** With the bookmark, or without it if it was there. */
export function toggleMark(list: Mark[], m: NewMark, now: number): Mark[] {
  if (hasMark(list, m)) {
    const key = markKey(m);
    return list.filter(x => markKey(x) !== key);
  }
  const made = {
    ...m,
    ...('text' in m ? { text: startOf(m.text) } : {}),
    at: now,
  } as Mark;
  return [made, ...list].slice(0, MOST);
}

/** The kinds the page of bookmarks sorts them by. */
export type MarkKind = 'quran' | 'hadith' | 'duas' | 'stories';
export const markKind = (m: Mark): MarkKind =>
  m.k === 'q'
    ? 'quran'
    : m.k === 'd'
    ? 'duas'
    : m.k === 'w'
    ? 'stories'
    : 'hadith';

type T = (key: StringKey, vars?: Record<string, string | number>) => string;

/**
 * What a bookmark says, and the page it opens; null for one that points to something the app no
 * longer has.
 */
export function markView(
  m: Mark,
  lang: Lang,
  t: T,
): {
  title: string;
  text: string;
  /** Arabic: drawn from the right. */
  arabic: boolean;
  open: {
    [R in 'Surah' | 'DuaList' | 'Waqia' | 'HadithList' | 'HadithOne']: {
      to: R;
      params: RootStackParamList[R];
    };
  }['Surah' | 'DuaList' | 'Waqia' | 'HadithList' | 'HadithOne'];
} | null {
  switch (m.k) {
    case 'q':
      return {
        title: versesTitle(m.surah, m.ayah, m.ayah, lang),
        text: m.text,
        arabic: true,
        open: { to: 'Surah', params: { n: m.surah, ayah: m.ayah } },
      };
    case 'd': {
      const dua = duaById(m.id);
      return dua
        ? {
            title: dua.title[lang],
            text: startOf(dua.segs[0].ar),
            arabic: true,
            open: {
              to: 'DuaList',
              params: { cat: dua.cats[0], only: dua.id },
            },
          }
        : null;
    }
    case 'w': {
      const found = waqiaById(m.book, m.id);
      return found
        ? {
            title: found.waqia.title,
            text: found.book.title[lang],
            arabic: false,
            open: { to: 'Waqia', params: { book: m.book, id: m.id } },
          }
        : null;
    }
    case 'h': {
      const title = `${BOOK_NAMES[m.book]?.[lang] ?? m.book} ${digits(
        m.no,
        lang,
      )}`;
      return {
        title,
        text: m.text,
        arabic: isArabicText(m.text),
        open: {
          to: 'HadithList',
          params: {
            book: m.book,
            section: m.section,
            title,
            only: m.n,
            no: m.no,
          },
        },
      };
    }
    case 'e':
      return {
        title: `${t('hadith')} · ${encTopic(m.topic).title[lang]}`,
        text: m.text,
        arabic: isArabicText(m.text),
        open: {
          to: 'HadithOne',
          params: { topic: m.topic, at: 0, id: m.id },
        },
      };
  }
}

/** Written from the right: Arabic or Urdu. */
export const isArabicText = (s: string) =>
  /^[^A-Za-z\u0900-\u097f]*[\u0600-\u06ff]/.test(s);
