import { ApiError, getJson } from './api';
import { kept } from './offline';
import type { DuaCatId } from './duas';
import type { Lang } from './types';

/**
 * Hadiths by subject from HadeethEnc.com, with their grade, an explanation and what they teach,
 * in all the app's languages: the only free source of hadiths in Hindi. Its terms allow showing
 * and keeping them in an app, unchanged and naming HadeethEnc.com.
 */
const BASE = 'https://hadeethenc.com/api/v1/hadeeths';
export const ENC_SOURCE = 'HadeethEnc.com';

export type EncTopic = {
  /** HadeethEnc's number for the subject. */
  id: string;
  /** A picture of the app: one of the kinds of dua, or of the story library. */
  art: { dua: DuaCatId } | { waqia: string };
  title: Record<Lang, string>;
};

const topic = (
  id: string,
  art: EncTopic['art'],
  hi: string,
  en: string,
  ur: string,
  ar: string,
): EncTopic => ({ id, art, title: { hi, en, ur, ar } });

/** The subjects shown, the most looked for first. */
export const ENC_TOPICS: EncTopic[] = [
  topic('134', { dua: 'salah' }, 'नमाज़', 'Prayer', 'نماز', 'الصلاة'),
  topic(
    '282',
    { waqia: 'dates' },
    'अच्छे अख़्लाक़',
    'Good character',
    'اچھے اخلاق',
    'الأخلاق الحميدة',
  ),
  topic(
    '268',
    { dua: 'dhikr' },
    'दुआ और ज़िक्र',
    'Dua and dhikr',
    'دعا اور ذکر',
    'الدعاء والذكر',
  ),
  topic(
    '273',
    { waqia: 'house-night' },
    'माँ-बाप',
    'Parents',
    'ماں باپ',
    'بر الوالدين',
  ),
  topic(
    '269',
    { dua: 'forgive' },
    'नसीहत और तौबा',
    'Advice and repentance',
    'نصیحت اور توبہ',
    'الرقائق والتوبة',
  ),
  topic('265', { waqia: 'stars' }, 'फ़ज़ीलतें', 'Virtues', 'فضائل', 'الفضائل'),
  topic(
    '3',
    { waqia: 'kaaba' },
    'ईमान और अक़ीदा',
    'Faith',
    'ایمان اور عقیدہ',
    'العقيدة',
  ),
  topic(
    '12',
    { dua: 'quran' },
    'क़ुरआन की फ़ज़ीलत',
    'Virtues of the Quran',
    'قرآن کی فضیلت',
    'فضائل القرآن',
  ),
  topic(
    '133',
    { dua: 'wudu' },
    'वुज़ू और पाकी',
    'Wudu and purity',
    'وضو اور پاکی',
    'الطهارة',
  ),
  topic('137', { waqia: 'minaret' }, 'रोज़ा', 'Fasting', 'روزہ', 'الصيام'),
  topic(
    '136',
    { waqia: 'coins' },
    'ज़कात और सदक़ा',
    'Zakat and charity',
    'زکوٰۃ اور صدقہ',
    'الزكاة والصدقة',
  ),
  topic(
    '138',
    { waqia: 'arafat' },
    'हज और उमरा',
    'Hajj and Umrah',
    'حج اور عمرہ',
    'الحج والعمرة',
  ),
  topic(
    '267',
    { dua: 'home' },
    'रोज़मर्रा के आदाब',
    'Daily manners',
    'روزمرہ کے آداب',
    'الآداب',
  ),
  topic(
    '124',
    { dua: 'family' },
    'निकाह और घर',
    'Marriage and family',
    'نکاح اور گھر',
    'الأسرة',
  ),
  topic(
    '122',
    { waqia: 'scales' },
    'लेन-देन',
    'Business and dealings',
    'لین دین',
    'المعاملات',
  ),
  topic(
    '324',
    { waqia: 'jannah' },
    'जन्नत और जहन्नम',
    'Paradise and Hell',
    'جنت اور جہنم',
    'الجنة والنار',
  ),
  topic(
    '84',
    { waqia: 'sun-desert' },
    'क़यामत की निशानियाँ',
    'Signs of the Hour',
    'قیامت کی نشانیاں',
    'أشراط الساعة',
  ),
  topic(
    '367',
    { waqia: 'masjid-night' },
    'सीरत-ए-नबवी',
    'Life of the Prophet',
    'سیرتِ نبوی',
    'السيرة النبوية',
  ),
  topic(
    '276',
    { waqia: 'badr' },
    'सहाबा की फ़ज़ीलत',
    'The Companions',
    'صحابہ کی فضیلت',
    'فضائل الصحابة',
  ),
  topic('135', { dua: 'death' }, 'जनाज़ा', 'Funerals', 'جنازہ', 'الجنائز'),
];

export const encTopic = (id: string) =>
  ENC_TOPICS.find(x => x.id === id) ?? ENC_TOPICS[0];

/**
 * Left out: a hadith HadeethEnc itself calls weak, one of whose two reports is weak, and two it
 * gives no ruling of its own for. All its others (2,314 looked at) are sahih or hasan.
 */
const LEFT_OUT = new Set(['65065', '10877', '58153', '58170']);

export type EncItem = { id: string; title: string };

export type EncHadith = {
  id: string;
  /** The hadith in Arabic, and in the app's language ('' when that is Arabic). */
  arabic: string;
  text: string;
  /** Who reported it, and its grade, in the app's language. */
  source: string;
  grade: string;
  /** What it means, and what it teaches; many have neither in every language. */
  meaning: string;
  lessons: string[];
};

/** Its few HTML marks as plain text; the words stay as they are. */
export const plainText = (s: string | null | undefined) =>
  (s ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&(?:apos|#0?39);/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\r/g, '')
    .trim();

/** The hadiths of a subject, by what each says. */
export const getEncTopic = (id: string, lang: Lang): Promise<EncItem[]> =>
  kept(
    `e:${lang}:t:${id}`,
    async () => {
      const json = await getJson<{ data: { id: string; title: string }[] }>(
        `${BASE}/list/?language=${lang}&category_id=${id}&page=1&per_page=2000`,
        40000,
      );
      const list = (json.data ?? [])
        .filter(h => !LEFT_OUT.has(String(h.id)) && h.title)
        .map(h => ({ id: String(h.id), title: plainText(h.title) }));
      if (!list.length) throw new ApiError('empty');
      return list;
    },
    { days: 30 },
  );

type EncResp = {
  hadeeth: string;
  hadeeth_ar?: string;
  attribution?: string | null;
  grade?: string | null;
  explanation?: string | null;
  hints?: string[] | null;
};

/** One hadith in full. */
export const getEncHadith = (id: string, lang: Lang): Promise<EncHadith> =>
  kept(
    `e:${lang}:h:${id}`,
    async () => {
      const h = await getJson<EncResp>(
        `${BASE}/one/?language=${lang}&id=${id}`,
      );
      if (!h.hadeeth) throw new ApiError('empty');
      return {
        id,
        arabic: plainText(lang === 'ar' ? h.hadeeth : h.hadeeth_ar),
        text: lang === 'ar' ? '' : plainText(h.hadeeth),
        source: plainText(h.attribution),
        grade: plainText(h.grade),
        meaning: plainText(h.explanation),
        lessons: (h.hints ?? []).map(plainText).filter(Boolean),
      };
    },
    { days: 30 },
  );
