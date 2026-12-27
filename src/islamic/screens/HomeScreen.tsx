import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { getAyah, liveQuranTr, quranTrRtl } from '../api';
import { useApp } from '../AppContext';
import { appLive, useAppLiveOn, useStreaming } from '../appLive';
import {
  ChevronIcon,
  GlobeIcon,
  InfoIcon,
  PictureIcon,
  SoundIcon,
  StoriesIcon,
  VideoIcon,
} from '../components/Icons';
import { crescent, DuaArt } from '../components/DuaArt';
import { HomeHero } from '../components/HomeHero';
import { KidsBanner } from '../components/KidsCards';
import { MyDay } from '../components/MyDay';
import { Scene } from '../components/Scene';
import { WaqiaArt } from '../components/WaqiaArt';
import {
  Divider,
  GoldFrame,
  Lantern,
  SectionTitle,
} from '../components/Ornament';
import { Appear } from '../components/Motion';
import { LiveHeaderButton } from '../components/LiveButton';
import { Card, LanguageModal, PatternBg, Row, UIText } from '../components/ui';
import { hasPassed, isForeignTimezone, to12h } from '../format';
import { useAsync, useNow } from '../hooks';
import { digits, LANGS } from '../i18n';
import { dailyAyahRef, SURAHS, surahTitle } from '../quranText';
import { liveSupported } from '../liveStream';
import { layoutFor, savedPage } from '../mushaf';
import { ramadanNow } from '../ramadan';
import { RECITER } from '../recitation';
import { colors, dirText, quranStyle, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { t, lang, rtl, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const [langOpen, setLangOpen] = useState(false);
  // While the app's screens are live, the LIVE sign sits in the top corner (AppLiveHost).
  const appLiveOn = useAppLiveOn();

  const last = settings.lastRead;
  const lastSurah = last ? SURAHS[last.surah - 1] : null;
  const lastPage =
    settings.readMode === 'book'
      ? savedPage(settings, settings.mushafStyle)
      : null;
  const bookSurah = lastPage
    ? SURAHS[layoutFor(settings.mushafStyle).pageStart(lastPage).surah - 1]
    : null;
  const continueItem =
    lastPage && bookSurah
      ? {
          title: `${surahTitle(bookSurah, lang)} · ${t('pageN', {
            n: lastPage,
          })}`,
          go: () => navigation.navigate('Mushaf', { page: lastPage }),
        }
      : last && lastSurah
      ? {
          title: `${surahTitle(lastSurah, lang)} · ${t('verse', {
            n: last.ayah,
          })}`,
          go: () =>
            navigation.navigate('Surah', { n: lastSurah.n, ayah: last.ayah }),
        }
      : null;

  const doors = [
    {
      key: 'prayer',
      title: t('prayerTimes'),
      art: <DuaArt cat="mosque" size={DOOR} arch />,
      go: () => navigation.navigate('Prayer'),
    },
    {
      key: 'duas',
      title: t('duas'),
      art: <DuaArt cat="jami" size={DOOR} arch />,
      go: () => navigation.navigate('Duas'),
    },
    {
      key: 'hadith',
      title: t('hadith'),
      art: <WaqiaArt art="scroll" size={DOOR} arch />,
      go: () => navigation.navigate('HadithBooks'),
    },
    {
      key: 'qibla',
      title: t('qibla'),
      art: <WaqiaArt art="kaaba" size={DOOR} arch />,
      go: () => navigation.navigate('Qibla'),
    },
    {
      key: 'tasbih',
      title: t('tasbih'),
      art: <WaqiaArt art="tasbih" size={DOOR} arch />,
      go: () => navigation.navigate('Tasbih'),
    },
    {
      key: 'names',
      title: t('names'),
      art: <DuaArt cat="dhikr" size={DOOR} arch />,
      go: () => navigation.navigate('Names'),
    },
  ];

  const studio = [
    {
      key: 'videoLive',
      title: t('videoLive'),
      Icon: VideoIcon,
      go: () => navigation.navigate('VideoLive'),
    },
    {
      key: 'storyVideo',
      title: t('storyVideo'),
      Icon: StoriesIcon,
      go: () => navigation.navigate('StoryVideo'),
    },
    {
      key: 'card',
      title: t('card'),
      Icon: PictureIcon,
      go: () => navigation.navigate('Card'),
    },
    {
      key: 'voice',
      title: t('voiceStudio'),
      Icon: SoundIcon,
      go: () => navigation.navigate('Voice'),
    },
  ];

  const direction = { flexDirection: rtl ? 'row-reverse' : 'row' } as const;

  const controls = (
    <>
      {/* Stream mode: on before going live, it hides the user's location. During the app's own
          live the LIVE sign takes its place (the live hides the location itself). */}
      {appLiveOn ? (
        <LiveHeaderButton />
      ) : (
        <Pressable
          onPress={() => update({ streamMode: !settings.streamMode })}
          style={[styles.pill, settings.streamMode && styles.liveOn]}
          hitSlop={8}
          accessibilityRole="switch"
          accessibilityState={{ checked: settings.streamMode }}
          accessibilityLabel={t('streamMode')}
        >
          <View
            style={[styles.liveDot, settings.streamMode && styles.liveDotOn]}
          />
          <Text style={styles.pillText}>{t('streamMode')}</Text>
        </Pressable>
      )}
      <Pressable
        onPress={() => setLangOpen(true)}
        style={styles.globe}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={LANGS.find(l => l.id === lang)?.native}
      >
        <GlobeIcon size={20} color={colors.white} />
      </Pressable>
    </>
  );

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <HomeHero
          controls={controls}
          onPress={() => navigation.navigate('Prayer')}
        />

        {/* In Stream mode: go live from the app, from this page on. */}
        {settings.streamMode && !appLiveOn && liveSupported ? (
          <Pressable
            onPress={appLive.openSetup}
            style={styles.goLive}
            android_ripple={{ color: colors.primarySoft }}
          >
            <Row style={styles.gap12}>
              <View style={styles.goLiveDot} />
              <View style={styles.flex}>
                <UIText style={styles.goLiveTitle}>{t('liveHereCard')}</UIText>
                <UIText style={styles.goLiveSub} numberOfLines={2}>
                  {t('liveHereCardSub')}
                </UIText>
              </View>
              <ChevronIcon size={20} color={colors.muted} flip={rtl} />
            </Row>
          </Pressable>
        ) : null}

        <Appear delay={60}>
          <Pressable
            onPress={() => navigation.navigate('SurahList')}
            style={styles.quran}
            android_ripple={{ color: colors.gold }}
          >
            <GoldFrame
              inset={7}
              radius={18}
              starFill={colors.cream}
              opacity={0.8}
            />
            <Row style={styles.gap12}>
              <View style={styles.flex}>
                <Text style={[quranStyle(27), styles.quranAr, dirText(rtl)]}>
                  ٱلْقُرْآنُ ٱلْكَرِيمُ
                </Text>
                <UIText style={styles.quranTitle}>
                  {t('quran')} · {t('quranSub')}
                </UIText>
              </View>
              <DuaArt cat="quran" size={92} arch />
            </Row>
            {continueItem ? (
              <Pressable
                onPress={continueItem.go}
                style={[styles.resume, direction]}
                android_ripple={{ color: colors.primary2 }}
              >
                <View style={styles.flex}>
                  <UIText style={styles.resumeLabel}>
                    {t('continueReading')}
                  </UIText>
                  <UIText style={styles.resumeTitle} numberOfLines={1}>
                    {continueItem.title}
                  </UIText>
                </View>
                <ChevronIcon size={20} color={colors.goldLight} flip={rtl} />
              </Pressable>
            ) : null}
          </Pressable>
        </Appear>

        <MyDay onOpen={page => navigation.navigate(page)} />

        <View style={[styles.doors, direction]}>
          {doors.map(({ key, title, art, go }, i) => (
            <Appear key={key} delay={120 + i * 50} style={styles.doorBox}>
              <Pressable
                onPress={go}
                style={styles.door}
                accessibilityRole="button"
                android_ripple={{ color: colors.goldSoft }}
              >
                {art}
                <Text style={styles.doorTitle} numberOfLines={2}>
                  {title}
                </Text>
              </Pressable>
            </Appear>
          ))}
        </View>

        <RamadanBanner onPress={() => navigation.navigate('Ramadan')} />

        <SectionTitle title={t('homeRead')} style={styles.section} />
        <View style={[styles.mosaic, direction]}>
          <Scene
            art="masjid-night"
            title={t('library')}
            sub={t('homeLibrarySub')}
            onPress={() => navigation.navigate('Library')}
            big
            style={styles.sceneBig}
          />
          <View style={styles.mosaicSide}>
            <Scene
              art="nuh"
              title={t('qisas')}
              onPress={() => navigation.navigate('Qisas')}
              style={styles.sceneSmall}
            />
            <Scene
              art="hira"
              title={t('recitation')}
              sub={RECITER.name[lang]}
              onPress={() => navigation.navigate('Recitation')}
              style={styles.sceneSmall}
            />
          </View>
        </View>
        <View style={styles.kids}>
          <KidsBanner
            id="kidsHome"
            look="sky"
            art="letters"
            title={t('kids')}
            sub={t('homeKidsSub')}
            onPress={() => navigation.navigate('Kids')}
          />
        </View>

        <SectionTitle title={t('homeWork')} style={styles.section} />
        <View style={[styles.guides, direction]}>
          <Scene
            art="kaaba"
            title={t('umrah')}
            sub={t('umrahShort')}
            onPress={() => navigation.navigate('Umrah')}
            below
            style={styles.guideBig}
          />
          <Scene
            art="coins"
            title={t('zakat')}
            sub={t('zakatShort')}
            onPress={() => navigation.navigate('Zakat')}
            below
            style={styles.guide}
          />
        </View>

        <View style={styles.studio}>
          <PatternBg id="studioPattern" opacity={0.14} />
          <Row style={styles.studioHead}>
            <View style={styles.studioDot} />
            <UIText style={styles.studioTitle}>{t('homeStudio')}</UIText>
          </Row>
          <View style={[styles.studioRow, direction]}>
            {studio.map(({ key, title, Icon, go }) => (
              <Pressable
                key={key}
                onPress={go}
                style={styles.studioItem}
                accessibilityRole="button"
                android_ripple={{ color: colors.primary2 }}
              >
                <View style={styles.studioIcon}>
                  <Icon size={25} color={colors.primary} />
                </View>
                <Text style={styles.studioText} numberOfLines={2}>
                  {title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <AyahOfDay
          onOpen={(n, ayah) => navigation.navigate('Surah', { n, ayah })}
        />

        <Pressable
          onPress={() => navigation.navigate('About')}
          style={styles.aboutLink}
          hitSlop={6}
        >
          <Row style={styles.aboutRow}>
            <InfoIcon size={18} color={colors.muted} />
            <Text style={styles.aboutText}>{t('about')}</Text>
          </Row>
        </Pressable>
      </ScrollView>

      <LanguageModal
        visible={langOpen || !settings.langChosen}
        required={!settings.langChosen}
        onClose={() => setLangOpen(false)}
      />
    </View>
  );
}

/** Ramadan under its new moon: the days left to it, or today's fast and what comes next. */
function RamadanBanner({ onPress }: { onPress: () => void }) {
  const { t, lang, rtl, calc, prayer } = useApp();
  const now = useNow(60 * 1000);
  const r = useMemo(() => ramadanNow(now, calc.adjust), [now, calc.adjust]);
  if (!r) return null;

  const data = prayer.data;
  let sub = t('ramadanSub');
  if (r.day && data && !isForeignTimezone(data.timezone)) {
    const { Fajr, Maghrib } = data.timings;
    if (!hasPassed(Fajr, now)) sub = `${t('sehriEnds')} · ${to12h(Fajr, lang)}`;
    else if (!hasPassed(Maghrib, now))
      sub = `${t('iftarAt')} · ${to12h(Maghrib, lang)}`;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={styles.ramadan}
    >
      <LinearGradient
        colors={['#1A1446', '#33296E', '#6A4A8C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <PatternBg id="ramadanBanner" opacity={0.1} />
      <View style={[styles.moon, rtl ? styles.moonRtl : styles.moonLtr]}>
        <Svg width={92} height={92} viewBox="0 0 40 40">
          <Path d={crescent(20, 20, 15)} fill="#FBE3A2" />
        </Svg>
      </View>
      <View
        style={[styles.lantern, rtl ? styles.lanternRtl : styles.lanternLtr]}
      >
        <Lantern height={78} id="ramadanHomeLantern" />
      </View>
      <Row
        style={[
          styles.ramadanRow,
          rtl ? styles.ramadanRowRtl : styles.ramadanRowLtr,
        ]}
      >
        {r.day ? null : (
          <Text style={styles.ramadanBig}>{digits(r.daysLeft, lang)}</Text>
        )}
        <View style={styles.ramadanWords}>
          <UIText style={styles.ramadanTitle}>
            {r.day ? t('ramadanDay', { n: r.day }) : t('homeRamadanLeft')}
          </UIText>
          <UIText style={styles.ramadanSub}>{sub}</UIText>
        </View>
      </Row>
    </Pressable>
  );
}

function AyahOfDay({
  onOpen,
}: {
  onOpen: (surah: number, ayah: number) => void;
}) {
  const { t, lang, settings } = useApp();
  const ref = dailyAyahRef(new Date());
  // While live, only a translation that may go on a stream (liveQuranTr).
  const streaming = useStreaming();
  const tr = streaming ? liveQuranTr(settings.quranTr) : settings.quranTr;
  const q = useAsync(() => getAyah(ref, tr), [ref, tr]);
  const trRtl = quranTrRtl(tr);
  const d = q.data;

  return (
    <Card style={styles.daily}>
      <GoldFrame inset={6} radius={14} starFill={colors.card} opacity={0.75} />
      <Text style={styles.dailyLabel}>{t('ayahOfDay')}</Text>
      <Divider line={36} star={12} spin style={styles.dailyDivider} />
      {d ? (
        <Pressable onPress={() => onOpen(d.surah, d.ayah)}>
          <Text style={[quranStyle(25), styles.dailyArabic]}>{d.arabic}</Text>
          {d.translation && d.tr === tr ? (
            <Text
              style={[styles.dailyTr, dirText(trRtl), trRtl && styles.rtlLine]}
            >
              {d.translation}
            </Text>
          ) : null}
          <Text style={styles.dailyRef}>
            {surahTitle(SURAHS[d.surah - 1], lang)} ·{' '}
            {digits(`${d.surah}:${d.ayah}`, lang)}
          </Text>
        </Pressable>
      ) : q.error ? (
        <Pressable onPress={q.reload}>
          <UIText style={styles.dailyError}>
            {t('loadError')} {t('retry')} ↻
          </UIText>
        </Pressable>
      ) : (
        <ActivityIndicator color={colors.primary} style={styles.dailyLoader} />
      )}
    </Card>
  );
}

/** The width of a door in the grid (a picture in the shape of a mihrab). */
const DOOR = 82;
/** The red of a "live" sign, for stream mode. */
const LIVE = '#C62828';
/** Space at the sides of the page. */
const SIDE = 16;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap12: { gap: 12 },
  guides: { marginTop: 14, marginHorizontal: SIDE, gap: 12, height: 172 },
  guideBig: { flex: 1.35 },
  guide: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  globe: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  pillText: { color: colors.white, fontSize: 13.5, fontWeight: '700' },
  liveOn: { backgroundColor: LIVE },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  liveDotOn: { backgroundColor: colors.white },

  goLive: {
    marginHorizontal: SIDE,
    marginTop: 16,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: colors.danger,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  goLiveDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.danger,
  },
  goLiveTitle: { fontSize: 16, fontWeight: '700' },
  goLiveSub: { color: colors.muted, fontSize: 12.5, marginTop: 2 },

  quran: {
    marginHorizontal: SIDE,
    marginTop: 18,
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 14,
    borderRadius: 24,
    backgroundColor: colors.cream,
    overflow: 'hidden',
    ...shadow,
  },
  quranAr: { color: colors.primary },
  quranTitle: { fontSize: 15, fontWeight: '700', color: '#6B5414' },
  resume: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  resumeLabel: { color: colors.goldLight, fontSize: 12.5, fontWeight: '600' },
  resumeTitle: {
    color: colors.white,
    fontSize: 15.5,
    fontWeight: '700',
    marginTop: 1,
  },

  doors: {
    flexWrap: 'wrap',
    marginTop: 22,
    paddingHorizontal: 8,
    rowGap: 14,
  },
  doorBox: { width: '33.33%' },
  door: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    borderRadius: 18,
    overflow: 'hidden',
  },
  // Full width: a centred text sized to itself is measured short on Android and loses a line.
  doorTitle: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text,
  },

  ramadan: {
    marginHorizontal: SIDE,
    marginTop: 24,
    minHeight: 128,
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 24,
    overflow: 'hidden',
  },
  moon: { position: 'absolute', top: 18 },
  moonLtr: { right: 2 },
  moonRtl: { left: 2, transform: [{ scaleX: -1 }] },
  lantern: { position: 'absolute', top: 0 },
  lanternLtr: { right: 88 },
  lanternRtl: { left: 88 },
  // Clear of the lantern and the moon.
  ramadanRow: { gap: 12, width: '60%' },
  ramadanRowLtr: { alignSelf: 'flex-start' },
  ramadanRowRtl: { alignSelf: 'flex-end' },
  ramadanBig: {
    color: '#FBE3A2',
    fontSize: 52,
    lineHeight: 62,
    fontWeight: '800',
  },
  ramadanWords: { flex: 1 },
  ramadanTitle: {
    color: colors.white,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '800',
  },
  ramadanSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 3,
  },

  section: { marginTop: 26, paddingHorizontal: SIDE },
  mosaic: { marginTop: 14, paddingHorizontal: SIDE, gap: 12, height: 284 },
  mosaicSide: { flex: 1, gap: 12 },
  sceneBig: { flex: 1.1 },
  sceneSmall: { flex: 1 },
  kids: { marginHorizontal: SIDE, marginTop: 12 },

  studio: {
    marginHorizontal: SIDE,
    marginTop: 24,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 10,
    borderRadius: 24,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  studioHead: { gap: 9, paddingHorizontal: 10 },
  studioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF5A52',
  },
  studioTitle: {
    flex: 1,
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
  },
  studioRow: { marginTop: 14, alignItems: 'flex-start' },
  studioItem: {
    flex: 1,
    alignItems: 'center',
    gap: 9,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 16,
    overflow: 'hidden',
  },
  studioIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldLight,
  },
  studioText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.white,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
  },

  daily: {
    marginHorizontal: SIDE,
    marginTop: 24,
    paddingVertical: 22,
    paddingHorizontal: 24,
  },
  dailyLabel: {
    color: '#8A6A1F',
    fontWeight: '800',
    fontSize: 13.5,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  dailyDivider: { marginTop: 6 },
  dailyArabic: { marginTop: 6, textAlign: 'center' },
  dailyTr: { color: colors.text, fontSize: 15, lineHeight: 24, marginTop: 4 },
  rtlLine: { fontSize: 17, lineHeight: 32 },
  dailyRef: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
  dailyError: { color: colors.muted, marginTop: 10 },
  dailyLoader: { marginVertical: 24 },
  aboutLink: { marginTop: 22, alignSelf: 'center' },
  aboutRow: { gap: 8, justifyContent: 'center' },
  aboutText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
});
