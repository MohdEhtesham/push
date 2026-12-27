/**
 * Stories from the Quran: each one is the Quran's own verses where the story is told, shown
 * unchanged, with nothing written around them. A story is a list of passages (a surah and a
 * range of its verses); every range was checked against the text, from the verse that opens the
 * story to the one that closes it.
 *
 * Titles name the story the way it is known (a few names come from the hadith and tafsir, not
 * the verses: Habil and Qabil, Khizr, Ashab-e-Kahf); honorifics as the app's users say them.
 */
import type { Lang } from './types';

export type Passage = { surah: number; from: number; to: number };

export type QissaGroup = 'anbiya' | 'ibrat' | 'nabi';

export type Qissa = {
  id: string;
  group: QissaGroup;
  title: Record<Lang, string>;
  passages: Passage[];
};

const p = (surah: number, from: number, to = from): Passage => ({ surah, from, to });

export const QISSA_GROUPS: { id: QissaGroup; title: Record<Lang, string> }[] = [
  {
    id: 'anbiya',
    title: {
      en: 'The Prophets',
      hi: 'अंबिया अलैहिमुस्सलाम',
      ur: 'انبیا علیہم السلام',
      ar: 'الأنبياء عليهم السلام',
    },
  },
  {
    id: 'ibrat',
    title: {
      en: 'Past nations and lessons',
      hi: 'पिछली क़ौमें और नसीहतें',
      ur: 'پچھلی قومیں اور نصیحتیں',
      ar: 'الأمم السابقة والعبر',
    },
  },
  {
    id: 'nabi',
    title: {
      en: 'The Prophet ﷺ',
      hi: 'नबी-ए-करीम ﷺ',
      ur: 'نبیِ کریم ﷺ',
      ar: 'النبي ﷺ',
    },
  },
];

