import {
  getAyah,
  getStreamSurah,
  getStreamTrInfo,
  VERSE_TR,
  verseTrCredit,
} from './api';
import { Dua, DUAS } from './duas';
import { digits, isRtlLang, StringKey } from './i18n';
import { SURAHS, surahTitle } from './quranText';
import type { Lang, QuranTr } from './types';

/**
 * Pictures to send out: a verse, a hadith or a dua on a card, or a poster with a name on it (a
 * story, or the user's own words), also as a thumbnail for YouTube. components/ShareCard.tsx
 * draws them, screens/CardScreen.tsx is where they are made.
 */

/** What a card is about. */
export type CardOf =
  | { kind: 'ayah'; surah: number; ayah: number }
  | { kind: 'dua'; id: string }
  | {
      kind: 'hadith';
      arabic: string;
      text: string;
      /** The text's direction, and where it is from. */
      rtl: boolean;
      source: string;
      credit?: string;
    }
  | { kind: 'waqia'; book: string; id: string }
  | { kind: 'own' };

/** One piece of a card: Arabic, its meaning, or both. */
export type CardBlock = {
  ar?: string;
  /** Drawn in the Quran's typeface. */
  quran?: boolean;
  /** "3 times". */
  times?: string;
  text?: string;
};
export type CardText = {
  kicker: string;
  blocks: CardBlock[];
  /** The meaning's direction. */
  rtl: boolean;
  source: string;
  /** The translation's credit, in small letters. */
  credit: string | null;
  /** The meaning could not be loaded: the card has the Arabic alone. */
  noMeaning?: boolean;
};

/* ------------------------------- Shapes ------------------------------- */

export type ShapeId = 'post' | 'story' | 'thumb';
/** Sizes in pixels: what WhatsApp and Instagram show whole, and YouTube's thumbnail. */
export const SHAPES: Record<ShapeId, { w: number; h: number }> = {
  post: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
  thumb: { w: 1280, h: 720 },
};

/* ------------------------------- Colours ------------------------------- */

export type Look = {
  id: string;
  /** The ground, from the top to the foot. */
  bg: [string, string, string];
  ar: string;
  text: string;
  gold: string;
};
export const LOOKS: Look[] = [
  {
    id: 'emerald',
    bg: ['#062A1F', '#0B3D2E', '#155C44'],
    ar: '#FFF8E7',
    text: '#E6F1EB',
    gold: '#E8CF8E',
  },
  {
    id: 'night',
    bg: ['#0A0F2C', '#1B2260', '#3D3A86'],
    ar: '#FFF8E7',
    text: '#E4E6FA',
    gold: '#F0D79A',
  },
  {
    id: 'paper',
    bg: ['#FFFDF6', '#FCF6E6', '#F2E6C6'],
    ar: '#0B3D2E',
    text: '#3A3524',
    gold: '#A97F22',
  },
  {
    id: 'plum',
    bg: ['#260C2B', '#4A1B4D', '#7A3560'],
    ar: '#FFF6EA',
    text: '#F6E4EF',
    gold: '#F0CF94',
  },
  {
    id: 'sea',
    bg: ['#03202B', '#0A4152', '#14707F'],
    ar: '#FFFAEC',
    text: '#DFF2F4',
    gold: '#EED693',
  },
  {
    id: 'maroon',
    bg: ['#2B0A0C', '#5A1519', '#8A2E27'],
    ar: '#FFF6E6',
    text: '#FBE7E1',
    gold: '#F2D08C',
  },
];
export const lookById = (id: string) =>
  LOOKS.find(l => l.id === id) ?? LOOKS[0];

