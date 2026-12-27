import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import {
  countdown,
  gregorianLabel,
  hasPassed,
  hijriLabel,
  isForeignTimezone,
  nextPrayer,
  prayerName,
  to12h,
} from '../format';
import { useNow } from '../hooks';
import { digits } from '../i18n';
import { SALAH } from '../reminders';
import { colors, dirText, shadow } from '../theme';
import type { PrayerData } from '../types';
import { HomeSky, skyPhase } from './HomeSky';
import { PinIcon } from './Icons';
import { Row, UIText } from './ui';

/**
 * The top of the home screen: the sky of the hour over a mosque, today's date, the next prayer
 * with its countdown, and the day's five times on a card that hangs over the edge.
 */
export function HomeHero({
  controls,
  onPress,
}: {
  /** The buttons at the far end of the top bar. */
  controls: React.ReactNode;
  onPress: () => void;
}) {
  const { t, lang, rtl, prayer, hijri } = useApp();
  const insets = useSafeAreaInsets();
  const streaming = useStreaming();
  const now = useNow(30 * 1000);
  const data = prayer.data;
  // Times of another timezone say nothing about the sky here, or about what comes next.
  const here = data && !isForeignTimezone(data.timezone) ? data : null;
  // All five would tell the viewers of a live roughly where the user is.
  const strip = data && !streaming;

  return (
    <View>
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <HomeSky phase={skyPhase(here?.timings ?? null, now)} flip={rtl} />
        <Row style={styles.top}>
          <View style={styles.flex}>
            <UIText style={styles.hijri} numberOfLines={1} adjustsFontSizeToFit>
              {hijriLabel(hijri, lang)}
            </UIText>
            <UIText style={styles.greg} numberOfLines={1} adjustsFontSizeToFit>
              {gregorianLabel(now, lang)}
            </UIText>
          </View>
          {controls}
        </Row>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={[styles.next, rtl ? styles.nextRtl : styles.nextLtr]}
        >
          <Text style={[styles.salam, dirText(rtl)]}>
            السَّلَامُ عَلَيْكُمْ
          </Text>
          {here ? (
            <NextPrayer data={here} />
          ) : data ? (
            <UIText style={styles.hint}>
              {t('otherTimezone', { tz: data.timezone })}
            </UIText>
          ) : prayer.status === 'loading' ? (
            <ActivityIndicator color={colors.white} style={styles.loading} />
          ) : (
            <Row style={styles.locate}>
              <PinIcon size={20} color={colors.primary} />
              <UIText style={styles.locateText}>{t('setLocation')}</UIText>
            </Row>
          )}
        </Pressable>
      </View>
      {strip ? (
        <DayStrip data={data} now={here ? now : null} onPress={onPress} />
      ) : null}
    </View>
  );
}

/** Alone, as it is drawn again every second. */
function NextPrayer({ data }: { data: PrayerData }) {
  const { t, lang } = useApp();
  const now = useNow(1000);
  // In Urdu too the clock reads 5:31 PM, not PM 5:31.
  const clockDir = lang === 'ur' ? styles.clockUr : null;
  const next = nextPrayer(data.timings, now);
  if (!next) return null;
  return (
    <>
      <UIText style={styles.label}>{t('nextPrayer')}</UIText>
      <UIText style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
        {prayerName(next.key, lang, next.at)}
      </UIText>
      <UIText style={[styles.time, clockDir]}>
        {to12h(data.timings[next.key], lang)}
      </UIText>
      <UIText style={styles.left}>
        {t('timeLeft', {
          t: countdown(next.at.getTime() - now.getTime(), lang),
        })}
      </UIText>
    </>
  );
}

/** The five prayers side by side; the next one stands in a mihrab. */
function DayStrip({
  data,
  now,
  onPress,
}: {
  data: PrayerData;
  /** Null when the times are of another timezone: then none of them is the next. */
  now: Date | null;
  onPress: () => void;
}) {
  const { lang } = useApp();
  const next = now ? nextPrayer(data.timings, now) : null;
  const day = now ?? new Date();
  return (
    <Pressable
      onPress={onPress}
      style={styles.strip}
      accessibilityRole="button"
    >
      <Row style={styles.stripRow}>
        {SALAH.map(key => {
          const isNext = next?.key === key;
          const over = !!now && !isNext && hasPassed(data.timings[key], now);
          // Without AM and PM, which each prayer's name already tells.
          const [clock] = to12h(data.timings[key], lang).split(' ');
          return (
            <View key={key} style={[styles.cell, isNext && styles.cellNext]}>
              <Text
                style={[
                  styles.cellName,
                  over && styles.over,
                  isNext && styles.nextName,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {prayerName(key, lang, isNext && next ? next.at : day)}
              </Text>
              <Text
                style={[
                  styles.cellTime,
                  over && styles.over,
                  isNext && styles.nextTime,
                ]}
              >
                {digits(clock, lang)}
              </Text>
            </View>
          );
        })}
      </Row>
    </Pressable>
  );
}

/** How far the card of times hangs below the picture. */
const HANG = 46;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    minHeight: 410,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    backgroundColor: colors.primary,
  },
  top: { gap: 8 },
  hijri: { color: colors.white, fontSize: 16, fontWeight: '800' },
  greg: { color: 'rgba(255,255,255,0.82)', fontSize: 13, marginTop: 1 },
  next: { marginTop: 20, width: '62%', paddingBottom: HANG + 20 },
  nextLtr: { alignSelf: 'flex-start' },
  nextRtl: { alignSelf: 'flex-end' },
  salam: { color: '#FFF3CF', fontSize: 25, lineHeight: 50 },
  label: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  name: {
    color: colors.white,
    fontSize: 40,
    lineHeight: 56,
    fontWeight: '800',
  },
  time: { color: colors.white, fontSize: 21, fontWeight: '700' },
  clockUr: { writingDirection: 'ltr' },
  left: {
    color: '#FFE3A0',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  hint: { color: colors.white, fontSize: 15, lineHeight: 23, marginTop: 14 },
  loading: { alignSelf: 'flex-start', marginTop: 24 },
  locate: {
    marginTop: 16,
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.goldSoft,
  },
  locateText: {
    flex: 1,
    color: colors.primary,
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  strip: {
    marginTop: -HANG,
    marginHorizontal: 14,
    padding: 8,
    borderRadius: 24,
    backgroundColor: colors.card,
    ...shadow,
    elevation: 5,
  },
  stripRow: { gap: 4, alignItems: 'flex-end' },
  cell: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingTop: 16,
    paddingBottom: 11,
    paddingHorizontal: 2,
  },
  // As round as it is wide: the arch of a mihrab.
  cellNext: {
    backgroundColor: colors.primary,
    paddingTop: 24,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  cellName: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  cellTime: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  over: { color: '#939D97' },
  nextName: { color: colors.goldLight, fontWeight: '700' },
  nextTime: { color: colors.white },
});
