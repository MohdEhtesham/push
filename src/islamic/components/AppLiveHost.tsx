import React, { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { appLive, useAppLive } from '../appLive';
import { digits, StringKey } from '../i18n';
import { useKeepRunning } from '../keepAwake';
import {
  linkLabel,
  LIVE_BITRATES,
  LIVE_REFUSED,
  liveDest,
  liveTargets,
  refusedMessage,
  setQuiet,
  useForgetKeyAfter,
  useLiveStream,
  useOrientation,
} from '../liveStream';
import { bgSoundUri, NASHEEDS, soundName } from '../nasheeds';
import { recitation, useRecitation } from '../recitation';
import { TASBIH_PACES, useTasbihOpen } from '../tasbih';
import { colors } from '../theme';
import type { Settings } from '../types';
import { BgVolume } from './BgVolume';
import { GoLiveSheet } from './GoLiveSheet';
import { StopIcon } from './Icons';
import { Button, Chip, Row, UIText } from './ui';

/**
 * Above every screen: while the app's screens are live (appLive), the live itself and its
 * controls; otherwise the quick setup to go live from any page. The LIVE sign that opens the
 * controls is in each page's top bar (LiveHeaderButton) and goes out with the picture; both
 * sheets are windows of their own, which the app's own live does not copy (the YouTube app's
 * screen share does).
 */
export function AppLiveHost() {
  const live = useAppLive();
  // The level of the sound behind a live, kept in the player for every sound it loops.
  const { bgVolume } = useApp().settings;
  useEffect(() => recitation.setLoopVolume(bgVolume), [bgVolume]);
  if (!live.on) return <GoLiveSheet visible={live.sheet === 'setup'} />;
  return live.via === 'youtube' ? (
    <YoutubeAppSession
      since={live.since}
      controls={live.sheet === 'controls'}
    />
  ) : (
    <AppLiveSession since={live.since} controls={live.sheet === 'controls'} />
  );
}

/**
 * While the YouTube app is live with the phone's screen: the app sends nothing, but its pages
 * move as in its own live (useLiveScroll), the sound plays on the speaker for the YouTube app's
 * microphone, and Do Not Disturb keeps notifications off the shared screen. A recitation
 * started meanwhile (Live Recitation) takes the player; the sound comes back after it.
 */
function YoutubeAppSession({
  since,
  controls,
}: {
  since: number;
  controls: boolean;
}) {
  const { t, settings } = useApp();
  // What it started with, as in the app's own live.
  const [start] = useState(() => ({
    sound: bgSoundUri(settings),
    quiet: settings.screenQuiet,
  }));
  const idle = useRecitation().state === 'idle';
  useEffect(() => {
    if (idle) recitation.playBackground(start.sound);
  }, [idle, start.sound]);
  useEffect(() => () => recitation.stopBackground(), []);
  useEffect(() => {
    if (!start.quiet) return;
    setQuiet(true).catch(() => {});
    return () => {
      setQuiet(false).catch(() => {});
    };
  }, [start.quiet]);

  const stop = () =>
    Alert.alert(t('ytLiveStopAsk'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('stop'), style: 'destructive', onPress: appLive.stop },
    ]);
  return (
    <ControlsSheet
      visible={controls}
      title={t('ytLiveTitle')}
      since={since}
      status={t('ytLiveOn')}
      onAir
      sound={start.sound}
      note={t('ytLiveSheetNote')}
      soundNote={t('ytLiveSound')}
      stopLabel={t('ytLiveStop')}
      onStop={stop}
    />
  );
}

const SPEEDS: { id: Settings['liveScroll']; label: StringKey }[] = [
  { id: 0, label: 'liveOff' },
  { id: 1, label: 'scrollSlow' },
  { id: 2, label: 'scrollMedium' },
  { id: 3, label: 'scrollFast' },
];

