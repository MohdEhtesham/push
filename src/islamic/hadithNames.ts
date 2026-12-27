import type { HadithSection, Lang } from './types';

/**
 * The names of the hadith books' chapters in Hindi, Urdu and Arabic, written for this app (the
 * Hadith API has them in English only). Many chapters are about the same thing in several
 * books, so each name is written once here and the books below point to it.
 */
const NAMES = `
wahy|वही की शुरुआत|وحی کا آغاز|بدء الوحي
iman|ईमान|ایمان|الإيمان
ilm|इल्म|علم|العلم
wudu|वुज़ू|وضو|الوضوء
taharat|तहारत (पाकी)|طہارت (پاکی)|الطهارة
taharatSunnah|तहारत और उसकी सुन्नतें|طہارت اور اس کی سنتیں|الطهارة وسننها
water|पानी|پانی|المياه
ghusl|ग़ुस्ल|غسل|الغسل
ghuslTayammum|ग़ुस्ल और तयम्मुम|غسل اور تیمم|الغسل والتيمم
hayd|हैज़|حیض|الحيض
haydIstihada|हैज़ और इस्तिहाज़ा|حیض اور استحاضہ|الحيض والاستحاضة
tayammum|तयम्मुम|تیمم|التيمم
salat|नमाज़|نماز|الصلاة
salatTimes|नमाज़ के औक़ात|نماز کے اوقات|مواقيت الصلاة
adhan|अज़ान|اذان|الأذان
adhanSunnah|अज़ान और उसकी सुन्नतें|اذان اور اس کی سنتیں|الأذان والسنة فيه
masjids|मस्जिदें|مساجد|المساجد
masjidsPlaces|मस्जिदें और नमाज़ की जगहें|مساجد اور نماز کی جگہیں|المساجد ومواضع الصلاة
masjidsJamaat|मस्जिदें और जमाअत|مساجد اور جماعت|المساجد والجماعات
qibla|क़िबला|قبلہ|القبلة
imamat|इमामत|امامت|الإمامة
iftitah|नमाज़ की शुरुआत|نماز کا آغاز|الافتتاح
iqamatSalat|नमाज़ क़ायम करना और उसकी सुन्नतें|نماز قائم کرنا اور اس کی سنتیں|إقامة الصلاة والسنة فيها
tatbiq|रुकूअ और सजदे का तरीक़ा (ततबीक़)|رکوع اور سجدے کا طریقہ (تطبیق)|التطبيق
jamaat|जमाअत की नमाज़|جماعت کی نماز|صلاة الجماعة
jumua|जुमा|جمعہ|الجمعة
khawf|ख़ौफ़ की नमाज़|خوف کی نماز|صلاة الخوف
eids|दोनों ईदें|عیدین|العيدين
witr|वित्र|وتر|الوتر
witrDetail|नमाज़: वित्र के मसाइल|نماز: وتر کے مسائل|الصلاة: تفريع أبواب الوتر
istisqa|बारिश की दुआ (इस्तिस्क़ा)|بارش کی دعا (استسقاء)|الاستسقاء
kusuf|सूरज और चाँद ग्रहण की नमाज़|سورج اور چاند گرہن کی نماز|الكسوف
sajdaTilawat|तिलावत के सजदे|تلاوت کے سجدے|سجود القرآن
qasr|सफ़र में नमाज़ क़स्र करना|سفر میں نماز قصر کرنا|تقصير الصلاة
musafir|मुसाफ़िर की नमाज़|مسافر کی نماز|صلاة المسافرين
safar|सफ़र|سفر|السفر
tahajjud|तहज्जुद|تہجد|التهجد
qiyam|रात की नमाज़ और दिन के नफ़्ल|رات کی نماز اور دن کے نوافل|قيام الليل وتطوع النهار
nafl|नमाज़: नफ़्ल नमाज़ें|نماز: نفل نمازیں|الصلاة: التطوع
ramadanSalat|रमज़ान की नमाज़|رمضان کی نماز|الصلاة في رمضان
taraweeh|तरावीह|تراویح|صلاة التراويح
masjidFazilat|मक्का और मदीना की मस्जिद में नमाज़ की फ़ज़ीलत|مکہ اور مدینہ کی مسجد میں نماز کی فضیلت|فضل الصلاة في مسجد مكة والمدينة
salatActs|नमाज़ के दौरान काम|نماز کے دوران کام|العمل في الصلاة
sahw|नमाज़ में भूल (सह्व)|نماز میں بھول (سہو)|السهو
janaiz|जनाज़े|جنازے|الجنائز
zakat|ज़कात|زکوٰۃ|الزكاة
sadaqa|सदक़ा|صدقہ|الصدقة
sadaqat|सदक़े|صدقات|الصدقات
hajj|हज|حج|الحج
manasik|हज के अरकान (मनासिक)|حج کے مناسک|المناسك
umra|उमरा|عمرہ|العمرة
muhsar|हज से रोक दिया गया शख़्स|جسے حج سے روک دیا جائے|المحصر
jazaSayd|एहराम में शिकार का बदला|احرام میں شکار کا بدلہ|جزاء الصيد
madinaFazilat|मदीना की फ़ज़ीलतें|مدینہ کی فضیلتیں|فضائل المدينة
madina|मदीना|مدینہ|المدينة
sawm|रोज़ा|روزہ|الصوم
laylatulQadr|शबे क़द्र की फ़ज़ीलत|شبِ قدر کی فضیلت|فضل ليلة القدر
itikaf|एतिकाफ़|اعتکاف|الاعتكاف
buyu|ख़रीद-फ़रोख़्त|خرید و فروخت|البيوع
salam|सलम (पेशगी क़ीमत वाला सौदा)|سلم (پیشگی قیمت والا سودا)|السلم
shufa|शुफ़आ (पड़ोसी या साझी का पहला हक़)|شفعہ|الشفعة
ijara|मज़दूरी और किराया|مزدوری اور کرایہ|الإجارة
landRent|ज़मीन किराए पर देना|زمین کرائے پر دینا|كراء الأرض
hawala|क़र्ज़ दूसरे के ज़िम्मे करना (हवाला)|قرض دوسرے کے ذمے کرنا (حوالہ)|الحوالة
kafala|ज़मानत (कफ़ालत)|ضمانت (کفالت)|الكفالة
wakala|वकालत (नुमाइंदा बनाना)|وکالت|الوكالة
muzaraa|खेती-बाड़ी|کھیتی باڑی|المزارعة
musaqat|बाग़ बटाई पर देना (मुसाक़ात)|باغ بٹائی پر دینا (مساقات)|المساقاة
waterShare|पानी की तक़सीम|پانی کی تقسیم|المساقاة والشرب
qirad|मुज़ारबत (नफ़े में साझेदारी)|مضاربت (قراض)|القراض
loans|क़र्ज़ लेना, अदा करना और दिवालिया होना|قرض لینا، ادا کرنا اور دیوالیہ ہونا|الاستقراض وأداء الديون والحجر والتفليس
khusumat|झगड़े और मुक़दमे|جھگڑے اور مقدمے|الخصومات
luqata|गिरी-पड़ी चीज़ (लुक़ता)|گری پڑی چیز (لقطہ)|اللقطة
mazalim|ज़ुल्म और हक़ मारना|ظلم اور حق مارنا|المظالم
sharika|साझेदारी|شراکت|الشركة
rahn|रहन (गिरवी)|رہن (گروی)|الرهن
itq|ग़ुलाम आज़ाद करना|غلام آزاد کرنا|العتق
itqWala|ग़ुलाम आज़ाद करना और वला|غلام آزاد کرنا اور ولاء|العتق والولاء
mukatab|मुकातब (क़ीमत देकर आज़ाद होने वाला ग़ुलाम)|مکاتب|المكاتب
mudabbar|मुदब्बर (मालिक की मौत के बाद आज़ाद ग़ुलाम)|مدبر|المدبر
hiba|हिबा (तोहफ़े)|ہبہ (تحفے)|الهبة
nahl|अतिय्या (तोहफ़ा देना)|عطیہ (تحفہ دینا)|النحل
walaHiba|वला और हिबा|ولاء اور ہبہ|الولاء والهبة
ruqba|रुक़्बा (उम्र भर के लिए दी हुई चीज़)|رقبیٰ|الرقبى
waqf|वक़्फ़|وقف|الأحباس
shahadat|गवाहियाँ|گواہیاں|الشهادات
sulh|सुलह|صلح|الصلح
shurut|शर्तें|شرطیں|الشروط
wasaya|वसीयतें|وصیتیں|الوصايا
faraid|विरासत के हिस्से (फ़राइज़)|وراثت کے حصے (فرائض)|الفرائض
jihad|जिहाद|جہاد|الجهاد
jihadSiyar|जिहाद और ग़ज़वात|جہاد اور غزوات|الجهاد والسير
siyar|फ़ौजी मुहिमें (सियर)|فوجی مہمات (سیر)|السير
jihadFazilat|जिहाद की फ़ज़ीलतें|جہاد کی فضیلتیں|فضائل الجهاد
khumus|ख़ुमुस (ग़नीमत का पाँचवाँ हिस्सा)|خمس (غنیمت کا پانچواں حصہ)|فرض الخمس
fay|फ़य (बिना जंग मिला माल) की तक़सीम|فے (بغیر جنگ ملا مال) کی تقسیم|قسم الفيء
kharaj|ख़िराज, फ़य और हुकूमत|خراج، فے اور امارت|الخراج والفيء والإمارة
jizya|जिज़्या और सुलह का मुआहदा|جزیہ اور صلح کا معاہدہ|الجزية والموادعة
imara|हुकूमत और सरदारी|امارت و حکومت|الإمارة
baya|बैअत|بیعت|البيعة
creation|मख़लूक़ की शुरुआत|مخلوق کی ابتدا|بدء الخلق
prophets|अंबिया अलैहिमुस्सलाम|انبیاء علیہم السلام|أحاديث الأنبياء
manaqib|फ़ज़ीलतें और ख़ूबियाँ|فضائل و مناقب|المناقب
fazail|नबी ﷺ की फ़ज़ीलतें|نبی ﷺ کے فضائل|الفضائل
sahaba|सहाबा की फ़ज़ीलतें|صحابہ کے فضائل|فضائل الصحابة
ansar|अंसार की फ़ज़ीलतें|انصار کے فضائل|مناقب الأنصار
maghazi|ग़ज़वात|غزوات|المغازي
tafsir|क़ुरआन की तफ़सीर|قرآن کی تفسیر|التفسير
quranFazail|क़ुरआन की फ़ज़ीलतें|قرآن کے فضائل|فضائل القرآن
quran|क़ुरआन|قرآن|القرآن
qiraat|क़ुरआन की क़िराअतें|قرآن کی قراءتیں|الحروف والقراءات
qiraatT|क़िराअतें|قراءتیں|القراءات
nikah|निकाह|نکاح|النكاح
rada|दूध पिलाना (रज़ाअत)|دودھ پلانا (رضاعت)|الرضاع
talaq|तलाक़|طلاق|الطلاق
talaqLian|तलाक़ और लिआन|طلاق اور لعان|الطلاق واللعان
lian|लिआन|لعان|اللعان
nafaqat|घर वालों का ख़र्च|گھر والوں کا خرچ|النفقات
women|औरतों के साथ अच्छा सुलूक|عورتوں کے ساتھ حسنِ سلوک|عشرة النساء
atima|खाने|کھانے|الأطعمة
aqiqa|अक़ीक़ा|عقیقہ|العقيقة
fara|फ़रअ और अतीरा (जाहिलियत की क़ुर्बानियाँ)|فرع اور عتیرہ|الفرع والعتيرة
saydZabh|शिकार और ज़बह|شکار اور ذبح|الصيد والذبائح
saydZabhEat|शिकार, ज़बह और हलाल जानवर|شکار، ذبح اور حلال جانور|الصيد والذبائح وما يؤكل من الحيوان
sayd|शिकार|شکار|الصيد
zabh|ज़बह|ذبح|الذبائح
adahi|क़ुर्बानी|قربانی|الأضاحي
ashriba|पीने की चीज़ें|پینے کی چیزیں|الأشربة
patients|बीमार और उनकी इयादत|بیمار اور ان کی عیادت|المرضى
tibb|दवा और इलाज|دوا اور علاج|الطب
evilEye|बुरी नज़र|نظرِ بد|العين
kahana|कहानत और बदशगुनी|کہانت اور بدشگونی|الكهانة والتطير
libas|लिबास|لباس|اللباس
libasZina|लिबास और ज़ीनत|لباس اور زینت|اللباس والزينة
zina|ज़ीनत (सजना-सँवरना)|زینت|الزينة
hammam|हम्माम|حمام|الحمام
hair|बाल|بال|الشعر
tarajjul|बाल सँवारना|بال سنوارنا|الترجل
khatam|अंगूठी|انگوٹھی|الخاتم
adab|आदाब|آداب|الأدب
adabMuslim|आदाब और नाम रखना|آداب اور نام رکھنا|الآداب
birr|नेकी, अख़्लाक़ और रिश्तेदारी निभाना|نیکی، اخلاق اور صلہ رحمی|البر والصلة والآداب
husnKhulq|अच्छे अख़्लाक़|حسنِ اخلاق|حسن الخلق
salamGreet|सलाम|سلام|السلام
istizan|इजाज़त लेना|اجازت لینا|الاستئذان
alfaz|सही अल्फ़ाज़ बोलना|درست الفاظ بولنا|الألفاظ من الأدب
kalam|बातचीत|گفتگو|الكلام
poetry|शेर-शायरी|شعر و شاعری|الشعر
amthal|मिसालें|مثالیں|الأمثال
duas|दुआएँ|دعائیں|الدعوات
zikrDua|ज़िक्र, दुआ, तौबा और इस्तिग़फ़ार|ذکر، دعا، توبہ اور استغفار|الذكر والدعاء والتوبة والاستغفار
istiadha|अल्लाह की पनाह माँगना|اللہ کی پناہ مانگنا|الاستعاذة
mazlumDua|मज़लूम की दुआ|مظلوم کی دعا|دعوة المظلوم
riqaq|दिल नर्म करने वाली बातें|دل نرم کرنے والی باتیں|الرقاق
zuhd|ज़ुह्द (दुनिया से बेरग़बती)|زہد (دنیا سے بے رغبتی)|الزهد
zuhdRiqaq|ज़ुह्द और दिल की नर्मी|زہد اور دل کی نرمی|الزهد والرقائق
tawba|तौबा|توبہ|التوبة
qadar|तक़दीर|تقدیر|القدر
oaths|क़समें और मन्नतें|قسمیں اور منتیں|الأيمان والنذور
aymanM|क़समें|قسمیں|الأيمان
nudhur|मन्नतें|منتیں|النذر
nudhurAyman|मन्नतें और क़समें|منتیں اور قسمیں|النذور والأيمان
kaffara|क़सम का कफ़्फ़ारा|قسم کا کفارہ|كفارات الأيمان
kaffarat|कफ़्फ़ारे|کفارے|الكفارات
hudud|हुदूद (शरई सज़ाएँ)|حدود (شرعی سزائیں)|الحدود
diyat|दियत (ख़ून-बहा)|دیت (خون بہا)|الديات
qasama|क़सामत (क़त्ल के मुक़दमे की क़समें)|قسامت|القسامة
qasamaDiyat|क़सामत, क़िसास और दियत|قسامت، قصاص اور دیت|القسامة والقصاص والديات
qasamaMuharib|क़सामत, लुटेरे, क़िसास और दियत|قسامت، محاربین، قصاص اور دیت|القسامة والمحاربين والقصاص والديات
bloodshed|ख़ून बहाने की हुर्मत|خون بہانے کی حرمت|تحريم الدم
thief|चोर का हाथ काटना|چور کا ہاتھ کاٹنا|قطع السارق
murtad|मुर्तद|مرتدین|استتابة المرتدين
ikrah|ज़बरदस्ती मजबूर करना|زبردستی مجبور کرنا|الإكراه
hiyal|हीले|حیلے|الحيل
dreams|ख़्वाबों की ताबीर|خوابوں کی تعبیر|تعبير الرؤيا
dreamsM|ख़्वाब|خواب|الرؤيا
fitan|फ़ितने|فتنے|الفتن
fitanSaat|फ़ितने और क़यामत की निशानियाँ|فتنے اور قیامت کی نشانیاں|الفتن وأشراط الساعة
fitanMalahim|फ़ितने और बड़ी जंगें|فتنے اور بڑی جنگیں|الفتن والملاحم
malahim|बड़ी जंगें|بڑی جنگیں|الملاحم
mahdi|इमाम महदी|امام مہدی|المهدي
ahkam|अहकाम और फ़ैसले|احکام اور فیصلے|الأحكام
qada|क़ज़ा (अदालती फ़ैसले)|قضا (عدالتی فیصلے)|الأقضية
qadiAdab|क़ाज़ियों के आदाब|قاضیوں کے آداب|آداب القضاة
tamanni|आरज़ू और तमन्ना|آرزو اور تمنا|التمني
ahad|एक सच्चे शख़्स की ख़बर मानना|ایک سچے شخص کی خبر ماننا|أخبار الآحاد
itisam|क़ुरआन और सुन्नत को मज़बूती से थामना|قرآن و سنت کو مضبوطی سے تھامنا|الاعتصام بالكتاب والسنة
tawhid|तौहीद|توحید|التوحيد
sunnah|सुन्नत|سنت|السنة
munafiqin|मुनाफ़िक़ों की निशानियाँ और उनके अहकाम|منافقین کی صفات اور ان کے احکام|صفات المنافقين وأحكامهم
qiyama|क़यामत, जन्नत और दोज़ख़ का बयान|قیامت، جنت اور دوزخ کا بیان|صفة القيامة والجنة والنار
qiyamaRiqaq|क़यामत का बयान, दिल की नर्मी और परहेज़गारी|قیامت کا بیان، دل کی نرمی اور پرہیزگاری|صفة القيامة والرقائق والورع
jannat|जन्नत का बयान|جنت کا بیان|صفة الجنة
jannatPeople|जन्नत, उसकी नेमतें और जन्नत वाले|جنت، اس کی نعمتیں اور اہلِ جنت|الجنة وصفة نعيمها وأهلها
jahannam|जहन्नम का बयान|جہنم کا بیان|صفة جهنم
horses|घोड़े, दौड़ और तीरंदाज़ी|گھوڑے، دوڑ اور تیر اندازی|الخيل والسبق والرمي
nabiSifat|नबी ﷺ का हुलिया मुबारक|نبی ﷺ کا حلیہ مبارک|صفة النبي ﷺ
nabiNames|नबी ﷺ के मुबारक नाम|نبی ﷺ کے مبارک نام|أسماء النبي ﷺ
jami|मुतफ़र्रिक़ बातें|متفرق باتیں|الجامع
nawawi|इमाम नववी की चालीस हदीसें|امام نووی کی چالیس حدیثیں|الأربعون النووية
qudsi|चालीस हदीसे क़ुदसी|چالیس احادیثِ قدسی|أربعون حديثًا قدسيًا
dehlawi|शाह वलीउल्लाह देहलवी की चालीस हदीसें|شاہ ولی اللہ دہلوی کی چالیس حدیثیں|أربعون الشاه ولي الله الدهلوي
`;

