import React from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { Card, Row, UIText } from '../components/ui';
import { NASHEEDS } from '../nasheeds';
import { RECITATION_LICENCE_URL } from '../recitation';
import { colors } from '../theme';

// The same name as the launcher label (android/app/src/main/res/values/strings.xml).
const APP_NAME = 'IslamicNoor';
const APP_ICON = require('../assets/app-icon.png');

// Credits stay in English: they name the original works and their licence terms.
const SOURCES = [
  {
    key: 'srcQuran',
    name: 'Tanzil Project',
    detail:
      'Uthmani Quran text, Creative Commons Attribution 3.0. Shown word for word, unchanged.',
    url: 'https://tanzil.net',
  },
  {
    key: 'srcTranslations',
    name: 'Tanzil translations, via AlQuran Cloud',
    detail:
      'English: Saheeh International · Urdu: Kanz-ul-Iman (see below) and Fateh Muhammad Jalandhry · Hindi: Suhel Farooq Khan & Saifur Rahman Nadwi · Arabic: Tafsir al-Muyassar. Tanzil provides these for non-commercial use.',
    url: 'https://alquran.cloud',
  },
  {
    key: 'srcStreamTr',
    name: 'QuranEnc.com, Encyclopedia of the Translations of the Meanings of the Noble Quran',
    detail:
      'English: Noor International Center · Urdu: Muhammad Ibrahim Junagarhi · Hindi: Azizul Haq Al-Omari. QuranEnc allows re-publishing its translations unchanged, naming the publisher, the source and the version; the screen names all three. Footnotes are not shown.',
    url: 'https://quranenc.com',
  },
  {
    key: 'srcKanz',
    name: 'Kanz-ul-Iman, by Imam Ahmad Raza Khan (1856–1921)',
    detail:
      "His Urdu translation of the Quran. Its translator died in 1921, so it is in the public domain: nobody holds a copyright on it. The text is the Tanzil Project's (ur.kanzuliman), served by AlQuran Cloud, shown unchanged.",
    url: 'https://tanzil.net/trans/',
  },
  {
    key: 'srcRecitation',
    name: "Sheikh Ali Al-Huthify, recorded by the King Fahd Glorious Qur'an Printing Complex",
    detail:
      "Hafs 'an 'Asim. The Complex offers its recordings \"for their free general use in computer apps, broadcasting channels, internet websites\" (its usage licence; the link opens an archived copy, as the Complex's new site has no audio page yet). The app plays the same recording verse by verse from EveryAyah.com.",
    url: RECITATION_LICENCE_URL,
  },
  {
    key: 'srcHadith',
    name: 'Hadith API by fawazahmed0',
    detail:
      "Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah, Muwatta Malik, 40 Nawawi, 40 Qudsi, 40 Shah Waliullah. Released into the public domain (Unlicense).",
    url: 'https://github.com/fawazahmed0/hadith-api',
  },
  {
    key: 'encTitle',
    name: 'HadeethEnc.com, Encyclopedia of Translated Prophetic Hadiths',
    detail:
      "The hadiths by subject in Hindi, Urdu, English and Arabic, with their grades, explanations and lessons, shown unchanged. HadeethEnc allows showing and keeping them in an app, naming HadeethEnc.com. Four are left out: one it grades weak, one with a weak report in it, and two it gives no ruling of its own for.",
    url: 'https://hadeethenc.com',
  },
  {
    key: 'srcDuas',
    name: 'Duas, word for word from the Quran and the hadith books',
    detail:
      "A program copied each dua's Arabic, unchanged and with its vowel marks, from the two texts above: Tanzil's Uthmani Quran and the Hadith API. Only Bukhari and Muslim, and hadiths of Abu Dawud, Tirmidhi and Ibn Majah that Al-Albani graded sahih or hasan (his grades as the Hadith API gives them). Under a Quran dua the app shows a published translation of its verse, named beside it. The meanings of hadith duas in English, Hindi and Urdu were written for this app from the Arabic; a dua's source opens the full hadith. The pictures of the kinds of dua were drawn for the app and show no living beings.",
    url: 'https://github.com/fawazahmed0/hadith-api',
  },
  {
    key: 'srcLibrary',
    name: 'The story library, written for this app',
    detail:
      "The books of stories (prophets, Adam from beginning to end, Seerah, miracles and character of the Prophet ﷺ, Companions, righteous women, stories from the hadith, lessons of the Quran, stories for children) were written for this app in Hindi, from the Quran and the hadith books: Bukhari and Muslim first, and hadiths of Abu Dawud, Tirmidhi, Nasa'i and Ibn Majah only as Al-Albani graded them sahih or hasan (his grades as the Hadith API gives them). Where only the books of the Seerah (Ibn Hisham, Ibn Sa'd, Musnad Ahmad) tell a part, the story says so. Every story lists its sources, which open the verse or the hadith in the app. Its pictures were drawn for the app and show no living beings.",
    url: 'https://github.com/fawazahmed0/hadith-api',
  },
  {
    key: 'srcKids',
    name: "The children's lessons, games and quiz, written for this app",
    detail:
      "Letters, wudu, salah, duas, hadiths, manners, the life of the Prophet ﷺ and questions, in Hindi, naming their verses and hadiths. Salah is shown as the Hanafi school teaches it. The Arabic of the prayer and the duas is the same as in the app's duas; the six kalimas, a teaching tradition of the subcontinent whose words mostly come from hadiths, are as islamtics.com prints them, compared with a second site. The short surahs are read by Sheikh Ali Al-Huthify (see above). The Arabic of the forty short hadiths and of the azan is cut word for word from the hadith books, and the words of the qaida from the Quran. The words of Iman-e-Mujmal and Iman-e-Mufassal, a teaching tradition too, were compared with equranekareem.com, and Dua-e-Qunoot, as the Hanafi school reads it, is as islamtics.com prints it, compared with askimam on islamqa.org. The names of fourteen letters are heard in the verses that open with them; the app gives no sound for the others: learn them from a teacher. The colouring sheets, games and pictures were made for this app.",
    url: 'https://islamtics.com/6-kalimas-transliteration-arabic-meaning/',
  },
  {
    key: 'srcWorship',
    name: 'The Umrah guide and the zakat page, written for this app',
    detail:
      "Written in four languages from the Quran and the hadith books: Bukhari and Muslim first, others only as Al-Albani graded them sahih or hasan (his grades as the Hadith API gives them). Each step and each rule names its sources, which open in the app, and the Arabic to say is copied from the same texts. No scholar has checked them yet: they are a help, not a fatwa. The schools differ on some points, so ask a scholar of your own school. The weight of the nisab is given in the two ways it is commonly reckoned: 87.48 g of gold or 612.36 g of silver in India and Pakistan, 85 g or 595 g in the Arab countries. The prices are the ones you type.",
    url: 'https://github.com/fawazahmed0/hadith-api',
  },
  {
    key: 'voiceStudio',
    name: 'Pocket TTS Hindi, by Saryps Labs',
    detail:
      'The AI voice that reads Hindi text, on the phone itself. Based on Kyutai Pocket TTS (MIT) and trained with AI4Bharat IndicVoices and Kathbath data (CC BY 4.0). Model: Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/), used unchanged in its ONNX edition, converted by Jim Grimsby Jr. The voices that come with the app are its published samples. Run with ONNX Runtime by Microsoft (MIT).',
    url: 'https://huggingface.co/saryps-labs/pocket-tts-hindi',
  },
  {
    key: 'srcFont',
    name: 'Amiri Quran typeface, by the Amiri Project',
    detail:
      'Used for the Quran text. SIL Open Font License 1.1; the licence ships with the app.',
    url: 'https://github.com/aliftype/amiri',
  },
  {
    key: 'srcMushaf',
    name: 'DigitalKhatt, by the DigitalKhatt contributors',
    detail:
      'The 15-line New Madinah and Indo-Pak mushaf texts, line by line (MIT licence), and their typefaces DigitalKhatt New Madina and DigitalKhatt IndoPak (SIL Open Font License 1.1). The licences ship with the app.',
    url: 'https://github.com/DigitalKhatt/digitalkhatt-js',
  },
  ...NASHEEDS.map(n =>
    n.kind !== 'nature'
      ? {
          key: 'srcNasheed' as const,
          name: `"${n.title}", by ${n.artist}`,
          detail: `Released by the artist on their own YouTube channel under ${
            n.licence
          } (${n.licenceUrl})${
            n.archive
              ? `; kept with its licence on Wikimedia Commons (${n.archive})`
              : ''
          }. The app plays it on repeat: ${
            n.changes ?? 'converted to AAC and its volume levelled'
          }.`,
          url: n.source,
        }
      : {
          key: 'srcNature' as const,
          name: `"${n.title}", by ${n.artist}`,
          detail: `Released by its recordist into the public domain, ${n.licence} (${n.licenceUrl}); also on Wikimedia Commons (${n.archive}). The app plays a part of it as a loop, converted to AAC, its volume levelled.`,
          url: n.source,
        },
  ),
  {
    key: 'srcPrayer',
    name: 'Adhan JS, by Batoul Apps',
    detail:
      'Works out the prayer times on the phone, so your location is not sent anywhere (MIT licence). The Hijri date is the Umm al-Qura calendar, kept in the app.',
    url: 'https://github.com/batoulapps/adhan-js',
  },
  {
    key: 'srcAzan',
    name: '"The Adhan", recited by Aaqib Azeez',
    detail:
      'Released by its uploader, Atcovi, into the public domain, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). Trimmed, its volume levelled, converted to AAC.',
    url: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
  },
  {
    key: 'srcAzan',
    name: 'The Fajr azan by Besim Azemi, Islamic Center Malmö (19 August 2012)',
    detail:
      'Released by the Islamic Center on its own YouTube channel under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/); kept with its licence on Wikimedia Commons. The app uses its sound: trimmed, its volume levelled, converted to AAC.',
    url: 'https://www.youtube.com/watch?v=0IHfm4Y82xA',
  },
  {
    key: 'srcCity',
    name: 'Open-Meteo Geocoding API, with GeoNames data',
    detail:
      'Finds a city you type, once, when you set it (Creative Commons Attribution 4.0).',
    url: 'https://open-meteo.com/en/docs/geocoding-api',
  },
  {
    key: 'srcNames',
    name: 'Aladhan API',
    detail:
      'The 99 Names of Allah and their English meanings, kept in the app. The Hindi and Urdu meanings were written for this app.',
    url: 'https://aladhan.com/asma-al-husna-api',
  },
] as const;