/** A colour of a look with some of what is behind it showing. */
export function seeThrough(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/* ------------------------------- Fitting ------------------------------- */

/** Letters smaller than this share of their full size are hard to read on a phone. */
export const MIN_FIT = 0.5;

/**
 * The next size to try for a text that came out `height` tall where there is room for `room`:
 * the same one when it fits, or when it is as small as it may get. Text that breaks into lines
 * grows with the square of its size.
 */
export function nextFit(fit: number, height: number, room: number): number {
  if (height <= room || fit <= MIN_FIT) return fit;
  return Math.max(
    MIN_FIT,
    Math.min(fit - 0.02, fit * Math.sqrt(room / height)),
  );
}

/* ------------------------------- Texts ------------------------------- */

type T = (key: StringKey, vars?: Record<string, string | number>) => string;

const AYAH_SIGN = String.fromCharCode(0x06dd);
/** The sign at a verse's end with its number in it, to tell verses on one card apart. */
export const ayahEnd = (n: number) => `${AYAH_SIGN}${digits(n, 'ar')}`;

/** "Al-Baqarah 255", "Al-Baqarah 255–257". */
export function versesTitle(
  surah: number,
  from: number,
  to: number,
  lang: Lang,
): string {
  const name = surahTitle(SURAHS[surah - 1], lang);
  return from === to
    ? `${name} ${digits(from, lang)}`
    : `${name} ${digits(from, lang)}–${digits(to, lang)}`;
}

/** The meanings of some verses that may be sent out, with their credit; null when offline. */
async function meanings(
  lang: Lang,
  refs: { surah: number; ayah: number }[],
): Promise<{ texts: string[]; credit: string | null } | null> {
  const tr = VERSE_TR[lang];
  if (!tr) return { texts: refs.map(() => ''), credit: null };
  try {
    const info = await getStreamTrInfo(tr);
    const texts: string[] = [];
    for (const r of refs)
      texts.push((await getStreamSurah(tr, r.surah))[r.ayah - 1] ?? '');
    return { texts, credit: verseTrCredit(tr, info) };
  } catch {
    return null;
  }
}

/** Verses `from` to `to` of a surah. The Arabic comes with the reader's own translation `tr`. */
export async function versesCard(
  surah: number,
  from: number,
  to: number,
  tr: QuranTr,
  lang: Lang,
  t: T,
): Promise<CardText> {
  const refs = Array.from({ length: to - from + 1 }, (_, i) => ({
    surah,
    ayah: from + i,
  }));
  const [arabic, meaning] = await Promise.all([
    Promise.all(refs.map(r => getAyah(`${surah}:${r.ayah}`, tr))),
    meanings(lang, refs),
  ]);
  const many = refs.length > 1;
  return {
    kicker: t('quran'),
    blocks: [
      {
        ar: arabic
          .map(a => (many ? `${a.arabic} ${ayahEnd(a.ayah)}` : a.arabic))
          .join(' '),
        quran: true,
        text: meaning?.texts
          .map((x, i) =>
            x && many ? `(${digits(refs[i].ayah, lang)}) ${x}` : x,
          )
          .join(' ')
          .trim(),
      },
    ],
    rtl: isRtlLang(lang),
    source: versesTitle(surah, from, to, lang),
    credit: meaning?.credit ?? null,
    noMeaning: !meaning,
  };
}

export const duaById = (id: string): Dua | undefined =>
  DUAS.find(d => d.id === id);

/** A dua, all its parts; `source` and `times` are worded by the page's own functions. */
export async function duaOnCard(
  dua: Dua,
  lang: Lang,
  t: T,
  source: string,
  times: (n: number) => string,
): Promise<CardText> {
  const verses = dua.segs.flatMap(s => (s.quran ? [s.quran] : []));
  const meaning = verses.length ? await meanings(lang, verses) : null;
  const credit = meaning?.credit ?? null;
  // A part of a verse, with the meaning of the whole verse: the card says so.
  const part = verses.some(q => !q.whole);
  let v = 0;
  return {
    kicker: dua.title[lang],
    blocks: dua.segs.map(s => {
      const own = s.quran ? meaning?.texts[v++] : undefined;
      return {
        ar: s.ar,
        quran: true,
        times: s.times ? times(s.times) : undefined,
        text: lang === 'ar' ? undefined : s.tr?.[lang] ?? own,
      };
    }),
    rtl: isRtlLang(lang),
    source,
    credit: credit && part ? `${t('duaWholeVerse')} · ${credit}` : credit,
    noMeaning: verses.length > 0 && !meaning,
  };
}

/** Long hadiths start without their Arabic, which has the chain of narrators too. */
export const ARABIC_FIRST = 320;
/** Longer texts start on the tall card. */
export const TALL_FIRST = 420;
export const textLength = (c: CardText) =>
  c.blocks.reduce((n, b) => n + (b.ar?.length ?? 0) + (b.text?.length ?? 0), 0);
