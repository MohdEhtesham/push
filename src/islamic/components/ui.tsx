import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useApp } from '../AppContext';
import { CHOOSE_LANGUAGE_TITLES, digits, LANGS } from '../i18n';
import { colors, dirText, shadow } from '../theme';
import { Star8 } from './Ornament';

/** A row that runs right-to-left when the app language is Urdu or Arabic. */
export function Row({ style, children, ...rest }: ViewProps) {
  const { rtl } = useApp();
  return (
    <View {...rest} style={[{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center' }, style]}>
      {children}
    </View>
  );
}

/** Interface text that follows the app language direction. */
export function UIText({ style, ...rest }: React.ComponentProps<typeof Text>) {
  const { rtl } = useApp();
  return <Text {...rest} style={[styles.uiText, dirText(rtl), style]} />;
}

export function Card({ style, children, ...rest }: ViewProps) {
  return (
    <View {...rest} style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function Loader({ label }: { label?: string }) {
  const { t } = useApp();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.muted}>{label ?? t('loading')}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <View style={styles.center}>
      <Text style={[styles.muted, styles.errorText]}>{message ?? t('loadError')}</Text>
      {onRetry ? <Button label={t('retry')} onPress={onRetry} /> : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  style,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}) {
  const { rtl } = useApp();
  const outline = variant === 'outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      android_ripple={{ color: outline ? colors.primarySoft : colors.primary2 }}
      style={[
        styles.button,
        outline ? styles.buttonOutline : styles.buttonPrimary,
        { flexDirection: rtl ? 'row-reverse' : 'row', opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.buttonText, { color: outline ? colors.primary : colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  disabled,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, active && styles.chipActive, disabled && styles.chipDisabled]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

/** Number inside an eight-pointed star outline, used for surah and verse numbers. */
export function NumberBadge({ n, size = 38 }: { n: number | string; size?: number }) {
  const { lang } = useApp();
  const inner = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.badgeSquare, { width: inner, height: inner }]} />
      <View style={[styles.badgeSquare, { width: inner, height: inner, transform: [{ rotate: '45deg' }] }]} />
      <Text style={[styles.badgeText, { fontSize: size * 0.3 }]}>{digits(n, lang)}</Text>
    </View>
  );
}

/**
 * Faint eight-pointed-star pattern drawn for this app, laid over the green headers: a lattice of
 * stars joined by lines, with a diamond between each four. `simple` is the older, plainer one,
 * which the live stage keeps so that a live looks as it always has.
 */
export function PatternBg({
  id,
  opacity = 0.12,
  variant = 'lattice',
}: {
  id: string;
  opacity?: number;
  variant?: 'lattice' | 'simple';
}) {
  const g = { fill: 'none', stroke: colors.gold, strokeWidth: 1 };
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        {variant === 'simple' ? (
          <Pattern id={id} width={44} height={44} patternUnits="userSpaceOnUse">
            <Rect x={12} y={12} width={20} height={20} {...g} />
            <Rect x={12} y={12} width={20} height={20} {...g} transform="rotate(45 22 22)" />
          </Pattern>
        ) : (
          <Pattern id={id} width={48} height={48} patternUnits="userSpaceOnUse">
            <Rect x={15} y={15} width={18} height={18} {...g} />
            <Rect x={15} y={15} width={18} height={18} {...g} transform="rotate(45 24 24)" />
            <Circle cx={24} cy={24} r={4.2} {...g} strokeWidth={0.8} />
            <Path d="M0 24H11.3M36.7 24H48M24 0V11.3M24 36.7V48" {...g} strokeWidth={0.8} />
            <Path
              d="M-6 0L0-6L6 0L0 6ZM42 0L48-6L54 0L48 6ZM-6 48L0 42L6 48L0 54ZM42 48L48 42L54 48L48 54Z"
              {...g}
              strokeWidth={0.8}
            />
          </Pattern>
        )}
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </Svg>
  );
}

export function Notice({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Row style={[styles.notice, style]}>
      <Star8 size={15} dot={colors.gold} style={styles.noticeStar} />
      <UIText style={styles.noticeText}>{text}</UIText>
    </Row>
  );
}

export function LanguageModal({
  visible,
  required,
  onClose,
}: {
  visible: boolean;
  required: boolean;
  onClose: () => void;
}) {
  const { lang, setLang, settings } = useApp();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={required ? () => {} : onClose}>
      <Pressable style={styles.backdrop} onPress={required ? undefined : onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.sheetTitleBox}>
            {CHOOSE_LANGUAGE_TITLES.map(line => (
              <Text key={line} style={styles.sheetTitle}>
                {line}
              </Text>
            ))}
          </View>
          {LANGS.map(l => {
            const selected = settings.langChosen && l.id === lang;
            return (
              <Pressable
                key={l.id}
                onPress={() => {
                  setLang(l.id);
                  onClose();
                }}
                android_ripple={{ color: colors.primarySoft }}
                style={[styles.langRow, selected && styles.langRowActive]}
              >
                <Text style={styles.langNative}>{l.native}</Text>
                <Text style={styles.langEnglish}>{l.english}</Text>
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  uiText: { color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  muted: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  errorText: { lineHeight: 22 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    overflow: 'hidden',
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: 'rgba(232,207,142,0.6)',
  },
  buttonOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.card },
  // A long label (a story's title) goes on to a second line instead of past the edge.
  buttonText: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.gold },
  chipDisabled: { opacity: 0.4 },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  badgeSquare: {
    position: 'absolute',
    borderWidth: 1.4,
    borderColor: colors.gold,
    borderRadius: 3,
  },
  badgeText: { color: colors.primary, fontWeight: '800' },
  notice: {
    backgroundColor: colors.goldSoft,
    borderRadius: 14,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    gap: 10,
    alignItems: 'flex-start',
    borderWidth: 0.8,
    borderColor: colors.goldLine,
  },
  noticeStar: { marginTop: 2 },
  noticeText: { flex: 1, color: '#6B5414', fontSize: 13.5, lineHeight: 20 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: { backgroundColor: colors.bg, borderRadius: 22, padding: 18, gap: 10 },
  sheetTitleBox: { marginBottom: 6, gap: 2 },
  sheetTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 26,
  },
  langRow: {
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  langRowActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  langNative: { fontSize: 20, fontWeight: '700', color: colors.text },
  langEnglish: { fontSize: 13, color: colors.muted },
});
