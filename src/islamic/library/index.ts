import type { Lang } from '../types';
import { ADAM } from './adam';
import { ANBIYA } from './anbiya';
import { BACHCHE } from './bachche';
import { HADITH_WAQIAT } from './hadith';
import { IBRAT } from './ibrat';
import { KHAWATEEN } from './khawateen';
import { SAHABA } from './sahaba';
import { SEERAT } from './seerat';
import { SHAAN } from './shaan';
import type { Waqia } from './types';

export type { Waqia } from './types';
export type { WaqiaRef } from './refs';

export type LibraryBookId =
  | 'anbiya'
  | 'adam'
  | 'seerat'
  | 'shaan'
  | 'sahaba'
  | 'khawateen'
  | 'hadith'
  | 'ibrat'
  | 'bachche';

export type LibraryBook = {
  id: LibraryBookId;
  title: Record<Lang, string>;
  /** What it holds, in a line. */
  sub: Record<Lang, string>;
  /** Its cover's picture. */
  art: string;
  waqiat: Waqia[];
};

/**
 * The library: books of stories in Hindi, to be read out (on a live too). Each story is told
 * from the Quran and the hadith books, and names them; see library/types.ts.
 */
export const LIBRARY: LibraryBook[] = [
  {
    id: 'anbiya',
    title: {
      en: 'Stories of the Prophets',
      hi: 'अंबिया के वाक़िआत',
      ur: 'انبیا کے واقعات',
      ar: 'قصص الأنبياء',
    },
    sub: {
      en: 'From Adam to Isa (peace be upon them)',
      hi: 'हज़रत आदम से हज़रत ईसा तक',
      ur: 'حضرت آدم سے حضرت عیسیٰ تک',
      ar: 'من آدم إلى عيسى عليهما السلام',
    },
    art: 'nuh',
    waqiat: ANBIYA,
  },
  {
    id: 'adam',
    title: {
      en: 'Adam, from beginning to end',
      hi: 'हज़रत आदम: शुरू से आख़िर तक',
      ur: 'حضرت آدم: شروع سے آخر تک',
      ar: 'قصة آدم عليه السلام كاملة',
    },
    sub: {
      en: 'Clay, the first greeting, Paradise, repentance',
      hi: 'मिट्टी, पहला सलाम, जन्नत और तौबा',
      ur: 'مٹی، پہلا سلام، جنت اور توبہ',
      ar: 'الخلق والسلام والجنة والتوبة',
    },
    art: 'adam',
    waqiat: ADAM,
  },
  {
    id: 'seerat',
    title: {
      en: 'The life of the Prophet ﷺ',
      hi: 'सीरत-ए-रसूल ﷺ',
      ur: 'سیرتِ رسول ﷺ',
      ar: 'السيرة النبوية ﷺ',
    },
    sub: {
      en: 'From his birth to his passing',
      hi: 'विलादत से विसाल तक',
      ur: 'ولادت سے وصال تک',
      ar: 'من المولد إلى الوفاة',
    },
    art: 'kaaba',
    waqiat: SEERAT,
  },
  {
    id: 'shaan',
    title: {
      en: 'His miracles and character ﷺ',
      hi: 'नबी ﷺ के मोजिज़ात और अख़्लाक़',
      ur: 'نبی ﷺ کے معجزات اور اخلاق',
      ar: 'معجزات النبي ﷺ وأخلاقه',
    },
    sub: {
      en: 'From Bukhari and Muslim',
      hi: 'बुख़ारी और मुस्लिम से: रहमत, बरकत और मुस्कुराहट',
      ur: 'بخاری اور مسلم سے: رحمت، برکت اور مسکراہٹ',
      ar: 'من البخاري ومسلم',
    },
    art: 'mimbar',
    waqiat: SHAAN,
  },
  {
    id: 'sahaba',
    title: {
      en: 'Stories of the Companions',
      hi: 'सहाबा-ए-किराम के वाक़िआत',
      ur: 'صحابۂ کرام کے واقعات',
      ar: 'قصص الصحابة',
    },
    sub: {
      en: 'Faith, sacrifice and truthfulness',
      hi: 'ईमान, क़ुर्बानी और सच्चाई',
      ur: 'ایمان، قربانی اور سچائی',
      ar: 'الإيمان والتضحية والصدق',
    },
    art: 'minaret',
    waqiat: SAHABA,
  },
  {
    id: 'khawateen',
    title: {
      en: 'Righteous women',
      hi: 'नेक ख़वातीन के वाक़िआत',
      ur: 'نیک خواتین کے واقعات',
      ar: 'قصص الصالحات',
    },
    sub: {
      en: 'Hajar, Maryam, Khadija, Fatima, Aisha…',
      hi: 'हाजरा, मरयम, ख़दीजा, फ़ातिमा, आइशा…',
      ur: 'ہاجرہ، مریم، خدیجہ، فاطمہ، عائشہ…',
      ar: 'هاجر، مريم، خديجة، فاطمة، عائشة…',
    },
    art: 'zamzam',
    waqiat: KHAWATEEN,
  },
  {
    id: 'hadith',
    title: {
      en: 'Stories the Prophet ﷺ told',
      hi: 'हदीस के सबक़-आमोज़ वाक़िआत',
      ur: 'حدیث کے سبق آموز واقعات',
      ar: 'قصص من الحديث النبوي',
    },
    sub: {
      en: 'From Bukhari and Muslim',
      hi: 'बुख़ारी और मुस्लिम से',
      ur: 'بخاری اور مسلم سے',
      ar: 'من البخاري ومسلم',
    },
    art: 'cave-rock',
    waqiat: HADITH_WAQIAT,
  },
  {
    id: 'ibrat',
    title: {
      en: 'Lessons from the Quran',
      hi: 'क़ुरआन के इबरत-नाक वाक़िआत',
      ur: 'قرآن کے عبرت ناک واقعات',
      ar: 'عبر من قصص القرآن',
    },
    sub: {
      en: 'Past peoples and what befell them',
      hi: 'पिछली क़ौमें और उनका अंजाम',
      ur: 'پچھلی قومیں اور ان کا انجام',
      ar: 'الأمم السابقة ومصيرها',
    },
    art: 'kahf',
    waqiat: IBRAT,
  },
  {
    id: 'bachche',
    title: {
      en: 'Stories for children',
      hi: 'बच्चों की कहानियाँ',
      ur: 'بچوں کی کہانیاں',
      ar: 'قصص للأطفال',
    },
    sub: {
      en: 'Short, in easy words',
      hi: 'छोटी-छोटी, आसान लफ़्ज़ों में',
      ur: 'چھوٹی چھوٹی، آسان لفظوں میں',
      ar: 'قصيرة وبكلمات سهلة',
    },
    art: 'nuh',
    waqiat: BACHCHE,
  },
];

/**
 * The stories whose title has every word typed; the vowel signs and nukta people leave out or
 * type differently (हज़रत, हजरत) do not count.
 */
const plain = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u093C\u0901\u0902\u094D\u200C\u200D]/g, '');
export function findWaqiat(
  query: string,
): { book: LibraryBook; waqia: Waqia }[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return LIBRARY.flatMap(book =>
    book.waqiat
      .filter(w => {
        const title = plain(w.title);
        return words.every(x => title.includes(x));
      })
      .map(waqia => ({ book, waqia })),
  );
}

export const bookById = (id: string) =>
  LIBRARY.find(b => b.id === id) ?? LIBRARY[0];

/** A story and its book; null when there is none by that id. */
export function waqiaById(
  bookId: string,
  id: string,
): { book: LibraryBook; waqia: Waqia; index: number } | null {
  const book = LIBRARY.find(b => b.id === bookId);
  const index = book ? book.waqiat.findIndex(w => w.id === id) : -1;
  return book && index >= 0 ? { book, waqia: book.waqiat[index], index } : null;
}

/** How many stories the library holds. */
export const libraryCount = () =>
  LIBRARY.reduce((n, b) => n + b.waqiat.length, 0);