export default function AboutScreen() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  const notes = [
    t('noteMedia'),
    t('noteScholars'),
    t('noteHijri'),
    t('noteOffline'),
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Card style={styles.gap10}>
        <Row style={styles.brand}>
          <Image
            source={APP_ICON}
            style={styles.brandIcon}
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.brandName}>{APP_NAME}</Text>
        </Row>
        <UIText style={styles.intro}>{t('aboutIntro')}</UIText>
      </Card>

      <UIText style={styles.heading}>{t('notes')}</UIText>
      <Card style={styles.gap10}>
        {notes.map(n => (
          <Row key={n} style={styles.noteRow}>
            <View style={styles.bullet} />
            <UIText style={styles.note}>{n}</UIText>
          </Row>
        ))}
      </Card>

      <UIText style={styles.heading}>{t('sources')}</UIText>
      {SOURCES.map(s => (
        <Pressable key={s.name} onPress={() => Linking.openURL(s.url)}>
          <Card style={styles.gap4}>
            <UIText style={styles.srcTitle}>{t(s.key)}</UIText>
            <Text style={styles.srcName}>{s.name}</Text>
            <Text style={styles.srcDetail}>{s.detail}</Text>
            <Text style={styles.srcUrl}>{s.url.replace('https://', '')}</Text>
          </Card>
        </Pressable>
      ))}
      <Card>
        <UIText style={styles.srcDetail}>{t('srcQibla')}</UIText>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  brand: { gap: 14 },
  brandIcon: { width: 56, height: 56 },
  brandName: { fontSize: 22, fontWeight: '800', color: colors.primary },
  intro: { fontSize: 15.5, lineHeight: 24, color: colors.text },
  heading: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.gold,
    marginTop: 8,
  },
  gap10: { gap: 10 },
  gap4: { gap: 4 },
  noteRow: { gap: 10, alignItems: 'flex-start' },
  bullet: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.gold,
    marginTop: 8,
  },
  note: { flex: 1, fontSize: 14.5, lineHeight: 22 },
  srcTitle: { fontSize: 13, color: colors.muted, fontWeight: '700' },
  srcName: { fontSize: 16, fontWeight: '800', color: colors.primary },
  srcDetail: { fontSize: 13.5, lineHeight: 20, color: colors.text },
  srcUrl: { fontSize: 12.5, color: colors.primary2, marginTop: 2 },
});
