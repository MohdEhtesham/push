import React from 'react';
import { Animated, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';
import { useLoop } from './Motion';

/**
 * Ornaments drawn for this app from the shapes of Islamic art: the eight-pointed star, the arch
 * of a mihrab, a hanging lantern, the gold frame of a Quran page. Geometry only, never a
 * living being, and nothing taken from anywhere else, so all of it is safe on a live stream.
 */

/** The eight-pointed star of two squares (the Rub el Hizb), in a 24 × 24 box. */
const STAR8 = (() => {
  const R = 11;
  const r = R * 0.7654; // where the edges of the two squares cross
  const pts: string[] = [];
  for (let k = 0; k < 16; k++) {
    const a = ((k * 22.5 - 90) * Math.PI) / 180;
    const d = k % 2 ? r : R;
    pts.push(`${(12 + d * Math.cos(a)).toFixed(2)} ${(12 + d * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
})();

/** A mihrab arch in a 50 × 56 box: straight sides, then a pointed top. */
const ARCH = 'M3 55V25C3 15 14 9 25 1.6C36 9 47 15 47 25V55Z';

/** A colour (#RRGGBB) faded out, for the ends of a gold rule. */
const clear = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? `${c}00` : 'transparent');

export function Star8({
  size = 14,
  color = colors.gold,
  fill = 'none',
  dot,
  strokeWidth = 1.5,
  style,
}: {
  size?: number;
  color?: string;
  fill?: string;
  /** A round dot in the middle, in this colour. */
  dot?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      <Path d={STAR8} fill={fill} stroke={color} strokeWidth={strokeWidth} strokeLinejoin="miter" />
      {dot ? <Circle cx={12} cy={12} r={2.8} fill={dot} /> : null}
    </Svg>
  );
}

/** A thin gold rule that fades out at its far end. */
function Rule({ color, width, flip }: { color: string; width: number; flip?: boolean }) {
  return (
    <LinearGradient
      colors={flip ? [color, clear(color)] : [clear(color), color]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.rule, { width }]}
    />
  );
}

/** ──◆ ✦ ◆── : a gold divider with a star in the middle. The same both ways, so RTL needs nothing. */
export function Divider({
  color = colors.gold,
  line = 56,
  star = 16,
  spin = false,
  style,
}: {
  color?: string;
  line?: number;
  star?: number;
  /** The star turns slowly (for headers; not in long lists). */
  spin?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.divider, style]} pointerEvents="none">
      <Rule color={color} width={line} />
      <View style={[styles.diamond, { backgroundColor: color }]} />
      {spin ? (
        <SpinningStar size={star} color={color} />
      ) : (
        <Star8 size={star} color={color} dot={color} />
      )}
      <View style={[styles.diamond, { backgroundColor: color }]} />
      <Rule color={color} width={line} flip />
    </View>
  );
}

function SpinningStar({ size, color }: { size: number; color: string }) {
  const turn = useLoop(16000);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Star8 size={size} color={color} dot={color} />
    </Animated.View>
  );
}

/** A heading between two gold rules, each ending in a star. */
export function SectionTitle({
  title,
  color = colors.primary,
  style,
  textStyle,
}: {
  title: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.section, style]}>
      <View style={styles.sectionSide}>
        <Rule color={colors.gold} width={40} />
        <Star8 size={11} dot={colors.gold} />
      </View>
      <Text style={[styles.sectionText, { color }, textStyle]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.sectionSide}>
        <Star8 size={11} dot={colors.gold} />
        <Rule color={colors.gold} width={40} flip />
      </View>
    </View>
  );
}

/**
 * The gold frame of an illuminated page, laid over a box: a double rule with a star at each
 * corner. Fill the stars with the colour behind them.
 */
export function GoldFrame({
  inset = 8,
  radius = 14,
  color = colors.gold,
  starFill = colors.primary,
  opacity = 0.9,
}: {
  inset?: number;
  radius?: number;
  color?: string;
  starFill?: string;
  opacity?: number;
}) {
  // A corner star sits on the middle of the outer rule's rounded corner.
  const c = inset + radius * 0.293 - 7;
  const corner = (pos: ViewStyle, key: string, delay: number) => (
    <Twinkle key={key} style={[styles.corner, pos]} delay={delay}>
      <Star8 size={14} color={color} fill={starFill} dot={color} strokeWidth={1.8} />
    </Twinkle>
  );
  return (
    <View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents="none">
      <View
        style={[
          styles.frame,
          { top: inset, left: inset, right: inset, bottom: inset, borderRadius: radius },
          styles.frameOuter,
          { borderColor: color },
        ]}
      />
      <View
        style={[
          styles.frame,
          {
            top: inset + 4,
            left: inset + 4,
            right: inset + 4,
            bottom: inset + 4,
            borderRadius: Math.max(2, radius - 4),
          },
          styles.frameInner,
          { borderColor: color },
        ]}
      />
      {corner({ top: c, left: c }, 'tl', 0)}
      {corner({ top: c, right: c }, 'tr', 700)}
      {corner({ bottom: c, left: c }, 'bl', 1400)}
      {corner({ bottom: c, right: c }, 'br', 2100)}
    </View>
  );
}

/** A star that brightens and dims, slowly. */
function Twinkle({
  delay,
  style,
  children,
}: {
  delay: number;
  style: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const v = useLoop(1400, { delay, swing: true });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.82] });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** An icon inside the arch of a mihrab. */
export function ArchIcon({
  size = 46,
  fill = colors.goldSoft,
  stroke = colors.gold,
  children,
}: {
  size?: number;
  fill?: string;
  stroke?: string;
  children?: React.ReactNode;
}) {
  const h = Math.round((size * 56) / 50);
  return (
    <View style={[styles.archBox, { width: size, height: h, paddingTop: h * 0.22 }]}>
      <Svg width={size} height={h} viewBox="0 0 50 56" style={StyleSheet.absoluteFill}>
        <Path d={ARCH} fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" />
        <Path
          d="M8 55V26C8 18 16 13 25 7.5C34 13 42 18 42 26V55"
          fill="none"
          stroke={stroke}
          strokeWidth={0.7}
          opacity={0.55}
        />
      </Svg>
      {children}
    </View>
  );
}

/** A lantern hanging from its cord, softly lit and gently swaying. Its width is half its height. */
export function Lantern({
  height = 60,
  color = colors.gold,
  glow = '#FFD98A',
  id = 'lanternGlow',
  delay = 0,
}: {
  height?: number;
  color?: string;
  glow?: string;
  /** Unique on the page: the glow's gradient is found by it. */
  id?: string;
  /** When its swaying starts, so that two lanterns do not move as one. */
  delay?: number;
}) {
  const sway = useLoop(2600, { delay, swing: true });
  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  return (
    <Animated.View style={[styles.lantern, { transform: [{ rotate }] }]} pointerEvents="none">
      <LanternSvg height={height} color={color} glow={glow} id={id} />
    </Animated.View>
  );
}

function LanternSvg({
  height,
  color,
  glow,
  id,
}: {
  height: number;
  color: string;
  glow: string;
  id: string;
}) {
  return (
    <Svg width={height / 2} height={height} viewBox="0 0 30 60" pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="15" cy="34" r="15" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={glow} stopOpacity={0.55} />
          <Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={15} cy={34} r={15} fill={`url(#${id})`} />
      <Line x1={15} y1={0} x2={15} y2={12} stroke={color} strokeWidth={0.9} />
      <Circle cx={15} cy={13.6} r={1.7} fill="none" stroke={color} strokeWidth={1} />
      <Path d="M8 21Q15 11.5 22 21Z" fill={color} />
      <Rect x={6.5} y={20.5} width={17} height={2.4} rx={1.2} fill={color} />
      <Path
        d="M8 23H22L24 29V37L22 43H8L6 37V29Z"
        fill={glow}
        fillOpacity={0.38}
        stroke={color}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <Path
        d="M11 42V31Q15 24.5 19 31V42"
        fill={glow}
        fillOpacity={0.7}
        stroke={color}
        strokeWidth={0.9}
      />
      <Path d="M8 43H22L18.5 47.5H11.5Z" fill={color} />
      <Line x1={15} y1={47.5} x2={15} y2={52} stroke={color} strokeWidth={1} />
      <Circle cx={15} cy={53.8} r={1.8} fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  rule: { height: 1.2 },
  divider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  diamond: { width: 5, height: 5, transform: [{ rotate: '45deg' }] },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sectionSide: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionText: { fontSize: 15, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  frame: { position: 'absolute' },
  frameOuter: { borderWidth: 1.2 },
  frameInner: { borderWidth: 0.6, opacity: 0.7 },
  corner: { position: 'absolute' },
  archBox: { alignItems: 'center', justifyContent: 'center' },
  // It swings from the top of its cord.
  lantern: { transformOrigin: 'top' },
});
