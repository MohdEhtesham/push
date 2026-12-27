import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../AppContext';
import { appLive, useAppLive } from '../appLive';
import { liveSupported } from '../liveStream';
import { colors } from '../theme';

/**
 * In the top bar of every page. While the app's screens are live: the LIVE sign (it goes out
 * with the picture), which opens the live's controls. Otherwise, in Stream mode (the switch on
 * the home screen), a button to go live from the page the user is on. `liveOnly` keeps that
 * button off pages that have a live of their own (live recitation, video live).
 */
export function LiveHeaderButton({ liveOnly = false }: { liveOnly?: boolean }) {
  const { t, settings } = useApp();
  const live = useAppLive();

  if (live.on) {
    const onAir = live.state === 'live';
    return (
      <Pressable
        onPress={appLive.openControls}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('appLiveTitle')}
        style={[
          styles.pill,
          onAir
            ? styles.onAir
            : live.state === 'failed'
            ? styles.failed
            : styles.waiting,
        ]}
      >
        {onAir ? <View style={styles.dot} /> : null}
        <Text style={styles.text} numberOfLines={1}>
          {onAir ? t('liveOnAir') : t('liveConnectingShort')}
        </Text>
      </Pressable>
    );
  }

  if (liveOnly || !settings.streamMode || !liveSupported) return null;
  return (
    <Pressable
      onPress={appLive.openSetup}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={t('liveHereTitle')}
      style={[styles.pill, styles.go]}
    >
      <View style={[styles.dot, styles.goDot]} />
      <Text style={styles.text} numberOfLines={1}>
        {t('goLiveShort')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
  },
  onAir: { backgroundColor: colors.danger },
  waiting: { backgroundColor: 'rgba(0,0,0,0.45)' },
  failed: { backgroundColor: 'rgba(120,20,20,0.9)' },
  go: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.white },
  // Brighter than colors.danger, to stand out on the dark green top bar.
  goDot: { backgroundColor: '#FF5A4F' },
  text: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
