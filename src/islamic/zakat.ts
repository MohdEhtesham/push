import { bukhari, hd, q } from './library/refs';
import type { WaqiaRef } from './library/refs';
import type { Lang } from './types';

/**
 * Zakat on money, gold, silver and trade goods: 1/40 of what is owned beyond debts, once it has
 * reached the nisab and a lunar year has passed on it. The nisab is 200 dirhams of silver or 20
 * dinars of gold (Abu Dawud 1573); what that is in grams is reckoned in two ways, and the user
 * chooses. The prices are typed by the user: the app asks no one for them.
 */
export type Reckoning = 'subcontinent' | 'arab';
/** Grams of gold and of silver in the nisab. */
export const NISAB: Record<Reckoning, { gold: number; silver: number }> = {
  /** 7.5 and 52.5 tola, as the scholars of India and Pakistan reckon it. */
  subcontinent: { gold: 87.48, silver: 612.36 },
  /** As it is reckoned in the Arab countries. */
  arab: { gold: 85, silver: 595 },
};
export const TOLA = 11.664;

/** What the price is given for, in grams. */
export const UNITS = { g: 1, g10: 10, tola: TOLA, kg: 1000 };
export type Unit = keyof typeof UNITS;

/** A number as people type it: with commas, and in Hindi, Urdu or Arabic digits. */
export function readNumber(s: string): number {
  const plain = s
    .replace(/[\u0966-\u096f]/g, d => String(d.charCodeAt(0) - 0x0966))
    .replace(/[\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/\u066b/g, '.')
    .replace(/[^0-9.]/g, '');
  const n = parseFloat(plain);
  return Number.isFinite(n) ? n : 0;
}

export type Zakat = {
  /** Prices of one gram; 0 when not given. */
  goldPrice: number;
  silverPrice: number;
  /** Pure gold and silver, in grams. */
  gold: number;
  silver: number;
  cash: number;
  owed: number;
  goods: number;
  other: number;
  debts: number;
};

export type ZakatResult = {
  goldValue: number;
  silverValue: number;
  total: number;
  /** What the nisab is worth, and which metal it was taken from; null without its price. */
  nisab: number | null;
  by: 'gold' | 'silver';
  /** Nothing but gold is owned: then gold's own nisab counts. */
  onlyGold: boolean;
  due: number;
  /** A price is missing for something that was entered, or for the nisab. */
  need: 'gold' | 'silver' | null;
};

export function zakat(
  z: Zakat,
  reckoning: Reckoning,
  chosen: 'gold' | 'silver',
): ZakatResult {
  const goldValue = z.gold * z.goldPrice;
  const silverValue = z.silver * z.silverPrice;
  const rest = z.silver + z.cash + z.owed + z.goods + z.other;
  const onlyGold = z.gold > 0 && rest === 0;
  const by = onlyGold ? 'gold' : chosen;
  const price = by === 'gold' ? z.goldPrice : z.silverPrice;
  const nisab = price > 0 ? NISAB[reckoning][by] * price : null;
  const total = Math.max(
    0,
    goldValue + silverValue + z.cash + z.owed + z.goods + z.other - z.debts,
  );
  const need =
    z.gold > 0 && !z.goldPrice
      ? 'gold'
      : z.silver > 0 && !z.silverPrice
      ? 'silver'
      : nisab === null
      ? by
      : null;
  return {
    goldValue,
    silverValue,
    total,
    nisab,
    by,
    onlyGold,
    due: need === null && nisab !== null && total >= nisab ? total / 40 : 0,
    need,
  };
}

type L = Record<Lang, string>;
/** The eight whom the Quran names (At-Tawbah 60). */
export const RECEIVERS: L[] = [
  {
    en: 'The poor',
    hi: 'फ़क़ीर (बहुत ग़रीब)',
    ur: 'فقیر (بہت غریب)',
    ar: 'الفقراء',
  },
  {
    en: 'The needy',
    hi: 'मिस्कीन (ज़रूरतमंद)',
    ur: 'مسکین (ضرورت مند)',
    ar: 'المساكين',
  },
  {
    en: 'Those who collect it',
    hi: 'ज़कात जमा करने वाले',
    ur: 'زکوٰۃ جمع کرنے والے',
    ar: 'العاملون عليها',
  },
  {
    en: 'Those whose hearts are to be won',
    hi: 'जिनके दिल इस्लाम की तरफ़ माइल करने हों',
    ur: 'جن کے دل اسلام کی طرف مائل کرنے ہوں',
    ar: 'المؤلفة قلوبهم',
  },
  {
    en: 'Freeing slaves',
    hi: 'ग़ुलाम आज़ाद कराना',
    ur: 'غلام آزاد کرانا',
    ar: 'في الرقاب',
  },
  {
    en: 'Those in debt',
    hi: 'क़र्ज़दार',
    ur: 'قرض دار',
    ar: 'الغارمون',
  },
  {
    en: 'In the way of Allah',
    hi: 'अल्लाह की राह में',
    ur: 'اللہ کی راہ میں',
    ar: 'في سبيل الله',
  },
  {
    en: 'The traveller in need',
    hi: 'मुसाफ़िर जो सफ़र में मोहताज हो',
    ur: 'مسافر جو سفر میں محتاج ہو',
    ar: 'ابن السبيل',
  },
];

const albani = (no: number, grade: 'sahih' | 'hasan') =>
  hd('abudawud', no, { grade });
/** What zakat is, how much, and on what. */
export const ZAKAT_RULES: { text: L; refs: WaqiaRef[] }[] = [
  {
    text: {
      en: 'Zakat is a duty, taken from the rich and given to the poor.',
      hi: 'ज़कात फ़र्ज़ है: मालदारों से लेकर ग़रीबों को दी जाती है।',
      ur: 'زکوٰۃ فرض ہے: مالداروں سے لے کر غریبوں کو دی جاتی ہے۔',
      ar: 'الزكاة فريضة تؤخذ من الأغنياء وتُرد على الفقراء.',
    },
    refs: [bukhari(1395), q(9, 103)],
  },
  {
    text: {
      en: 'It is due on 200 dirhams of silver or 20 dinars of gold, once a lunar year has passed: a fortieth, which is 2.5%.',
      hi: '200 दिरहम चाँदी या 20 दीनार सोने पर, चाँद का एक साल गुज़रने के बाद, चालीसवाँ हिस्सा यानी 2.5% वाजिब है।',
      ur: '200 درہم چاندی یا 20 دینار سونے پر، چاند کا ایک سال گزرنے کے بعد، چالیسواں حصہ یعنی 2.5% واجب ہے۔',
      ar: 'تجب في مئتي درهم من الفضة أو عشرين دينارًا من الذهب إذا حال عليها الحول القمري: ربع العشر، أي 2.5%.',
    },
    refs: [albani(1573, 'sahih'), bukhari(1405)],
  },
  {
    text: {
      en: 'Jewellery that is worn: the Hanafi school counts it, as here; other schools do not when it is for ordinary use. Leave it out if you follow them.',
      hi: 'पहनने का ज़ेवर: हनफ़ी मसलक में उस पर भी ज़कात है, यहाँ वही हिसाब है; दूसरे मसलकों में आम इस्तेमाल के ज़ेवर पर नहीं। आप उनके मसलक पर हों तो उसे न जोड़ें।',
      ur: 'پہننے کا زیور: حنفی مسلک میں اس پر بھی زکوٰۃ ہے، یہاں وہی حساب ہے؛ دوسرے مسلکوں میں عام استعمال کے زیور پر نہیں۔ آپ ان کے مسلک پر ہوں تو اسے نہ جوڑیں۔',
      ar: 'الحلي الملبوس: فيه الزكاة عند الحنفية كما هنا، ولا زكاة في المعتاد منه عند غيرهم، فلا تُدخله إن كنت على مذهبهم.',
    },
    refs: [albani(1563, 'hasan')],
  },
  {
    text: {
      en: 'No zakat on the house you live in, your car, clothes, furniture or tools of work: only on money, gold, silver and goods for sale. For land, crops, animals and shares ask a scholar.',
      hi: 'रहने का घर, गाड़ी, कपड़े, सामान और काम के औज़ारों पर ज़कात नहीं: सिर्फ़ नक़द, सोना, चाँदी और बेचने के माल पर है। ज़मीन, फ़सल, जानवर और शेयर का मसला आलिम से पूछें।',
      ur: 'رہنے کا گھر، گاڑی، کپڑے، سامان اور کام کے اوزاروں پر زکوٰۃ نہیں: صرف نقد، سونا، چاندی اور بیچنے کے مال پر ہے۔ زمین، فصل، جانور اور شیئر کا مسئلہ عالم سے پوچھیں۔',
      ar: 'لا زكاة في مسكنك وسيارتك وثيابك وأثاثك وأدوات عملك، وإنما في النقد والذهب والفضة وعروض التجارة. وأما الأرض والزروع والأنعام والأسهم فاسأل عنها عالمًا.',
    },
    refs: [bukhari(1464)],
  },
  {
    text: {
      en: "Zakat al-Fitr is separate: a sa' (about 3 kg) of dates or barley for each person, given before the Eid prayer. For its value in money or wheat ask your mosque.",
      hi: 'सदक़ा-ए-फ़ित्र अलग है: हर शख़्स की तरफ़ से एक साअ (लगभग 3 किलो) खजूर या जौ, ईद की नमाज़ से पहले। गेहूँ या रक़म का हिसाब अपनी मस्जिद से पूछें।',
      ur: 'صدقۂ فطر الگ ہے: ہر شخص کی طرف سے ایک صاع (تقریباً 3 کلو) کھجور یا جو، عید کی نماز سے پہلے۔ گیہوں یا رقم کا حساب اپنی مسجد سے پوچھیں۔',
      ar: 'زكاة الفطر غيرها: صاع (نحو 3 كجم) من تمر أو شعير عن كل شخص قبل صلاة العيد. واسأل مسجدك عن مقدارها من القمح أو قيمتها.',
    },
    refs: [bukhari(1503)],
  },
];
/** Who may receive it. */
export const RECEIVERS_REF = q(9, 60);
