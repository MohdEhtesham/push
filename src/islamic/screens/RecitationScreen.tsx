import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Dimensions,
  Easing,
  FlatList,
  LayoutChangeEvent,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getStreamSurah,
  getStreamTrInfo,
  getSurah,
  onScreenTrCredit,
  streamTrRtl,
} from '../api';
import { useApp } from '../AppContext';
import { appLive, useAppLive, useYoutubeAppLive } from '../appLive';
import {
  ChevronIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  ShareIcon,
  StopIcon,
  TranslateIcon,
} from '../components/Icons';
import { NasheedPicker } from '../components/NasheedPicker';
import { LiveHeaderButton } from '../components/LiveButton';
import { LiveShapeKeys } from '../components/LiveShapeKeys';
import {
  LiveViaChips,
  useGoLiveViaYoutube,
  YoutubeQuietChips,
  YoutubeSoundWarning,
} from '../components/LiveVia';
import { Button, Card, Chip, Notice, NumberBadge, PatternBg, Row, UIText } from '../components/ui';
import { useAsync } from '../hooks';
import { digits, StringKey } from '../i18n';
import { useDimScreen, useKeepAwakeWhileFocused, useKeepRunning } from '../keepAwake';
import {
  gbPerHour,
  LIVE_BITRATES,
  LIVE_REFUSED,
  linkLabel,
  refusedMessage,
  liveDest,
  liveDestProblem,
  liveTargets,
  LiveLink,
  LiveState,
  liveSupported,
  streamCount,
  uploadMbps,
  useForgetKeyAfter,
  useLiveStream,
  useOrientation,
} from '../liveStream';
import { layoutFor, mushafVerse, pageOfVerse } from '../mushaf';
import { bgNasheed, bgSoundUri } from '../nasheeds';
import { BISMILLAH, SURAHS, surahTitle } from '../quranText';
import {
  appScreenCredits,
  RECITER,
  recitation,
  streamCredits,
  surahAfter,
  useRecitation,
  Verse,
} from '../recitation';
import { GREEN_BACK, randomStageBack } from '../stageColors';
import { colors, QURAN_FONT, quranStyle } from '../theme';
import type { LiveTo, MushafStyle, RootStackParamList, Settings, StreamTr } from '../types';
import { BookPage } from './MushafScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'Recitation'>;

const SECS: Settings['screenSecs'][] = [0, 10, 20, 30];

/** The live screen's translations; "none" (no label) is Arabic only, the translation off. */
const TR_OPTIONS: { id: StreamTr; label: string | null }[] = [
  { id: 'none', label: null },
  { id: 'english_saheeh', label: 'English' },
  { id: 'urdu_kanzuliman', label: 'کنز الایمان' },
  { id: 'urdu_junagarhi', label: 'اردو · جوناگڑھی' },
  { id: 'hindi_omari', label: 'हिंदी' },
];

/** A page turn or a scroll animates only on screen: out of sight Android holds animations still. */
const onScreen = () => AppState.currentState === 'active';

export default function RecitationScreen({ route, navigation }: Props) {
  const { t, update } = useApp();
  const rec = useRecitation();
  const live = rec.state !== 'idle';
  useKeepAwakeWhileFocused();

  // Leaving while it plays asks first, so a stray back press does not end a stream's recitation.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        if (recitation.current().state === 'idle') return;
        e.preventDefault();
        askToStop(t, () => navigation.dispatch(e.data.action));
      }),
    [navigation, t],
  );

  // No recitation without its screen. (A live of the app's screens, started here, keeps its sound.)
  useEffect(
    () => () => {
      if (recitation.current().state !== 'idle') recitation.stop();
    },
    [],
  );

  // Remember the verse, to continue from it next time.
  useEffect(() => {
    const v = rec.verse;
    if (!v || !live) return;
    const id = setTimeout(
      () => update({ recitationFrom: { surah: v.surah, ayah: Math.max(1, v.ayah) } }),
      1500,
    );
    return () => clearTimeout(id);
  }, [rec.verse, live, update]);

  // While it plays, the whole screen is the stage. The screen draws its own header: the
  // stage hides the status bar, and the stack's header would keep the wrong height after it.
  return live && rec.verse ? (
    <Stage verse={rec.verse} />
  ) : (
    <View style={styles.root}>
      <Header title={t('recitation')} onBack={navigation.goBack} />
      <Setup initialSurah={route.params?.surah} onAppLive={navigation.goBack} />
    </View>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  const { rtl } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <Row style={styles.headerRow}>
        <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button">
          <ChevronIcon size={28} color={colors.white} flip={!rtl} />
        </Pressable>
        <UIText style={styles.headerTitle} numberOfLines={1}>
          {title}
        </UIText>
        <LiveHeaderButton liveOnly />
      </Row>
    </View>
  );
}

function askToStop(t: ReturnType<typeof useApp>['t'], then?: () => void) {
  Alert.alert(t('stopAsk'), undefined, [
    { text: t('cancel'), style: 'cancel' },
    {
      text: t('stop'),
      style: 'destructive',
      onPress: () => {
        recitation.stop();
        then?.();
      },
    },
  ]);
}

/* ------------------------------- Before starting ------------------------------- */

const SCROLL_CHIPS: { id: Settings['liveScroll']; label: StringKey }[] = [
  { id: 0, label: 'liveOff' },
  { id: 1, label: 'scrollSlow' },
  { id: 2, label: 'scrollMedium' },
  { id: 3, label: 'scrollFast' },
];

const MODES: { id: Settings['recitationMode']; label: StringKey; sub: StringKey | null }[] = [
  { id: 'recite', label: 'modeRecite', sub: null },
  { id: 'screen', label: 'modeScreen', sub: 'modeScreenSub' },
  { id: 'app', label: 'modeApp', sub: 'modeAppSub' },
];

/**
 * What goes live: one full-width row each, one under the other. During the YouTube app's screen
 * share its floating bubble sits at the top of the screen; rows the width of the screen stay
 * mostly clear of it, where small chips side by side were covered.
 */
