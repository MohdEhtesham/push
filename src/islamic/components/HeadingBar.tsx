import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useApp } from '../AppContext';
import { colors, HERO } from '../theme';
import { Appear, Shine } from './Motion';
import { Star8 } from './Ornament';
import { PatternBg, Row } from './ui';

/**
 * The small green heading of a reading page (a surah, a story, a kind of dua). It sits above
 * the list, not in it, so it stays in sight while the page scrolls, by hand or by itself during
 * a live or a screen share.
 */
export function HeadingBar({
  id,
  art,
  kicker,
  title,
  meta,
  end,
}: {
  /** Unique on the page: names its pattern. */
  id: string;
  /** A picture at the start. */
  art?: React.ReactNode;
  /** A small line above the title. */
  kicker?: string;
  title: string;
  /** A small line under the title, after a star. */
  meta?: string;
  /** Something at the far end, like a surah's Arabic name. */
  end?: React.ReactNode;
}) {
  const { rtl } = useApp();
  const align = rtl ? styles.alignRight : styles.alignLeft;
  return (
    <Appear>
      <LinearGradient colors={HERO} style={styles.bar}>
        <PatternBg id={id} opacity={0.16} />
        <Shine />
        <Row style={styles.row}>
          {art}
          <View style={styles.flex}>
            {kicker ? (
              <Text style={[styles.kicker, align]} numberOfLines={1}>
                {kicker}
              </Text>
            ) : null}
            <Text style={[styles.title, align]} numberOfLines={2}>
              {title}
            </Text>
            {meta ? (
              <Row style={styles.metaRow}>
                <Star8 size={10} dot={colors.gold} />
                <Text style={styles.meta} numberOfLines={1}>
                  {meta}
                </Text>
              </Row>
            ) : null}
          </View>
          {end}
        </Row>
      </LinearGradient>
    </Appear>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 2,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201,162,75,0.6)',
  },
  row: { gap: 12 },
  flex: { flex: 1 },
  kicker: { color: colors.goldLight, fontSize: 11.5, fontWeight: '700' },
  title: { color: '#FFF8E7', fontSize: 16.5, fontWeight: '800', lineHeight: 22 },
  metaRow: { gap: 5, marginTop: 3 },
  meta: { color: colors.goldLight, fontSize: 12, flexShrink: 1 },
  alignLeft: { textAlign: 'left' },
  alignRight: { textAlign: 'right' },
});
