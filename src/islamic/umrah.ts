import texts from './data/umrahArabic.json';
import { ar, HADITH_AR } from './kidsLesson';
import { bukhari, hd, muslim, q } from './library/refs';
import type { WaqiaRef } from './library/refs';
import type { Lang, UmrahState } from './types';

/**
 * Umrah step by step, with what to say at each place and where it comes from. Only what the
 * Quran, Bukhari and Muslim, or hadiths graded sahih or hasan by Al-Albani say, and what the
 * four schools agree on; where they differ the guide sends the reader to a scholar. Its Arabic is
 * cut out of its sources by a program (data/umrahArabic.json).
 */
type L = Record<Lang, string>;
const l = (en: string, hi: string, ur: string, arabic: string): L => ({
  en,
  hi,
  ur,
  ar: arabic,
});

export type UmrahSay = {
  ar: string;
  /** Drawn in the Quran's typeface. */
  quran?: boolean;
  /** When it is said. */
  when: L;
  meaning: Omit<L, 'ar'>;
};
export type UmrahStep = {
  id: string;
  /** A picture of the app (WaqiaArt). */
  art: string;
  title: L;
  points: L[];
  say?: UmrahSay[];
  refs: WaqiaRef[];
  /** Rounds counted by tapping. */
  counter?: 'tawaf' | 'sai';
};

/** Both the tawaf and the sa'i are seven. */
export const ROUNDS = 7;

const albani = (
  book: 'abudawud' | 'tirmidhi' | 'ibnmajah',
  no: number,
  grade: 'sahih' | 'hasan',
) => hd(book, no, { grade });
/** Jabir's long account of the Prophet's Hajj ﷺ, in Muslim. */
const JABIR = muslim(1218, 2951);