function ModeChips() {
  const { t, lang, rtl, settings, update } = useApp();
  const mode = settings.recitationMode;
  return (
    <Card style={styles.modeCard}>
      <UIText style={styles.cardTitle}>{t('modeTitle')}</UIText>
      {MODES.map(m => {
        const active = mode === m.id;
        return (
          <Pressable
            key={m.id}
            onPress={() => update({ recitationMode: m.id })}
            style={[styles.modeRow, active && styles.modeRowActive]}
            android_ripple={{ color: colors.primarySoft }}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <Row style={styles.gap10}>
              <View style={[styles.radio, active && styles.radioOn]}>
                {active ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={styles.flex}>
                <UIText style={[styles.modeName, active && styles.modeNameOn]}>
                  {t(m.label)}
                </UIText>
                <UIText
                  style={[styles.modeSub, rtl && styles.rtlText]}
                  numberOfLines={2}
                >
                  {m.sub ? t(m.sub) : RECITER.name[lang]}
                </UIText>
              </View>
            </Row>
          </Pressable>
        );
      })}
    </Card>
  );
}

function Setup({ initialSurah, onAppLive }: { initialSurah?: number; onAppLive: () => void }) {
  const { t, lang, rtl, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  // The YouTube app is live with the screen: the recitation goes out through it.
  const ytLive = useYoutubeAppLive();
  const saved = settings.recitationFrom;
  const [surah, setSurah] = useState(initialSurah ?? saved?.surah ?? 1);
  const [resume, setResume] = useState(true);
  const [picking, setPicking] = useState(false);
  const s = SURAHS[surah - 1];
  const resumeAyah = saved && saved.surah === surah && saved.ayah > 1 ? saved.ayah : null;
  const screen = settings.recitationMode === 'screen';
  const pageView = settings.streamView === 'page';
  // Each mode keeps its own choice: the screen-only mode starts with repeating the surah.
  const repeat = screen ? settings.screenRepeat : settings.reciteRepeat;
  const setRepeat = (on: boolean) => update(screen ? { screenRepeat: on } : { reciteRepeat: on });

  if (settings.recitationMode === 'app') return <AppSetup onLive={onAppLive} />;

  const start = () => {
    const other = appLive.current();
    if (other.on && other.via !== 'youtube') {
      Alert.alert(t('appLiveBusy'));
      return;
    }
    // During the YouTube app's live the stage does not stream itself (see Stage).
    const own = settings.liveYoutube && !other.on;
    if (own && !liveSupported) {
      Alert.alert(t('liveUnsupported'));
      return;
    }
    const keys = liveDestProblem(liveDest(settings));
    if (own && keys) {
      Alert.alert(t(keys));
      return;
    }
    const from = { surah, ayah: resume && resumeAyah ? resumeAyah : 1 };
    if (screen) {
      recitation.startScreen(from, { repeat, sound: bgSoundUri(settings) });
    } else {
      recitation.start(from, { repeat });
    }
  };
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.setup, { paddingBottom: insets.bottom + 24 }]}
    >
      <ModeChips />

      {screen || recitation.available ? null : <Notice text={t('audioMissing')} />}

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('startFrom')}</UIText>
        <Pressable
          onPress={() => setPicking(true)}
          style={styles.pick}
          android_ripple={{ color: colors.primarySoft }}
        >
          <Row style={styles.gap10}>
            <NumberBadge n={digits(s.n, lang)} size={36} />
            <View style={styles.flex}>
              <UIText style={styles.pickName}>{surahTitle(s, lang)}</UIText>
              <UIText style={styles.pickMeta}>{t('versesCount', { n: s.ayahs })}</UIText>
            </View>
            <ChevronIcon size={20} color={colors.muted} flip={rtl} />
          </Row>
        </Pressable>
        {resumeAyah ? (
          <Row style={styles.chips}>
            <Chip
              label={t('continueFrom', { n: resumeAyah })}
              active={resume}
              onPress={() => setResume(true)}
            />
            <Chip label={t('fromVerse1')} active={!resume} onPress={() => setResume(false)} />
          </Row>
        ) : null}
      </Card>

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('afterSurah')}</UIText>
        <Row style={styles.chips}>
          <Chip label={t('repeatSurah')} active={repeat} onPress={() => setRepeat(true)} />
          <Chip label={t('goNextSurah')} active={!repeat} onPress={() => setRepeat(false)} />
        </Row>
      </Card>

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('streamView')}</UIText>
        <Row style={styles.chips}>
          <Chip
            label={t('viewPages')}
            active={pageView}
            onPress={() => update({ streamView: 'page' })}
          />
          <Chip
            label={t('viewVerses')}
            active={!pageView}
            onPress={() => update({ streamView: 'verse' })}
          />
        </Row>
        {pageView ? (
          <>
            <UIText style={styles.note}>{t('mushafStyle')}</UIText>
            <Row style={styles.chips}>
              <Chip
                label={t('styleIndopak')}
                active={settings.mushafStyle === 'indopak'}
                onPress={() => update({ mushafStyle: 'indopak' })}
              />
              <Chip
                label={t('styleMadani')}
                active={settings.mushafStyle === 'madani'}
                onPress={() => update({ mushafStyle: 'madani' })}
              />
            </Row>
          </>
        ) : null}
        <UIText style={styles.note}>{t('stageBg')}</UIText>
        <Row style={styles.chips}>
          <Chip
            label={t('stageBgGreen')}
            active={!settings.stageColors}
            onPress={() => update({ stageColors: false })}
          />
          <Chip
            label={t('stageBgChanging')}
            active={settings.stageColors}
            onPress={() => update({ stageColors: true })}
          />
        </Row>
        {settings.stageColors ? <UIText style={styles.note}>{t('stageBgNote')}</UIText> : null}
      </Card>

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('translation')}</UIText>
        <Row style={styles.chips}>
          {TR_OPTIONS.map(o => (
            <Chip
              key={o.id}
              label={o.label ?? t('trOff')}
              active={settings.streamTr === o.id}
              onPress={() => update({ streamTr: o.id })}
            />
          ))}
        </Row>
      </Card>

      {screen ? (
        <>
          <Card style={styles.gap10}>
            <UIText style={styles.cardTitle}>{t('perVerse')}</UIText>
            <Row style={styles.chips}>
              {SECS.map(n => (
                <Chip
                  key={n}
                  label={n ? t('secondsN', { n }) : t('auto')}
                  active={settings.screenSecs === n}
                  onPress={() => update({ screenSecs: n })}
                />
              ))}
            </Row>
          </Card>

          <NasheedPicker note={t('bgNote')} />
        </>
      ) : null}

      {ytLive ? <Notice text={t('ytLiveRecitation')} /> : <LiveCard />}

      <Button
        label={screen ? t('start') : t('startRecitation')}
        icon={<PlayIcon size={20} color={colors.white} />}
        onPress={start}
        disabled={!screen && !recitation.available}
      />
      <Notice
        text={`${screen ? t('screenHow') : t('recitationHow')}${
          pageView ? `\n\n${t('pagesHow')}` : ''
        }`}
      />

      <CreditsCard
        recite={!screen}
        pages={pageView}
        tr={settings.streamTr}
        nasheed={screen ? bgNasheed(settings) : null}
      />

      <SurahPicker
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={n => {
          setSurah(n);
          setResume(true);
          setPicking(false);
        }}
      />
    </ScrollView>
  );
}

