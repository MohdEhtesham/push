import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  HostComponent,
  Pressable,
  requireNativeComponent,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { appLive } from '../appLive';
import { PlayIcon, StopIcon, VideoIcon } from '../components/Icons';
import { FacebookKey, LiveToChips } from '../components/LiveDestination';
import { StreamKeyInput } from '../components/StreamKeyInput';
import { Button, Card, Chip, Notice, Row, UIText } from '../components/ui';
import { digits } from '../i18n';
import type { StringKey } from '../i18n';
import { useDimScreen, useKeepAwake, useKeepRunning } from '../keepAwake';
import {
  facebookUrl,
  gbPerHour,
  LIVE_BITRATES,
  LIVE_REFUSED,
  linkLabel,
  LiveLink,
  LiveState,
  liveSupported,
  liveUrl,
  looksLikeFacebookKey,
  refusedMessage,
  pickVideos,
  requestScreen,
  quietAllowed,
  openQuietSettings,
  screenSupported,
  uploadMbps,
  useForgetKeyAfter,
  useVideoLiveStream,
  VideoFit,
} from '../liveStream';
import { colors } from '../theme';
import type { LiveTo, RootStackParamList, Settings } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'VideoLive'>;
type T = ReturnType<typeof useApp>['t'];

const FITS: { id: VideoFit; label: StringKey; note: StringKey }[] = [
  { id: 'blur', label: 'videoFitBlur', note: 'videoFitBlurNote' },
  { id: 'fill', label: 'videoFitFill', note: 'videoFitFillNote' },
  { id: 'whole', label: 'videoFitWhole', note: 'videoFitWholeNote' },
];

type VideoFormat = Settings['videoFormat'];

const FORMATS: { id: VideoFormat; label: StringKey; note: StringKey }[] = [
  { id: 'dual', label: 'videoFormatDual', note: 'videoFormatDualNote' },
  {
    id: 'vertical',
    label: 'videoFormatVertical',
    note: 'videoFormatVerticalNote',
  },
  {
    id: 'horizontal',
    label: 'videoFormatHorizontal',
    note: 'videoFormatHorizontalNote',
  },
];

/** Facebook has no dual format: a video live only to Facebook is vertical instead. */
const formatFor = (format: VideoFormat, to: LiveTo): VideoFormat =>
  to === 'facebook' && format === 'dual' ? 'vertical' : format;

/**
 * Where a video live of `format` goes: the stream's address and, in YouTube's dual format, the
 * vertical stream's (the main one then gets the horizontal copy); to Facebook too, a copy of
 * the main picture (the vertical one in dual format). A live only to Facebook is one stream to
 * Facebook's key. `format` is the shape it goes out in.
 */
function videoTargets(s: Settings) {
  const to = s.liveTo;
  const format = formatFor(s.videoFormat, to);
  const fb = to === 'youtube' ? null : facebookUrl(s.fbKey);
  if (to === 'facebook')
    return { url: fb, verticalUrl: null, facebookUrl: null, format, to };
  const yt =
    format === 'vertical'
      ? { url: liveUrl(s.liveKeyVertical), verticalUrl: null }
      : format === 'horizontal'
      ? { url: liveUrl(s.liveKey), verticalUrl: null }
      : { url: liveUrl(s.liveKey), verticalUrl: liveUrl(s.liveKeyVertical) };
  return { ...yt, facebookUrl: fb, format, to };
}

/** What is wrong with the keys of a video live, as a message's key; null when nothing. */
function videoKeyProblem(
  s: Settings,
): 'liveNeedFbKey' | 'liveKeyIsFb' | 'videoNeedKeys' | 'liveNeedKey' | null {
  const target = videoTargets(s);
  if (s.liveTo !== 'youtube' && !facebookUrl(s.fbKey)) return 'liveNeedFbKey';
  if (s.liveTo === 'facebook') return null;
  const dual = target.format === 'dual';
  const keys = [
    target.format !== 'horizontal' ? s.liveKeyVertical : '',
    target.format !== 'vertical' ? s.liveKey : '',
  ];
  if (keys.some(looksLikeFacebookKey)) return 'liveKeyIsFb';
  if (!target.url || (dual && !target.verticalUrl))
    return dual ? 'videoNeedKeys' : 'liveNeedKey';
  return null;
}

