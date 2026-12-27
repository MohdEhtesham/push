import { KIDS_SURAHS, Letter, LETTERS, surahVerses } from './kids';
import { WORDS } from './kidsWords';
import { normalizeArabic } from './quranText';

/** The children's games: what each asks, made anew every round. Their screen draws them. */
export type GameId = 'find' | 'pairs' | 'order' | 'missing';
export const GAMES: GameId[] = ['find', 'pairs', 'order', 'missing'];

type Random = () => number;
export function shuffled<T>(
  list: readonly T[],
  random: Random = Math.random,
): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const some = <T>(list: readonly T[], n: number, random: Random) =>
  shuffled(list, random).slice(0, n);

// ---- Find the letter ----

/** Letters that differ only by their dots, or a little in shape: the best ones to choose among. */
const LOOKALIKE = [
  'بتثني',
  'جحخ',
  'دذرز',
  'سشصض',
  'طظ',
  'عغ',
  'فقو',
  'كلا',
  'مه',
];

export type FindAsk = { letter: Letter; options: Letter[] };

/** Ten letters to find, each among six tiles. */
export function newFind(random: Random = Math.random): FindAsk[] {
  return some(LETTERS, 10, random).map(letter => {
    const near = LOOKALIKE.find(g => g.includes(letter.ch)) ?? '';
    const others = LETTERS.filter(l => l.ch !== letter.ch);
    const picks = [
      ...shuffled(
        others.filter(l => near.includes(l.ch)),
        random,
      ).slice(0, 3),
      ...shuffled(
        others.filter(l => !near.includes(l.ch)),
        random,
      ),
    ].slice(0, 5);
    return { letter, options: shuffled([letter, ...picks], random) };
  });
}

// ---- Matching pairs ----

export type PairSet = 'letters' | 'words' | 'anbiya' | 'bolo';
export const PAIR_SETS: PairSet[] = ['letters', 'words', 'anbiya', 'bolo'];

/** Prophets, each with what the Quran tells of him; and what is said when. */
export const ANBIYA_PAIRS: [string, string][] = [
  ['हज़रत आदम', 'सबसे पहले इंसान'],
  ['हज़रत नूह', 'बड़ी कश्ती'],
  ['हज़रत इब्राहीम', 'आग ठंडी हो गई'],
  ['हज़रत यूसुफ़', 'कुआँ और बादशाह का ख़्वाब'],
  ['हज़रत मूसा', 'समुंदर में रास्ता'],
  ['हज़रत दाऊद', 'ज़बूर'],
  ['हज़रत सुलैमान', 'परिंदों की बोली'],
  ['हज़रत यूनुस', 'मछली का पेट'],
  ['हज़रत सालेह', 'ऊँटनी'],
  ['हज़रत अय्यूब', 'बीमारी में सब्र'],
  ['हज़रत ईसा', 'इंजील'],
  ['हज़रत मुहम्मद ﷺ', 'क़ुरआन मजीद'],
];
export const BOLO_PAIRS: [string, string][] = [
  ['खाना शुरू करो', 'बिस्मिल्लाह'],
  ['छींक आए', 'अल्हम्दुलिल्लाह'],
  ['कल का इरादा', 'इन्शाअल्लाह'],
  ['अच्छी चीज़ देखो', 'माशाअल्लाह'],
  ['किसी से मिलो', 'अस्सलामु अलैकुम'],
  ['ग़लती हो जाए', 'अस्तग़फ़िरुल्लाह'],
  ['कोई मदद करे', 'जज़ाकल्लाहु ख़ैरा'],
  ['दुख की ख़बर', 'इन्ना लिल्लाह'],
  ['ऊपर चढ़ो', 'अल्लाहु अकबर'],
];

/** One of a pair's two cards. `ar`: drawn as Arabic. */
export type PairCard = { pair: number; text: string; ar: boolean };

/** Six pairs, their twelve cards shuffled. */
export function newPairs(
  set: PairSet,
  random: Random = Math.random,
): PairCard[] {
  const rows: [string, string][] =
    set === 'letters'
      ? some(LETTERS, 6, random).map(l => [l.ch, l.name.hi])
      : set === 'words'
      ? some(WORDS, WORDS.length, random)
          // Meanings must differ, or two cards would both be right.
          .filter((x, i, all) => all.findIndex(y => y.hi === x.hi) === i)
          .slice(0, 6)
          .map(x => [x.ar, x.hi])
      : some(set === 'anbiya' ? ANBIYA_PAIRS : BOLO_PAIRS, 6, random);
  const ar = set === 'letters' || set === 'words';
  return shuffled(
    rows.flatMap(([a, b], pair) => [
      { pair, text: a, ar },
      { pair, text: b, ar: false },
    ]),
    random,
  );
}

// ---- Put in order ----

export type OrderSet = {
  id: string;
  title: string;
  /** In the right order. */
  items: string[];
  /** The items are verses, drawn as Quran. */
  surah?: number;
};

const verses = (id: string, title: string, surah: number): OrderSet => ({
  id,
  title,
  surah,
  items: surahVerses(surah),
});