/**
 * Live on YouTube from the app itself: on or off (`always`: a live of the app's screens, which
 * is nothing else), the stream key, the shape and the quality.
 */
function LiveCard({ always = false }: { always?: boolean }) {
  const { t, lang, settings, update } = useApp();
  const on = (always || settings.liveYoutube) && liveSupported;
  const streams = streamCount({ shape: settings.liveShape, to: settings.liveTo });
  return (
    <Card style={styles.gap10}>
      <UIText style={styles.cardTitle}>{t('liveTitle')}</UIText>
      {always ? null : (
        <Row style={styles.chips}>
          <Chip label={t('liveOff')} active={!on} onPress={() => update({ liveYoutube: false })} />
          <Chip
            label={t('liveOn')}
            active={on}
            onPress={() => update({ liveYoutube: true })}
            disabled={!liveSupported}
          />
        </Row>
      )}
      {on ? (
        <>
          <LiveShapeKeys labelStyle={styles.note} noteStyle={styles.note} keyNotes />
          <UIText style={styles.note}>{t('liveQuality')}</UIText>
          <Row style={styles.chips}>
            <Chip
              label={t('liveHd')}
              active={settings.liveQuality === 'hd'}
              onPress={() => update({ liveQuality: 'hd' })}
            />
            <Chip
              label={t('liveSaver')}
              active={settings.liveQuality === 'saver'}
              onPress={() => update({ liveQuality: 'saver' })}
            />
          </Row>
          <UIText style={styles.note}>
            {streams > 1
              ? t('liveDataN', {
                  n: streams,
                  gb: digits(gbPerHour(settings.liveQuality, streams), lang),
                  mbps: digits(uploadMbps(settings.liveQuality, streams), lang),
                })
              : t('liveData', { gb: digits(gbPerHour(settings.liveQuality), lang) })}
          </UIText>
        </>
      ) : null}
      <UIText style={styles.note}>{liveSupported ? t('liveNote') : t('liveUnsupported')}</UIText>
      {on ? (
        <>
          {always ? null : <UIText style={styles.note}>{t('liveDim')}</UIText>}
          <UIText style={styles.note}>{t('liveChecklist')}</UIText>
        </>
      ) : null}
    </Card>
  );
}

/**
 * A live of the app's own screens: started here, it goes on while the user opens any page of
 * the app (see appLive.ts and AppLiveHost), with a nasheed behind it.
 */
function AppSetup({ onLive }: { onLive: () => void }) {
  const { t, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const live = useAppLive();
  const youtube = settings.liveVia === 'youtube';
  const goYoutube = useGoLiveViaYoutube(onLive);
  const go = () => {
    if (!liveSupported) {
      Alert.alert(t('liveUnsupported'));
      return;
    }
    const keys = liveDestProblem(liveDest(settings));
    if (keys) {
      Alert.alert(t(keys));
      return;
    }
    appLive.start();
    onLive();
  };
  const share = () =>
    Share.share({ message: appScreenCredits(bgNasheed(settings)) }).catch(() => {});
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.setup, { paddingBottom: insets.bottom + 24 }]}
    >
      <ModeChips />
      <Notice text={t('appModeHow')} />
      <Notice text={t('liveHereTip', { stream: t('streamMode'), go: t('goLiveShort') })} />
      <Card style={styles.gap10}>
        <LiveViaChips labelStyle={styles.cardTitle} />
        {youtube ? <YoutubeSoundWarning /> : null}
        {youtube ? <UIText style={styles.note}>{t('ytLiveHow')}</UIText> : null}
      </Card>
      <NasheedPicker note={t('bgNote')} />
      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('liveScroll')}</UIText>
        <Row style={styles.chips}>
          {SCROLL_CHIPS.map(c => (
            <Chip
              key={c.id}
              label={t(c.label)}
              active={settings.liveScroll === c.id}
              onPress={() => update({ liveScroll: c.id })}
            />
          ))}
        </Row>
        <UIText style={styles.note}>
          {t('liveScrollNote')}
        </UIText>
      </Card>
      {youtube ? (
        <Card style={styles.gap10}>
          <YoutubeQuietChips labelStyle={styles.cardTitle} noteStyle={styles.note} />
        </Card>
      ) : (
        <LiveCard always />
      )}
      {live.on ? <Notice text={t('appLiveBusy')} /> : null}
      {youtube ? (
        <Button
          label={t('ytLiveStart')}
          icon={<PlayIcon size={20} color={colors.white} />}
          onPress={goYoutube}
          disabled={live.on}
        />
      ) : (
        <Button
          label={t('videoGoLive')}
          icon={<PlayIcon size={20} color={colors.white} />}
          onPress={go}
          disabled={live.on || !liveSupported}
        />
      )}
      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('descCredits')}</UIText>
        <UIText style={styles.note}>{t('descCreditsNote')}</UIText>
        <Button
          variant="outline"
          label={t('shareCredits')}
          icon={<ShareIcon size={18} color={colors.primary} />}
          onPress={share}
        />
      </Card>
    </ScrollView>
  );
}