/**
 * Live to YouTube of videos from the phone: one after the other, on repeat, until stopped. The
 * video itself is streamed (VideoFileSource.kt), not the screen. In the shape chosen: YouTube's
 * dual format (the vertical picture to the vertical key, the only one YouTube puts in its Shorts
 * feed, and a horizontal copy to the usual key; tested, with the vertical one alone YouTube
 * Studio keeps waiting for the horizontal one), vertical only, or horizontal only. Instead of
 * videos it can stream the phone's whole screen (a screen live), whatever app is in front.
 */
export default function VideoLiveScreen({ navigation }: Props) {
  const { t } = useApp();
  const [live, setLive] = useState(false);
  const liveRef = useRef(false);
  liveRef.current = live;

  // While live, the whole screen is the picture.
  useEffect(() => {
    navigation.setOptions({ headerShown: !live });
  }, [live, navigation]);

  // Leaving while live asks first, so a stray back press does not end the stream.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        if (!liveRef.current) return;
        e.preventDefault();
        askToStop(t, () => {
          liveRef.current = false;
          setLive(false);
          navigation.dispatch(e.data.action);
        });
      }),
    [navigation, t],
  );

  return live ? (
    <LiveView
      onStop={() => askToStop(t, () => setLive(false))}
      onEnded={() => {
        liveRef.current = false;
        setLive(false);
      }}
    />
  ) : (
    <Setup onStart={() => setLive(true)} />
  );
}

function askToStop(t: T, then: () => void) {
  Alert.alert(t('videoStopAsk'), undefined, [
    { text: t('cancel'), style: 'cancel' },
    { text: t('stop'), style: 'destructive', onPress: then },
  ]);
}

/* ------------------------------- Before going live ------------------------------- */

