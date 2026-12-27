import type { Lang } from './types';

/**
 * The 99 Names of Allah, kept in the app so that they open without internet. The list and its
 * English are the Aladhan API's (a few misspelt words put right); the Hindi and Urdu meanings
 * were written for this app.
 */
export type AllahName = {
  number: number;
  arabic: string;
  /** How it is said, in the letters of the language: Latin or Devanagari. */
  say: { en: string; hi: string };
  meaning: { en: string; hi: string; ur: string };
};

// Arabic | English letters | Devanagari | English | Hindi | Urdu
const LIST = `
الرَّحْمَنُ|Ar-Rahmaan|अर-रहमान|The Beneficent|बड़ा मेहरबान|بڑا مہربان
الرَّحِيمُ|Ar-Raheem|अर-रहीम|The Merciful|निहायत रहम वाला|نہایت رحم والا
الْمَلِكُ|Al-Malik|अल-मलिक|The King, the Eternal Lord|हक़ीक़ी बादशाह|حقیقی بادشاہ
الْقُدُّوسُ|Al-Quddoos|अल-क़ुद्दूस|The Purest|हर ऐब से पाक|ہر عیب سے پاک
السَّلَامُ|As-Salaam|अस-सलाम|The Source of Peace|सलामती देने वाला|سلامتی دینے والا
الْمُؤْمِنُ|Al-Mu'min|अल-मोमिन|The Giver of Faith and Safety|अमन देने वाला|امن دینے والا
الْمُهَيْمِنُ|Al-Muhaymin|अल-मुहैमिन|The Guardian|निगहबानी करने वाला|نگہبانی کرنے والا
الْعَزِيزُ|Al-Azeez|अल-अज़ीज़|The Most Mighty|सब पर ग़ालिब|سب پر غالب
الْجَبَّارُ|Al-Jabbaar|अल-जब्बार|The Compeller|सबसे ज़बरदस्त|سب سے زبردست
الْمُتَكَبِّرُ|Al-Mutakabbir|अल-मुतकब्बिर|The Greatest|बड़ाई वाला|بڑائی والا
الْخَالِقُ|Al-Khaaliq|अल-ख़ालिक़|The Creator|पैदा करने वाला|پیدا کرنے والا
الْبَارِئُ|Al-Baari|अल-बारी|The Maker of Order|ठीक-ठीक बनाने वाला|ٹھیک ٹھیک بنانے والا
الْمُصَوِّرُ|Al-Musawwir|अल-मुसव्विर|The Shaper of Beauty|सूरत बनाने वाला|صورت بنانے والا
الْغَفَّارُ|Al-Ghaffaar|अल-ग़फ़्फ़ार|The Forgiving|बहुत बख़्शने वाला|بہت بخشنے والا
الْقَهَّارُ|Al-Qahhaar|अल-क़ह्हार|The Subduer|सबको क़ाबू में रखने वाला|سب کو قابو میں رکھنے والا
الْوَهَّابُ|Al-Wahhaab|अल-वह्हाब|The Giver of All|सब कुछ अता करने वाला|سب کچھ عطا کرنے والا
الرَّزَّاقُ|Ar-Razzaaq|अर-रज़्ज़ाक़|The Sustainer|रोज़ी देने वाला|روزی دینے والا
الْفَتَّاحُ|Al-Fattaah|अल-फ़त्ताह|The Opener|खोलने और फ़ैसला करने वाला|کھولنے اور فیصلہ کرنے والا
الْعَلِيمُ|Al-Aleem|अल-अलीम|The Knower of All|सब कुछ जानने वाला|سب کچھ جاننے والا
الْقَابِضُ|Al-Qaabid|अल-क़ाबिज़|The Constrictor|रोज़ी तंग करने वाला|روزی تنگ کرنے والا
الْبَاسِطُ|Al-Baasit|अल-बासित|The Reliever|रोज़ी कुशादा करने वाला|روزی کشادہ کرنے والا
الْخَافِضُ|Al-Khaafid|अल-ख़ाफ़िज़|The Abaser|पस्त करने वाला|پست کرنے والا
الرَّافِعُ|Ar-Raafi|अर-राफ़ेअ|The Exalter|बुलंद करने वाला|بلند کرنے والا
الْمُعِزُّ|Al-Mu'izz|अल-मुइज़्ज़|The Bestower of Honour|इज़्ज़त देने वाला|عزت دینے والا
الْمُذِلُّ|Al-Mudhill|अल-मुज़िल्ल|The Humiliator|ज़िल्लत देने वाला|ذلت دینے والا
السَّمِيعُ|As-Samee|अस-समीअ|The Hearer of All|सब कुछ सुनने वाला|سب کچھ سننے والا
الْبَصِيرُ|Al-Baseer|अल-बसीर|The Seer of All|सब कुछ देखने वाला|سب کچھ دیکھنے والا
الْحَكَمُ|Al-Hakam|अल-हकम|The Judge|फ़ैसला करने वाला|فیصلہ کرنے والا
الْعَدْلُ|Al-Adl|अल-अद्ल|The Just|पूरा इंसाफ़ करने वाला|پورا انصاف کرنے والا
اللَّطِيفُ|Al-Lateef|अल-लतीफ़|The Subtle One|लुत्फ़ और करम करने वाला|لطف و کرم کرنے والا
الْخَبِيرُ|Al-Khabeer|अल-ख़बीर|The All-Aware|हर बात से बाख़बर|ہر بات سے باخبر
الْحَلِيمُ|Al-Haleem|अल-हलीम|The Forbearing|निहायत बुर्दबार|نہایت بردبار
الْعَظِيمُ|Al-Azeem|अल-अज़ीम|The Magnificent|बहुत अज़मत वाला|بہت عظمت والا
الْغَفُورُ|Al-Ghafoor|अल-ग़फ़ूर|The Great Forgiver|गुनाह माफ़ करने वाला|گناہ معاف کرنے والا
الشَّكُورُ|Ash-Shakoor|अश-शकूर|The Rewarder of Thankfulness|क़द्र करने वाला|قدر کرنے والا
الْعَلِيُّ|Al-Aliyy|अल-अली|The Highest|सबसे बुलंद|سب سے بلند
الْكَبِيرُ|Al-Kabeer|अल-कबीर|The Greatest|सबसे बड़ा|سب سے بڑا
الْحَفِيظُ|Al-Hafeez|अल-हफ़ीज़|The Preserver|हिफ़ाज़त करने वाला|حفاظت کرنے والا
الْمُقِيتُ|Al-Muqeet|अल-मुक़ीत|The Nourisher|सबको रोज़ी पहुँचाने वाला|سب کو روزی پہنچانے والا
الْحَسِيبُ|Al-Haseeb|अल-हसीब|The Reckoner|सबके लिए काफ़ी, हिसाब लेने वाला|سب کے لیے کافی، حساب لینے والا
الْجَلِيلُ|Al-Jaleel|अल-जलील|The Majestic|बड़े जलाल वाला|بڑے جلال والا
الْكَرِيمُ|Al-Kareem|अल-करीम|The Generous|बड़ा करम करने वाला|بڑا کرم کرنے والا
الرَّقِيبُ|Ar-Raqeeb|अर-रक़ीब|The Watchful One|हर चीज़ पर नज़र रखने वाला|ہر چیز پر نظر رکھنے والا
الْمُجِيبُ|Al-Mujeeb|अल-मुजीब|The Responder to Prayer|दुआएँ क़बूल करने वाला|دعائیں قبول کرنے والا
الْوَاسِعُ|Al-Waasi|अल-वासेअ|The All-Encompassing|बड़ी वुसअत वाला|بڑی وسعت والا
الْحَكِيمُ|Al-Hakeem|अल-हकीम|The Perfectly Wise|बड़ी हिकमत वाला|بڑی حکمت والا
الْوَدُودُ|Al-Wadood|अल-वदूद|The Loving One|बहुत मुहब्बत करने वाला|بہت محبت کرنے والا
الْمَجِيدُ|Al-Majeed|अल-मजीद|The Most Glorious One|बड़ी बुज़ुर्गी वाला|بڑی بزرگی والا
الْبَاعِثُ|Al-Baa'ith|अल-बाइस|The Resurrector|मुर्दों को ज़िंदा उठाने वाला|مردوں کو زندہ اٹھانے والا
الشَّهِيدُ|Ash-Shaheed|अश-शहीद|The Witness|हर चीज़ पर गवाह|ہر چیز پر گواہ
الْحَقُّ|Al-Haqq|अल-हक़|The Truth|सच्चा और बरहक़|سچا اور برحق
الْوَكِيلُ|Al-Wakeel|अल-वकील|The Trustee|सबके काम बनाने वाला|سب کے کام بنانے والا
الْقَوِيُّ|Al-Qawiyy|अल-क़वी|The Possessor of All Strength|बड़ी क़ुव्वत वाला|بڑی قوت والا
الْمَتِينُ|Al-Mateen|अल-मतीन|The Firm|निहायत मज़बूत|نہایت مضبوط
الْوَلِيُّ|Al-Waliyy|अल-वली|The Protector|हिमायत करने वाला|حمایت کرنے والا
الْحَمِيدُ|Al-Hameed|अल-हमीद|The Praised|हर तारीफ़ के लायक़|ہر تعریف کے لائق
الْمُحْصِي|Al-Muhsi|अल-मुहसी|The Counter of All|सब कुछ गिनती में रखने वाला|سب کچھ گنتی میں رکھنے والا
الْمُبْدِئُ|Al-Mubdi|अल-मुबदी|The Originator|पहली बार पैदा करने वाला|پہلی بار پیدا کرنے والا
الْمُعِيدُ|Al-Mu'eed|अल-मुईद|The Restorer|दोबारा पैदा करने वाला|دوبارہ پیدا کرنے والا
الْمُحْيِي|Al-Muhyi|अल-मुहयी|The Giver of Life|ज़िंदगी देने वाला|زندگی دینے والا
الْمُمِيتُ|Al-Mumeet|अल-मुमीत|The Taker of Life|मौत देने वाला|موت دینے والا
الْحَيُّ|Al-Hayy|अल-हय्य|The Ever-Living|हमेशा ज़िंदा रहने वाला|ہمیشہ زندہ رہنے والا
الْقَيُّومُ|Al-Qayyoom|अल-क़य्यूम|The Self-Existing|सबको क़ायम रखने वाला|سب کو قائم رکھنے والا
الْوَاجِدُ|Al-Waajid|अल-वाजिद|The Finder|हर चीज़ को पाने वाला|ہر چیز کو پانے والا
الْمَاجِدُ|Al-Maajid|अल-माजिद|The Glorious|बुज़ुर्गी और बड़ाई वाला|بزرگی اور بڑائی والا
الْوَاحِدُ|Al-Waahid|अल-वाहिद|The Only One|एक, अकेला|ایک، اکیلا
الْأَحَدُ|Al-Ahad|अल-अहद|The One|यकता, जिसका कोई शरीक नहीं|یکتا، جس کا کوئی شریک نہیں
الصَّمَدُ|As-Samad|अस-समद|The Supreme Provider|बेनियाज़, सब उसके मोहताज|بے نیاز، سب اس کے محتاج
الْقَادِرُ|Al-Qaadir|अल-क़ादिर|The Powerful|क़ुदरत वाला|قدرت والا
الْمُقْتَدِرُ|Al-Muqtadir|अल-मुक़्तदिर|The All-Powerful|पूरी क़ुदरत वाला|پوری قدرت والا
الْمُقَدِّمُ|Al-Muqaddim|अल-मुक़द्दिम|The Expediter|आगे करने वाला|آگے کرنے والا
الْمُؤَخِّرُ|Al-Mu'akhkhir|अल-मुअख़्ख़िर|The Delayer|पीछे रखने वाला|پیچھے رکھنے والا
الْأَوَّلُ|Al-Awwal|अल-अव्वल|The First|सबसे पहला|سب سے پہلا
الْآخِرُ|Al-Aakhir|अल-आख़िर|The Last|सबसे आख़िर|سب سے آخر
الظَّاهِرُ|Az-Zaahir|अज़-ज़ाहिर|The Manifest|ज़ाहिर|ظاہر
الْبَاطِنُ|Al-Baatin|अल-बातिन|The Hidden|पोशीदा|پوشیدہ
الْوَالِي|Al-Waali|अल-वाली|The Governor|सबका मालिक और हाकिम|سب کا مالک اور حاکم
الْمُتَعَالِي|Al-Muta'aali|अल-मुतआली|The Supreme One|सबसे बुलंद और बरतर|سب سے بلند و برتر
الْبَرُّ|Al-Barr|अल-बर्र|The Doer of Good|बड़ा एहसान करने वाला|بڑا احسان کرنے والا
التَّوَّابُ|At-Tawwaab|अत-तव्वाब|The Accepter of Repentance|तौबा क़बूल करने वाला|توبہ قبول کرنے والا
الْمُنْتَقِمُ|Al-Muntaqim|अल-मुंतक़िम|The Avenger|बदला लेने वाला|بدلہ لینے والا
الْعَفُوُّ|Al-Afuww|अल-अफ़ुव्व|The Pardoner|दरगुज़र करने वाला|درگزر کرنے والا
الرَّءُوفُ|Ar-Ra'oof|अर-रऊफ़|The Clement|बहुत शफ़क़त करने वाला|بہت شفقت کرنے والا
مَالِكُ الْمُلْكِ|Maalik-ul-Mulk|मालिकुल-मुल्क|The Owner of All Sovereignty|सारी बादशाही का मालिक|ساری بادشاہی کا مالک
ذُو الْجَلَالِ وَالْإِكْرَامِ|Dhul-Jalaali wal-Ikraam|ज़ुल-जलालि वल-इकराम|Possessor of Majesty and Bounty|अज़मत और बुज़ुर्गी वाला|عظمت اور بزرگی والا
الْمُقْسِطُ|Al-Muqsit|अल-मुक़सित|The Equitable One|इंसाफ़ क़ायम करने वाला|انصاف قائم کرنے والا
الْجَامِعُ|Al-Jaami|अल-जामेअ|The Gatherer|सबको जमा करने वाला|سب کو جمع کرنے والا
الْغَنِيُّ|Al-Ghaniyy|अल-ग़नी|The Rich One|किसी का मोहताज नहीं|کسی کا محتاج نہیں
الْمُغْنِي|Al-Mughni|अल-मुग़नी|The Enricher|ग़नी करने वाला|غنی کرنے والا
الْمَانِعُ|Al-Maani|अल-मानेअ|The Preventer of Harm|रोकने वाला|روکنے والا
الضَّارُّ|Ad-Daarr|अज़-ज़ार्र|The Creator of the Harmful|नुक़सान का इख़्तियार रखने वाला|نقصان کا اختیار رکھنے والا
النَّافِعُ|An-Naafi|अन-नाफ़ेअ|The Bestower of Benefits|नफ़ा पहुँचाने वाला|نفع پہنچانے والا
النُّورُ|An-Noor|अन-नूर|The Light|नूर, सबको रौशन करने वाला|نور، سب کو روشن کرنے والا
الْهَادِي|Al-Haadi|अल-हादी|The Guide|हिदायत देने वाला|ہدایت دینے والا
الْبَدِيعُ|Al-Badee|अल-बदीअ|The Incomparable Originator|बेमिसाल पैदा करने वाला|بے مثال پیدا کرنے والا
الْبَاقِي|Al-Baaqi|अल-बाक़ी|The Everlasting One|हमेशा बाक़ी रहने वाला|ہمیشہ باقی رہنے والا
الْوَارِثُ|Al-Waarith|अल-वारिस|The Inheritor|सबका वारिस|سب کا وارث
الرَّشِيدُ|Ar-Rasheed|अर-रशीद|The Most Righteous Guide|सीधी राह दिखाने वाला|سیدھی راہ دکھانے والا
الصَّبُورُ|As-Saboor|अस-सबूर|The Patient One|बड़ा सब्र वाला|بڑا صبر والا
`;

export const NAMES: AllahName[] = LIST.trim()
  .split('\n')
  .map((line, i) => {
    const [arabic, en, hi, meanEn, meanHi, meanUr] = line.split('|');
    return {
      number: i + 1,
      arabic,
      say: { en, hi },
      meaning: { en: meanEn, hi: meanHi, ur: meanUr },
    };
  });

/** What stands under a name: how it is said, and its meaning. Arabic readers need neither. */
export function nameLines(
  n: AllahName,
  lang: Lang,
): { say: string | null; meaning: string | null } {
  if (lang === 'ar') return { say: null, meaning: null };
  if (lang === 'ur') return { say: null, meaning: n.meaning.ur };
  return { say: n.say[lang], meaning: n.meaning[lang] };
}