/**
 * The credits to paste under a stream: every source on the screen and its licence, the proof to
 * answer a copyright claim with. The translation's version comes from QuranEnc, so the button
 * waits until it has loaded.
 */
function CreditsCard({
  recite,
  pages,
  tr,
  nasheed,
}: {
  recite: boolean;
  pages: boolean;
  tr: StreamTr;
  nasheed: ReturnType<typeof bgNasheed>;
}) {
  const { t } = useApp();
  const info = useAsync(
    () => (tr === 'none' ? Promise.resolve(null) : getStreamTrInfo(tr).then(data => ({ tr, data }))),
    [tr],
  );
  useRetry(info);
  // Only the credit of the translation chosen now, not of the one before it while this loads.
  const trInfo = info.data?.tr === tr ? info.data.data : null;
  const share = () =>
    Share.share({
      message: streamCredits({ recitation: recite, pages, translation: trInfo, nasheed }),
    }).catch(() => {});
  return (
    <Card style={styles.gap10}>
      <UIText style={styles.cardTitle}>{t('descCredits')}</UIText>
      <UIText style={styles.note}>{t('descCreditsNote')}</UIText>
      <Button
        variant="outline"
        label={t('shareCredits')}
        icon={<ShareIcon size={18} color={colors.primary} />}
        onPress={share}
        disabled={tr !== 'none' && !trInfo}
      />
    </Card>
  );
}

function SurahPicker({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (surah: number) => void;
}) {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBack}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
          <Row style={styles.sheetHead}>
            <UIText style={[styles.cardTitle, styles.flex]}>{t('chooseSurah')}</UIText>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={styles.sheetClose}>{t('close')}</Text>
            </Pressable>
          </Row>
          <FlatList
            data={SURAHS}
            keyExtractor={x => String(x.n)}
            initialNumToRender={16}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onPick(item.n)}
                style={styles.sheetRow}
                android_ripple={{ color: colors.primarySoft }}
              >
                <Row style={styles.gap10}>
                  <NumberBadge n={digits(item.n, lang)} size={32} />
                  <UIText style={[styles.pickName, styles.flex]} numberOfLines={1}>
                    {surahTitle(item, lang)}
                  </UIText>
                  <UIText style={styles.pickMeta}>{t('versesCount', { n: item.ayahs })}</UIText>
                </Row>
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------- While playing ------------------------------- */

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;

/** Smaller type for longer verses, so most fit the screen without scrolling. */
function arabicSize(text: string) {
  const n = text.replace(MARKS, '').length;
  return n <= 50 ? 34 : n <= 110 ? 30 : n <= 200 ? 26 : n <= 360 ? 23 : 20;
}

function translationSize(text: string) {
  const n = text.length;
  return n <= 140 ? 20 : n <= 280 ? 18 : n <= 520 ? 16 : 15;
}

/** Screen-only mode: how long a verse stays, by its length unless a time was chosen. */
function dwellMs(arabic: string, translation: string, secs: number) {
  if (secs) return secs * 1000;
  const letters = arabic.replace(MARKS, '').length;
  return Math.round(Math.min(90, 6 + Math.max(letters * 0.08, translation.length * 0.05)) * 1000);
}

/** Screen-only mode: runs the timer of the verse on screen, then moves on. */
function useScreenClock(active: boolean, dwell: number, verseKey: string) {
  useEffect(() => {
    if (!active || !dwell) return;
    const startedAt = Date.now() - recitation.current().position;
    const id = setInterval(() => {
      const position = Date.now() - startedAt;
      if (position < dwell) {
        recitation.tick(position, dwell);
        return;
      }
      clearInterval(id); // once only, even if the next render is slow
      recitation.advance();
    }, 250);
    return () => clearInterval(id);
  }, [active, dwell, verseKey]);
}

/** A failed load tries again by itself: during a stream nobody may be at the phone. */
function useRetry(q: { error: unknown; reload: () => void }) {
  useEffect(() => {
    if (!q.error) return;
    const id = setTimeout(q.reload, 5000);
    return () => clearTimeout(id);
  }, [q.error, q.reload]);
}