function Setup({ onStart }: { onStart: () => void }) {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const files = settings.videoFiles;
  const fit = FITS.find(f => f.id === settings.videoFit) ?? FITS[0];
  const to = settings.liveTo;
  const youtube = to !== 'facebook';
  const formatId = formatFor(settings.videoFormat, to);
  const format = FORMATS.find(f => f.id === formatId) ?? FORMATS[0];
  const dual = format.id === 'dual';
  const streams = !youtube ? 1 : (dual ? 2 : 1) + (to === 'both' ? 1 : 0);
  const screen = settings.liveSource === 'screen';

  const choose = () =>
    pickVideos()
      .then(v => {
        if (v && v.length) update({ videoFiles: v });
      })
      .catch(() => {});

  const start = () => {
    // One live at a time: a live of the app's screens has the stream already.
    if (appLive.current().on) {
      Alert.alert(t('appLiveBusy'));
      return;
    }
    if (!liveSupported || (screen && !screenSupported)) {
      Alert.alert(t(screen ? 'screenUnsupported' : 'liveUnsupported'));
      return;
    }
    if (!screen && !files.length) {
      Alert.alert(t('videoNeedFile'));
      return;
    }
    const keys = videoKeyProblem(settings);
    if (keys) {
      Alert.alert(t(keys));
      return;
    }
    if (!screen) {
      onStart();
      return;
    }
    // Android's own dialog: share the whole screen, or one app.
    const share = (quiet: boolean) =>
      requestScreen(t('screenRunningTitle'), t('screenRunningText'), quiet, {
        title: t('screenSoundAskTitle'),
        message: t('screenSoundAsk'),
        buttonPositive: t('allow'),
      })
        .then(ok => {
          if (ok) onStart();
        })
        .catch(() => Alert.alert(t('screenUnsupported')));
    if (!settings.screenQuiet) {
      share(false);
      return;
    }
    quietAllowed()
      .catch(() => false)
      .then(allowed => {
        if (allowed) {
          share(true);
          return;
        }
        Alert.alert(t('screenQuiet'), t('screenQuietAsk'), [
          { text: t('cancel'), style: 'cancel' },
          { text: t('screenQuietSkip'), onPress: () => share(false) },
          { text: t('openSettings'), onPress: openQuietSettings },
        ]);
      });
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.setup,
        { paddingBottom: insets.bottom + 24 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('liveSource')}</UIText>
        <Row style={styles.chips}>
          <Chip
            label={t('liveSourceVideos')}
            active={!screen}
            onPress={() => update({ liveSource: 'videos' })}
          />
          <Chip
            label={t('liveSourceScreen')}
            active={screen}
            onPress={() => update({ liveSource: 'screen' })}
          />
        </Row>
        {screen ? (
          <UIText style={styles.note}>
            {screenSupported
              ? t('liveSourceScreenNote')
              : t('screenUnsupported')}
          </UIText>
        ) : null}
      </Card>

      {screen && screenSupported ? (
        <Card style={styles.gap10}>
          <UIText style={styles.cardTitle}>{t('screenQuiet')}</UIText>
          <Row style={styles.chips}>
            <Chip
              label={t('screenQuietOn')}
              active={settings.screenQuiet}
              onPress={() => update({ screenQuiet: true })}
            />
            <Chip
              label={t('screenQuietOff')}
              active={!settings.screenQuiet}
              onPress={() => update({ screenQuiet: false })}
            />
          </Row>
          <UIText style={styles.note}>{t('screenQuietNote')}</UIText>
        </Card>
      ) : null}

      {screen ? null : (
        <Card style={styles.gap10}>
          <UIText style={styles.cardTitle}>{t('videoFiles')}</UIText>
          {files.length ? (
            files.map((f, i) => (
              <Row key={`${i} ${f.uri}`} style={styles.gap10}>
                <VideoIcon size={20} color={colors.primary} />
                <UIText
                  style={[styles.fileName, styles.flex]}
                  numberOfLines={1}
                >
                  {files.length > 1 ? `${digits(i + 1, lang)}. ` : ''}
                  {f.name}
                </UIText>
              </Row>
            ))
          ) : (
            <UIText style={styles.note}>{t('videoNone')}</UIText>
          )}
          <Row style={styles.chips}>
            <Chip
              label={t('videoChoose')}
              onPress={choose}
              disabled={!liveSupported}
            />
            {files.length ? (
              <Chip
                label={t('videoClear')}
                onPress={() => update({ videoFiles: [] })}
              />
            ) : null}
          </Row>
          <UIText style={styles.note}>{t('videoFilesNote')}</UIText>
        </Card>
      )}

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('videoFit')}</UIText>
        <Row style={styles.chips}>
          {FITS.map(f => (
            <Chip
              key={f.id}
              label={t(f.label)}
              active={fit.id === f.id}
              onPress={() => update({ videoFit: f.id })}
            />
          ))}
        </Row>
        <UIText style={styles.note}>{t(fit.note)}</UIText>
      </Card>

      {screen ? null : (
        <Card style={styles.gap10}>
          <UIText style={styles.cardTitle}>{t('videoPhoneSound')}</UIText>
          <Row style={styles.chips}>
            <Chip
              label={t('liveOff')}
              active={!settings.videoPhoneSound}
              onPress={() => update({ videoPhoneSound: false })}
            />
            <Chip
              label={t('videoPhoneSoundOn')}
              active={settings.videoPhoneSound}
              onPress={() => update({ videoPhoneSound: true })}
            />
          </Row>
          <UIText style={styles.note}>{t('videoPhoneSoundNote')}</UIText>
        </Card>
      )}

      <Card style={styles.gap10}>
        <LiveToChips labelStyle={styles.cardTitle} />
      </Card>

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('videoFormat')}</UIText>
        <Row style={styles.chips}>
          {FORMATS.filter(f => youtube || f.id !== 'dual').map(f => (
            <Chip
              key={f.id}
              label={t(f.label)}
              active={format.id === f.id}
              onPress={() => update({ videoFormat: f.id })}
            />
          ))}
        </Row>
        <UIText style={styles.note}>{t(format.note)}</UIText>
      </Card>

      {/* The vertical key: the one YouTube puts in its Shorts feed. */}
      {youtube && format.id !== 'horizontal' ? (
        <Card style={styles.gap10}>
          <UIText style={styles.cardTitle}>{t('videoVerticalKey')}</UIText>
          <StreamKeyInput
            value={settings.liveKeyVertical}
            onChangeText={liveKeyVertical => update({ liveKeyVertical })}
            placeholder={t('videoVerticalKey')}
          />
          <UIText style={styles.note}>{t('videoVerticalKeyHow')}</UIText>
        </Card>
      ) : null}

      {/* The usual key, the live recitation's too. */}
      {youtube && format.id !== 'vertical' ? (
        <Card style={styles.gap10}>
          <UIText style={styles.cardTitle}>{t('videoHorizontalKey')}</UIText>
          <StreamKeyInput
            value={settings.liveKey}
            onChangeText={liveKey => update({ liveKey })}
            placeholder={t('videoHorizontalKey')}
          />
          <UIText style={styles.note}>{t('videoHorizontalKeyHow')}</UIText>
          <UIText style={styles.note}>{t('liveKeyAgain')}</UIText>
        </Card>
      ) : null}

      {youtube && to !== 'both' ? null : (
        <Card style={styles.gap10}>
          <FacebookKey labelStyle={styles.cardTitle} noteStyle={styles.note} />
        </Card>
      )}

      <Card style={styles.gap10}>
        <UIText style={styles.cardTitle}>{t('liveQuality')}</UIText>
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
            : t('liveData', {
                gb: digits(gbPerHour(settings.liveQuality), lang),
              })}
        </UIText>
        <UIText style={styles.note}>{t('liveChecklist')}</UIText>
      </Card>

      <Button
        label={t('videoGoLive')}
        icon={<PlayIcon size={20} color={colors.white} />}
        onPress={start}
        disabled={!liveSupported}
      />
      <Notice text={liveSupported ? t('videoLiveHow') : t('liveUnsupported')} />
    </ScrollView>
  );
}

