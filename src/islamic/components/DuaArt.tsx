import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import type { DuaCatId } from '../duas';

/**
 * A small picture for each kind of dua, drawn for this app: things and places only (a sunrise,
 * a mosque, a lantern, prayer beads), never a person or an animal, and nothing taken from
 * anywhere else, so it is safe on a live stream.
 */

export const GOLD = '#C9A24B';
const GREEN = '#155C44';
const DARK = '#0B3D2E';
const CREAM = '#F6EDD5';
const WOOD = '#8A5A2B';
const WATER = '#4FA3D1';
const SUN = '#F29E38';

/** A crescent opening to the right, centred on (cx, cy). */
export const crescent = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}A${r} ${r} 0 0 0 ${cx} ${cy + r}A${r * 1.3} ${r * 1.3} 0 0 1 ${cx} ${cy - r}Z`;

/** A four-pointed sparkle. */
export const sparkle = (x: number, y: number, s: number) => {
  const k = s * 0.28;
  return `M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`;
};

/** A water drop, its point up. */
export const drop = (x: number, y: number, s: number) =>
  `M${x} ${y - 1.6 * s}C${x + 0.3 * s} ${y - 0.9 * s} ${x + s} ${y - 0.3 * s} ${x + s} ${y + 0.3 * s}A${s} ${s} 0 0 1 ${x - s} ${y + 0.3 * s}C${x - s} ${y - 0.3 * s} ${x - 0.3 * s} ${y - 0.9 * s} ${x} ${y - 1.6 * s}Z`;

const SKY: Record<DuaCatId, [string, string]> = {
  morning: ['#FCE7B8', '#F5C784'],
  sleep: ['#22426A', '#0E2238'],
  salah: ['#E6F2EA', '#CDE4D6'],
  afterSalah: ['#F8EFD8', '#EBD9AE'],
  mosque: ['#DDF0F2', '#A9D6DD'],
  wudu: ['#E5F3FB', '#C2E2F3'],
  quran: ['#F5EDDA', '#E6D4AA'],
  dhikr: ['#155C44', '#0B3D2E'],
  forgive: ['#EEF6F8', '#D2E7EE'],
  distress: ['#1C3F52', '#0E2430'],
  jami: ['#F8EFD8', '#EAD6A6'],
  food: ['#FCEEDC', '#F3D3AA'],
  home: ['#E2F2E8', '#C2E2CF'],
  travel: ['#D7EEF7', '#F7E6C4'],
  weather: ['#E2EEF7', '#BED6EA'],
  sick: ['#FFF4DA', '#F7DFA2'],
  family: ['#E8F3E3', '#CBE4C2'],
  knowledge: ['#EEF0FA', '#D5DAF1'],
  daily: ['#F3EEF8', '#DFD3EC'],
  death: ['#F4DCC8', '#C7A6A6'],
};

function scene(cat: DuaCatId) {
  switch (cat) {
    case 'morning':
      return (
        <G>
          {[-60, -30, 0, 30, 60].map(a => (
            <Line
              key={a}
              x1={32 + 15 * Math.sin((a * Math.PI) / 180)}
              y1={42 - 15 * Math.cos((a * Math.PI) / 180)}
              x2={32 + 21 * Math.sin((a * Math.PI) / 180)}
              y2={42 - 21 * Math.cos((a * Math.PI) / 180)}
              stroke={SUN}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          ))}
          <Circle cx={32} cy={42} r={11} fill={SUN} />
          <Path d="M0 44Q16 36 32 44T64 42V64H0Z" fill={GREEN} />
          <Path d="M0 51Q20 45 40 51T64 49V64H0Z" fill={DARK} />
          <G rotation={-25} origin="52, 13">
            <Path d={crescent(52, 13, 6)} fill="#FFF8E6" />
          </G>
        </G>
      );
    case 'sleep':
      return (
        <G>
          <G rotation={-20} origin="28, 30">
            <Path d={crescent(28, 30, 15)} fill={CREAM} />
          </G>
          <Path d={sparkle(47, 15, 4.5)} fill={GOLD} />
          <Path d={sparkle(51, 35, 3)} fill={CREAM} />
          <Path d={sparkle(13, 12, 2.6)} fill={CREAM} />
          <Circle cx={40} cy={8} r={1} fill={CREAM} />
          <Circle cx={56} cy={24} r={1} fill={CREAM} />
          <Path d="M6 58Q10 50 18 53Q22 47 30 52Q38 50 40 58Z" fill="#FFFFFF" opacity={0.16} />
        </G>
      );
    case 'salah':
      return (
        <G>
          <Rect x={17} y={7} width={30} height={50} rx={3} fill="#9E2B2B" />
          <Rect x={20} y={10} width={24} height={44} rx={2} fill="none" stroke={GOLD} strokeWidth={1.4} />
          <Path d="M24 31V21Q32 12 40 21V31Z" fill={GOLD} />
          <Path d="M27 31V22.5Q32 17 37 22.5V31Z" fill="#7C1F1F" />
          <Path d="M32 36L36 41L32 46L28 41Z" fill={GOLD} />
          <Circle cx={32} cy={41} r={1.4} fill="#7C1F1F" />
          {[20, 24, 28, 32, 36, 40, 44].map(x => (
            <Line key={x} x1={x} y1={57} x2={x} y2={61} stroke={GOLD} strokeWidth={1.2} strokeLinecap="round" />
          ))}
        </G>
      );
    case 'afterSalah':
      return (
        <G>
          {Array.from({ length: 21 }, (_, i) => {
            const a = ((i + 1) / 22) * Math.PI * 2;
            return (
              <Circle key={i} cx={32 + 15 * Math.sin(a)} cy={27 + 15 * Math.cos(a)} r={2.5} fill={GREEN} />
            );
          })}
          <Circle cx={32} cy={43.5} r={3.4} fill={GOLD} />
          <Path d="M30 46.5L27 58M32 47V60M34 46.5L37 58" stroke={GOLD} strokeWidth={2} strokeLinecap="round" />
          <Path d={sparkle(32, 27, 4)} fill={GOLD} opacity={0.7} />
        </G>
      );
    case 'mosque':
      return (
        <G>
          <Rect x={6} y={25} width={6} height={33} fill={DARK} />
          <Path d="M5 25L9 16L13 25Z" fill={GOLD} />
          <Rect x={52} y={25} width={6} height={33} fill={DARK} />
          <Path d="M51 25L55 16L59 25Z" fill={GOLD} />
          <Path d="M17 41Q17 23 32 19Q47 23 47 41Z" fill={GREEN} />
          <Line x1={32} y1={19} x2={32} y2={14.5} stroke={GOLD} strokeWidth={1.4} />
          <Path d={crescent(32.5, 11.5, 3)} fill={GOLD} />
          <Rect x={14} y={41} width={36} height={17} fill={DARK} />
          <Path d="M28 58V49Q32 44 36 49V58Z" fill={GOLD} />
          <Path d="M18 52V47Q20 44.5 22 47V52ZM42 52V47Q44 44.5 46 47V52Z" fill={CREAM} opacity={0.8} />
          <Rect x={0} y={58} width={64} height={6} fill="#7FB8A4" />
        </G>
      );
    case 'wudu':
      return (
        <G>
          <Ellipse cx={30} cy={55} rx={14} ry={2.6} fill="#000000" opacity={0.08} />
          <Path d="M41 31Q50 29 53 21" stroke="#A8832F" strokeWidth={3.2} strokeLinecap="round" fill="none" />
          <Path d="M19 36Q19 25 30 25Q41 25 41 36Q41 50 30 53Q19 50 19 36Z" fill={GOLD} />
          <Path d="M23 34Q24 29 29 28" stroke="#FFF3CF" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
          <Rect x={26} y={18} width={8} height={8} rx={1.5} fill="#A8832F" />
          <Ellipse cx={30} cy={17.5} rx={6} ry={2} fill="#A8832F" />
          <Path d={drop(54, 30, 2.4)} fill={WATER} />
          <Path d={drop(52, 40, 2)} fill={WATER} opacity={0.85} />
          <Path d={drop(55, 49, 1.7)} fill={WATER} opacity={0.7} />
        </G>
      );
    case 'quran':
      return (
        <G>
          <Path d="M18 57L46 31M46 57L18 31" stroke={WOOD} strokeWidth={4} strokeLinecap="round" />
          <Path d="M32 31Q23 24 10 26V42Q23 40 32 47Q41 40 54 42V26Q41 24 32 31Z" fill={GREEN} />
          <Path d="M32 30Q24 23.5 12 25V40Q24 38.5 32 44Z" fill="#FFFDF5" />
          <Path d="M32 30Q40 23.5 52 25V40Q40 38.5 32 44Z" fill="#FFFDF5" />
          <Path
            d="M16 29.5Q22 28.5 28 31M16 33.5Q22 32.5 28 35M16 37.5Q22 36.5 28 39M36 31Q42 28.5 48 29.5M36 35Q42 32.5 48 33.5M36 39Q42 36.5 48 37.5"
            stroke={GOLD}
            strokeWidth={1.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path d={sparkle(32, 12, 4)} fill={GOLD} />
        </G>
      );
    case 'dhikr':
      return (
        <G>
          <Circle cx={32} cy={32} r={24} fill={GOLD} opacity={0.12} />
          <Rect x={18} y={18} width={28} height={28} fill={GOLD} />
          <Rect x={18} y={18} width={28} height={28} fill={GOLD} rotation={45} origin="32, 32" />
          <Circle cx={32} cy={32} r={10.5} fill={DARK} />
          <Rect x={27} y={27} width={10} height={10} fill={CREAM} />
          <Rect x={27} y={27} width={10} height={10} fill={CREAM} rotation={45} origin="32, 32" />
          <Path d={sparkle(53, 11, 3)} fill={CREAM} />
          <Path d={sparkle(10, 52, 2.4)} fill={CREAM} />
        </G>
      );
    case 'forgive':
      return (
        <G>
          <Circle cx={32} cy={36} r={25} fill="#FFFFFF" opacity={0.55} />
          <Circle cx={32} cy={36} r={18} fill="#FFFFFF" opacity={0.6} />
          <Path d="M32 54C14 42 11 30 19 24.5C24.5 21 30 23 32 28C34 23 39.5 21 45 24.5C53 30 50 42 32 54Z" fill="#E07A7F" />
          <Path d="M21 30Q22 26.5 26 26" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.7} />
          <Path d={sparkle(14, 14, 3.4)} fill={GOLD} />
          <Path d={sparkle(51, 12, 2.6)} fill={GOLD} />
          <Path d={sparkle(53, 50, 2.2)} fill={GOLD} />
          <Path d={drop(11, 47, 1.8)} fill={WATER} opacity={0.7} />
        </G>
      );
    case 'distress':
      return (
        <G>
          <Circle cx={32} cy={31} r={22} fill="#F3C15A" opacity={0.16} />
          <Circle cx={32} cy={31} r={14} fill="#F3C15A" opacity={0.2} />
          <Circle cx={32} cy={7.5} r={2.6} stroke={GOLD} strokeWidth={1.6} fill="none" />
          <Path d="M24 18L32 10.5L40 18Z" fill={GOLD} />
          <Path d="M24 18H40L44 31L40 45H24L20 31Z" fill="#F6CD6B" />
          <Path d="M24 18L28 31L24 45M40 18L36 31L40 45M32 18V45M20 31H44" stroke="#A07A2A" strokeWidth={1.2} fill="none" />
          <Path d={drop(32, 33, 2.6)} fill="#FFFFFF" opacity={0.9} />
          <Path d="M26 45H38L36 51H28Z" fill={GOLD} />
          <Path d={sparkle(52, 52, 2.4)} fill={CREAM} />
          <Path d={sparkle(11, 14, 2)} fill={CREAM} />
        </G>
      );
    case 'jami':
      return (
        <G>
          <Path d="M13 60V30Q13 12 32 7Q51 12 51 30V60Z" fill={GREEN} />
          <Path d="M18 60V31Q18 16 32 12Q46 16 46 31V60Z" fill="#BFE3F2" />
          <Path d="M18 48Q32 42 46 48V60H18Z" fill="#9FCFB9" />
          <Rect x={26} y={22} width={12} height={12} fill={GOLD} />
          <Rect x={26} y={22} width={12} height={12} fill={GOLD} rotation={45} origin="32, 28" />
          <Circle cx={32} cy={28} r={3} fill="#BFE3F2" />
          <Path d="M13 60H51" stroke={DARK} strokeWidth={3} />
        </G>
      );
    case 'food':
      return (
        <G>
          <Ellipse cx={30} cy={45} rx={23} ry={8.5} fill="#FFFFFF" />
          <Ellipse cx={30} cy={44} rx={18} ry={5.6} fill="#F4E7D0" />
          {[
            [21, 42, -20],
            [29, 40, 10],
            [37, 42, -10],
            [25, 46, 15],
            [34, 46, -25],
          ].map(([x, y, r]) => (
            <G key={`${x}-${y}`} rotation={r} origin={`${x}, ${y}`}>
              <Ellipse cx={x} cy={y} rx={5} ry={2.7} fill="#7A3E1D" />
              <Ellipse cx={x - 1.5} cy={y - 0.9} rx={1.8} ry={0.7} fill="#B8714A" />
            </G>
          ))}
          <Path d="M46 20H58L56 36Q52 38 48 36Z" fill="#FFFFFF" />
          <Path d="M46.6 25H57.4L56 36Q52 38 48 36Z" fill="#F4EFE6" />
          <Path d={sparkle(14, 16, 3)} fill={GOLD} />
        </G>
      );
    case 'home':
      return (
        <G>
          <Rect x={16} y={30} width={32} height={25} fill={CREAM} />
          <Path d="M11 32L32 13L53 32Z" fill="#C8754A" />
          <Path d="M28 55V44Q32 39 36 44V55Z" fill={GREEN} />
          <Path d="M20 43V38Q22.5 35 25 38V43ZM39 43V38Q41.5 35 44 38V43Z" fill="#7FB8D4" />
          <Path d="M29 55Q27 60 21 64H43Q37 60 35 55Z" fill="#E9D7AE" />
          <Circle cx={34.5} cy={50} r={0.9} fill={GOLD} />
        </G>
      );
    case 'travel':
      return (
        <G>
          <Circle cx={50} cy={14} r={6} fill={SUN} />
          <Path d="M0 46L18 25L29 38L42 21L64 46V64H0Z" fill={GREEN} />
          <Path d="M18 25L14 30L18 29L21 31ZM42 21L37 27L42 25.5L46 27Z" fill="#FFFFFF" opacity={0.9} />
          <Path d="M0 52L20 44L36 50L64 42V64H0Z" fill={DARK} />
          <Path d="M24 64C29 57 35 54 32 48H34C39 53 37 58 42 64Z" fill="#E9D7AE" />
        </G>
      );
    case 'weather':
      return (
        <G>
          <G rotation={-20} origin="13, 12">
            <Path d={crescent(13, 12, 5)} fill={GOLD} />
          </G>
          <Path d="M15 39A9 9 0 0 1 21 22.5A12 12 0 0 1 44 22A9.5 9.5 0 0 1 49 39Z" fill="#FFFFFF" />
          <Path d={drop(22, 49, 2.4)} fill={WATER} />
          <Path d={drop(32, 54, 2.4)} fill={WATER} />
          <Path d={drop(42, 49, 2.4)} fill={WATER} />
        </G>
      );
    case 'sick':
      return (
        <G>
          <Path d="M10 52Q9 40 18 34Q20 44 10 52Z" fill="#5FA36A" />
          <Path d="M10 52Q13 43 17 37" stroke="#3E7B4A" strokeWidth={1} fill="none" />
          <Rect x={20} y={25} width={28} height={30} rx={8} fill="#E5A83B" />
          <Path d="M24 31Q25 28 29 28" stroke="#FFE3A6" strokeWidth={2} strokeLinecap="round" fill="none" />
          <Rect x={18} y={19} width={32} height={8} rx={3} fill={WOOD} />
          <Path d="M20 27Q34 31 48 27V30Q34 34 20 30Z" fill="#D18F25" />
          <Line x1={50} y1={7} x2={38} y2={21} stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
          <Path d={drop(44, 40, 2.4)} fill="#FFD47A" />
        </G>
      );
    case 'family':
      return (
        <G>
          <Path d="M29 58Q30.5 46 28.5 37H35.5Q33.5 46 35 58Z" fill={WOOD} />
          <Path d="M29 58Q24 59 19 61M35 58Q40 59 45 61M32 58V62" stroke={WOOD} strokeWidth={2} strokeLinecap="round" />
          <Circle cx={21} cy={30} r={10} fill="#3F8F5A" />
          <Circle cx={43} cy={30} r={10} fill="#3F8F5A" />
          <Circle cx={32} cy={22} r={14} fill="#5FA36A" />
          <Path d="M32 30C26 26 25.5 22.5 28 21C30 20 31.5 21 32 22.5C32.5 21 34 20 36 21C38.5 22.5 38 26 32 30Z" fill={GOLD} />
        </G>
      );
    case 'knowledge':
      return (
        <G>
          <Path d="M8 42Q20 36 32 42Q44 36 56 42V55Q44 49 32 55Q20 49 8 55Z" fill="#FFFFFF" />
          <Path d="M32 42V55" stroke={GREEN} strokeWidth={1.4} />
          <Path d="M13 46Q20 43 27 46M13 50Q20 47 27 50M37 46Q44 43 51 46M37 50Q44 47 51 50" stroke="#9AA3C7" strokeWidth={1.2} strokeLinecap="round" fill="none" />
          <Path d="M40 22H52L50 34H42Z" fill="#16324F" />
          <Rect x={41} y={19} width={10} height={4} rx={1} fill="#2A4A6E" />
          <Line x1={30} y1={8} x2={44} y2={30} stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
          <Path d={sparkle(16, 18, 4)} fill={GOLD} />
        </G>
      );
    case 'daily':
      return (
        <G>
          <Path
            d="M25 22Q22 17 25 12M32 22Q29 17 32 12M39 22Q36 17 39 12"
            stroke="#9C8FB0"
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
          <Ellipse cx={32} cy={53} rx={20} ry={4.5} fill="#FFFFFF" />
          <Path d="M46 34Q54 34 52 41Q50 46 43 45" stroke="#FFFFFF" strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <Path d="M17 28H47Q47 50 32 50Q17 50 17 28Z" fill="#FFFFFF" />
          <Ellipse cx={32} cy={28} rx={15} ry={3} fill="#B5651D" />
          <Path d="M20 34Q32 37 44 34" stroke={GREEN} strokeWidth={1.6} fill="none" />
        </G>
      );
    case 'death':
      return (
        <G>
          <Circle cx={30} cy={46} r={11} fill={SUN} opacity={0.75} />
          <Path d="M0 46H64V64H0Z" fill="#6B5B6E" />
          <Path d="M0 50Q32 46 64 52V64H0Z" fill="#574A5A" />
          <Path d="M47 50Q40 35 47 13Q54 35 47 50Z" fill="#2F4A3A" />
          <Line x1={47} y1={49} x2={47} y2={54} stroke="#3D2F2A" strokeWidth={2} />
          <Path d="M16 20Q20 17 22 21Q18 24 16 20Z" fill="#C8754A" opacity={0.8} />
        </G>
      );
  }
}

/**
 * A mihrab over the picture, in its 64 × 78 box (14 more above the scene): the picture is cut
 * to the gold rim, whose outer half is the edge.
 */
const ARCH_LINE = 'M2.2 61.8V20.4C2.2 7.6 17-.4 32-10.8C47-.4 61.8 7.6 61.8 20.4V61.8Z';
const ARCH_INNER = 'M5.4 58.6V21C5.4 9.6 18.6 2.6 32-6.6C45.4 2.6 58.6 9.6 58.6 21V58.6Z';

/**
 * A scene drawn in a 64 × 64 box, on a sky from `sky[0]` to `sky[1]`: in a rounded square, or
 * (`arch`) in a window shaped like a mihrab with a gold rim, as tall as it is wide plus a fifth.
 * `id` must be unique on the page.
 */
export function ArtFrame({
  id,
  sky,
  size = 64,
  radius = 16,
  arch = false,
  cover = false,
  svgRef,
  children,
}: {
  id: string;
  sky: [string, string];
  size?: number;
  radius?: number;
  arch?: boolean;
  /**
   * Fills its parent, cut to its shape, with no frame of its own (the home screen's cards).
   * 'foot': a card lower than the picture shows its lower part.
   */
  cover?: boolean | 'foot';
  /** The drawing itself, to make an image of it (ArtImages; not with `arch`). */
  svgRef?: React.Ref<Svg>;
  children: React.ReactNode;
}) {
  const [top, bottom] = sky;
  const gid = `${id}${arch ? '-arch' : cover ? '-cover' : ''}`;
  const rx = (radius * 64) / size;
  const gradient = (
    <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor={top} />
      <Stop offset="1" stopColor={bottom} />
    </LinearGradient>
  );
  if (cover) {
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox={cover === 'foot' ? '0 0 64 64' : '0 0 64 80'}
        preserveAspectRatio={
          cover === 'foot' ? 'xMidYMax slice' : 'xMidYMin slice'
        }
        style={StyleSheet.absoluteFill}
      >
        <Defs>{gradient}</Defs>
        <Rect x={0} y={0} width={64} height={64} fill={`url(#${gid})`} />
        {children}
        {/* Below the picture, for a tall card: more of a night's ground, under the words. */}
        <Rect x={0} y={63.5} width={64} height={17} fill="#3B3A35" />
      </Svg>
    );
  }
  if (arch) {
    return (
      <Svg width={size} height={(size * 78) / 64} viewBox="0 -14 64 78">
        <Defs>
          {gradient}
          <ClipPath id={`${gid}-clip`}>
            <Path d={ARCH_LINE} />
          </ClipPath>
        </Defs>
        <Path d={ARCH_LINE} fill={`url(#${gid})`} />
        <G clipPath={`url(#${gid}-clip)`}>{children}</G>
        <Path d={ARCH_LINE} fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinejoin="round" />
        <Path
          d={ARCH_INNER}
          fill="none"
          stroke={CREAM}
          strokeWidth={0.8}
          strokeLinejoin="round"
          opacity={0.75}
        />
      </Svg>
    );
  }
  return (
    <Svg ref={svgRef} width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        {gradient}
        <ClipPath id={`${gid}-clip`}>
          <Rect x={0} y={0} width={64} height={64} rx={rx} />
        </ClipPath>
      </Defs>
      <Rect x={0} y={0} width={64} height={64} rx={rx} fill={`url(#${gid})`} />
      <G clipPath={`url(#${gid}-clip)`}>{children}</G>
    </Svg>
  );
}

/** The picture of a kind of dua (see ArtFrame for the shapes). */
export function DuaArt({
  cat,
  size = 64,
  radius = 16,
  arch = false,
}: {
  cat: DuaCatId;
  size?: number;
  radius?: number;
  arch?: boolean;
}) {
  return (
    <ArtFrame id={`duaSky-${cat}`} sky={SKY[cat]} size={size} radius={radius} arch={arch}>
      {scene(cat)}
    </ArtFrame>
  );
}