function Stage({ verse }: { verse: Verse }) {
  const { t, lang, rtl, settings, update } = useApp();
  const rec = useRecitation();
  const insets = useSafeAreaInsets();
  const tr = settings.streamTr;
  const pageView = settings.streamView === 'page';
  const mushaf = settings.mushafStyle;
  const s = SURAHS[verse.surah - 1];

  // One verse at a time is set from Tanzil's text; the pages come with the app.
  // Each result carries the surah and translation it is of: when the recitation moves on to the
  // next surah, the last one's result stays for a moment, and its words must never show under
  // the new verse.
  const text = useAsync(
    () =>
      pageView
        ? Promise.resolve(null)
        : getSurah(verse.surah, 'none').then(d => ({ ...d, surah: verse.surah })),
    [verse.surah, pageView],
  );
  const trText = useAsync(
    () =>
      tr === 'none'
        ? Promise.resolve(null)
        : getStreamSurah(tr, verse.surah).then(list => ({ surah: verse.surah, tr, list })),
    [verse.surah, tr],
  );
  // The bismillah before a surah has the words of Al-Fatiha's first verse.
  const bismillahTr = useAsync(
    () => (tr === 'none' ? Promise.resolve(null) : getStreamSurah(tr, 1).then(list => ({ tr, list }))),
    [tr],
  );
  const info = useAsync(
    () => (tr === 'none' ? Promise.resolve(null) : getStreamTrInfo(tr).then(data => ({ tr, data }))),
    [tr],
  );
  const surahText = text.data?.surah === verse.surah ? text.data : null;
  // A translation shows only once its credit is known, so the two are always on screen together.
  const trInfo = info.data?.tr === tr ? info.data.data : null;
  const trList = trText.data?.tr === tr && trText.data.surah === verse.surah ? trText.data.list : null;
  const bismillahList = bismillahTr.data?.tr === tr ? bismillahTr.data.list : null;
  useRetry(text);
  useRetry(trText);
  useRetry(bismillahTr);
  useRetry(info);

  // Load the next surah's text early, so it is ready when its first verse plays.
  useEffect(() => {
    const n = surahAfter(verse.surah, recitation.current().repeat);
    if (n === verse.surah) return;
    if (!pageView) getSurah(n, 'none').catch(() => {});
    if (tr !== 'none') getStreamSurah(tr, n).catch(() => {});
  }, [verse.surah, tr, pageView]);

  const pageArabic = useMemo(
    () => (pageView && verse.ayah > 0 ? mushafVerse(mushaf, verse.surah, verse.ayah) : null),
    [pageView, mushaf, verse.surah, verse.ayah],
  );
  const arabic =
    verse.ayah === 0
      ? surahText?.bismillah ?? BISMILLAH
      : pageView
      ? pageArabic
      : surahText?.ayahs[verse.ayah - 1]?.arabic;
  const translation =
    tr === 'none' || !trInfo
      ? null
      : verse.ayah === 0
      ? bismillahList?.[0]
      : trList?.[verse.ayah - 1];
  const trRtl = streamTrRtl(tr);
  const screen = rec.mode === 'screen';
  const key = `${verse.surah}:${verse.ayah}`;

  useScreenClock(
    screen && rec.state === 'playing',
    screen && arabic ? dwellMs(arabic, translation ?? '', settings.screenSecs) : 0,
    key,
  );

  // Controls show on a tap and hide again while it plays; paused, they stay.
  const [controls, setControls] = useState(true);
  useEffect(() => {
    if (!controls || rec.state !== 'playing') return;
    const id = setTimeout(() => setControls(false), 4000);
    return () => clearTimeout(id);
  }, [controls, rec.state]);
  const showControls = controls || rec.state === 'paused';

  // Live on YouTube from the app, for as long as the stage is up; not while the YouTube app is
  // live with the screen (the stage goes out through it).
  const ytLive = useYoutubeAppLive();
  const [ownLive] = useState(() => settings.liveYoutube && liveSupported && !ytLive);
  const [targets] = useState(() => (ownLive ? liveTargets(liveDest(settings)) : null));
  const liveTo = settings.liveTo;
  // The translation (or none) chosen while it plays, in a panel of its own.
  const [trOpen, setTrOpen] = useState(false);
  const liveTarget = targets?.url ?? null;
  const [screenSize] = useState(() => Dimensions.get('window'));
  // Upright or sideways for the live's shape (the stage lays itself out for either).
  useOrientation(liveTarget && targets ? targets.shape : null);
  const liveStream = useLiveStream(
    liveTarget,
    screenSize,
    colors.primary,
    LIVE_BITRATES[settings.liveQuality],
    targets?.shape,
    targets?.verticalUrl,
    targets?.facebookUrl,
  );
  // While the app streams itself, the phone's own screen dims; a tap brings the light back
  // with the controls.
  useDimScreen(Boolean(liveTarget) && !showControls);
  // Once it ends, the next live asks for the key again (see useForgetKeyAfter).
  // YouTube's key only: Facebook's persistent key stays the same.
  useForgetKeyAfter(Boolean(liveTarget) && liveTo !== 'facebook', () =>
    update({ liveKey: '' }),
  );
  // A call or another app in front does not stop the recitation or the stream.
  useKeepRunning(t('keepRunningTitle'), t('keepRunningText'));

  const follow = useFollowScroll(key, rec.position, rec.duration);

  const progress = rec.duration ? Math.min(1, rec.position / rec.duration) : 0;
  const where =
    verse.ayah === 0
      ? t('bismillah')
      : `${t('verse', { n: verse.ayah })} / ${digits(s.ayahs, lang)}`;
  const title = `${digits(s.n, lang)}. ${surahTitle(s, lang)} · ${where}`;
  const aSize = arabic ? arabicSize(arabic) : 30;
  // Beside or under a page, the translation has less room.
  const tSize = translation
    ? Math.min(pageView ? 17 : 20, translationSize(translation))
    : 18;

  const trBlock = translation ? (
    <Text
      style={[
        styles.stageTr,
        trRtl ? styles.rtl : styles.ltr,
        { fontSize: tSize, lineHeight: Math.round(tSize * (trRtl ? 1.8 : 1.5)) },
      ]}
    >
      {translation}
    </Text>
  ) : null;

  const status = screen ? null : rec.offline ? (
    <Text style={styles.offline}>{t('audioOffline')}</Text>
  ) : rec.state === 'buffering' ? (
    <ActivityIndicator color={colors.goldSoft} style={styles.buffering} />
  ) : null;

  const controlsRow = showControls ? (
    <Row style={styles.controls}>
      <ControlButton label={t('stop')} onPress={() => askToStop(t)}>
        <StopIcon size={22} color={colors.white} />
      </ControlButton>
      {rec.state === 'paused' ? (
        <ControlButton big label={t('play')} onPress={recitation.resume}>
          <PlayIcon size={34} color={colors.primary} />
        </ControlButton>
      ) : (
        <ControlButton big label={t('pause')} onPress={recitation.pause}>
          <PauseIcon size={32} color={colors.primary} />
        </ControlButton>
      )}
      <ControlButton label={t('nextVerse')} onPress={recitation.next}>
        <NextIcon size={24} color={colors.white} flip={rtl} />
      </ControlButton>
      <ControlButton label={t('translation')} onPress={() => setTrOpen(true)}>
        <TranslateIcon size={24} color={colors.white} />
      </ControlButton>
    </Row>
  ) : null;

  const track = (
    <View style={styles.track}>
      <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
    </View>
  );

  // On the screen, only the credit a translation's terms ask for. Every source goes in the
  // stream's description: the credits card on the setup screen copies it.
  const trCredit = onScreenTrCredit(tr, trInfo);
  const foot = (paddingBottom: number) => (
    <View style={[styles.foot, { paddingBottom }]}>
      {track}
      {trCredit ? (
        <Text style={styles.credit} numberOfLines={2}>
          {trCredit}
        </Text>
      ) : null}
    </View>
  );

  return (
    <Pressable style={styles.flex} onPress={() => setControls(c => !c)}>
      <StatusBar hidden />
      <View style={styles.stage}>
        <StageBackdrop changing={settings.stageColors} />
        <PatternBg id="stagePattern" opacity={0.09} variant="simple" />
        {pageView ? (
          <PageView
            mushaf={mushaf}
            verse={verse}
            surahName={s.ar}
            title={title}
            translation={
              tr === 'none'
                ? null
                : trBlock ?? <ActivityIndicator color={colors.gold} />
            }
            follow={follow}
            status={status}
            controls={controlsRow}
            foot={foot(8)}
          />
        ) : (
          <>
            <View style={[styles.stageTop, { paddingTop: insets.top + 14 }]}>
              <Text style={styles.stageSurah}>{s.ar}</Text>
              <Text style={styles.stageWhere}>{title}</Text>
            </View>

            <ScrollView
              {...follow}
              style={styles.flex}
              contentContainerStyle={styles.stageBody}
              scrollEnabled={false}
            >
              {arabic ? (
                <Text style={[quranStyle(aSize), styles.stageArabic]}>{arabic}</Text>
              ) : (
                <ActivityIndicator color={colors.gold} size="large" />
              )}
              {trBlock ? (
                <>
                  <View style={styles.rule} />
                  {trBlock}
                </>
              ) : null}
            </ScrollView>

            {status}
            {controlsRow}
            {foot(insets.bottom + 10)}
          </>
        )}
        {liveTarget ? (
          <LivePill {...liveStream} to={liveTo} onAir={showControls} />
        ) : null}
      </View>
      <TrSheet
        visible={trOpen}
        onClose={() => setTrOpen(false)}
        note={ytLive ? t('ytLiveSheetNote') : liveTarget ? t('appLiveSheetNote') : null}
      />
    </Pressable>
  );
}