type Names = Record<Exclude<Lang, 'en'>, string>;

const BY_KEY: Record<string, Names> = {};
NAMES.trim()
  .split('\n')
  .forEach(line => {
    const [key, hi, ur, ar] = line.split('|');
    BY_KEY[key] = { hi, ur, ar };
  });

/** Each book's chapters by their number, chapter 1 first (0, "other hadiths", has its own name). */
const CHAPTERS: Record<string, string> = {
  bukhari:
    'wahy iman ilm wudu ghusl hayd tayammum salat salatTimes adhan ' +
    'jumua khawf eids witr istisqa kusuf sajdaTilawat qasr tahajjud masjidFazilat ' +
    'salatActs sahw janaiz zakat hajj umra muhsar jazaSayd madinaFazilat sawm ' +
    'taraweeh laylatulQadr itikaf buyu salam shufa ijara hawala kafala wakala ' +
    'muzaraa waterShare loans khusumat luqata mazalim sharika rahn itq mukatab ' +
    'hiba shahadat sulh shurut wasaya jihad khumus jizya creation prophets ' +
    'manaqib sahaba ansar maghazi tafsir quranFazail nikah talaq nafaqat atima ' +
    'aqiqa saydZabh adahi ashriba patients tibb libas adab istizan duas ' +
    'riqaq qadar oaths kaffara faraid hudud diyat murtad ikrah hiyal ' +
    'dreams fitan ahkam tamanni ahad itisam tawhid',
  muslim:
    'iman taharat hayd salat masjidsPlaces musafir jumua eids istisqa kusuf ' +
    'janaiz zakat sawm itikaf hajj nikah rada talaq lian itq ' +
    'buyu musaqat faraid hiba wasaya nudhur aymanM qasamaMuharib hudud qada ' +
    'luqata jihadSiyar imara saydZabhEat adahi ashriba libasZina adabMuslim salamGreet alfaz ' +
    'poetry dreamsM fazail sahaba birr qadar ilm zikrDua riqaq tawba ' +
    'munafiqin qiyama jannatPeople fitanSaat zuhdRiqaq tafsir',
  abudawud:
    'taharat salat istisqa qasr nafl ramadanSalat sajdaTilawat witrDetail zakat luqata ' +
    'manasik nikah talaq sawm jihad adahi sayd wasaya faraid kharaj ' +
    'janaiz oaths buyu ijara qada ilm ashriba atima tibb kahana ' +
    'itq qiraat hammam libas tarajjul khatam fitanMalahim mahdi malahim hudud ' +
    'diyat sunnah adab',
  tirmidhi:
    'taharat salat witr jumua eids safar zakat sawm hajj janaiz ' +
    'nikah rada talaqLian buyu ahkam diyat hudud sayd adahi nudhurAyman ' +
    'siyar jihadFazilat jihad libas atima ashriba birr tibb faraid wasaya ' +
    'walaHiba qadar fitan dreamsM shahadat zuhd qiyamaRiqaq jannat jahannam iman ' +
    'ilm istizan adab amthal quranFazail qiraatT tafsir duas manaqib',
  nasai:
    'taharat water haydIstihada ghuslTayammum salat salatTimes adhan masjids qibla imamat ' +
    'iftitah tatbiq sahw jumua qasr kusuf istisqa khawf eids qiyam ' +
    'janaiz sawm zakat hajj jihad nikah talaq horses waqf wasaya ' +
    'nahl hiba ruqba umra muzaraa women bloodshed fay baya aqiqa ' +
    'fara saydZabh adahi buyu qasamaDiyat thief iman zina qadiAdab istiadha ' +
    'ashriba',
  ibnmajah:
    'taharatSunnah salat adhanSunnah masjidsJamaat iqamatSalat janaiz sawm zakat nikah talaq ' +
    'kaffarat buyu ahkam hiba sadaqat rahn shufa luqata itq hudud ' +
    'diyat wasaya faraid jihad manasik adahi zabh sayd atima ashriba ' +
    'tibb libas adab duas dreams fitan zuhd',
  malik:
    'salatTimes taharat salat sahw jumua ramadanSalat tahajjud jamaat qasr eids ' +
    'khawf kusuf istisqa qibla quran janaiz zakat sawm itikaf hajj ' +
    'jihad nudhurAyman adahi zabh sayd aqiqa faraid nikah talaq rada ' +
    'buyu qirad musaqat landRent shufa qada wasaya itqWala mukatab mudabbar ' +
    'hudud ashriba diyat qasama madina qadar husnKhulq libas nabiSifat evilEye ' +
    'hair dreamsM salamGreet jami baya kalam jahannam sadaqa ilm mazlumDua ' +
    'nabiNames',
  nawawi: 'nawawi',
  qudsi: 'qudsi',
  dehlawi: 'dehlawi',
};

const KEYS: Record<string, string[]> = {};
Object.entries(CHAPTERS).forEach(([book, keys]) => {
  KEYS[book] = keys.split(' ');
});

/** A chapter's name in every language but English, or null for "other hadiths" (number 0). */
export const chapterNames = (book: string, id: number): Names | null =>
  BY_KEY[KEYS[book]?.[id - 1] ?? ''] ?? null;

/** A chapter's name in the app's language; for chapter 0 the caller has the words. */
export const chapterName = (book: string, s: HadithSection, lang: Lang) =>
  lang === 'en' ? s.name : chapterNames(book, s.id)?.[lang] ?? s.name;

/** How many chapters each book has names for, and names no book uses (checked by the tests). */
export const chapterCount = (book: string) => KEYS[book]?.length ?? 0;
export const unusedChapterNames = () => {
  const used = new Set(Object.values(KEYS).flat());
  return Object.keys(BY_KEY).filter(k => !used.has(k));
};