/* ------------------------------- Live ------------------------------- */

/** VideoLivePreviewManager.kt, looked up the first time it is shown. */
let previewView: HostComponent<ViewProps> | null = null;

/** The live picture, exactly as it goes to YouTube. */
function Preview(props: ViewProps) {
  if (!previewView)
    previewView = requireNativeComponent<ViewProps>('VideoLivePreview');
  const Native = previewView;
  return <Native {...props} />;
}

function LiveView({
  onStop,
  onEnded,
}: {
  onStop: () => void;
  onEnded: () => void;
}) {
  const { t, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // What the live started with: a later change of settings does not restart it.
  const [setup] = useState(() => ({
    ...videoTargets(settings),
    screen: settings.liveSource === 'screen',
    files: settings.videoFiles,
    fit: settings.videoFit,
    phoneSound: settings.videoPhoneSound,
    bitrate: LIVE_BITRATES[settings.liveQuality],
  }));
  const horizontal = setup.format === 'horizontal';
  const screen = setup.screen;
  const stream = useVideoLiveStream({
    url: setup.url,
    verticalUrl: setup.verticalUrl,
    facebookUrl: setup.facebookUrl,
    horizontal,
    screen,
    videos: setup.files,
    fit: setup.fit,
    phoneSound: setup.phoneSound,
    bitrate: setup.bitrate,
  });

  // The user stopped sharing the screen from Android's own controls: the live is over.
  const ended = useRef(onEnded);
  ended.current = onEnded;
  useEffect(() => {
    if (stream.ended) ended.current();
  }, [stream.ended]);

  // The controls show on a tap and hide again; without them the phone's own screen dims (the
  // stream does not). A screen live keeps them, and the screen as it is: it is the picture.
  const [controls, setControls] = useState(true);
  useEffect(() => {
    if (!controls || screen) return;
    const id = setTimeout(() => setControls(false), 6000);
    return () => clearTimeout(id);
  }, [controls, screen]);
  useKeepAwake(true);
  useDimScreen(!screen && !controls);
  // A call or another app in front does not stop the live (a screen live has its own service).
  useKeepRunning(t('videoRunningTitle'), t('keepRunningText'), !screen);
  // Once it ends, the next live asks for the usual key again (see useForgetKeyAfter). The
  // vertical key stays: copying the usual one already means opening the page that readies the
  // next live, where Vertical canvas → Encoder is checked too.
  // A live only to Facebook used neither: Facebook's persistent key stays the same.
  useForgetKeyAfter(
    setup.format !== 'vertical' && setup.to !== 'facebook',
    () => update({ liveKey: '' }),
  );

  const since = useSince(stream.state === 'live');
  // The preview in the stream's own proportions (the vertical one in dual format), as large as
  // fits.
  const ratio = horizontal ? 16 / 9 : 9 / 16;
  const w = Math.min(width, height * ratio);
  const file = setup.files[stream.video.index] ?? setup.files[0];
  const count =
    setup.files.length > 1
      ? `${stream.video.index + 1}/${setup.files.length} · `
      : '';

  return (
    <Pressable style={styles.liveRoot} onPress={() => setControls(c => !c)}>
      <StatusBar hidden={!screen} />
      {screen ? (
        // No preview: it would show itself inside itself, ever smaller.
        <View style={styles.screenNote}>
          <Text style={styles.screenNoteText}>{t('screenLiveNow')}</Text>
          {stream.noSound ? (
            <Text style={styles.videoError}>{t('screenNoSound')}</Text>
          ) : null}
        </View>
      ) : (
        <Preview style={{ width: w, height: w / ratio }} />
      )}
      <StreamPill
        state={stream.state}
        reason={stream.reason}
        link={stream.link}
        retry={stream.retry}
        to={setup.to}
        since={since}
        showLive={controls}
      />
      <View
        style={[styles.liveFoot, { paddingBottom: insets.bottom + 18 }]}
        pointerEvents="box-none"
      >
        {stream.video.error ? (
          <Text style={styles.videoError}>
            {t('videoError', { reason: stream.video.error })}
          </Text>
        ) : null}
        {controls ? (
          <>
            {screen ? null : (
              <Row style={styles.gap10}>
                <VideoIcon size={18} color={colors.goldSoft} />
                <Text style={styles.nowPlaying} numberOfLines={1}>
                  {count}
                  {file?.name}
                </Text>
              </Row>
            )}
            <Pressable
              onPress={onStop}
              style={styles.stopButton}
              accessibilityRole="button"
              accessibilityLabel={t('stop')}
            >
              <StopIcon size={20} color={colors.white} />
              <Text style={styles.stopText}>{t('stop')}</Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Milliseconds since `on` first became true; null before. Updates every second. */
function useSince(on: boolean) {
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (on && start === null) setStart(Date.now());
  }, [on, start]);
  useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);
  return start === null ? null : Math.max(0, now - start);
}

function clock(ms: number) {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/**
 * How the live goes, at the top. "Live" shows with the controls only; while connecting or
 * after a failure nothing goes out, so it stays.
 */
function StreamPill({
  state,
  reason,
  link,
  retry,
  to,
  since,
  showLive,
}: {
  state: LiveState;
  reason: string | null;
  /** Of the streams, the one in trouble. */
  link: LiveLink | null;
  retry: () => void;
  /** Where the live goes, for the right message when the service refuses it. */
  to: LiveTo;
  since: number | null;
  showLive: boolean;
}) {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  if (state === 'off' || (state === 'live' && !showLive)) return null;
  // The internet works but YouTube keeps closing the stream: say what to do in YouTube Studio.
  const refused = state === 'retrying' && reason === LIVE_REFUSED;
  const which = state !== 'live' && link ? `${t(linkLabel(link))}: ` : '';
  const text =
    which +
    (state === 'live'
      ? `${t('liveOnAir')}${since !== null ? ` · ${clock(since)}` : ''}`
      : state === 'connecting'
      ? t('liveConnecting')
      : refused
      ? t(refusedMessage(link, to, 'videoRefused'))
      : state === 'retrying'
      ? `${t('liveRetrying')}${reason ? `\n${reason}` : ''}`
      : t('liveFailed', { reason: reason ?? '' }));
  return (
    <View
      style={[styles.pillWrap, { top: insets.top + 10 }]}
      pointerEvents="box-none"
    >
      <Row
        style={[
          styles.pill,
          state === 'live'
            ? styles.pillLive
            : state === 'failed'
            ? styles.pillBad
            : null,
        ]}
      >
        {state === 'live' ? <View style={styles.dot} /> : null}
        <Text style={styles.pillText} numberOfLines={refused ? 8 : 3}>
          {text}
        </Text>
        {state === 'failed' ? (
          <Pressable onPress={retry} hitSlop={10} accessibilityRole="button">
            <Text style={styles.retry}>{t('liveRetry')}</Text>
          </Pressable>
        ) : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap10: { gap: 10 },
  setup: { padding: 16, gap: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.primary },
  fileName: { fontSize: 15, fontWeight: '700', color: colors.text },
  note: { fontSize: 13, lineHeight: 19, color: colors.muted },
  chips: { gap: 8, flexWrap: 'wrap' },
  liveRoot: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'flex-start',
  },
  pill: {
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  pillLive: { backgroundColor: colors.danger },
  pillBad: { backgroundColor: 'rgba(120,20,20,0.9)' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.white },
  pillText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  retry: { color: colors.goldSoft, fontSize: 13, fontWeight: '800' },
  liveFoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  nowPlaying: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  screenNote: { paddingHorizontal: 28, gap: 16, alignItems: 'center' },
  screenNoteText: {
    color: colors.white,
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'center',
  },
  videoError: {
    color: colors.white,
    fontSize: 13,
    textAlign: 'center',
    backgroundColor: 'rgba(120,20,20,0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.danger,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 26,
  },
  stopText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