/**
 * The translation under the verses, changed while it plays (or turned off: Arabic only). A
 * window of its own: the app's own live does not copy it, the YouTube app's screen share does.
 */
function TrSheet({
  visible,
  onClose,
  note,
}: {
  visible: boolean;
  onClose: () => void;
  note: string | null;
}) {
  const { t, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalBack}>
        <Pressable style={styles.flex} onPress={onClose} accessibilityLabel={t('close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <Row style={styles.sheetHead}>
            <UIText style={[styles.cardTitle, styles.flex]}>{t('translation')}</UIText>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={styles.sheetClose}>{t('close')}</Text>
            </Pressable>
          </Row>
          <Row style={[styles.chips, styles.trChips]}>
            {TR_OPTIONS.map(o => (
              <Chip
                key={o.id}
                label={o.label ?? t('trOff')}
                active={settings.streamTr === o.id}
                onPress={() => update({ streamTr: o.id })}
              />
            ))}
          </Row>
          {note ? <UIText style={[styles.note, styles.trNote]}>{note}</UIText> : null}
        </View>
      </View>
    </Modal>
  );
}

const BACK_EVERY_MS = 20_000;
const BACK_FADE_MS = 4_000;

/**
 * The stage's background: the app's green, or, when `changing`, a colour made at random (see
 * stageColors.ts) that fades slowly into a new one every 20 seconds, so a surah on repeat never
 * looks the same twice. Two layers: the upper one fades in or out, and only the hidden one takes
 * a new colour, so nothing jumps.
 */
const StageBackdrop = memo(function StageBackdrop({ changing }: { changing: boolean }) {
  const [layers, setLayers] = useState({ under: GREEN_BACK, over: GREEN_BACK, overShown: false });
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!changing) return;
    const id = setInterval(
      () =>
        setLayers(l =>
          l.overShown
            ? { ...l, under: randomStageBack(l.over.hue), overShown: false }
            : { ...l, over: randomStageBack(l.under.hue), overShown: true },
        ),
      BACK_EVERY_MS,
    );
    return () => clearInterval(id);
  }, [changing]);
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: layers.overShown ? 1 : 0,
      duration: BACK_FADE_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [layers.overShown, opacity]);
  return (
    <>
      <LinearGradient colors={layers.under.colors} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <LinearGradient colors={layers.over.colors} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </>
  );
});

/**
 * How the live stream goes, at the top of the stage. "Live" shows with the controls only, as it
 * goes out with the picture; while connecting or after a failure nothing goes out, so it stays.
 */
