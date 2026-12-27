import { kept, peek } from './offline';
import {
  BISMILLAH,
  cleanAyahText,
  showsBismillah,
  splitBismillah,
} from './quranText';
import type {
  Lang,
  HadithLang,
  QuranTr,
  StreamTr,
} from './types';

/**
 * All sources are free and need no API key:
 *  - Quran: api.alquran.cloud (Tanzil text and translations)
 *  - Translations on the live recitation screen: quranenc.com
 *  - Hadith: fawazahmed0/hadith-api on the jsDelivr CDN; by subject, with an explanation:
 *    hadeethenc.com (encHadith.ts)
 * What was fetched once is kept on the phone (offline.ts). Prayer times, the Hijri date and the
 * 99 Names need no internet at all (prayerCalc.ts, hijri.ts, names.ts).
 */
const QURAN = 'https://api.alquran.cloud/v1';
const HADITH = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';

export class ApiError extends Error {
  constructor(
    public kind: 'network' | 'http' | 'empty',
    public status?: number,
  ) {
    super(status ? `${kind} ${status}` : kind);
  }
}

// Small in-memory cache so pages opened once reopen instantly while the app runs.
const MAX_CACHE = 40;
const cache = new Map<string, unknown>();

function remember(url: string, value: unknown) {
  cache.delete(url);
  cache.set(url, value);
  while (cache.size > MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export async function getJson<T>(url: string, timeoutMs = 25000): Promise<T> {
  if (cache.has(url)) {
    const hit = cache.get(url) as T;
    remember(url, hit);
    return hit;
  }
  for (let tries = 1; ; tries++) {
    try {
      const data = await fetchJson<T>(url, timeoutMs);
      remember(url, data);
      return data;
    } catch (e) {
      // Asked too fast (alquran.cloud takes 12 a second): again in a moment.
      if (!(e instanceof ApiError && e.status === 429) || tries === 4) throw e;
      await new Promise<void>(done => setTimeout(done, tries * 1100));
    }
  }
}

async function fetchJson<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } catch {
    clearTimeout(timer);
    throw new ApiError('network');
  }
  if (!res.ok) {
    clearTimeout(timer);
    throw new ApiError('http', res.status);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError('network');
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------- Quran ------------------------------- */

type AqAyah = {
  number: number;
  numberInSurah: number;
  text: string;
  sajda: boolean | object;
  surah?: { number: number; name: string; englishName: string };
};

export type Ayah = {
  n: number;
  arabic: string;
  translation: string;
  sajda: boolean;
};

const editions = (tr: QuranTr) =>
  tr === 'none' ? 'quran-uthmani' : `quran-uthmani,${tr}`;
const cleanTr = (s: string | undefined) =>
  (s ?? '').replace(/\uFEFF/g, '').trim();

/** A surah's verses, with the translation they were loaded in (`tr`). */
export type SurahText = { ayahs: Ayah[]; bismillah: string | null; tr: QuranTr };

/** What a surah is kept under on the phone. */
export const surahKey = (n: number, tr: QuranTr) => `q:${tr}:${n}`;

export const getSurah = (n: number, tr: QuranTr): Promise<SurahText> =>
  kept(surahKey(n, tr), () => fetchSurah(n, tr));

async function fetchSurah(n: number, tr: QuranTr): Promise<SurahText> {
  const json = await getJson<{ data: { ayahs: AqAyah[] }[] }>(
    `${QURAN}/surah/${n}/editions/${editions(tr)}`,
  );
  const [arabic, translation] = json.data ?? [];
  if (!arabic?.ayahs?.length) throw new ApiError('empty');
  const first = arabic.ayahs[0].text.replace(/\uFEFF/g, '').trim();
  const fromText = splitBismillah(first, n, 1).bismillah;
  return {
    tr,
    bismillah: showsBismillah(n) ? fromText ?? BISMILLAH : null,
    ayahs: arabic.ayahs.map((a, i) => ({
      n: a.numberInSurah,
      arabic: cleanAyahText(a.text, n, a.numberInSurah),
      translation: tr === 'none' ? '' : cleanTr(translation?.ayahs[i]?.text),
      sajda: Boolean(a.sajda),
    })),
  };
}

export type SingleAyah = {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  /** The translation it was loaded in. */
  tr: QuranTr;
};

export async function getAyah(ref: string, tr: QuranTr): Promise<SingleAyah> {
  // From its surah, if that is on the phone.
  const [surah, ayah] = ref.split(':').map(Number);
  const a = (await peek<SurahText>(surahKey(surah, tr)))?.ayahs[ayah - 1];
  if (a)
    return { surah, ayah, arabic: a.arabic, translation: a.translation, tr };
  return kept(`a:${tr}:${ref}`, () => fetchAyah(ref, tr));
}

async function fetchAyah(ref: string, tr: QuranTr): Promise<SingleAyah> {
  const json = await getJson<{ data: AqAyah[] }>(
    `${QURAN}/ayah/${ref}/editions/${editions(tr)}`,
  );
  const [arabic, translation] = json.data ?? [];
  if (!arabic?.surah) throw new ApiError('empty');
  return {
    surah: arabic.surah.number,
    ayah: arabic.numberInSurah,
    arabic: cleanAyahText(
      arabic.text,
      arabic.surah.number,
      arabic.numberInSurah,
    ),
    translation: tr === 'none' ? '' : cleanTr(translation?.text),
    tr,
  };
}

/* ------------------- Translations for the live recitation ------------------- */

/**
 * QuranEnc.com lets anyone re-publish its translations unchanged, naming the publisher, the
 * source and the version, which suits a public live stream better than Tanzil's
 * non-commercial translations. Its footnote marks ("[3]") are left out, as the stream shows no
 * footnotes.
 */
const QURANENC = 'https://quranenc.com/api/v1';

/** The translations that QuranEnc serves; Kanz-ul-Iman comes from Tanzil instead. */
type EncKey = Exclude<StreamTr, 'none' | 'urdu_kanzuliman'>;

const ENC_LANG: Record<EncKey, string> = {
  english_saheeh: 'en',
  urdu_junagarhi: 'ur',
  hindi_omari: 'hi',
};

export const stripFootnoteMarks = (s: string) =>
  s.replace(/\s*\[\d+\]/g, '').replace(/\s+/g, ' ').trim();

/** One surah of a QuranEnc translation, verse 1 first. */
export const getEncSurah = (key: EncKey, surah: number): Promise<string[]> =>
  kept(`s:${key}:${surah}`, () => fetchEncSurah(key, surah));

async function fetchEncSurah(key: EncKey, surah: number): Promise<string[]> {
  const json = await getJson<{ result: { aya: string; translation: string }[] }>(
    `${QURANENC}/translation/sura/${key}/${surah}`,
  );
  if (!json.result?.length) throw new ApiError('empty');
  const out: string[] = [];
  json.result.forEach(r => {
    out[Number(r.aya) - 1] = stripFootnoteMarks(r.translation ?? '');
  });
  return out;
}

export type EncInfo = { title: string; version: string };

/** Title and version of a QuranEnc translation, for the credit line. */
export const getEncInfo = (key: EncKey): Promise<EncInfo> =>
  kept(`i:${key}`, () => fetchEncInfo(key));

async function fetchEncInfo(key: EncKey): Promise<EncInfo> {
  const json = await getJson<{ translations: { key: string; title: string; version: string }[] }>(
    `${QURANENC}/translations/list/${ENC_LANG[key]}`,
  );
  const found = json.translations?.find(x => x.key === key);
  if (!found) throw new ApiError('empty');
  return { title: found.title, version: found.version };
}

/* ------------------- Translations on the live recitation screen ------------------- */

/** Who made a translation, where its text comes from, and its version if it has one. */
export type TrInfo = EncInfo & { source: string; url: string };

/**
 * Kanz-ul-Iman, the Urdu translation of Imam Ahmad Raza Khan, who died in 1921: it is out of
 * copyright. The text is the Tanzil Project's (ur.kanzuliman), served by AlQuran Cloud.
 */
export const KANZ_UL_IMAN: TrInfo = {
  title: 'Kanz-ul-Iman (Urdu), by Imam Ahmad Raza Khan (1856–1921), public domain',
  version: '',
  source: 'Tanzil.net',
  url: 'https://tanzil.net',
};

/**
 * The Quran translation a live may show. Kanz-ul-Iman is in the public domain; the app's other
 * translations (from Tanzil) are for non-commercial use only, so a live shows their verses in
 * Arabic only. The reader's own choice is kept and comes back when the live ends.
 */
export const liveQuranTr = (tr: QuranTr): QuranTr => (tr === 'ur.kanzuliman' ? tr : 'none');

/**
 * The published translation of a verse beside a dua or on a picture that is sent out, by the
 * app's language: the ones a live may show (Kanz-ul-Iman, and QuranEnc's, which ask for their
 * credit beside the text). The Arabic interface shows the Arabic alone.
 */
export const VERSE_TR: Record<Lang, Exclude<StreamTr, 'none'> | null> = {
  en: 'english_saheeh',
  hi: 'hindi_omari',
  ur: 'urdu_kanzuliman',
  ar: null,
};
/** Kanz-ul-Iman is in the public domain and asks for no credit; its name still shows. */
export const KANZ_UL_IMAN_SHORT = 'ترجمہ: کنز الایمان، امام احمد رضا خان';
/** The credit line to go with a translation of VERSE_TR. */
export const verseTrCredit = (tr: StreamTr, info: TrInfo): string | null =>
  tr === 'urdu_kanzuliman' ? KANZ_UL_IMAN_SHORT : onScreenTrCredit(tr, info);

/** Translations set right to left. */
export const quranTrRtl = (tr: QuranTr) =>
  tr === 'ur.kanzuliman' || tr === 'ur.jalandhry' || tr === 'ar.muyassar';
export const streamTrRtl = (tr: StreamTr) =>
  tr === 'urdu_kanzuliman' || tr === 'urdu_junagarhi';

/** One surah of a live-screen translation, verse 1 first. */
export async function getStreamSurah(
  tr: Exclude<StreamTr, 'none'>,
  surah: number,
): Promise<string[]> {
  if (tr !== 'urdu_kanzuliman') return getEncSurah(tr, surah);
  return kept(`s:${tr}:${surah}`, async () => {
    const json = await getJson<{ data: { ayahs: AqAyah[] } }>(
      `${QURAN}/surah/${surah}/ur.kanzuliman`,
    );
    if (!json.data?.ayahs?.length) throw new ApiError('empty');
    return json.data.ayahs.map(a => cleanTr(a.text));
  });
}

/** The credit line of a live-screen translation. */
export async function getStreamTrInfo(tr: Exclude<StreamTr, 'none'>): Promise<TrInfo> {
  if (tr === 'urdu_kanzuliman') return KANZ_UL_IMAN;
  const info = await getEncInfo(tr);
  return { ...info, source: 'QuranEnc.com', url: 'https://quranenc.com' };
}

/**
 * The credit a translation's terms ask to see beside its text on the live screen, or null.
 * QuranEnc lets its translations be shown unchanged with their publisher, source and version;
 * Kanz-ul-Iman is in the public domain. Every source is credited in the stream's description
 * (streamCredits), not on the screen.
 */
export const onScreenTrCredit = (tr: StreamTr, info: TrInfo | null): string | null =>
  tr === 'none' || tr === 'urdu_kanzuliman' || !info
    ? null
    : [info.title, info.source, info.version && `v${info.version}`].filter(Boolean).join(' · ');

/* ------------------------------- Hadith ------------------------------- */

type HdResp = {
  hadiths: {
    hadithnumber: number;
    text: string;
    grades?: { name: string; grade: string }[];
  }[];
};

export type Hadith = {
  number: number;
  arabic: string;
  text: string;
  grades: { name: string; grade: string }[];
};

export const getHadiths = (
  book: string,
  section: number,
  lang: HadithLang,
): Promise<Hadith[]> =>
  kept(`h:${lang}:${book}:${section}`, () => fetchHadiths(book, section, lang), {
    // Without its Arabic (that request failed), it is shown but fetched again next time.
    whole: list => list.some(h => h.arabic),
  });

async function fetchHadiths(
  book: string,
  section: number,
  lang: HadithLang,
): Promise<Hadith[]> {
  const arabicUrl = `${HADITH}/ara-${book}/sections/${section}.min.json`;
  if (lang === 'ara') {
    const ar = await getJson<HdResp>(arabicUrl);
    return ar.hadiths
      .filter(h => h.text?.trim())
      .map(h => ({
        number: h.hadithnumber,
        arabic: h.text.trim(),
        text: '',
        grades: h.grades ?? [],
      }));
  }
  const [tr, ar] = await Promise.allSettled([
    getJson<HdResp>(`${HADITH}/${lang}-${book}/sections/${section}.min.json`),
    getJson<HdResp>(arabicUrl),
  ]);
  if (tr.status === 'rejected') throw tr.reason;
  const arabicByNumber = new Map<number, string>();
  if (ar.status === 'fulfilled') {
    ar.value.hadiths.forEach(h => arabicByNumber.set(h.hadithnumber, h.text));
  }
  return tr.value.hadiths
    .map(h => ({
      number: h.hadithnumber,
      arabic: (arabicByNumber.get(h.hadithnumber) ?? '').trim(),
      text: (h.text ?? '').trim(),
      grades: h.grades ?? [],
    }))
    .filter(h => h.text || h.arabic);
}