export const QISAS: Qissa[] = [
  {
    id: 'adam',
    group: 'anbiya',
    title: {
      en: 'Prophet Adam (AS)',
      hi: 'हज़रत आदम अलैहिस्सलाम',
      ur: 'حضرت آدم علیہ السلام',
      ar: 'آدم عليه السلام',
    },
    passages: [p(2, 30, 38), p(7, 11, 25)],
  },
  {
    id: 'habil',
    group: 'anbiya',
    title: {
      en: 'The two sons of Adam (Habil and Qabil)',
      hi: 'हज़रत आदम के दो बेटे (हाबील और क़ाबील)',
      ur: 'حضرت آدم کے دو بیٹے (ہابیل و قابیل)',
      ar: 'ابنا آدم',
    },
    passages: [p(5, 27, 31)],
  },
  {
    id: 'nuh',
    group: 'anbiya',
    title: {
      en: 'Prophet Nuh (AS) and the flood',
      hi: 'हज़रत नूह अलैहिस्सलाम और तूफ़ान',
      ur: 'حضرت نوح علیہ السلام اور طوفان',
      ar: 'نوح عليه السلام والطوفان',
    },
    passages: [p(11, 25, 49), p(71, 1, 28)],
  },
  {
    id: 'hud',
    group: 'anbiya',
    title: {
      en: 'Prophet Hud (AS) and the people of Aad',
      hi: 'हज़रत हूद अलैहिस्सलाम और क़ौम-ए-आद',
      ur: 'حضرت ہود علیہ السلام اور قومِ عاد',
      ar: 'هود عليه السلام وقوم عاد',
    },
    passages: [p(11, 50, 60), p(46, 21, 26)],
  },
  {
    id: 'saleh',
    group: 'anbiya',
    title: {
      en: 'Prophet Salih (AS) and the people of Thamud',
      hi: 'हज़रत सालेह अलैहिस्सलाम और क़ौम-ए-समूद',
      ur: 'حضرت صالح علیہ السلام اور قومِ ثمود',
      ar: 'صالح عليه السلام وقوم ثمود',
    },
    passages: [p(11, 61, 68), p(91, 11, 15)],
  },
  {
    id: 'ibrahim',
    group: 'anbiya',
    title: {
      en: 'Prophet Ibrahim (AS)',
      hi: 'हज़रत इब्राहीम अलैहिस्सलाम',
      ur: 'حضرت ابراہیم علیہ السلام',
      ar: 'إبراهيم عليه السلام',
    },
    passages: [p(6, 74, 83), p(21, 51, 70), p(2, 258), p(2, 260)],
  },
  {
    id: 'qurbani',
    group: 'anbiya',
    title: {
      en: 'The sacrifice of Prophet Ibrahim (AS)',
      hi: 'हज़रत इब्राहीम अलैहिस्सलाम की क़ुर्बानी',
      ur: 'حضرت ابراہیم علیہ السلام کی قربانی',
      ar: 'إبراهيم عليه السلام والذبح العظيم',
    },
    passages: [p(37, 99, 111)],
  },
  {
    id: 'lut',
    group: 'anbiya',
    title: {
      en: "Ibrahim's guests and the people of Lut (AS)",
      hi: 'हज़रत इब्राहीम के मेहमान और क़ौम-ए-लूत',
      ur: 'حضرت ابراہیم کے مہمان اور قومِ لوط',
      ar: 'ضيف إبراهيم وقوم لوط',
    },
    passages: [p(11, 69, 83)],
  },
  {
    id: 'yusuf',
    group: 'anbiya',
    title: {
      en: 'Prophet Yusuf (AS)',
      hi: 'हज़रत यूसुफ़ अलैहिस्सलाम',
      ur: 'حضرت یوسف علیہ السلام',
      ar: 'يوسف عليه السلام',
    },
    passages: [p(12, 1, 111)],
  },
  {
    id: 'shuaib',
    group: 'anbiya',
    title: {
      en: 'Prophet Shuaib (AS) and the people of Madyan',
      hi: 'हज़रत शुऐब अलैहिस्सलाम और अहल-ए-मदयन',
      ur: 'حضرت شعیب علیہ السلام اور اہلِ مدین',
      ar: 'شعيب عليه السلام وأهل مدين',
    },
    passages: [p(11, 84, 95)],
  },
  {
    id: 'musa-birth',
    group: 'anbiya',
    title: {
      en: 'Prophet Musa (AS): from his birth to prophethood',
      hi: 'हज़रत मूसा अलैहिस्सलाम: पैदाइश से नुबुव्वत तक',
      ur: 'حضرت موسیٰ علیہ السلام: ولادت سے نبوت تک',
      ar: 'موسى عليه السلام: من مولده إلى نبوته',
    },
    passages: [p(28, 3, 43)],
  },
  {
    id: 'musa-firaun',
    group: 'anbiya',
    title: {
      en: 'Prophet Musa (AS) and Firaun',
      hi: 'हज़रत मूसा अलैहिस्सलाम और फ़िरऔन',
      ur: 'حضرت موسیٰ علیہ السلام اور فرعون',
      ar: 'موسى عليه السلام وفرعون',
    },
    passages: [p(20, 9, 98)],
  },
  {
    id: 'khizr',
    group: 'anbiya',
    title: {
      en: 'Prophet Musa and Khizr (AS)',
      hi: 'हज़रत मूसा और हज़रत ख़िज़्र अलैहिमुस्सलाम',
      ur: 'حضرت موسیٰ اور حضرت خضر علیہما السلام',
      ar: 'موسى والخضر عليهما السلام',
    },
    passages: [p(18, 60, 82)],
  },
  {
    id: 'talut',
    group: 'anbiya',
    title: {
      en: 'Talut, Jalut and Prophet Dawud (AS)',
      hi: 'तालूत, जालूत और हज़रत दाऊद अलैहिस्सलाम',
      ur: 'طالوت، جالوت اور حضرت داؤد علیہ السلام',
      ar: 'طالوت وجالوت وداود عليه السلام',
    },
    passages: [p(2, 246, 251)],
  },
  {
    id: 'sulaiman',
    group: 'anbiya',
    title: {
      en: 'Prophet Sulaiman (AS) and the queen of Saba',
      hi: 'हज़रत सुलैमान अलैहिस्सलाम और सबा की मलिका',
      ur: 'حضرت سلیمان علیہ السلام اور ملکۂ سبا',
      ar: 'سليمان عليه السلام وملكة سبأ',
    },
    passages: [p(27, 15, 44)],
  },
  {
    id: 'ayyub',
    group: 'anbiya',
    title: {
      en: 'The patience of Prophet Ayyub (AS)',
      hi: 'हज़रत अय्यूब अलैहिस्सलाम का सब्र',
      ur: 'حضرت ایوب علیہ السلام کا صبر',
      ar: 'صبر أيوب عليه السلام',
    },
    passages: [p(21, 83, 84), p(38, 41, 44)],
  },
  {
    id: 'yunus',
    group: 'anbiya',
    title: {
      en: 'Prophet Yunus (AS)',
      hi: 'हज़रत यूनुस अलैहिस्सलाम',
      ur: 'حضرت یونس علیہ السلام',
      ar: 'يونس عليه السلام',
    },
    passages: [p(37, 139, 148), p(21, 87, 88)],
  },
  {
    id: 'zakariya',
    group: 'anbiya',
    title: {
      en: 'Prophet Zakariya and Yahya (AS)',
      hi: 'हज़रत ज़करिय्या और हज़रत यह्या अलैहिमुस्सलाम',
      ur: 'حضرت زکریا اور حضرت یحییٰ علیہما السلام',
      ar: 'زكريا ويحيى عليهما السلام',
    },
    passages: [p(19, 1, 15)],
  },
  {
    id: 'maryam',
    group: 'anbiya',
    title: {
      en: 'Maryam and Prophet Isa (AS)',
      hi: 'हज़रत मरयम और हज़रत ईसा अलैहिस्सलाम',
      ur: 'حضرت مریم اور حضرت عیسیٰ علیہ السلام',
      ar: 'مريم وعيسى عليه السلام',
    },
    passages: [p(3, 35, 37), p(3, 42, 51), p(19, 16, 34)],
  },
  {
    id: 'cow',
    group: 'ibrat',
    title: {
      en: 'The cow of the Children of Israel',
      hi: 'बनी इस्राईल की गाय',
      ur: 'بنی اسرائیل کی گائے',
      ar: 'بقرة بني إسرائيل',
    },
    passages: [p(2, 67, 73)],
  },
  {
    id: 'qarun',
    group: 'ibrat',
    title: {
      en: 'Qarun and his treasures',
      hi: 'क़ारून और उसका ख़ज़ाना',
      ur: 'قارون اور اس کا خزانہ',
      ar: 'قارون وكنوزه',
    },
    passages: [p(28, 76, 82)],
  },
  {
    id: 'sabt',
    group: 'ibrat',
    title: {
      en: 'The people of the Sabbath',
      hi: 'असहाब-ए-सब्त (हफ़्ते वाले)',
      ur: 'اصحابِ سبت (ہفتے والے)',
      ar: 'أصحاب السبت',
    },
    passages: [p(7, 163, 166)],
  },
  {
    id: 'kahf',
    group: 'ibrat',
    title: {
      en: 'The people of the cave (Ashab-e-Kahf)',
      hi: 'असहाब-ए-कहफ़ (ग़ार वाले)',
      ur: 'اصحابِ کہف',
      ar: 'أصحاب الكهف',
    },
    passages: [p(18, 9, 26)],
  },
  {
    id: 'gardens',
    group: 'ibrat',
    title: {
      en: 'The man of the two gardens',
      hi: 'दो बाग़ों वाला',
      ur: 'دو باغوں والا',
      ar: 'صاحب الجنتين',
    },
    passages: [p(18, 32, 44)],
  },
  {
    id: 'zulqarnain',
    group: 'ibrat',
    title: {
      en: 'Zul-Qarnain and Yajuj Majuj',
      hi: 'ज़ुल-क़रनैन और याजूज-माजूज',
      ur: 'ذوالقرنین اور یاجوج ماجوج',
      ar: 'ذو القرنين ويأجوج ومأجوج',
    },
    passages: [p(18, 83, 98)],
  },
  {
    id: 'luqman',
    group: 'ibrat',
    title: {
      en: "Luqman's advice to his son",
      hi: 'हज़रत लुक़मान की अपने बेटे को नसीहत',
      ur: 'حضرت لقمان کی اپنے بیٹے کو نصیحت',
      ar: 'وصايا لقمان لابنه',
    },
    passages: [p(31, 12, 19)],
  },
  {
    id: 'saba',
    group: 'ibrat',
    title: {
      en: 'The people of Saba and their gardens',
      hi: 'क़ौम-ए-सबा और उनके बाग़',
      ur: 'قومِ سبا اور ان کے باغ',
      ar: 'قوم سبأ وجنتاهم',
    },
    passages: [p(34, 15, 19)],
  },
  {
    id: 'ukhdood',
    group: 'ibrat',
    title: {
      en: 'The people of the trench (Ashab-ul-Ukhdood)',
      hi: 'असहाब-उल-उख़दूद (खाई वाले)',
      ur: 'اصحاب الاخدود (کھائی والے)',
      ar: 'أصحاب الأخدود',
    },
    passages: [p(85, 4, 9)],
  },
  {
    id: 'feel',
    group: 'ibrat',
    title: {
      en: 'The people of the elephant (Ashab-ul-Feel)',
      hi: 'असहाब-उल-फ़ील (हाथी वाले)',
      ur: 'اصحاب الفیل (ہاتھی والے)',
      ar: 'أصحاب الفيل',
    },
    passages: [p(105, 1, 5)],
  },
  {
    id: 'meraj',
    group: 'nabi',
    title: {
      en: 'The Isra and Meraj of the Prophet ﷺ',
      hi: 'नबी-ए-करीम ﷺ की मेराज',
      ur: 'نبیِ کریم ﷺ کی معراج',
      ar: 'الإسراء والمعراج',
    },
    passages: [p(17, 1), p(53, 1, 18)],
  },
  {
    id: 'hijrat',
    group: 'nabi',
    title: {
      en: 'The Hijrat and the cave',
      hi: 'हिजरत और ग़ार',
      ur: 'ہجرت اور غار',
      ar: 'الهجرة والغار',
    },
    passages: [p(9, 40)],
  },
  {
    id: 'ahzab',
    group: 'nabi',
    title: {
      en: 'The battle of Ahzab (the trench)',
      hi: 'ग़ज़वा-ए-अहज़ाब (ख़ंदक़)',
      ur: 'غزوۂ احزاب (خندق)',
      ar: 'غزوة الأحزاب (الخندق)',
    },
    passages: [p(33, 9, 25)],
  },
];