function AppLiveSession({
  since,
  controls,
}: {
  since: number;
  controls: boolean;
}) {
  const { t, settings, update } = useApp();
  // What it started with: changing the setup screen meanwhile does not restart the stream.
  const [start] = useState(() => ({
    ...liveTargets(liveDest(settings)),
    to: settings.liveTo,
    bitrate: LIVE_BITRATES[settings.liveQuality],
    sound: bgSoundUri(settings),
    size: Dimensions.get('window'),
  }));
  useOrientation(start.shape);
  const stream = useLiveStream(
    start.url,
    start.size,
    colors.primary,
    start.bitrate,
    start.shape,
    start.verticalUrl,
    start.facebookUrl,
  );
  // The headers' LIVE sign shows the stream's state.
  useEffect(() => appLive.setState(stream.state), [stream.state]);
  useKeepRunning(t('appLiveRunningTitle'), t('appLiveRunningText'));
  // YouTube's key only: Facebook's persistent key stays the same.
  useForgetKeyAfter(start.to !== 'facebook', () => update({ liveKey: '' }));
  useEffect(() => {
    recitation.playBackground(start.sound);
    return () => recitation.stopBackground();
  }, [start.sound]);

  const stop = () =>
    Alert.alert(t('appLiveStopAsk'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('stop'),
        style: 'destructive',
        onPress: appLive.stop,
      },
    ]);

  const refused = stream.state === 'retrying' && stream.reason === LIVE_REFUSED;
  // In a live of several streams, which one is in trouble.
  const which =
    stream.state !== 'live' && stream.link
      ? `${t(linkLabel(stream.link))}: `
      : '';
  const status =
    which +
    (stream.state === 'live'
      ? t('liveOnAir')
      : stream.state === 'connecting'
      ? t('liveConnecting')
      : refused
      ? t(refusedMessage(stream.link, start.to, 'liveRefused'))
      : stream.state === 'retrying'
      ? `${t('liveRetrying')}${stream.reason ? `\n${stream.reason}` : ''}`
      : stream.state === 'failed'
      ? t('liveFailed', { reason: stream.reason ?? '' })
      : t('liveConnecting'));
  return (
    <ControlsSheet
      visible={controls}
      title={t('appLiveTitle')}
      since={since}
      status={status}
      onAir={stream.state === 'live'}
      failed={stream.state === 'failed'}
      retry={stream.retry}
      sound={start.sound}
      note={t('appLiveSheetNote')}
      stopLabel={t('appLiveStop')}
      onStop={stop}
    />
  );
}

/** The live's controls, opened from the LIVE sign: its state, and what may change meanwhile. */
function ControlsSheet({
  visible,
  title,
  since,
  status,
  onAir,
  failed = false,
  retry,
  sound,
  note,
  soundNote,
  stopLabel,
  onStop,
}: {
  visible: boolean;
  title: string;
  since: number;
  status: string;
  onAir: boolean;
  failed?: boolean;
  retry?: () => void;
  /** The sound it started with (changing the setting meanwhile does not change it). */
  sound: string | null;
  note: string;
  soundNote?: string;
  stopLabel: string;
  onStop: () => void;
}) {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const tasbihOpen = useTasbihOpen();
  const close = appLive.closeSheet;
  const playing = NASHEEDS.find(n => n.uri === sound) ?? null;
  const soundLabel =
    sound === null
      ? t('bgNone')
      : playing
      ? soundName(playing, lang)
      : settings.screenSound?.name ?? t('bgOwnFile');

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <UIText style={styles.sheetTitle}>{title}</UIText>
          <Row style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                onAir ? styles.statusLive : null,
                failed ? styles.statusBad : null,
              ]}
            />
            <UIText style={styles.status}>{status}</UIText>
            <Elapsed since={since} />
          </Row>
          {failed && retry ? (
            <Button variant="outline" label={t('liveRetry')} onPress={retry} />
          ) : null}

          {/* On the Tasbih page: its counting by itself, which the page hides while live. */}
          {tasbihOpen ? (
            <>
              <UIText style={styles.label}>{t('tasbihAutoLive')}</UIText>
              <Row style={styles.chips}>
                <Chip
                  label={t('liveOff')}
                  active={!settings.tasbihAuto}
                  onPress={() => update({ tasbihAuto: false })}
                />
                {TASBIH_PACES.map(p => (
                  <Chip
                    key={p.id}
                    label={t(p.label)}
                    active={settings.tasbihAuto && settings.tasbihPace === p.id}
                    onPress={() =>
                      update({ tasbihAuto: true, tasbihPace: p.id })
                    }
                  />
                ))}
              </Row>
            </>
          ) : null}

          <UIText style={styles.label}>{t('liveScroll')}</UIText>
          <Row style={styles.chips}>
            {SPEEDS.map(s => (
              <Chip
                key={s.id}
                label={t(s.label)}
                active={settings.liveScroll === s.id}
                onPress={() => update({ liveScroll: s.id })}
              />
            ))}
          </Row>

          <UIText style={styles.label}>{t('bgSound')}</UIText>
          <UIText style={styles.value} numberOfLines={1}>
            {soundLabel}
          </UIText>
          <BgVolume labelStyle={styles.label} />
          {soundNote ? <UIText style={styles.note}>{soundNote}</UIText> : null}
          <UIText style={styles.note}>{note}</UIText>

          <Button
            label={stopLabel}
            icon={<StopIcon size={18} color={colors.white} />}
            onPress={onStop}
          />
          <Button variant="outline" label={t('close')} onPress={close} />
        </View>
      </Modal>
    </>
  );
}

/** How long it has been live, as h:mm:ss. */
function Elapsed({ since }: { since: number }) {
  const { lang } = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const text = `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(
    s % 60,
  )}`;
  return <UIText style={styles.elapsed}>{digits(text, lang)}</UIText>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 10,
  },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  statusRow: { gap: 8, alignItems: 'center' },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.muted,
  },
  statusLive: { backgroundColor: colors.danger },
  statusBad: { backgroundColor: '#7A1414' },
  status: { color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 },
  elapsed: { color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  label: { color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 6 },
  value: { color: colors.text, fontSize: 14 },
  chips: { flexWrap: 'wrap', gap: 8 },
  note: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
});
