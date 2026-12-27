import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useApp } from '../AppContext';
import { digits } from '../i18n';
import { colors, shadow } from '../theme';
import { ChevronIcon } from './Icons';
import { GoldFrame } from './Ornament';
import { PatternBg, Row, UIText } from './ui';
import { WaqiaArt } from './WaqiaArt';

/** Bright gradients for the children's banners; white reads on every part of them. */
const LOOKS = {
  sky: ['#1F6F9C', '#2F8F86', '#B9822C'],
  leaf: ['#2B7A4B', '#3A9468', '#2E7E9E'],
  berry: ['#7B3F8C', '#B04C78', '#C96A3E'],
} as const;

/** A wide, bright banner of the children's corner: a picture in a mihrab, a name and a line. */
export function KidsBanner({
  id,
  look,
  art,
  title,
  sub,
  onPress,
}: {
  /** Unique on the page: names its pattern. */
  id: string;
  look: keyof typeof LOOKS;
  art: string;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  const { rtl } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={styles.banner}
    >
      <LinearGradient
        colors={[...LOOKS[look]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <PatternBg id={id} opacity={0.18} />
      <GoldFrame
        inset={6}
        radius={18}
        color="#FFF3CF"
        starFill={LOOKS[look][1]}
        opacity={0.75}
      />
      <Row style={styles.bannerRow}>
        <WaqiaArt art={art} size={82} arch />
        <View style={styles.flex}>
          <UIText style={styles.bannerTitle} numberOfLines={2}>
            {title}
          </UIText>
          <UIText style={styles.bannerSub} numberOfLines={3}>
            {sub}
          </UIText>
        </View>
        <ChevronIcon size={22} color="#FFF3CF" flip={rtl} />
      </Row>
    </Pressable>
  );
}

/**
 * A tile of the children's corner: its picture whole, in a mihrab, on a colour of its own, its
 * name, and how much of it has been learnt.
 */
export function KidsTile({
  tint,
  art,
  title,
  done = 0,
  total = 0,
  onPress,
}: {
  tint: string;
  art: string;
  title: string;
  done?: number;
  total?: number;
  onPress: () => void;
}) {
  const { lang } = useApp();
  const whole = total > 0 && done >= total;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.tile, { backgroundColor: tint }]}
      android_ripple={{ color: colors.goldSoft }}
    >
      <WaqiaArt art={art} size={66} arch />
      <UIText style={styles.tileTitle} numberOfLines={2}>
        {title}
      </UIText>
      {done > 0 && total > 0 ? (
        <View style={styles.progress}>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${Math.min(100, (done / total) * 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.count}>
            {whole ? '⭐' : digits(`${done}/${total}`, lang)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: {
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  bannerRow: { gap: 14 },
  bannerTitle: {
    color: colors.white,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '900',
  },
  bannerSub: {
    color: colors.white,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 3,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 22,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 6,
    overflow: 'hidden',
    ...shadow,
  },
  // Full width: a centred text sized to itself is measured short on Android.
  tileTitle: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    marginTop: 8,
  },
  progress: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
    paddingHorizontal: 4,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(11,61,46,0.14)',
    overflow: 'hidden',
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#2E8B57' },
  count: { color: colors.primary, fontSize: 11, fontWeight: '800' },
});
