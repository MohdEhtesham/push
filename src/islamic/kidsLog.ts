import type { Lang } from './types';
import { dateKey } from './format';

/** What a child ticks: the good deeds of each day, and what has been learnt by heart. */
export type KidsDays = Record<string, string[]>;

/** Days are named DD-MM-YYYY (dateKey); turned round, they sort by age. */
const byAge = (a: string, b: string) => {
  const turned = (k: string) => k.split('-').reverse().join('');
  return turned(a) < turned(b) ? -1 : 1;
};

export type Deed = { id: string; icon: string; title: Record<Lang, string> };

export const DEEDS: Deed[] = [
  {
    id: 'fajr',
    icon: '🌅',
    title: {
      en: 'Fajr',
      hi: 'फ़ज्र की नमाज़',
      ur: 'فجر کی نماز',
      ar: 'صلاة الفجر',
    },
  },
  {
    id: 'zuhr',
    icon: '☀️',
    title: {
      en: 'Dhuhr',
      hi: 'ज़ुहर की नमाज़',
      ur: 'ظہر کی نماز',
      ar: 'صلاة الظهر',
    },
  },
  {
    id: 'asr',
    icon: '🌤️',
    title: {
      en: 'Asr',
      hi: 'अस्र की नमाज़',
      ur: 'عصر کی نماز',
      ar: 'صلاة العصر',
    },
  },
  {
    id: 'maghrib',
    icon: '🌇',
    title: {
      en: 'Maghrib',
      hi: 'मग़रिब की नमाज़',
      ur: 'مغرب کی نماز',
      ar: 'صلاة المغرب',
    },
  },
  {
    id: 'isha',
    icon: '🌙',
    title: {
      en: 'Isha',
      hi: 'इशा की नमाज़',
      ur: 'عشاء کی نماز',
      ar: 'صلاة العشاء',
    },
  },
  {
    id: 'quran',
    icon: '📖',
    title: {
      en: 'Read the Quran',
      hi: 'क़ुरआन या क़ायदा पढ़ा',
      ur: 'قرآن یا قاعدہ پڑھا',
      ar: 'قرأت القرآن',
    },
  },
  {
    id: 'dua',
    icon: '🤲',
    title: {
      en: 'Said my duas',
      hi: 'दुआएँ और दुरूद पढ़ा',
      ur: 'دعائیں اور درود پڑھا',
      ar: 'قرأت الأدعية',
    },
  },
  {
    id: 'madad',
    icon: '🤝',
    title: {
      en: 'Helped at home',
      hi: 'अम्मी-अब्बू की मदद की',
      ur: 'امی ابو کی مدد کی',
      ar: 'ساعدت والديّ',
    },
  },
  {
    id: 'sach',
    icon: '💚',
    title: {
      en: 'Told the truth, spoke kindly',
      hi: 'सच बोला, मीठा बोला',
      ur: 'سچ بولا، میٹھا بولا',
      ar: 'قلت الصدق وأحسنت الكلام',
    },
  },
  {
    id: 'safai',
    icon: '🪥',
    title: {
      en: 'Brushed and kept clean',
      hi: 'दाँत साफ़ किए, सफ़ाई रखी',
      ur: 'دانت صاف کیے، صفائی رکھی',
      ar: 'نظّفت أسناني',
    },
  },
];

const KEEP_DAYS = 400;

/** The days with a deed ticked, or unticked, on `key`; very old days are dropped. */
export function toggleDeed(days: KidsDays, key: string, id: string): KidsDays {
  const was = days[key] ?? [];
  const now = was.includes(id) ? was.filter(x => x !== id) : [...was, id];
  const next = { ...days, [key]: now };
  if (!now.length) delete next[key];
  const keys = Object.keys(next).sort(byAge);
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS)))
    delete next[k];
  return next;
}

const known = new Set(DEEDS.map(d => d.id));
export const starsOn = (days: KidsDays, key: string) =>
  (days[key] ?? []).filter(x => known.has(x)).length;
export const totalStars = (days: KidsDays) =>
  Object.keys(days).reduce((n, k) => n + starsOn(days, k), 0);

/** The week that ends on `today`, oldest first. */
export function weekOf(today: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    d.setDate(d.getDate() - 6 + i);
    return d;
  });
}

/** Days in a row with at least one star, up to today (today may still be empty). */
export function streak(days: KidsDays, today: Date): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!starsOn(days, dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (starsOn(days, dateKey(d))) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Ranks by the stars gathered in all. */
export const RANKS: {
  from: number;
  icon: string;
  title: Record<Lang, string>;
}[] = [
  {
    from: 0,
    icon: '🌱',
    title: {
      en: 'Beginner',
      hi: 'नन्हा तालिब-ए-इल्म',
      ur: 'ننھا طالب علم',
      ar: 'طالب صغير',
    },
  },
  {
    from: 25,
    icon: '⭐',
    title: {
      en: 'Little star',
      hi: 'चमकता सितारा',
      ur: 'چمکتا ستارہ',
      ar: 'نجم لامع',
    },
  },
  {
    from: 100,
    icon: '🌙',
    title: {
      en: 'Bright moon',
      hi: 'रोशन चाँद',
      ur: 'روشن چاند',
      ar: 'قمر منير',
    },
  },
  {
    from: 300,
    icon: '🏮',
    title: {
      en: 'Lantern of the home',
      hi: 'घर का चिराग़',
      ur: 'گھر کا چراغ',
      ar: 'سراج البيت',
    },
  },
  {
    from: 700,
    icon: '👑',
    title: {
      en: "Parents' pride",
      hi: 'माँ-बाप का फ़ख़्र',
      ur: 'ماں باپ کا فخر',
      ar: 'فخر الوالدين',
    },
  },
];
export const rankOf = (stars: number) =>
  [...RANKS].reverse().find(r => stars >= r.from) ?? RANKS[0];
export const nextRank = (stars: number) =>
  RANKS.find(r => r.from > stars) ?? null;

// ---- Learnt by heart ----

/** Names a lesson's card, or a surah, in the list of what has been learnt. */
export const cardKey = (lesson: string, title: string) => `${lesson}/${title}`;
export const surahKey = (n: number) => `surah/${n}`;

export const toggleLearnt = (list: string[], key: string): string[] =>
  list.includes(key) ? list.filter(x => x !== key) : [...list, key];
