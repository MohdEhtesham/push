import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../AppContext';
import { PRAYER_NAMES } from '../i18n';
import { SALAH } from '../salah';
import { colors } from '../theme';
import type { SalahKey, SalahMark } from '../types';
import { CheckIcon } from './Icons';
import { Star8 } from './Ornament';

export const SALAH_COLORS: Record<SalahMark, string> = {
  done: colors.primary2,
  jamaat: colors.gold,
  missed: '#C0564B',
  excused: '#B9B3A2',
};

/** What a mark looks like inside its circle, and in the table of days. */
export function SalahSign({
  mark,
  size,
}: {
  mark: SalahMark | undefined;
  size: number;
}) {
  if (mark === 'done') return <CheckIcon size={size} color={colors.white} />;
  if (mark === 'jamaat')
    return <Star8 size={size} color={colors.white} dot={colors.white} />;
  if (mark === 'missed')
    return (
      <Text style={[styles.cross, { fontSize: size * 0.8 }]} accessible={false}>
        ✕
      </Text>
    );
  if (mark === 'excused')
    return (
      <Text style={[styles.cross, { fontSize: size * 0.8 }]} accessible={false}>
        –
      </Text>
    );
  return null;
}

/** The five prayers of a day as five circles. `due` says which may be marked by now. */
export function SalahRow({
  marks,
  due,
  picked,
  onPress,
}: {
  marks: Partial<Record<SalahKey, SalahMark>>;
  due: (p: SalahKey) => boolean;
  picked?: SalahKey | null;
  onPress: (p: SalahKey) => void;
}) {
  const { lang, rtl } = useApp();
  return (
    <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {SALAH.map(p => {
        const mark = marks[p];
        const off = !due(p);
        return (
          <Pressable
            key={p}
            onPress={() => onPress(p)}
            disabled={off}
            style={[styles.item, off && styles.off]}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: picked === p, checked: !!mark }}
            accessibilityLabel={PRAYER_NAMES[lang][p]}
          >
            <View style={[styles.halo, picked === p && styles.picked]}>
              <View
                style={[
                  styles.circle,
                  mark && {
                    backgroundColor: SALAH_COLORS[mark],
                    borderColor: SALAH_COLORS[mark],
                  },
                ]}
              >
                <SalahSign mark={mark} size={22} />
              </View>
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {PRAYER_NAMES[lang][p]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'space-between' },
  item: { alignItems: 'center', gap: 4, flex: 1 },
  off: { opacity: 0.4 },
  halo: {
    borderRadius: 28,
    padding: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  picked: { borderColor: colors.gold },
  circle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: colors.goldLine,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { color: colors.white, fontWeight: '900' },
  name: { color: colors.text, fontSize: 13, fontWeight: '700' },
});