export const ORDERS: OrderSet[] = [
  {
    id: 'namazein',
    title: 'दिन की पाँच नमाज़ें',
    items: ['फ़ज्र', 'ज़ुहर', 'अस्र', 'मग़रिब', 'इशा'],
  },
  {
    id: 'wuzu',
    title: 'वुज़ू का तरीक़ा',
    items: [
      'बिस्मिल्लाह पढ़ना',
      'दोनों हाथ धोना',
      'कुल्ली करना',
      'नाक साफ़ करना',
      'चेहरा धोना',
      'कोहनियों तक बाज़ू धोना',
      'सर का मसह करना',
      'पाँव धोना',
    ],
  },
  {
    id: 'rakat',
    title: 'एक रकअत',
    items: [
      'तकबीर कहना',
      'सना पढ़ना',
      'सूरह फ़ातिहा',
      'दूसरी सूरह',
      'रुकू',
      'सीधे खड़े होना',
      'पहला सज्दा',
      'बैठना',
      'दूसरा सज्दा',
    ],
  },
  verses('ikhlas', 'सूरह इख़्लास की आयतें', 112),
  {
    id: 'anbiya',
    title: 'पहले कौन से नबी आए?',
    items: [
      'हज़रत आदम',
      'हज़रत नूह',
      'हज़रत इब्राहीम',
      'हज़रत यूसुफ़',
      'हज़रत मूसा',
      'हज़रत दाऊद',
      'हज़रत ईसा',
      'हज़रत मुहम्मद ﷺ',
    ],
  },
  {
    id: 'khulafa',
    title: 'चार ख़लीफ़ा',
    items: ['हज़रत अबू बक्र', 'हज़रत उमर', 'हज़रत उस्मान', 'हज़रत अली'],
  },
  verses('kausar', 'सूरह कौसर की आयतें', 108),
  {
    id: 'seerat',
    title: 'प्यारे नबी ﷺ की ज़िंदगी',
    items: [
      'मक्का में पैदाइश',
      'ग़ार-ए-हिरा में पहली वह्य',
      'मेराज की रात',
      'मदीना हिजरत',
      'मक्का की फ़तह',
      'आख़िरी हज',
    ],
  },
  {
    id: 'mahine1',
    title: 'इस्लामी महीने: पहले छह',
    items: [
      'मुहर्रम',
      'सफ़र',
      'रबीउल अव्वल',
      'रबीउस्सानी',
      'जुमादल ऊला',
      'जुमादस्सानिया',
    ],
  },
  {
    id: 'mahine2',
    title: 'इस्लामी महीने: बाद के छह',
    items: ['रजब', 'शाबान', 'रमज़ान', 'शव्वाल', 'ज़ुलक़ादा', 'ज़ुलहिज्जा'],
  },
  verses('nas', 'सूरह नास की आयतें', 114),
  {
    id: 'azan',
    title: 'अज़ान के बोल',
    items: [
      'अल्लाहु अकबर (चार बार)',
      'अशहदु अल्ला इलाहा इल्लल्लाह',
      'अशहदु अन्ना मुहम्मदर रसूलुल्लाह',
      'हय्या अलस्सलाह',
      'हय्या अलल फ़लाह',
      'अल्लाहु अकबर (दो बार)',
      'ला इलाहा इल्लल्लाह',
    ],
  },
  verses('falaq', 'सूरह फ़लक़ की आयतें', 113),
];

/** The numbers 0…n-1 shuffled, never already in order. */
export function mixed(n: number, random: Random = Math.random): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  let a = shuffled(order, random);
  while (n > 1 && a.every((x, i) => x === i)) a = shuffled(order, random);
  return a;
}

// ---- The missing word ----

export type MissingAsk = {
  surah: number;
  ayah: number;
  words: string[];
  /** Which word is left out. */
  gap: number;
  options: string[];
};

/** Marks of pause standing alone are not words. */
const isWord = (s: string) => normalizeArabic(s).trim().length > 1;

/** Eight verses of the short surahs, each without one of its words, and four to choose from. */
export function newMissing(random: Random = Math.random): MissingAsk[] {
  // The first dozen: the ones learnt first.
  const all = KIDS_SURAHS.slice(0, 12).flatMap(surah => {
    const list = surahVerses(surah).map(v => v.split(/\s+/));
    const pool = [...new Set(list.flat().filter(isWord))];
    return list.flatMap((words, i) =>
      words.length >= 3 && words.length <= 9
        ? [{ surah, ayah: i + 1, words, pool }]
        : [],
    );
  });
  return some(all, 8, random).map(({ surah, ayah, words, pool }) => {
    const [gap] = shuffled(
      words.map((_, i) => i).filter(i => i > 0 && isWord(words[i])),
      random,
    );
    const right = words[gap];
    const plain = normalizeArabic(right);
    // Not a word that would read the same without its vowels, nor one of the verse itself.
    const wrong = shuffled(pool, random)
      .filter((x, i, a) => {
        const p = normalizeArabic(x);
        return (
          p !== plain &&
          !words.includes(x) &&
          a.findIndex(y => normalizeArabic(y) === p) === i
        );
      })
      .slice(0, 3);
    return {
      surah,
      ayah,
      words,
      gap,
      options: shuffled([right, ...wrong], random),
    };
  });
}