function LivePill({
  state,
  reason,
  link,
  retry,
  to,
  onAir,
}: {
  state: LiveState;
  reason: string | null;
  /** Of the streams of a live of several, the one in trouble. */
  link: LiveLink | null;
  retry: () => void;
  /** Where the live goes, for the right message when the service refuses it. */
  to: LiveTo;
  onAir: boolean;
}) {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  if (state === 'off' || (state === 'live' && !onAir)) return null;
  // The internet works but YouTube keeps closing the stream: say what to do in YouTube Studio.
  const refused = state === 'retrying' && reason === LIVE_REFUSED;
  const which = state !== 'live' && link ? `${t(linkLabel(link))}: ` : '';
  const text =
    which +
    (state === 'live'
      ? t('liveOnAir')
      : state === 'connecting'
      ? t('liveConnecting')
      : refused
      ? t(refusedMessage(link, to, 'liveRefused'))
      : state === 'retrying'
      ? // The reason tells a wrong stream key from a lost connection.
        `${t('liveRetrying')}${reason ? `\n${reason}` : ''}`
      : t('liveFailed', { reason: reason ?? '' }));
  return (
    <View style={[styles.livePill, { top: insets.top + 10 }]} pointerEvents="box-none">
      <Row
        style={[
          styles.livePillInner,
          state === 'live' ? styles.liveOn : state === 'failed' ? styles.liveBad : null,
        ]}
      >
        {state === 'live' ? <View style={styles.liveDot} /> : null}
        <Text style={styles.livePillText} numberOfLines={refused ? 8 : 3}>
          {text}
        </Text>
        {state === 'failed' ? (
          <Pressable onPress={retry} hitSlop={10} accessibilityRole="button">
            <Text style={styles.liveRetry}>{t('liveRetry')}</Text>
          </Pressable>
        ) : null}
      </Row>
    </View>
  );
}

/** Text taller than its box scrolls along as the verse goes on, with the recitation or the timer. */
function useFollowScroll(key: string, position: number, duration: number) {
  const ref = useRef<ScrollView>(null);
  const [boxH, setBoxH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const overflow = Math.max(0, contentH - boxH);
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [key]);
  useEffect(() => {
    if (!overflow || !duration) return;
    const f = Math.min(1, Math.max(0, (position / duration - 0.15) / 0.7));
    ref.current?.scrollTo({ y: overflow * f, animated: onScreen() });
  }, [overflow, position, duration]);
  return {
    ref,
    onLayout: (e: LayoutChangeEvent) => setBoxH(e.nativeEvent.layout.height),
    onContentSizeChange: (_: number, h: number) => setContentH(h),
  };
}

type Box = { w: number; h: number };
/** An onLayout handler that keeps the same object while the size stays the same. */
const keepBox =
  (set: React.Dispatch<React.SetStateAction<Box | null>>) => (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    set(b => (b && b.w === w && b.h === h ? b : { w, h }));
  };

/*
 * Size of the mushaf page on the live screen. BookPage (MushafScreen) has fixed parts (margins,
 * frame, header and footer) 123 points high and 61 wide, and 15 lines of 2 em each; its text
 * size is the largest at which both the widest line and the 15 lines fit. These sizes let a
 * typical page, 20 em wide, fill both ways, so no room is left empty around the lines.
 */
const TYPICAL_EM = 20;
const pageHeightFor = (width: number) => 123 + (30 * 0.985 * (width - 61)) / TYPICAL_EM;
const pageWidthFor = (height: number) => 61 + ((height - 123) * TYPICAL_EM) / (30 * 0.985);
/** Room kept under an upright page for the translation. */
const MIN_TR = 170;

/**
 * The live screen as mushaf pages: the page of the verse being read, with the verse marked, and
 * the translation under it, or beside it when the phone lies on its side.
 */