export const qissaById = (id: string) => QISAS.find(q => q.id === id) ?? null;

/** The number of verses in a story. */
export const qissaVerses = (q: Qissa) =>
  q.passages.reduce((n, x) => n + x.to - x.from + 1, 0);

/**
 * Hadith books on the same stories, in Sahih al-Bukhari (its sections in
 * data/hadithBooks.json): the prophets, the Companions, and the Prophet's expeditions.
 */
export const HADITH_STORIES: { section: number; title: Record<Lang, string> }[] = [
  {
    section: 60,
    title: {
      en: 'Bukhari: the Prophets',
      hi: 'बुख़ारी: अंबिया का बयान',
      ur: 'بخاری: کتاب احادیث الانبیاء',
      ar: 'البخاري: كتاب أحاديث الأنبياء',
    },
  },
  {
    section: 62,
    title: {
      en: 'Bukhari: the Companions of the Prophet ﷺ',
      hi: 'बुख़ारी: सहाबा-ए-किराम के फ़ज़ाइल',
      ur: 'بخاری: فضائلِ صحابہ',
      ar: 'البخاري: فضائل أصحاب النبي ﷺ',
    },
  },
  {
    section: 64,
    title: {
      en: "Bukhari: the Prophet's expeditions (Maghazi)",
      hi: 'बुख़ारी: ग़ज़वात (मग़ाज़ी)',
      ur: 'بخاری: کتاب المغازی',
      ar: 'البخاري: كتاب المغازي',
    },
  },
];
