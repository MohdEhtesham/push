import React from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { appLive } from '../appLive';
import type { StringKey } from '../i18n';
import { liveDest, liveDestProblem, liveSupported } from '../liveStream';
import { bgNasheed, BG_NONE, BG_OWN, NASHEEDS, soundName } from '../nasheeds';
import { appScreenCredits } from '../recitation';
import { colors } from '../theme';
import type { Settings } from '../types';
import { BgVolume } from './BgVolume';
import { PlayIcon, ShareIcon } from './Icons';
import { LiveShapeKeys } from './LiveShapeKeys';
import {
  LiveViaChips,
  useGoLiveViaYoutube,
  YoutubeQuietChips,
  YoutubeSoundWarning,
} from './LiveVia';
import { Button, Chip, Row, UIText } from './ui';

const SPEEDS: { id: Settings['liveScroll']; label: StringKey }[] = [
  { id: 0, label: 'liveOff' },
  { id: 1, label: 'scrollSlow' },
  { id: 2, label: 'scrollMedium' },
  { id: 3, label: 'scrollFast' },
];

/**
 * Going live from the page on the screen, without leaving it: the stream key and the live's
 * settings (the same ones as Live Recitation → App screens), then the live starts right here.
 * A window of its own, so nothing of it would ever go out on the app's own live.
 *
 * Or, for a live the YouTube app makes by sharing the screen, only the sound and the scrolling,
 * and a button to say that live has begun (no key: the app sends nothing itself).
 */
export function GoLiveSheet({ visible }: { visible: boolean }) {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const ownFile = settings.screenSound;
  const youtube = settings.liveVia === 'youtube';
  const goYoutube = useGoLiveViaYoutube();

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
  };
  const share = () =>
    Share.share({ message: appScreenCredits(bgNasheed(settings)) }).catch(
      () => {},
    );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={appLive.closeSheet}
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={appLive.closeSheet}
          accessibilityLabel={t('close')}
        />
        <View style={styles.sheet}>
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 18 },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <UIText style={styles.title}>{t('liveHereTitle')}</UIText>
            <LiveViaChips labelStyle={styles.label} />
            {youtube ? <YoutubeSoundWarning /> : null}
            <UIText style={styles.note}>
              {youtube ? t('ytLiveHow') : t('liveHereNote')}
            </UIText>
            {youtube ? null : (
              <LiveShapeKeys
                labelStyle={styles.label}
                noteStyle={styles.note}
              />
            )}

            <UIText style={styles.label}>{t('bgSound')}</UIText>
            <Row style={styles.chips}>
              {NASHEEDS.map(n => (
                <Chip
                  key={n.id}
                  label={soundName(n, lang)}
                  active={settings.bgSound === n.id}
                  onPress={() => update({ bgSound: n.id })}
                />
              ))}
              {ownFile ? (
                <Chip
                  label={ownFile.name}
                  active={settings.bgSound === BG_OWN}
                  onPress={() => update({ bgSound: BG_OWN })}
                />
              ) : null}
              <Chip
                label={t('bgNone')}
                active={settings.bgSound === BG_NONE}
                onPress={() => update({ bgSound: BG_NONE })}
              />
            </Row>
            <BgVolume labelStyle={styles.label} />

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

            {youtube ? (
              <YoutubeQuietChips
                labelStyle={styles.label}
                noteStyle={styles.note}
              />
            ) : (
              <>
                <UIText style={styles.label}>{t('liveQuality')}</UIText>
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
              </>
            )}

            <View style={styles.gap} />
            {youtube ? (
              <Button
                label={t('ytLiveStart')}
                icon={<PlayIcon size={20} color={colors.white} />}
                onPress={goYoutube}
              />
            ) : (
              <Button
                label={t('videoGoLive')}
                icon={<PlayIcon size={20} color={colors.white} />}
                onPress={go}
                disabled={!liveSupported}
              />
            )}
            <UIText style={styles.note}>{t('descCreditsNote')}</UIText>
            <Button
              variant="outline"
              label={t('shareCredits')}
              icon={<ShareIcon size={18} color={colors.primary} />}
              onPress={share}
            />
            <Button
              variant="outline"
              label={t('close')}
              onPress={appLive.closeSheet}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    maxHeight: '92%',
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  content: { paddingHorizontal: 20, paddingTop: 18, gap: 10 },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  label: { color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 6 },
  chips: { flexWrap: 'wrap', gap: 8 },
  note: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  gap: { height: 4 },
});