function PageView({
  mushaf,
  verse,
  surahName,
  title,
  translation,
  follow,
  status,
  controls,
  foot,
}: {
  mushaf: MushafStyle;
  verse: Verse;
  surahName: string;
  title: string;
  /** The translation, or null for Arabic only. */
  translation: React.ReactNode | null;
  follow: ReturnType<typeof useFollowScroll>;
  status: React.ReactNode;
  controls: React.ReactNode;
  /** The progress track, and a translation's credit if its terms ask for one, at the bottom. */
  foot: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState<Box | null>(null);
  const [pageBox, setPageBox] = useState<Box | null>(null);
  const [footH, setFootH] = useState(0);
  const page = pageOfVerse(mushaf, verse.surah, verse.ayah);
  const withTr = translation !== null;
  const wide = area !== null && area.w > area.h;

  let pageStyle: StyleProp<ViewStyle> = styles.flex;
  if (area && wide) {
    pageStyle = { width: Math.round(Math.min(area.w * 0.62, pageWidthFor(area.h))) };
  } else if (area && withTr) {
    pageStyle = {
      height: Math.round(Math.min(pageHeightFor(area.w), area.h - footH - MIN_TR)),
    };
  }

  // The page waits for the foot to be measured, so that it is set once at its final size.
  const pageEl = (
    <View style={pageStyle} onLayout={keepBox(setPageBox)}>
      {pageBox && footH ? (
        <PageFlipper
          mushaf={mushaf}
          page={page}
          selectedKey={`${verse.surah}:${verse.ayah}`}
          width={pageBox.w}
          height={pageBox.h}
        />
      ) : null}
    </View>
  );
  const trEl = withTr ? (
    <View style={styles.trPanel}>
      <Text style={styles.trRef} numberOfLines={1}>
        {title}
      </Text>
      <ScrollView
        {...follow}
        style={styles.flex}
        contentContainerStyle={styles.trBody}
        scrollEnabled={false}
      >
        {translation}
      </ScrollView>
    </View>
  ) : null;
  const footEl = (
    <View onLayout={e => setFootH(Math.ceil(e.nativeEvent.layout.height))}>{foot}</View>
  );
  // Over the bottom of the screen, so that showing them moves nothing.
  const controlsEl = controls ? (
    <View style={[styles.controlsOver, { bottom: footH + 4 }]} pointerEvents="box-none">
      {controls}
    </View>
  ) : null;

  return (
    <View
      style={[
        styles.flex,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View style={styles.flex} onLayout={keepBox(setArea)}>
        {!area ? null : wide ? (
          // The page on the right, as the right-hand page of an open mushaf.
          <View style={[styles.flex, styles.row]}>
            <View style={styles.flex}>
              <View style={styles.sideHead}>
                <Text style={styles.stageSurah}>{surahName}</Text>
                {withTr ? null : <Text style={styles.stageWhere}>{title}</Text>}
              </View>
              {trEl ?? <View style={styles.flex} />}
              {footEl}
              {controlsEl}
            </View>
            {pageEl}
          </View>
        ) : (
          <>
            {pageEl}
            {trEl}
            {footEl}
            {controlsEl}
          </>
        )}
        <View style={styles.statusOver} pointerEvents="none">
          {status}
        </View>
      </View>
    </View>
  );
}

/**
 * The mushaf page with the verse being read marked. When the verse moves on to the next page,
 * the page turns as in a printed mushaf: the next page comes in from the left. Memoised: the
 * stage renders twice a second for its progress, and the page need not.
 */
const PageFlipper = memo(function PageFlipper({
  mushaf,
  page,
  selectedKey,
  width,
  height,
}: {
  mushaf: MushafStyle;
  page: number;
  selectedKey: string;
  width: number;
  height: number;
}) {
  const count = layoutFor(mushaf).count;
  // As in the book view: page 1 is the right-most item, so the list holds the pages backwards.
  const pages = useMemo(() => Array.from({ length: count }, (_, i) => count - i), [count]);
  const list = useRef<FlatList<number>>(null);
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    // The next page turns; a jump (Al-Fatiha after An-Nas, a surah started again) does not.
    const turn = Math.abs(page - shown.current) === 1 && onScreen();
    shown.current = page;
    list.current?.scrollToIndex({ index: count - page, animated: turn });
  }, [page, count]);

  return (
    <FlatList
      ref={list}
      key={`${mushaf}:${width}x${height}`}
      data={pages}
      keyExtractor={String}
      horizontal
      scrollEnabled={false}
      showsHorizontalScrollIndicator={false}
      getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      initialScrollIndex={count - page}
      initialNumToRender={1}
      maxToRenderPerBatch={2}
      windowSize={3}
      extraData={`${page}|${selectedKey}`}
      renderItem={({ item }) => (
        <BookPage
          mushaf={mushaf}
          n={item}
          width={width}
          height={height}
          bottomInset={0}
          selectedKey={item === page ? selectedKey : null}
        />
      )}
    />
  );
});

function ControlButton({
  label,
  onPress,
  big,
  children,
}: {
  label: string;
  onPress: () => void;
  big?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={[styles.control, big && styles.controlBig]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.primary },
  headerRow: { height: 56, paddingHorizontal: 14, gap: 18 },
  headerTitle: { flex: 1, color: colors.white, fontSize: 20, fontWeight: '700' },
  flex: { flex: 1 },
  gap10: { gap: 10 },
  setup: { padding: 16, gap: 14 },
  modeCard: { gap: 8 },
  modeRow: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  modeRowActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  modeName: { fontSize: 15.5, fontWeight: '700', color: colors.text },
  modeNameOn: { color: colors.primary },
  modeSub: { fontSize: 12.5, lineHeight: 18, color: colors.muted },
  rtlText: { writingDirection: 'rtl' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.primary },
  pick: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 10,
    overflow: 'hidden',
  },
  pickName: { fontSize: 16, fontWeight: '700', color: colors.text },
  pickMeta: { fontSize: 12.5, color: colors.muted },
  note: { fontSize: 13, lineHeight: 19, color: colors.muted },
  chips: { gap: 8, flexWrap: 'wrap' },
  modalBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '80%',
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  sheetHead: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetClose: { color: colors.primary2, fontSize: 15, fontWeight: '700' },
  trChips: { paddingHorizontal: 18, paddingTop: 14 },
  trNote: { paddingHorizontal: 18, paddingTop: 12 },
  sheetRow: { paddingHorizontal: 16, paddingVertical: 10 },

  stage: { flex: 1, overflow: 'hidden' },
  stageTop: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 6 },
  stageSurah: {
    fontFamily: QURAN_FONT,
    color: colors.gold,
    fontSize: 26,
    lineHeight: 56,
    textAlign: 'center',
  },
  stageWhere: {
    color: 'rgba(246,237,213,0.85)',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  stageBody: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 16 },
  stageArabic: { color: colors.white, textAlign: 'center' },
  rule: {
    alignSelf: 'center',
    width: 64,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.gold,
    opacity: 0.7,
    marginVertical: 14,
  },
  stageTr: { color: colors.goldSoft, textAlign: 'center' },
  rtl: { writingDirection: 'rtl' },
  ltr: { writingDirection: 'ltr' },
  offline: {
    alignSelf: 'center',
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(164,40,42,0.85)',
    color: colors.white,
    fontSize: 13,
    textAlign: 'center',
  },
  buffering: { marginBottom: 8 },
  controls: { justifyContent: 'center', gap: 28, paddingVertical: 10 },
  controlsOver: { position: 'absolute', left: 0, right: 0 },
  statusOver: { position: 'absolute', top: 10, left: 0, right: 0, alignItems: 'center' },
  // Page view: left to right whatever the language, with the page on the right.
  row: { flexDirection: 'row' },
  sideHead: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 6 },
  trPanel: { flex: 1, paddingHorizontal: 18, paddingTop: 8 },
  trRef: {
    color: colors.gold,
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  trBody: { flexGrow: 1, justifyContent: 'center', paddingBottom: 6 },
  control: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(246,237,213,0.35)',
  },
  controlBig: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.goldSoft },
  track: { height: 2, backgroundColor: 'rgba(255,255,255,0.12)', marginHorizontal: 20 },
  trackFill: { height: 2, backgroundColor: colors.gold },
  foot: { gap: 8 },
  livePill: { position: 'absolute', left: 12, right: 12, alignItems: 'flex-start' },
  livePillInner: {
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  liveOn: { backgroundColor: colors.danger },
  liveBad: { backgroundColor: 'rgba(120,20,20,0.9)' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.white },
  livePillText: { color: colors.white, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  liveRetry: { color: colors.goldSoft, fontSize: 13, fontWeight: '800' },
  credit: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    paddingHorizontal: 18,
  },
});