export const UMRAH: UmrahStep[] = [
  {
    id: 'before',
    art: 'road',
    title: l('Before you leave', 'सफ़र से पहले', 'سفر سے پہلے', 'قبل السفر'),
    points: [
      l(
        'An Umrah wipes away the sins between it and the Umrah before it.',
        'एक उमरा, पिछले उमरे से अब तक के गुनाहों का कफ़्फ़ारा है।',
        'ایک عمرہ، پچھلے عمرے سے اب تک کے گناہوں کا کفارہ ہے۔',
        'العمرة إلى العمرة كفارة لما بينهما.',
      ),
      l(
        'Go for the sake of Allah alone, not for show: deeds are judged by their intentions.',
        'सिर्फ़ अल्लाह के लिए जाएँ, दिखावे के लिए नहीं: अमल का दारोमदार नीयत पर है।',
        'صرف اللہ کے لیے جائیں، دکھاوے کے لیے نہیں: اعمال کا دارومدار نیت پر ہے۔',
        'أخلص النية لله وحده لا رياءً: إنما الأعمال بالنيات.',
      ),
      l(
        'Take what you need for the journey; the best provision is to be mindful of Allah.',
        'रास्ते का ख़र्च साथ रखें, और सबसे अच्छा तोशा तक़वा है।',
        'راستے کا خرچ ساتھ رکھیں، اور سب سے اچھا توشہ تقویٰ ہے۔',
        'تزوّد لسفرك، وخير الزاد التقوى.',
      ),
      l(
        'A woman travels with her husband or a mahram.',
        'औरत अपने शौहर या महरम के साथ सफ़र करे।',
        'عورت اپنے شوہر یا محرم کے ساتھ سفر کرے۔',
        'تسافر المرأة مع زوجها أو ذي محرم.',
      ),
    ],
    refs: [bukhari(1773), bukhari(1), q(2, 197), bukhari(1862)],
  },
  {
    id: 'ihram',
    art: 'bag',
    title: l('Ihram', 'एहराम', 'احرام', 'الإحرام'),
    points: [
      l(
        'Do not pass the miqat without ihram. A plane from India or Pakistan passes it before Jeddah: put on the ihram cloth before boarding, or on board in good time, and make the intention when the miqat is announced.',
        'मीक़ात से बिना एहराम आगे न बढ़ें। हिंदुस्तान-पाकिस्तान से जाने वाला जहाज़ जद्दा से पहले ही मीक़ात से गुज़रता है: एहराम की चादरें सवार होने से पहले या वक़्त रहते जहाज़ में पहन लें, और मीक़ात का एलान होने पर नीयत करें।',
        'میقات سے بغیر احرام آگے نہ بڑھیں۔ ہندوستان پاکستان سے جانے والا جہاز جدہ سے پہلے ہی میقات سے گزرتا ہے: احرام کی چادریں سوار ہونے سے پہلے یا وقت رہتے جہاز میں پہن لیں، اور میقات کا اعلان ہونے پر نیت کریں۔',
        'لا تتجاوز الميقات بلا إحرام. والطائرة القادمة من الهند أو باكستان تمر به قبل جدة: البس ثياب الإحرام قبل الصعود أو في الطائرة مبكرًا، وانوِ عند إعلان الميقات.',
      ),
      l(
        'Take a bath. Perfume may be put on the body before the intention, not on the ihram cloth.',
        'ग़ुस्ल करें। नीयत से पहले बदन पर ख़ुशबू लगा सकते हैं, एहराम की चादर पर नहीं।',
        'غسل کریں۔ نیت سے پہلے بدن پر خوشبو لگا سکتے ہیں، احرام کی چادر پر نہیں۔',
        'اغتسل، ولك أن تتطيب في بدنك قبل النية، لا في ثياب الإحرام.',
      ),
      l(
        'Men wear two unsewn sheets, the head uncovered, and sandals that leave the ankles bare. Women wear their usual modest clothes, without gloves and without a veil tied over the face.',
        'मर्द बिना सिली दो चादरें पहनें, सर खुला रखें, और ऐसी चप्पल जिसमें टख़ने खुले रहें। औरतें अपने आम पर्दे के कपड़े पहनें, लेकिन दस्ताने और चेहरे पर बँधा नक़ाब नहीं।',
        'مرد بغیر سلی دو چادریں پہنیں، سر کھلا رکھیں، اور ایسی چپل جس میں ٹخنے کھلے رہیں۔ عورتیں اپنے عام پردے کے کپڑے پہنیں، لیکن دستانے اور چہرے پر بندھا نقاب نہیں۔',
        'يلبس الرجل إزارًا ورداءً غير مخيطين مكشوف الرأس، ونعلين دون الكعبين. وتلبس المرأة ثيابها الساترة المعتادة بلا قفازين ولا نقاب مشدود على الوجه.',
      ),
      l(
        'After a prayer, make the intention of Umrah in your heart and say the words below. The ihram has now begun.',
        'नमाज़ के बाद दिल से उमरे की नीयत करें और नीचे के अल्फ़ाज़ कहें। अब एहराम शुरू हो गया।',
        'نماز کے بعد دل سے عمرے کی نیت کریں اور نیچے کے الفاظ کہیں۔ اب احرام شروع ہو گیا۔',
        'بعد صلاة انوِ العمرة بقلبك وقل ما يأتي، وبذلك يبدأ الإحرام.',
      ),
      l(
        'Keep saying the talbiya on the way; men say it aloud.',
        'रास्ते भर तलबिया पढ़ते रहें; मर्द बुलंद आवाज़ से।',
        'راستے بھر تلبیہ پڑھتے رہیں؛ مرد بلند آواز سے۔',
        'أكثر من التلبية في الطريق، ويرفع الرجال بها أصواتهم.',
      ),
    ],
    say: [
      {
        ar: texts.niyyah,
        when: l('The intention', 'नीयत', 'نیت', 'النية'),
        meaning: {
          en: 'Here I am (O Allah), for Umrah.',
          hi: 'मैं हाज़िर हूँ (ऐ अल्लाह) उमरे के लिए।',
          ur: 'میں حاضر ہوں (اے اللہ) عمرے کے لیے۔',
        },
      },
      {
        ar: HADITH_AR.talbiya,
        when: l('The talbiya', 'तलबिया', 'تلبیہ', 'التلبية'),
        meaning: {
          en: 'Here I am, O Allah, here I am. Here I am, You have no partner, here I am. All praise and all favour are Yours, and the kingdom. You have no partner.',
          hi: 'मैं हाज़िर हूँ, ऐ अल्लाह, मैं हाज़िर हूँ। मैं हाज़िर हूँ, तेरा कोई शरीक नहीं, मैं हाज़िर हूँ। बेशक सारी तारीफ़ और नेमत तेरी ही है, और बादशाही भी। तेरा कोई शरीक नहीं।',
          ur: 'میں حاضر ہوں، اے اللہ، میں حاضر ہوں۔ میں حاضر ہوں، تیرا کوئی شریک نہیں، میں حاضر ہوں۔ بے شک ساری تعریف اور نعمت تیری ہی ہے، اور بادشاہی بھی۔ تیرا کوئی شریک نہیں۔',
        },
      },
    ],
    refs: [
      bukhari(1524),
      muslim(1209, 2908),
      bukhari(1539),
      bukhari(1542),
      bukhari(1838),
      muslim(1232, 2995),
      bukhari(1549),
      albani('tirmidhi', 829, 'sahih'),
    ],
  },
  {
    id: 'limits',
    art: 'sun-desert',
    title: l(
      'While in ihram',
      'एहराम की पाबंदियाँ',
      'احرام کی پابندیاں',
      'محظورات الإحرام',
    ),
    points: [
      l(
        'Not allowed: cutting hair or nails, perfume, marital relations, hunting; for men also sewn clothes and covering the head.',
        'मना है: बाल या नाख़ून काटना, ख़ुशबू लगाना, मियाँ-बीवी का ताल्लुक़, शिकार करना; और मर्दों के लिए सिले कपड़े पहनना और सर ढकना।',
        'منع ہے: بال یا ناخن کاٹنا، خوشبو لگانا، میاں بیوی کا تعلق، شکار کرنا؛ اور مردوں کے لیے سلے کپڑے پہننا اور سر ڈھکنا۔',
        'يُمنع: قص الشعر والأظفار، والطيب، والجماع، والصيد، وللرجال لبس المخيط وتغطية الرأس.',
      ),
      l(
        'No quarrels, no bad words, no sins: crowds test your patience.',
        'न झगड़ा, न बुरी बात, न गुनाह: भीड़ में सब्र का इम्तिहान होता है।',
        'نہ جھگڑا، نہ بری بات، نہ گناہ: بھیڑ میں صبر کا امتحان ہوتا ہے۔',
        'لا رفث ولا فسوق ولا جدال، والزحام امتحان للصبر.',
      ),
      l(
        'Allowed: a bath without scent, and washing the head.',
        'इजाज़त है: बिना ख़ुशबू के नहाना और सर धोना।',
        'اجازت ہے: بغیر خوشبو کے نہانا اور سر دھونا۔',
        'يجوز: الاغتسال وغسل الرأس بلا طيب.',
      ),
      l(
        'If something forbidden happens, ask a scholar at once: some things need a sacrifice, fasting or feeding the poor.',
        'कोई मना की हुई बात हो जाए तो फ़ौरन आलिम से पूछें: कुछ पर क़ुर्बानी, रोज़े या मिस्कीनों को खिलाना लाज़िम होता है।',
        'کوئی منع کی ہوئی بات ہو جائے تو فوراً عالم سے پوچھیں: کچھ پر قربانی، روزے یا مسکینوں کو کھلانا لازم ہوتا ہے۔',
        'إن وقعت في محظور فاسأل عالمًا فورًا: ففي بعضها ذبح أو صيام أو إطعام.',
      ),
    ],
    refs: [q(2, 196, 197), q(5, 95, 96), bukhari(1542), bukhari(1840)],
  },
  {
    id: 'enter',
    art: 'makkah',
    title: l(
      'Entering the Haram',
      'मस्जिद-ए-हराम में दाख़िला',
      'مسجدِ حرام میں داخلہ',
      'دخول المسجد الحرام',
    ),
    points: [
      l(
        'Make wudu before the tawaf, as the Prophet ﷺ did.',
        'तवाफ़ से पहले वुज़ू करें, जैसे नबी ﷺ ने किया।',
        'طواف سے پہلے وضو کریں، جیسے نبی ﷺ نے کیا۔',
        'توضأ قبل الطواف كما فعل النبي ﷺ.',
      ),
      l(
        'Enter with the dua for entering a mosque, humbly, with your eyes lowered in the crowd.',
        'मस्जिद में दाख़िल होने की दुआ पढ़कर, अदब और आजिज़ी से दाख़िल हों।',
        'مسجد میں داخل ہونے کی دعا پڑھ کر، ادب اور عاجزی سے داخل ہوں۔',
        'ادخل بدعاء دخول المسجد متواضعًا خاشعًا.',
      ),
      l(
        'Agree on a meeting place with your family before you go in.',
        'अंदर जाने से पहले घर वालों के साथ मिलने की एक जगह तय कर लें।',
        'اندر جانے سے پہلے گھر والوں کے ساتھ ملنے کی ایک جگہ طے کر لیں۔',
        'اتفق مع أهلك على مكان للقاء قبل الدخول.',
      ),
      l(
        'The talbiya ends when the tawaf begins: so it is reported from Ibn Abbas, may Allah be pleased with him.',
        'तवाफ़ शुरू करते ही तलबिया बंद कर दें: हज़रत इब्न अब्बास रज़ियल्लाहु अन्हु से यही रिवायत है।',
        'طواف شروع کرتے ہی تلبیہ بند کر دیں: حضرت ابن عباس رضی اللہ عنہ سے یہی روایت ہے۔',
        'تنقطع التلبية ببدء الطواف، كما رُوي عن ابن عباس رضي الله عنهما.',
      ),
    ],
    say: [
      {
        ar: ar('mosque'),
        when: l(
          'On entering',
          'दाख़िल होते वक़्त',
          'داخل ہوتے وقت',
          'عند الدخول',
        ),
        meaning: {
          en: 'O Allah, open the doors of Your mercy for me.',
          hi: 'ऐ अल्लाह! मेरे लिए अपनी रहमत के दरवाज़े खोल दे।',
          ur: 'اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔',
        },
      },
    ],
    refs: [bukhari(1641), muslim(713, 1652), albani('tirmidhi', 919, 'sahih')],
  },
  {
    id: 'tawaf',
    art: 'kaaba',
    title: l('Tawaf', 'तवाफ़', 'طواف', 'الطواف'),
    counter: 'tawaf',
    points: [
      l(
        'Men uncover the right shoulder: the sheet goes under the right arm and over the left shoulder.',
        'मर्द दायाँ कंधा खोल लें: चादर दाईं बग़ल के नीचे से निकालकर बाएँ कंधे पर डालें।',
        'مرد دایاں کندھا کھول لیں: چادر دائیں بغل کے نیچے سے نکال کر بائیں کندھے پر ڈالیں۔',
        'يكشف الرجل كتفه الأيمن: يجعل وسط الرداء تحت إبطه الأيمن وطرفيه على كتفه الأيسر.',
      ),
      l(
        'Begin in line with the Black Stone. Kiss it or touch it if that is easy; if not, point towards it and say "Allahu Akbar". Never push anyone for it.',
        'हजर-ए-असवद की सीध से शुरू करें। आसानी हो तो चूमें या हाथ लगाएँ; वरना उसकी तरफ़ इशारा करके "अल्लाहु अकबर" कहें। इसके लिए किसी को धक्का न दें।',
        'حجرِ اسود کی سیدھ سے شروع کریں۔ آسانی ہو تو چومیں یا ہاتھ لگائیں؛ ورنہ اس کی طرف اشارہ کر کے "اللہ اکبر" کہیں۔ اس کے لیے کسی کو دھکا نہ دیں۔',
        'ابدأ من محاذاة الحجر الأسود، فقبّله أو المسه إن تيسّر، وإلا فأشر إليه وقل «الله أكبر»، ولا تزاحم أحدًا.',
      ),
      l(
        'Walk with the Kaaba on your left. From the Black Stone back to it is one round; there are seven.',
        'काबा आपके बाएँ हाथ की तरफ़ रहे। हजर-ए-असवद से चलकर वहीं वापस आना एक चक्कर है; कुल सात चक्कर।',
        'کعبہ آپ کے بائیں ہاتھ کی طرف رہے۔ حجرِ اسود سے چل کر وہیں واپس آنا ایک چکر ہے؛ کل سات چکر۔',
        'اجعل الكعبة عن يسارك، ومن الحجر الأسود إليه شوط، والأشواط سبعة.',
      ),
      l(
        'Go round outside the Hatim (the low curved wall): it is part of the Kaaba.',
        'हतीम (छोटी गोल दीवार) के बाहर से चक्कर लगाएँ: वह काबे का ही हिस्सा है।',
        'حطیم (چھوٹی گول دیوار) کے باہر سے چکر لگائیں: وہ کعبے کا ہی حصہ ہے۔',
        'طُف من خارج الحِجر (الحطيم) لأنه من الكعبة.',
      ),
      l(
        'Men walk briskly in the first three rounds where there is room, and at their usual pace in the last four.',
        'मर्द पहले तीन चक्करों में जगह हो तो तेज़ क़दम चलें, और बाक़ी चार में आम चाल से।',
        'مرد پہلے تین چکروں میں جگہ ہو تو تیز قدم چلیں، اور باقی چار میں عام چال سے۔',
        'يرمل الرجل في الأشواط الثلاثة الأولى إن تيسّر، ويمشي في الأربعة الباقية.',
      ),
      l(
        'Touch the Yemeni corner if it is easy; if not, walk on.',
        'रुक्न-ए-यमानी को आसानी से हो सके तो हाथ लगाएँ, वरना आगे बढ़ जाएँ।',
        'رکنِ یمانی کو آسانی سے ہو سکے تو ہاتھ لگائیں، ورنہ آگے بڑھ جائیں۔',
        'استلم الركن اليماني إن تيسّر، وإلا فامضِ.',
      ),
      l(
        'There is no fixed dua for each round: say any dua, dhikr or Quran, in your own language too. Between the Yemeni corner and the Black Stone say the dua below.',
        'हर चक्कर की कोई मुक़र्रर दुआ नहीं: अपनी ज़बान में भी जो दुआ, ज़िक्र या तिलावत चाहें करें। रुक्न-ए-यमानी और हजर-ए-असवद के बीच नीचे वाली दुआ पढ़ें।',
        'ہر چکر کی کوئی مقرر دعا نہیں: اپنی زبان میں بھی جو دعا، ذکر یا تلاوت چاہیں کریں۔ رکنِ یمانی اور حجرِ اسود کے درمیان نیچے والی دعا پڑھیں۔',
        'ليس لكل شوط دعاء معيّن: ادعُ واذكر الله واقرأ ما شئت. وبين الركن اليماني والحجر الأسود قل الدعاء الآتي.',
      ),
    ],
    say: [
      {
        ar: ar('rabbana-atina'),
        quran: true,
        when: l(
          'Between the Yemeni corner and the Black Stone',
          'रुक्न-ए-यमानी और हजर-ए-असवद के बीच',
          'رکنِ یمانی اور حجرِ اسود کے درمیان',
          'بين الركن اليماني والحجر الأسود',
        ),
        meaning: {
          en: 'Our Lord, give us good in this world and good in the Hereafter, and save us from the punishment of the Fire.',
          hi: 'ऐ हमारे रब! हमें दुनिया में भलाई दे और आख़िरत में भलाई दे, और हमें आग के अज़ाब से बचा।',
          ur: 'اے ہمارے رب! ہمیں دنیا میں بھلائی دے اور آخرت میں بھلائی دے، اور ہمیں آگ کے عذاب سے بچا۔',
        },
      },
    ],
    refs: [
      albani('abudawud', 1884, 'sahih'),
      bukhari(1603),
      bukhari(1613),
      bukhari(1584),
      bukhari(1617),
      bukhari(1609),
      albani('abudawud', 1892, 'hasan'),
      albani('tirmidhi', 960, 'sahih'),
    ],
  },
  {
    id: 'maqam',
    art: 'masjid-night',
    title: l(
      'Two rakats at Maqam Ibrahim',
      'मक़ाम-ए-इब्राहीम पर दो रकअत',
      'مقامِ ابراہیم پر دو رکعت',
      'ركعتان عند مقام إبراهيم',
    ),
    points: [
      l(
        'Cover both shoulders again and go towards Maqam Ibrahim with the verse below.',
        'दोनों कंधे ढक लें और नीचे वाली आयत पढ़ते हुए मक़ाम-ए-इब्राहीम की तरफ़ जाएँ।',
        'دونوں کندھے ڈھک لیں اور نیچے والی آیت پڑھتے ہوئے مقامِ ابراہیم کی طرف جائیں۔',
        'غطِّ كتفيك، وتوجّه إلى مقام إبراهيم قارئًا الآية الآتية.',
      ),
      l(
        'Pray two rakats behind it: in the first Al-Kafirun, in the second Al-Ikhlas. If it is crowded, pray them anywhere in the mosque.',
        'उसके पीछे दो रकअत पढ़ें: पहली में सूरह काफ़िरून, दूसरी में सूरह इख़्लास। भीड़ हो तो मस्जिद में कहीं भी पढ़ लें।',
        'اس کے پیچھے دو رکعت پڑھیں: پہلی میں سورۂ کافرون، دوسری میں سورۂ اخلاص۔ بھیڑ ہو تو مسجد میں کہیں بھی پڑھ لیں۔',
        'صلِّ خلفه ركعتين: في الأولى «الكافرون» وفي الثانية «الإخلاص»، وإن كان زحام ففي أي موضع من المسجد.',
      ),
    ],
    say: [
      {
        ar: texts.maqam,
        quran: true,
        when: l(
          'On the way to it (Al-Baqarah 125)',
          'उसकी तरफ़ जाते हुए (अल-बक़रह 125)',
          'اس کی طرف جاتے ہوئے (البقرہ 125)',
          'في الطريق إليه (البقرة 125)',
        ),
        meaning: {
          en: 'Take the place where Abraham stood as a place of prayer.',
          hi: 'और इब्राहीम के खड़े होने की जगह को नमाज़ की जगह बनाओ।',
          ur: 'اور ابراہیم کے کھڑے ہونے کی جگہ کو نماز کی جگہ بناؤ۔',
        },
      },
    ],
    refs: [q(2, 125), JABIR, bukhari(1627)],
  },
  {
    id: 'zamzam',
    art: 'zamzam',
    title: l('Zamzam', 'ज़मज़म', 'زمزم', 'زمزم'),
    points: [
      l(
        'Drink Zamzam well and ask Allah for what you wish: its water is for whatever it is drunk for.',
        'ज़मज़म जी भरकर पिएँ और दुआ करें: ज़मज़म का पानी उसी मक़सद के लिए है जिसके लिए पिया जाए।',
        'زمزم جی بھر کر پئیں اور دعا کریں: زمزم کا پانی اسی مقصد کے لیے ہے جس کے لیے پیا جائے۔',
        'اشرب من زمزم وادعُ بما شئت: ماء زمزم لما شُرب له.',
      ),
      l(
        'Then, if it is easy, touch the Black Stone once more, or point towards it, and go out to Safa.',
        'फिर आसानी हो तो एक बार और हजर-ए-असवद को हाथ लगाएँ या इशारा करें, और सफ़ा की तरफ़ चलें।',
        'پھر آسانی ہو تو ایک بار اور حجرِ اسود کو ہاتھ لگائیں یا اشارہ کریں، اور صفا کی طرف چلیں۔',
        'ثم استلم الحجر الأسود مرة أخرى إن تيسّر أو أشر إليه، واخرج إلى الصفا.',
      ),
    ],
    refs: [bukhari(1637), albani('ibnmajah', 3062, 'sahih'), JABIR],
  },
  {
    id: 'sai',
    art: 'safa',
    title: l(
      "Sa'i: Safa and Marwa",
      'सई: सफ़ा और मरवा',
      'سعی: صفا اور مروہ',
      'السعي بين الصفا والمروة',
    ),
    counter: 'sai',
    points: [
      l(
        'Near Safa say the verse below and "I begin with what Allah began with", then climb Safa and face the Kaaba.',
        'सफ़ा के क़रीब नीचे वाली आयत और "मैं वहीं से शुरू करता हूँ जहाँ से अल्लाह ने शुरू किया" पढ़ें, फिर सफ़ा पर चढ़कर काबे की तरफ़ रुख़ करें।',
        'صفا کے قریب نیچے والی آیت اور "میں وہیں سے شروع کرتا ہوں جہاں سے اللہ نے شروع کیا" پڑھیں، پھر صفا پر چڑھ کر کعبے کی طرف رخ کریں۔',
        'إذا دنوت من الصفا فاقرأ الآية الآتية وقل «أبدأ بما بدأ الله به»، ثم اصعد الصفا واستقبل الكعبة.',
      ),
      l(
        'Say "Allahu Akbar" and the dhikr below three times, with your own duas in between.',
        '"अल्लाहु अकबर" और नीचे वाला ज़िक्र तीन बार पढ़ें, और बीच-बीच में अपनी दुआएँ माँगें।',
        '"اللہ اکبر" اور نیچے والا ذکر تین بار پڑھیں، اور بیچ بیچ میں اپنی دعائیں مانگیں۔',
        'كبّر وقل الذكر الآتي ثلاث مرات، وادعُ بينها بما شئت.',
      ),
      l(
        'Walk to Marwa. Between the two green lights men run; women walk.',
        'मरवा की तरफ़ चलें। दोनों हरी बत्तियों के बीच मर्द दौड़ें; औरतें अपनी चाल से चलें।',
        'مروہ کی طرف چلیں۔ دونوں ہری بتیوں کے درمیان مرد دوڑیں؛ عورتیں اپنی چال سے چلیں۔',
        'امشِ إلى المروة، ويسعى الرجال بين العلمين الأخضرين، وتمشي النساء.',
      ),
      l(
        'On Marwa do as you did on Safa. That is one round; back to Safa is the second. The seventh ends at Marwa.',
        'मरवा पर वही करें जो सफ़ा पर किया। यह एक चक्कर हुआ; वापस सफ़ा तक दूसरा। सातवाँ चक्कर मरवा पर ख़त्म होगा।',
        'مروہ پر وہی کریں جو صفا پر کیا۔ یہ ایک چکر ہوا؛ واپس صفا تک دوسرا۔ ساتواں چکر مروہ پر ختم ہو گا۔',
        'افعل على المروة ما فعلت على الصفا، فذلك شوط، والعودة إلى الصفا شوط ثانٍ، وينتهي السابع بالمروة.',
      ),
    ],
    say: [
      {
        ar: texts.safa,
        quran: true,
        when: l(
          'Near Safa (Al-Baqarah 158)',
          'सफ़ा के क़रीब (अल-बक़रह 158)',
          'صفا کے قریب (البقرہ 158)',
          'عند الدنو من الصفا (البقرة 158)',
        ),
        meaning: {
          en: 'Safa and Marwa are among the signs of Allah.',
          hi: 'बेशक सफ़ा और मरवा अल्लाह की निशानियों में से हैं।',
          ur: 'بے شک صفا اور مروہ اللہ کی نشانیوں میں سے ہیں۔',
        },
      },
      {
        ar: texts.safaStart,
        when: l('Then', 'फिर', 'پھر', 'ثم'),
        meaning: {
          en: 'I begin with what Allah began with.',
          hi: 'मैं वहीं से शुरू करता हूँ जहाँ से अल्लाह ने शुरू किया।',
          ur: 'میں وہیں سے شروع کرتا ہوں جہاں سے اللہ نے شروع کیا۔',
        },
      },
      {
        ar: texts.safaDhikr,
        when: l(
          'On Safa and on Marwa, three times',
          'सफ़ा और मरवा पर, तीन बार',
          'صفا اور مروہ پر، تین بار',
          'على الصفا والمروة ثلاثًا',
        ),
        meaning: {
          en: 'There is no god but Allah alone, without partner. His is the kingdom and His is the praise, and He has power over all things. There is no god but Allah alone. He fulfilled His promise, helped His servant, and alone defeated the confederates.',
          hi: 'अल्लाह के सिवा कोई माबूद नहीं, वह अकेला है, उसका कोई शरीक नहीं। उसी की बादशाही है और उसी की तारीफ़, और वह हर चीज़ पर क़ादिर है। अल्लाह के सिवा कोई माबूद नहीं, वह अकेला है। उसने अपना वादा पूरा किया, अपने बंदे की मदद की, और अकेले ही सारे गिरोहों को शिकस्त दी।',
          ur: 'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ اسی کی بادشاہی ہے اور اسی کی تعریف، اور وہ ہر چیز پر قادر ہے۔ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے۔ اس نے اپنا وعدہ پورا کیا، اپنے بندے کی مدد کی، اور اکیلے ہی سارے گروہوں کو شکست دی۔',
        },
      },
    ],
    refs: [q(2, 158), JABIR, bukhari(1617), bukhari(1643)],
  },
  {
    id: 'hair',
    art: 'sitare',
    title: l(
      'Cutting the hair',
      'बाल कटवाना',
      'بال کٹوانا',
      'الحلق أو التقصير',
    ),
    points: [
      l(
        'Men shave the head, or shorten the hair all over. The Prophet ﷺ prayed again and again for those who shave, then for those who shorten.',
        'मर्द सर मुंडवाएँ, या पूरे सर के बाल छोटे कराएँ। नबी ﷺ ने बार-बार मुंडवाने वालों के लिए दुआ की, फिर छोटे कराने वालों के लिए।',
        'مرد سر منڈوائیں، یا پورے سر کے بال چھوٹے کرائیں۔ نبی ﷺ نے بار بار منڈوانے والوں کے لیے دعا کی، پھر چھوٹے کرانے والوں کے لیے۔',
        'يحلق الرجل رأسه أو يقصّر من جميع شعره. وقد دعا النبي ﷺ للمحلقين مرارًا ثم للمقصرين.',
      ),
      l(
        'Women do not shave: they cut about a fingertip from the end of their hair.',
        'औरतें सर नहीं मुंडवातीं: बालों के सिरे से उँगली के एक पोर के बराबर काट लें।',
        'عورتیں سر نہیں منڈواتیں: بالوں کے سرے سے انگلی کے ایک پور کے برابر کاٹ لیں۔',
        'لا تحلق المرأة، بل تقصّر من أطراف شعرها قدر أنملة.',
      ),
      l(
        'The ihram is over and the Umrah is complete. May Allah accept it.',
        'एहराम ख़त्म हुआ और उमरा मुकम्मल। अल्लाह क़ुबूल फ़रमाए।',
        'احرام ختم ہوا اور عمرہ مکمل۔ اللہ قبول فرمائے۔',
        'انتهى الإحرام وتمّت العمرة. تقبّل الله.',
      ),
    ],
    refs: [bukhari(1727), bukhari(1728), albani('abudawud', 1985, 'sahih')],
  },
  {
    id: 'women',
    art: 'house-night',
    title: l('For women', 'औरतों के लिए', 'عورتوں کے لیے', 'للنساء'),
    points: [
      l(
        'If the period begins, make the ihram all the same, and do everything except the tawaf until it is over and you have bathed.',
        'हैज़ आ जाए तब भी एहराम बाँध लें, और पाक होकर ग़ुस्ल करने तक तवाफ़ के सिवा बाक़ी सब कर सकती हैं।',
        'حیض آ جائے تب بھی احرام باندھ لیں، اور پاک ہو کر غسل کرنے تک طواف کے سوا باقی سب کر سکتی ہیں۔',
        'إن حاضت المرأة أحرمت، وفعلت كل شيء غير الطواف حتى تطهر وتغتسل.',
      ),
      l(
        "In an Umrah the sa'i comes after the tawaf, so wait with both. If your flight is near, ask a scholar what to do.",
        'उमरे में सई तवाफ़ के बाद होती है, इसलिए दोनों के लिए इंतिज़ार करें। वापसी क़रीब हो तो आलिम से पूछें।',
        'عمرے میں سعی طواف کے بعد ہوتی ہے، اس لیے دونوں کے لیے انتظار کریں۔ واپسی قریب ہو تو عالم سے پوچھیں۔',
        'والسعي في العمرة بعد الطواف، فتنتظر فيهما. وإن قرب سفرها سألت عالمًا.',
      ),
      l(
        'No brisk walk in the tawaf and no run between the green lights.',
        'न तवाफ़ में तेज़ चलना है, न हरी बत्तियों के बीच दौड़ना।',
        'نہ طواف میں تیز چلنا ہے، نہ ہری بتیوں کے درمیان دوڑنا۔',
        'لا رمل عليها في الطواف ولا سعي شديد بين العلمين.',
      ),
    ],
    refs: [bukhari(1650), muslim(1209, 2908)],
  },
  {
    id: 'madina',
    art: 'masjid',
    title: l(
      'Visiting Madinah',
      'मदीना मुनव्वरा की हाज़िरी',
      'مدینہ منورہ کی حاضری',
      'زيارة المدينة المنورة',
    ),
    points: [
      l(
        "It is not a part of the Umrah, but a great blessing: a prayer in the Prophet's mosque ﷺ is better than a thousand elsewhere, except in Masjid al-Haram.",
        'यह उमरे का हिस्सा नहीं, मगर बड़ी सआदत है: मस्जिद-ए-नबवी की एक नमाज़, मस्जिद-ए-हराम के सिवा, दूसरी मस्जिदों की हज़ार नमाज़ों से बेहतर है।',
        'یہ عمرے کا حصہ نہیں، مگر بڑی سعادت ہے: مسجدِ نبوی کی ایک نماز، مسجدِ حرام کے سوا، دوسری مسجدوں کی ہزار نمازوں سے بہتر ہے۔',
        'ليست من العمرة لكنها فضل عظيم: صلاة في المسجد النبوي خير من ألف صلاة فيما سواه إلا المسجد الحرام.',
      ),
      l(
        'Between his house and his pulpit is a garden of the gardens of Paradise.',
        'आप ﷺ के घर और मिंबर के बीच की जगह जन्नत के बाग़ों में से एक बाग़ है।',
        'آپ ﷺ کے گھر اور منبر کے درمیان کی جگہ جنت کے باغوں میں سے ایک باغ ہے۔',
        'ما بين بيته ومنبره ﷺ روضة من رياض الجنة.',
      ),
      l(
        'Greet the Prophet ﷺ with salam and durood, with respect and in a low voice: he answers the salam of whoever greets him.',
        'नबी ﷺ की बारगाह में अदब से, धीमी आवाज़ में सलाम और दुरूद पेश करें: आप ﷺ सलाम का जवाब देते हैं।',
        'نبی ﷺ کی بارگاہ میں ادب سے، دھیمی آواز میں سلام اور درود پیش کریں: آپ ﷺ سلام کا جواب دیتے ہیں۔',
        'سلّم على النبي ﷺ وصلِّ عليه بأدب وصوت خفيض، فإنه يرد السلام على من سلّم عليه.',
      ),
      l(
        'Pray in the mosque of Quba: a prayer there is like an Umrah.',
        'मस्जिद-ए-क़ुबा में नमाज़ पढ़ें: वहाँ की नमाज़ उमरे जैसी है।',
        'مسجدِ قبا میں نماز پڑھیں: وہاں کی نماز عمرے جیسی ہے۔',
        'صلِّ في مسجد قباء: فالصلاة فيه كعمرة.',
      ),
    ],
    refs: [
      bukhari(1190),
      bukhari(1196),
      q(49, 2, 3),
      albani('abudawud', 2041, 'hasan'),
      albani('tirmidhi', 324, 'sahih'),
    ],
  },
];

/* ------------------------------ The user's own ------------------------------ */

export const EMPTY_UMRAH: UmrahState = { done: [], tawaf: 0, sai: 0 };

/** One round more, or one less when a tap was too many; seven at most. */
export const countRound = (
  s: UmrahState,
  of: 'tawaf' | 'sai',
  by: 1 | -1,
): UmrahState => ({ ...s, [of]: Math.max(0, Math.min(ROUNDS, s[of] + by)) });

export const toggleStep = (s: UmrahState, id: string): UmrahState => ({
  ...s,
  done: s.done.includes(id) ? s.done.filter(x => x !== id) : [...s.done, id],
});

/** The way of a sa'i round, from 1: out from Safa on the odd ones, back on the even. */
export const fromSafa = (round: number) => round % 2 === 1;
