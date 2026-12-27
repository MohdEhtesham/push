import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../AppContext';
import { countdown, isForeignTimezone, nextPrayer, prayerName, to12h } from '../format';
import { useNow } from '../hooks';
import { colors } from '../theme';
import { ChevronIcon, PinIcon } from './Icons';
import { Row, UIText } from './ui';

/** Translucent card for the green headers: next prayer with a live countdown. */
export function NextPrayerCard({ onPress }: { onPress?: () => void }) {
  const { t, lang, rtl, prayer, settings } = useApp();
  const now = useNow(1000);
  const data = prayer.data;

  let body: React.ReactNode;
  if (data) {
    const foreign = isForeignTimezone(data.timezone);
    const next = foreign ? null : nextPrayer(data.timings, now);
    body = next ? (
      <Row style={styles.between}>
        <View style={styles.flex}>
          <UIText style={styles.label}>{t('nextPrayer')}</UIText>
          <UIText style={styles.name}>{prayerName(next.key, lang, next.at)}</UIText>
        </View>
        <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
          <Text style={styles.time}>{to12h(data.timings[next.key], lang)}</Text>
          <Text style={styles.left}>
            {t('timeLeft', { t: countdown(next.at.getTime() - now.getTime(), lang) })}
          </Text>
        </View>
      </Row>
    ) : (
      <View>
        <UIText style={styles.name}>{t('prayerTimes')}</UIText>
        <UIText style={styles.label}>{t('otherTimezone', { tz: data.timezone })}</UIText>
      </View>
    );
  } else if (prayer.status === 'loading' || (settings.place && prayer.status === 'idle')) {
    body = (
      <Row style={styles.gap}>
        <ActivityIndicator color={colors.goldSoft} />
        <UIText style={styles.label}>{t('loading')}</UIText>
      </Row>
    );
  } else {
    body = (
      <Row style={styles.gap}>
        <PinIcon size={22} color={colors.gold} />
        <UIText style={[styles.cta, styles.flex]}>{t('setLocation')}</UIText>
        {onPress ? <ChevronIcon size={20} color={colors.goldSoft} flip={rtl} /> : null}
      </Row>
    );
  }

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.glass}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glass: {
    marginTop: 18,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: 'rgba(246,237,213,0.35)',
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  between: { justifyContent: 'space-between', gap: 12 },
  gap: { gap: 10 },
  flex: { flex: 1 },
  label: { color: colors.goldSoft, fontSize: 13, opacity: 0.9 },
  name: { color: colors.white, fontSize: 24, fontWeight: '800', marginTop: 2 },
  time: { color: colors.white, fontSize: 20, fontWeight: '700' },
  left: { color: colors.gold, fontSize: 14, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  cta: { color: colors.white, fontSize: 15, fontWeight: '600', lineHeight: 22 },
});
