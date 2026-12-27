import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { hasPassed, parseHM } from '../format';
import type { PrayerKey } from '../types';
import { crescent, sparkle } from './DuaArt';

/**
 * The picture at the top of the home screen: a mosque under the sky of the hour. The sky follows
 * the day's own prayer times (dawn from Fajr, gold from Asr, red around Maghrib, night from
 * Isha). Drawn for this app from plain shapes, no living being in it, so it is safe on a live.
 */

export type SkyPhase = 'fajr' | 'day' | 'asr' | 'maghrib' | 'night';

const minutes = (hm: string, add: number) => {
  const p = parseHM(hm);
  if (!p) return hm;
  const m = Math.min(1439, Math.max(0, p.h * 60 + p.m + add));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

/** An ordinary day's times, until the user's own are known. */
const USUAL: Record<PrayerKey, string> = {
  Fajr: '05:00',
  Sunrise: '06:15',
  Dhuhr: '12:15',
  Asr: '16:00',
  Maghrib: '18:15',
  Isha: '19:30',
};

export function skyPhase(
  timings: Record<PrayerKey, string> | null,
  now: Date,
): SkyPhase {
  const t = timings ?? USUAL;
  if (!hasPassed(t.Fajr, now) || hasPassed(t.Isha, now)) return 'night';
  if (!hasPassed(minutes(t.Sunrise, 20), now)) return 'fajr';
  if (!hasPassed(t.Asr, now)) return 'day';
  // The sky turns red a little before the sun is down.
  return hasPassed(minutes(t.Maghrib, -25), now) ? 'maghrib' : 'asr';
}

type Look = {
  sky: [string, string, string];
  hills: string;
  town: string;
  mosque: string;
  shade: string;
  /** The lit arches of the mosque. */
  window: string;
  light: string;
  sun?: [number, number, number];
};

const LOOKS: Record<SkyPhase, Look> = {
  fajr: {
    sky: ['#14264A', '#4A5588', '#F0B08A'],
    hills: '#8C7796',
    town: '#4B5480',
    mosque: '#16294A',
    shade: '#0E1D38',
    window: '#FFD98A',
    light: '#FFD9B8',
    sun: [186, 322, 20],
  },
  day: {
    sky: ['#0A4A52', '#2A7F80', '#BFE0C4'],
    hills: '#8CC0A6',
    town: '#4C9384',
    mosque: '#0E4F45',
    shade: '#0A3E37',
    window: '#0A332D',
    light: '#F3FFE6',
    sun: [316, 132, 19],
  },
  asr: {
    sky: ['#17544C', '#7F9A5C', '#F7CE84'],
    hills: '#CDA864',
    town: '#86803F',
    mosque: '#1F4A33',
    shade: '#163828',
    window: '#122E21',
    light: '#FFF0B8',
    sun: [190, 262, 22],
  },
  maghrib: {
    sky: ['#2A1D4C', '#983F5E', '#F7A05C'],
    hills: '#B4566A',
    town: '#6B2F58',
    mosque: '#2B1A40',
    shade: '#1D1230',
    window: '#FFCB72',
    light: '#FFC58F',
    sun: [188, 316, 25],
  },
  night: {
    sky: ['#03150F', '#083A2D', '#227059'],
    hills: '#1B5F4B',
    town: '#0F4937',
    mosque: '#04231A',
    shade: '#021A13',
    window: '#FFD27A',
    light: '#CFEBD9',
  },
};

const STARS: [number, number, number][] = [
  [88, 84, 0.9],
  [152, 104, 1.2],
  [206, 72, 0.9],
  [246, 138, 1.1],
  [196, 176, 0.9],
  [372, 176, 1],
  [282, 92, 0.8],
  [120, 226, 0.8],
  [214, 232, 0.9],
];

const domePath = (cx: number, base: number, r: number) =>
  `M${cx - r} ${base}C${cx - r * 1.22} ${base - r * 0.72} ${cx - r * 0.42} ${
    base - r * 1.08
  } ${cx} ${base - r * 1.7}C${cx + r * 0.42} ${base - r * 1.08} ${
    cx + r * 1.22
  } ${base - r * 0.72} ${cx + r} ${base}Z`;

/** An onion dome with its crescent; `side` is where the light falls from (-1 left, 1 right). */
function dome(
  cx: number,
  base: number,
  r: number,
  fill: string,
  light: string,
  side: 1 | -1,
) {
  const top = base - r * 1.7;
  const s = side;
  return (
    <G>
      <Path d={domePath(cx, base, r)} fill={fill} />
      <Path
        d={`M${cx + s * r} ${base}C${cx + s * r * 1.22} ${base - r * 0.72} ${
          cx + s * r * 0.42
        } ${base - r * 1.08} ${cx} ${top}C${cx + s * r * 0.2} ${
          base - r * 0.96
        } ${cx + s * r * 0.86} ${base - r * 0.7} ${cx + s * r * 0.62} ${base}Z`}
        fill={light}
        opacity={0.2}
      />
      <Path
        d={`M${cx} ${top + 2}V${top - r * 0.3}`}
        stroke="#E8CF8E"
        strokeWidth={Math.max(1, r * 0.045)}
      />
      <Path
        d={crescent(cx, top - r * 0.42, Math.max(2.2, r * 0.13))}
        fill="#E8CF8E"
      />
    </G>
  );
}

/** A minaret standing at (x, base), `h` tall and `w` wide. */
function minaret(
  x: number,
  base: number,
  h: number,
  w: number,
  look: Look,
  fill: string,
  side: 1 | -1,
) {
  const top = base - h;
  const balcony = top + h * 0.3;
  return (
    <G>
      <Rect
        x={x - w / 2}
        y={balcony}
        width={w}
        height={base - balcony}
        fill={fill}
      />
      <Rect
        x={x - w * 0.36}
        y={top + h * 0.12}
        width={w * 0.72}
        height={h * 0.2}
        fill={fill}
      />
      <Path
        d={`M${x - w * 0.85} ${balcony}H${x + w * 0.85}L${x + w * 0.5} ${
          balcony + w * 0.7
        }H${x - w * 0.5}Z`}
        fill={fill}
      />
      <Rect
        x={x - w * 0.85}
        y={balcony - w * 0.3}
        width={w * 1.7}
        height={w * 0.3}
        fill={fill}
      />
      <Rect
        x={side > 0 ? x + w * 0.26 : x - w / 2}
        y={balcony + w * 0.7}
        width={w * 0.24}
        height={base - balcony}
        fill={look.light}
        opacity={0.18}
      />
      <Path
        d={`M${x - w * 0.16} ${top + h * 0.27}V${top + h * 0.19}Q${x} ${
          top + h * 0.15
        } ${x + w * 0.16} ${top + h * 0.19}V${top + h * 0.27}Z`}
        fill={look.window}
      />
      {dome(x, top + h * 0.12, w * 0.46, fill, look.light, side)}
    </G>
  );
}

const arch = (x: number, base: number, w: number, h: number) =>
  `M${x} ${base}V${base - h * 0.6}Q${x} ${base - h * 0.82} ${x + w / 2} ${
    base - h
  }Q${x + w} ${base - h * 0.82} ${x + w} ${base - h * 0.6}V${base}Z`;

function Picture({ phase }: { phase: SkyPhase }) {
  const look = LOOKS[phase];
  const night = phase === 'night';
  const side = night || phase === 'day' ? 1 : -1;
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 390 420"
      preserveAspectRatio="xMidYMax slice"
    >
      <Defs>
        <LinearGradient id="homeSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={look.sky[0]} />
          <Stop offset="0.5" stopColor={look.sky[1]} />
          <Stop offset="0.92" stopColor={look.sky[2]} />
        </LinearGradient>
        <RadialGradient id="homeGlow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={look.light} stopOpacity={0.6} />
          <Stop offset="1" stopColor={look.light} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={390} height={420} fill="url(#homeSky)" />

      {night || phase === 'fajr' ? (
        <G opacity={night ? 1 : 0.55}>
          {STARS.map(([x, y, r]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFF6DC" />
          ))}
          <Path d={sparkle(172, 142, 5)} fill="#FFF1C4" />
          <Path d={sparkle(262, 190, 4)} fill="#FFF1C4" />
        </G>
      ) : null}
      {night ? (
        <G>
          <Circle cx={318} cy={136} r={52} fill="url(#homeGlow)" />
          <Path d={crescent(318, 136, 20)} fill="#FBE9B7" />
        </G>
      ) : null}
      {look.sun ? (
        <G>
          <Circle
            cx={look.sun[0]}
            cy={look.sun[1]}
            r={look.sun[2] * 4}
            fill="url(#homeGlow)"
          />
          <Circle
            cx={look.sun[0]}
            cy={look.sun[1]}
            r={look.sun[2]}
            fill={look.light}
          />
        </G>
      ) : null}
      {night ? null : (
        <G fill={look.light} opacity={0.22}>
          <Ellipse cx={92} cy={244} rx={58} ry={5} />
          <Ellipse cx={128} cy={236} rx={36} ry={4} />
          <Ellipse cx={236} cy={206} rx={46} ry={4.5} />
          <Ellipse cx={360} cy={188} rx={40} ry={4} />
        </G>
      )}

      {/* Far away: hills, then the town. */}
      <Path
        d="M0 330Q50 300 104 318T214 306T316 316T390 300V420H0Z"
        fill={look.hills}
      />
      <G>
        <Path
          d="M0 352H22V338H46V350H84V356H112V342H134V354H168V346H190V356H240V420H0Z"
          fill={look.town}
        />
        {dome(65, 351, 17, look.town, look.light, side)}
        {dome(151, 355, 12, look.town, look.light, side)}
        {minaret(103, 380, 84, 8, look, look.town, side)}
        {minaret(18, 380, 70, 7, look, look.town, side)}
      </G>

      {/* Near: the mosque, running out of the picture on one side. */}
      {minaret(218, 420, 212, 15, look, look.mosque, side)}
      {minaret(382, 420, 244, 17, look, look.mosque, side)}
      {dome(252, 322, 19, look.mosque, look.light, side)}
      {dome(350, 322, 19, look.mosque, look.light, side)}
      <Rect x={268} y={300} width={66} height={30} fill={look.mosque} />
      {dome(301, 302, 40, look.mosque, look.light, side)}
      <Rect x={264} y={299} width={74} height={5} rx={2} fill={look.shade} />
      <Path d="M228 326H374V420H228Z" fill={look.mosque} />
      <Rect x={226} y={321} width={150} height={6} rx={2} fill={look.shade} />
      <G fill={look.window}>
        <Path d={arch(287, 420, 28, 74)} />
        <Path d={arch(244, 384, 13, 36)} opacity={0.85} />
        <Path d={arch(264, 384, 13, 36)} opacity={0.85} />
        <Path d={arch(325, 384, 13, 36)} opacity={0.85} />
        <Path d={arch(345, 384, 13, 36)} opacity={0.85} />
      </G>
      <Path d="M0 392Q120 378 230 388T390 384V420H0Z" fill={look.shade} />
    </Svg>
  );
}

/** Fills its parent. `flip` puts the mosque on the other side, for right-to-left languages. */
export const HomeSky = React.memo(function HomeSkyView({
  phase,
  flip,
}: {
  phase: SkyPhase;
  flip: boolean;
}) {
  return (
    <View
      style={[StyleSheet.absoluteFill, flip && styles.flip]}
      pointerEvents="none"
    >
      <Picture phase={phase} />
    </View>
  );
});

const styles = StyleSheet.create({
  flip: { transform: [{ scaleX: -1 }] },
});
