import React from 'react';
import type Svg from 'react-native-svg';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { ArtFrame, crescent, drop, GOLD, sparkle } from './DuaArt';

/**
 * A picture for each story of the Quran, drawn for this app from what the verses describe: the
 * ark on the flood, the sea parted, the cave, the well under eleven stars. Places and things
 * only: never a prophet, a person or an animal (the she-camel, the whale, the birds and the
 * elephant are left out on purpose), and nothing taken from anywhere else, so it is safe on a
 * live stream.
 */

const CREAM = '#F6EDD5';
const DARK = '#0B3D2E';
const LEAF = '#3C8F5C';
const LEAF2 = '#2E7D4F';
const WOOD = '#8A5A2B';
const WOOD2 = '#6B4220';
const WATER = '#4FA3D1';
const SEA = '#2E6A9E';
const SEA2 = '#4F8FC4';
const SUN = '#F29E38';
const SAND = '#E8C98A';
const SAND2 = '#D9AE68';
const STONE = '#A89886';
const STONE2 = '#857463';
const FIRE = '#F07C2A';
const FIRE2 = '#FFC54D';

/** A date palm standing at (x, y), `h` tall, its top `lean` to the side. */
function palm(x: number, y: number, h: number, lean = 0) {
  const tx = x + lean;
  const ty = y - h;
  const mid = x + lean * 0.4;
  return (
    <G>
      <Path
        d={`M${x - 1.6} ${y}Q${mid} ${y - h / 2} ${tx - 0.9} ${ty}L${tx + 0.9} ${ty}Q${mid + 2} ${
          y - h / 2
        } ${x + 1.6} ${y}Z`}
        fill={WOOD}
      />
      {[
        [-11, 3],
        [-8, -5],
        [0, -8],
        [8, -5],
        [11, 3],
      ].map(([dx, dy], i) => (
        <Path
          key={i}
          d={`M${tx} ${ty}Q${tx + dx * 0.5} ${ty + dy - 4} ${tx + dx} ${ty + dy}`}
          stroke={LEAF}
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </G>
  );
}

/** A flame (outer and inner) standing on (x, y). */
const flame = (x: number, y: number, s: number) => (
  <G>
    <Path d={drop(x, y - s * 0.4, s)} fill={FIRE} />
    <Path d={drop(x, y - s * 0.15, s * 0.55)} fill={FIRE2} />
  </G>
);

/** Small stones falling from the upper left, each with its streak. */
const stones = (list: [number, number][], color: string, streak: string) => (
  <G>
    {list.map(([x, y], i) => (
      <G key={i}>
        <Line x1={x - 5} y1={y - 7} x2={x} y2={y} stroke={streak} strokeWidth={1} opacity={0.7} />
        <Circle cx={x} cy={y} r={1.8} fill={color} />
      </G>
    ))}
  </G>
);

/** Sparkles of one colour. */
const sparkles = (list: [number, number, number][], color: string, opacity = 1) => (
  <G opacity={opacity}>
    {list.map(([x, y, s], i) => (
      <Path key={i} d={sparkle(x, y, s)} fill={color} />
    ))}
  </G>
);

/** A wavy band of water from height y down. */
const waves = (y: number, a: number, color: string) => (
  <Path d={`M0 ${y}Q8 ${y - a} 16 ${y}T32 ${y}T48 ${y}T64 ${y}V64H0Z`} fill={color} />
);

type Scene = { sky: [string, string]; draw: () => React.ReactNode };

const SCENES: Record<string, Scene> = {
  // The garden: a great tree with its fruit, and a river below.
  adam: {
    sky: ['#EAF5E1', '#BFE0B0'],
    draw: () => (
      <G>
        {sparkles([[12, 10, 2.4], [53, 8, 2]], GOLD)}
        <Path d="M0 48Q18 40 34 46T64 44V64H0Z" fill="#7CB87A" />
        <Path d="M0 56Q16 50 32 55T64 52V64H0Z" fill="#5FA36B" />
        <Path d="M0 60Q20 55 34 59T64 57V61Q46 63 32 62.5T0 64Z" fill={WATER} opacity={0.9} />
        <Rect x={30.5} y={30} width={3} height={20} rx={1} fill={WOOD} />
        <Circle cx={32} cy={22} r={11} fill={LEAF2} />
        <Circle cx={22.5} cy={28} r={7.5} fill={LEAF} />
        <Circle cx={41.5} cy={28} r={7.5} fill={LEAF} />
        <Circle cx={32} cy={14} r={6} fill={LEAF} />
        {[
          [27, 20],
          [37, 24],
          [23, 30],
          [41, 30],
          [33, 16],
        ].map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={1.6} fill={GOLD} />
        ))}
        <Circle cx={10} cy={52} r={1.8} fill="#F4B6C2" />
        <Circle cx={53} cy={50} r={1.8} fill="#FFFFFF" />
      </G>
    ),
  },
  // Dusk over the land: an offering taken by fire from the sky, and a fresh grave.
  habil: {
    sky: ['#F6CFA5', '#9A6B78'],
    draw: () => (
      <G>
        <Circle cx={50} cy={38} r={6} fill="#F7B36A" opacity={0.9} />
        <Path d="M0 46Q20 38 40 44T64 42V64H0Z" fill="#6A4E56" />
        <Path d="M0 54Q24 48 44 53T64 51V64H0Z" fill="#4E3940" />
        <Ellipse cx={46} cy={55} rx={8} ry={3.2} fill="#7A5E50" />
        <Path d="M17 -14H25L23.5 41H18.5Z" fill="#FFF3D6" opacity={0.35} />
        <Rect x={14} y={42} width={14} height={7} rx={1} fill={STONE} />
        <Rect x={12.5} y={40.5} width={17} height={2.4} rx={1} fill={STONE2} />
        {flame(21, 40, 3)}
      </G>
    ),
  },
  // The ark on the flood, under rain.
  nuh: {
    sky: ['#6F88A3', '#33496A'],
    draw: () => (
      <G>
        <Ellipse cx={18} cy={6} rx={15} ry={6} fill="#4A5D78" />
        <Ellipse cx={44} cy={4} rx={17} ry={7} fill="#3E516B" />
        {[10, 20, 30, 40, 50, 58].map(x => (
          <Line
            key={x}
            x1={x}
            y1={13}
            x2={x - 3}
            y2={23}
            stroke="#BFD3E8"
            strokeWidth={1.2}
            opacity={0.8}
          />
        ))}
        <Path d="M12 42H52L45 52H19Z" fill={WOOD} />
        <Path d="M14 45H50" stroke={WOOD2} strokeWidth={1} />
        <Rect x={23} y={34} width={18} height={8} fill="#A87644" />
        <Path d="M21 34L32 27L43 34Z" fill={WOOD2} />
        <Rect x={26} y={36.5} width={3} height={3} fill={CREAM} />
        <Rect x={35} y={36.5} width={3} height={3} fill={CREAM} />
        {waves(50, 5, SEA2)}
        {waves(57, 4, SEA)}
        <Path d="M4 50Q8 47 12 50M36 50Q40 47 44 50" stroke="#E3F0FA" strokeWidth={1.2} fill="none" />
      </G>
    ),
  },
  // Iram of the lofty pillars, half under the sand, and the roaring wind.
  hud: {
    sky: ['#F3D9A4', '#DBA55A'],
    draw: () => (
      <G>
        {[
          [14, 22],
          [25, 24],
          [44, 30],
        ].map(([x, y]) => (
          <G key={x}>
            <Rect x={x} y={y} width={5} height={40} fill="#C79A5E" />
            <Rect x={x - 1} y={y - 2} width={7} height={3} fill="#B3864C" />
          </G>
        ))}
        <Path d="M0 46Q16 36 34 44T64 40V64H0Z" fill={SAND} />
        <Path d="M0 54Q20 46 40 52T64 50V64H0Z" fill={SAND2} />
        <Path
          d="M2 12Q16 4 30 10T58 8"
          stroke="#FFF6E0"
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M10 22Q24 16 38 21T62 18"
          stroke="#FFF6E0"
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
          opacity={0.85}
        />
        <Path
          d="M54 32a4 4 0 1 1-4-4"
          stroke="#FFF6E0"
          strokeWidth={1.4}
          fill="none"
          strokeLinecap="round"
        />
      </G>
    ),
  },
  // Homes carved into the mountains, and the blast from the sky.
  saleh: {
    sky: ['#F7E4C6', '#E8B98A'],
    draw: () => (
      <G>
        <Path
          d="M52-8L46 4H51L45 16"
          stroke="#FFF7D6"
          strokeWidth={1.8}
          fill="none"
          strokeLinejoin="round"
        />
        <Path d="M0 64V30Q6 18 16 20T30 14T46 18T58 16L64 22V64Z" fill="#C98A5C" />
        <Path d="M40 64V30Q48 24 64 28V64Z" fill="#B47548" opacity={0.6} />
        <Rect x={10} y={32} width={14} height={22} fill="#AE6E45" />
        <Path d="M9 32H25L23 29H11Z" fill="#9A5D38" />
        <Path d="M14 54V44Q17 41 20 44V54Z" fill="#5E331C" />
        <Rect x={36} y={36} width={12} height={18} fill="#A0643E" />
        <Path d="M35 36H49L47 33.5H37Z" fill="#8E5534" />
        <Path d="M39.5 54V46Q42 43.5 44.5 46V54Z" fill="#5E331C" />
        <Rect x={0} y={56} width={64} height={8} fill="#B07045" />
      </G>
    ),
  },
  // The fire made cool and safe, with green leaves and flowers around it.
  ibrahim: {
    sky: ['#FFF4DC', '#F7DDAA'],
    draw: () => (
      <G>
        {sparkles([[14, 16, 2.2], [50, 12, 2]], GOLD)}
        <Path d="M0 50Q20 44 34 48T64 46V64H0Z" fill="#7DBB7E" />
        <Circle cx={32} cy={40} r={16} fill="#FFE4A8" opacity={0.5} />
        {flame(24, 48, 5)}
        {flame(40, 48, 5)}
        {flame(32, 48, 8)}
        <Ellipse cx={15} cy={48} rx={5} ry={2.2} fill={LEAF} transform="rotate(-30 15 48)" />
        <Ellipse cx={49} cy={48} rx={5} ry={2.2} fill={LEAF} transform="rotate(30 49 48)" />
        <Ellipse cx={10} cy={42} rx={4} ry={1.8} fill={LEAF2} transform="rotate(-50 10 42)" />
        <Ellipse cx={54} cy={42} rx={4} ry={1.8} fill={LEAF2} transform="rotate(50 54 42)" />
        {[
          [10, 55, '#FFFFFF'],
          [22, 57, '#F4B6C2'],
          [43, 57, '#FFFFFF'],
          [54, 55, '#F4B6C2'],
        ].map(([x, y, c]) => (
          <G key={`${x}`}>
            <Circle cx={x as number} cy={y as number} r={2} fill={c as string} />
            <Circle cx={x as number} cy={y as number} r={0.8} fill={GOLD} />
          </G>
        ))}
      </G>
    ),
  },
  // The hills of Mina at sunrise.
  qurbani: {
    sky: ['#FDE5B9', '#F1B473'],
    draw: () => (
      <G>
        <Path d={crescent(14, 4, 4)} fill={CREAM} />
        {[-60, -30, 0, 30, 60].map(a => {
          const r = (a * Math.PI) / 180;
          return (
            <Line
              key={a}
              x1={32 + 13 * Math.sin(r)}
              y1={40 - 13 * Math.cos(r)}
              x2={32 + 19 * Math.sin(r)}
              y2={40 - 19 * Math.cos(r)}
              stroke={SUN}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          );
        })}
        <Circle cx={32} cy={40} r={10} fill={SUN} />
        <Path d="M0 44L14 32L26 42L38 30L52 40L64 34V64H0Z" fill="#B98152" />
        <Path d="M0 52Q18 46 34 51T64 48V64H0Z" fill="#8E5B37" />
      </G>
    ),
  },
  // A town turned upside down, and stones of baked clay raining on it.
  lut: {
    sky: ['#E7AE86', '#8F4E3C'],
    draw: () => (
      <G>
        {stones(
          [
            [14, 6],
            [27, 0],
            [40, 8],
            [53, 2],
            [33, 18],
            [57, 18],
          ],
          '#4A2A20',
          '#FFD9B8',
        )}
        <G transform="rotate(-18 18 46)">
          <Rect x={11} y={30} width={12} height={16} fill="#B98A6A" />
          <Rect x={14} y={35} width={3} height={4} fill="#5E3426" />
        </G>
        <G transform="rotate(160 44 40)">
          <Rect x={38} y={32} width={12} height={14} fill="#A8785A" />
          <Path d="M36 32L44 26L52 32Z" fill="#8A5A3E" />
        </G>
        <Path d="M0 50L20 46L30 52L44 45L64 50V64H0Z" fill="#5E3426" />
        <Path d="M28 64L31 57L27 53L30 48" stroke="#2E1812" strokeWidth={1.4} fill="none" />
      </G>
    ),
  },
  // The well, under the eleven stars, the sun and the moon of the dream.
  yusuf: {
    sky: ['#21406B', '#0E1E36'],
    draw: () => (
      <G>
        {sparkles(
          [
            [10, 16, 1.4],
            [14, 8, 1.4],
            [20, 2, 1.4],
            [27, -2, 1.4],
            [32, 8, 1.6],
            [37, -2, 1.4],
            [44, 2, 1.4],
            [50, 8, 1.4],
            [54, 16, 1.4],
            [24, 12, 1.2],
            [40, 12, 1.2],
          ],
          '#FFF3C4',
        )}
        <Path d={crescent(15, 28, 5)} fill={CREAM} />
        <Circle cx={50} cy={31} r={8} fill={SUN} opacity={0.25} />
        <Circle cx={50} cy={31} r={5} fill={SUN} />
        <Path d="M0 54Q22 50 40 53T64 52V64H0Z" fill="#3A4660" />
        <Rect x={23} y={30} width={2} height={13} fill={WOOD} />
        <Rect x={39} y={30} width={2} height={13} fill={WOOD} />
        <Rect x={21} y={29} width={22} height={2.2} rx={1} fill={WOOD2} />
        <Line x1={32} y1={31} x2={32} y2={37} stroke={CREAM} strokeWidth={0.8} />
        <Path d="M29.5 37H34.5L33.6 40.5H30.4Z" fill={WOOD} />
        <Rect x={22} y={44} width={20} height={14} fill="#9A8B7A" />
        <Path
          d="M22 48.5H42M22 53H42M27 44V48.5M37 44V48.5M32 48.5V53M27 53V58M37 53V58"
          stroke="#6E6052"
          strokeWidth={0.7}
        />
        <Rect x={20} y={42} width={24} height={3} rx={1.5} fill="#B5A693" />
      </G>
    ),
  },
  // Honest scales, before the thicket of Aikah.
  shuaib: {
    sky: ['#E9F3F7', '#C5DCE8'],
    draw: () => (
      <G>
        <Circle cx={8} cy={42} r={9} fill="#7FB28A" opacity={0.85} />
        <Circle cx={19} cy={38} r={8} fill="#6BA67A" opacity={0.85} />
        <Circle cx={50} cy={40} r={9} fill="#6BA67A" opacity={0.85} />
        <Circle cx={60} cy={44} r={7} fill="#7FB28A" opacity={0.85} />
        <Path d="M0 54Q24 50 44 53T64 52V64H0Z" fill="#BFD8B4" />
        <Path d="M24 57H40L37 53H27Z" fill={GOLD} />
        <Rect x={31} y={18} width={2} height={36} fill={GOLD} />
        <Circle cx={32} cy={17} r={2.2} fill={GOLD} />
        <Rect x={14} y={21} width={36} height={2} rx={1} fill={GOLD} />
        <Path
          d="M16 22L11 34M16 22L21 34M48 22L43 34M48 22L53 34"
          stroke="#B88F3A"
          strokeWidth={0.8}
        />
        <Path d="M9.5 34H22.5Q16 40.5 9.5 34Z" fill="#B88F3A" />
        <Path d="M41.5 34H54.5Q48 40.5 41.5 34Z" fill="#B88F3A" />
      </G>
    ),
  },
  // The chest floating on the river among the reeds.
  'musa-birth': {
    sky: ['#FDF0D6', '#F5CD93'],
    draw: () => (
      <G>
        <Path d="M0 36Q20 32 40 35T64 33V40H0Z" fill="#C9A86A" />
        {palm(52, 36, 15, 2)}
        <Rect x={0} y={38} width={64} height={26} fill={WATER} />
        <Path d="M0 44Q16 41 32 44T64 44V48Q48 46 32 48T0 48Z" fill="#7CC0E4" opacity={0.6} />
        <Ellipse
          cx={31}
          cy={52}
          rx={15}
          ry={3}
          fill="none"
          stroke="#D8EEF8"
          strokeWidth={0.8}
        />
        <G transform="rotate(-6 30 47)">
          <Rect x={22} y={42} width={16} height={9} rx={1.5} fill={WOOD} />
          <Rect x={21} y={40} width={18} height={3} rx={1} fill={WOOD2} />
          <Rect x={29} y={40} width={2} height={11} fill={GOLD} />
        </G>
        {[
          [4, 46],
          [8, 43],
          [12, 48],
          [54, 47],
          [58, 44],
          [62, 49],
        ].map(([x, y]) => (
          <G key={x}>
            <Line x1={x} y1={64} x2={x} y2={y} stroke="#4F8A4F" strokeWidth={1.4} />
            <Ellipse cx={x} cy={y} rx={1.2} ry={3} fill={WOOD} />
          </G>
        ))}
      </G>
    ),
  },
  // The sea split into two walls, with a dry road between.
  'musa-firaun': {
    sky: ['#DDF0FA', '#A3CFE8'],
    draw: () => (
      <G>
        {sparkles([[32, 8, 4]], '#FFFFFF')}
        <Path d="M0 64V14Q8 10 14 16Q18 20 22 18L26 64Z" fill="#2E7FB8" />
        <Path d="M0 64V26Q8 22 16 28L20 64Z" fill="#4F9ACF" opacity={0.6} />
        <Path d="M64 64V14Q56 10 50 16Q46 20 42 18L38 64Z" fill="#2E7FB8" />
        <Path d="M64 64V26Q56 22 48 28L44 64Z" fill="#4F9ACF" opacity={0.6} />
        <Path d="M26 64L30.5 22H33.5L38 64Z" fill={SAND} />
        <Path
          d="M2 15Q8 11 13 16M62 15Q56 11 51 16"
          stroke="#E6F4FC"
          strokeWidth={1.2}
          fill="none"
        />
      </G>
    ),
  },
  // Where the two seas meet, by the rock: the boat with a hole in it.
  khizr: {
    sky: ['#EAF5F8', '#BCDCE6'],
    draw: () => (
      <G>
        <Rect x={0} y={40} width={32} height={24} fill="#3D8FC0" />
        <Rect x={32} y={40} width={32} height={24} fill="#256A8E" />
        <Line
          x1={32}
          y1={40}
          x2={32}
          y2={64}
          stroke="#E8F4F8"
          strokeWidth={0.8}
          strokeDasharray="2 2"
        />
        <Path d="M38 44Q40 32 48 30Q58 28 62 36L64 44Z" fill="#8C7B6A" />
        <Path d="M48 30Q58 28 62 36L64 44H54Q54 36 48 30Z" fill="#76675A" />
        <Rect x={16.5} y={24} width={1.5} height={20} fill={WOOD2} />
        <Path d="M18 25L28 40H18Z" fill={CREAM} />
        <Path d="M4 43H30L26 50H8Z" fill={WOOD} />
        <Circle cx={17} cy={46.5} r={1.4} fill="#2A1A0E" />
        <Path
          d="M0 54Q6 52 12 54T24 54T36 54T48 54T64 54"
          stroke="#D8EEF8"
          strokeWidth={0.8}
          fill="none"
        />
      </G>
    ),
  },
  // Mountains that praised Allah with Dawud, and the coat of mail he was taught to make.
  talut: {
    sky: ['#EEF1F5', '#C6D0DC'],
    draw: () => (
      <G>
        <Path d="M0 50L16 26L28 40L40 22L56 42L64 34V64H0Z" fill="#8E9AA8" />
        <Path d="M40 22L44.5 28.5H35.5Z" fill="#F4F6F8" />
        <Path d="M16 26L19.5 31H12.5Z" fill="#F4F6F8" />
        <Path d="M0 54Q24 50 44 53T64 52V64H0Z" fill="#6E7C8A" />
        <Circle cx={32} cy={44} r={12} fill="#9AA6B2" stroke={GOLD} strokeWidth={2} />
        {[-8, -4, 0, 4, 8].flatMap(dx =>
          [-8, -4, 0, 4, 8]
            .filter(dy => dx * dx + dy * dy < 90 && (dx || dy))
            .map(dy => (
              <Circle
                key={`${dx},${dy}`}
                cx={32 + dx}
                cy={44 + dy}
                r={1.7}
                fill="none"
                stroke="#6C7884"
                strokeWidth={0.7}
              />
            )),
        )}
        <Circle cx={32} cy={44} r={2.6} fill={GOLD} />
      </G>
    ),
  },
  // A palace with a floor of glass that looks like water.
  sulaiman: {
    sky: ['#F5E9FA', '#D9C4EC'],
    draw: () => (
      <G>
        <Rect x={10} y={22} width={5} height={26} fill="#E9D7B4" />
        <Path d="M9.5 22L12.5 15L15.5 22Z" fill={GOLD} />
        <Rect x={49} y={22} width={5} height={26} fill="#E9D7B4" />
        <Path d="M48.5 22L51.5 15L54.5 22Z" fill={GOLD} />
        <Rect x={14} y={28} width={36} height={20} fill="#F3E6CC" />
        <Path d="M24 28Q24 14 32 12Q40 14 40 28Z" fill={GOLD} />
        <Line x1={32} y1={12} x2={32} y2={7} stroke={GOLD} strokeWidth={1} />
        <Circle cx={32} cy={6.5} r={1.2} fill={GOLD} />
        <Path d="M19 48V40Q22 36 25 40V48Z" fill="#B48ACF" />
        <Path d="M29 48V38Q32 34 35 38V48Z" fill="#9C6FBF" />
        <Path d="M39 48V40Q42 36 45 40V48Z" fill="#B48ACF" />
        <Rect x={0} y={48} width={64} height={16} fill="#BFE3F2" />
        <Rect x={14} y={48} width={36} height={7} fill="#F3E6CC" opacity={0.3} />
        <Path
          d="M6 62L16 50M20 62L28 52M44 62L52 52M54 62L60 55"
          stroke="#FFFFFF"
          strokeWidth={1.4}
          opacity={0.85}
        />
      </G>
    ),
  },
  // The cool spring that gushed out for Ayyub to wash in and drink.
  ayyub: {
    sky: ['#E9F6EF', '#BFE3CF'],
    draw: () => (
      <G>
        <Path d="M0 46Q16 40 30 44T64 42V64H0Z" fill="#9FBF8E" />
        <Ellipse cx={32} cy={56} rx={20} ry={5.5} fill={WATER} />
        <Ellipse cx={28} cy={55} rx={8} ry={1.6} fill="#BFE3F5" opacity={0.8} />
        <Path d="M20 51Q24 43 32 44Q40 43 44 51Z" fill="#A9A08F" />
        <Path d="M32 45V27" stroke={WATER} strokeWidth={2.4} strokeLinecap="round" />
        <Path
          d="M32 44Q26 30 18 40M32 44Q38 30 46 40"
          stroke={WATER}
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
        <Path d={drop(32, 24, 1.6)} fill={WATER} />
        <Path d={drop(17, 43, 1.2)} fill={WATER} />
        <Path d={drop(47, 43, 1.2)} fill={WATER} />
        <Ellipse cx={10} cy={50} rx={5} ry={2} fill={LEAF} transform="rotate(-25 10 50)" />
        <Ellipse cx={54} cy={50} rx={5} ry={2} fill={LEAF} transform="rotate(25 54 50)" />
        {sparkles([[14, 16, 2], [50, 14, 2.2]], '#FFFFFF')}
      </G>
    ),
  },
  // The night sea, and the gourd vine on the shore.
  yunus: {
    sky: ['#22345A', '#0D1830'],
    draw: () => (
      <G>
        {sparkles(
          [
            [12, 6, 1.4],
            [24, 14, 1.2],
            [36, 4, 1.3],
            [58, 20, 1.2],
          ],
          '#FFF3C4',
        )}
        <Path d={crescent(48, 8, 5)} fill={CREAM} />
        {waves(40, 4, '#1E4E7A')}
        {waves(48, 4, '#2C6A9A')}
        <Path d="M42 44H52" stroke={CREAM} strokeWidth={0.8} opacity={0.5} />
        <Path d="M28 64Q40 50 64 48V64Z" fill="#C9B07A" />
        <Path d="M40 58Q46 50 54 51T62 45" stroke="#5E9E4A" strokeWidth={1.6} fill="none" />
        <Ellipse cx={45} cy={52} rx={4} ry={2.6} fill="#6FB05A" transform="rotate(-25 45 52)" />
        <Ellipse cx={55} cy={48} rx={4} ry={2.6} fill="#6FB05A" transform="rotate(15 55 48)" />
        <Ellipse cx={61} cy={44} rx={3} ry={2} fill="#6FB05A" />
        <Ellipse cx={51} cy={56} rx={3.4} ry={2.4} fill="#A7CF6A" />
      </G>
    ),
  },
  // The mihrab, its lamp, and the fruit Maryam was given there.
  zakariya: {
    sky: ['#F8ECD4', '#E6CD9C'],
    draw: () => (
      <G>
        <Path d="M12 64V28Q12 11 32 4Q52 11 52 28V64Z" fill={GOLD} />
        <Path d="M16 64V29Q16 15 32 9Q48 15 48 29V64Z" fill={DARK} />
        <Circle cx={32} cy={27} r={8} fill="#FFE29A" opacity={0.3} />
        <Line x1={32} y1={9} x2={32} y2={22} stroke={GOLD} strokeWidth={0.8} />
        <Path d="M28 22H36L34.5 30H29.5Z" fill={GOLD} />
        <Path d={drop(32, 27, 1.3)} fill={FIRE2} />
        <Path d="M23 50H41Q32 59 23 50Z" fill={WOOD} />
        <Circle cx={28} cy={48} r={2.6} fill="#7D4C9E" />
        <Circle cx={32.5} cy={46.5} r={3} fill="#E9A23B" />
        <Circle cx={37} cy={48.5} r={2.6} fill="#7FB04A" />
        <Rect x={29} y={55} width={6} height={9} fill={WOOD2} />
      </G>
    ),
  },
  // The palm with its fresh dates, and the stream below it.
  maryam: {
    sky: ['#FDF1DA', '#F5D39E'],
    draw: () => (
      <G>
        <Circle cx={12} cy={12} r={5} fill={SUN} opacity={0.8} />
        <Path d="M0 50Q22 44 40 49T64 47V64H0Z" fill={SAND} />
        <Path d="M0 58Q16 53 30 57T64 54V60Q46 61 30 61.5T0 64Z" fill={WATER} />
        <Path d="M28 53Q30 36 36 20L38.6 20.6Q33 36 31.6 53Z" fill={WOOD} />
        <Path d="M30 46H32.4M31 38H33.6M33 30H35.6" stroke={WOOD2} strokeWidth={0.8} />
        {[
          [-13, 3],
          [-10, -6],
          [-1, -10],
          [9, -7],
          [13, 3],
        ].map(([dx, dy], i) => (
          <Path
            key={i}
            d={`M37 20Q${37 + dx * 0.5} ${20 + dy - 5} ${37 + dx} ${20 + dy}`}
            stroke={LEAF}
            strokeWidth={2.8}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {[
          [34, 24],
          [36.5, 25],
          [39, 24],
          [41, 25.5],
          [35.5, 27],
          [38.5, 27],
        ].map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={1.2} fill="#7A3E1D" />
        ))}
      </G>
    ),
  },
  // A bright yellow field, never ploughed nor watered (2:69–71).
  cow: {
    sky: ['#FFF5D6', '#F8DC96'],
    draw: () => (
      <G>
        <Circle cx={48} cy={14} r={7} fill="#F6C33B" />
        <Path d="M0 38Q24 34 40 37T64 36V64H0Z" fill="#E9BE4E" />
        <Path
          d="M0 46Q32 42 64 45M0 52Q32 48 64 51M0 58Q32 55 64 57"
          stroke="#C99A2E"
          strokeWidth={1}
          fill="none"
        />
        <Path
          d="M8 64Q20 50 40 40"
          stroke={WATER}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        <Path d="M38 51L54 44" stroke={WOOD} strokeWidth={2} strokeLinecap="round" />
        <Path d="M36 51L41.5 53L39.5 47.5Z" fill="#7C8790" />
        <Path d="M52 44.5L55 40" stroke={WOOD2} strokeWidth={1.6} strokeLinecap="round" />
      </G>
    ),
  },
  // Treasure chests and their heavy keys, sinking into the opened earth.
  qarun: {
    sky: ['#F4E2C6', '#D8B286'],
    draw: () => (
      <G>
        <Circle cx={14} cy={28} r={3.5} fill="none" stroke={GOLD} strokeWidth={1.6} />
        <Path d="M17.5 28H28M24.5 28V31M27 28V30.5" stroke={GOLD} strokeWidth={1.6} />
        <Rect x={0} y={44} width={64} height={20} fill="#B8875A" />
        <Path d="M18 44L26 50L22 56L34 64H44L36 56L42 50L36 44Z" fill="#3A2415" />
        <G transform="rotate(14 32 47)">
          <Rect x={24} y={42} width={16} height={10} rx={1.5} fill={WOOD} />
          <Path d="M24 42Q32 36 40 42Z" fill={WOOD2} />
          <Rect x={30.5} y={41} width={3} height={4} fill={GOLD} />
        </G>
        {[
          [20, 40],
          [46, 37],
          [38, 54],
          [29, 59],
          [49, 47],
        ].map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={1.8} fill={GOLD} stroke="#9A7A30" strokeWidth={0.5} />
        ))}
      </G>
    ),
  },
  // The town by the sea, and its nets.
  sabt: {
    sky: ['#E4F2F9', '#B6D8EA'],
    draw: () => (
      <G>
        <Circle cx={48} cy={12} r={5} fill="#FFFFFF" opacity={0.8} />
        {waves(40, 3, SEA2)}
        {waves(50, 3, SEA)}
        <Path d="M0 64V42Q14 38 26 44L30 64Z" fill={SAND} />
        <Rect x={3} y={30} width={10} height={12} fill="#F1E4CC" />
        <Rect x={2.5} y={29} width={11} height={1.6} fill="#C9A86A" />
        <Rect x={14} y={34} width={9} height={9} fill="#E9D7B4" />
        <Rect x={13.5} y={33} width={10} height={1.6} fill="#C9A86A" />
        <Rect x={6.5} y={35} width={3} height={7} fill="#8A6A40" />
        <Line x1={36} y1={34} x2={36} y2={58} stroke={WOOD} strokeWidth={1.4} />
        <Line x1={54} y1={32} x2={54} y2={58} stroke={WOOD} strokeWidth={1.4} />
        <Path
          d="M36 36Q45 42 54 34M36 36L54 52M54 34L36 50M36 43L47 54M54 41L43 54M40 37L54 47M50 36L36 46"
          stroke={CREAM}
          strokeWidth={0.6}
          fill="none"
        />
      </G>
    ),
  },
  // The cave in the mountain, the sun turning away from it.
  kahf: {
    sky: ['#FBE9CB', '#F2C78C'],
    draw: () => (
      <G>
        <Circle cx={52} cy={8} r={6} fill={SUN} />
        <Path
          d="M46 12L32 26M50 16L42 30M44 8L26 18"
          stroke="#FFE7B5"
          strokeWidth={1.2}
          opacity={0.8}
        />
        <Path d="M0 64V34Q10 22 22 24Q34 14 46 26Q56 30 64 40V64Z" fill="#A07B58" />
        <Path d="M40 64V36Q52 34 64 42V64Z" fill="#8A6747" opacity={0.6} />
        <Path d="M16 57Q16 38 28 36Q40 38 40 57Z" fill="#2E2118" />
        {sparkles([[28, 46, 1.8], [23, 52, 1], [33, 51, 1.1]], CREAM, 0.85)}
        <Rect x={0} y={57} width={64} height={7} fill="#8F6B4A" />
      </G>
    ),
  },
  // Two gardens of vines ringed with palms, a river between them.
  gardens: {
    sky: ['#EBF7E6', '#C6E6BE'],
    draw: () => (
      <G>
        <Path d="M0 40Q32 36 64 40V64H0Z" fill="#8CC47E" />
        {palm(5, 46, 20, 2)}
        {palm(59, 46, 20, -2)}
        <Path
          d="M30 64Q36 52 31 45T34 37"
          stroke={WATER}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
        {[
          [15, 46, 7],
          [22, 53, 6],
          [45, 46, 7],
          [42, 55, 6],
        ].map(([x, y, r]) => (
          <G key={`${x}`}>
            <Circle cx={x} cy={y} r={r} fill={LEAF} />
            {[
              [-2, 1],
              [1, 2],
              [0, -1],
              [3, -1],
            ].map(([dx, dy], i) => (
              <Circle key={i} cx={x + dx} cy={y + dy} r={1.3} fill="#7D4C9E" />
            ))}
          </G>
        ))}
      </G>
    ),
  },
  // The wall of iron between the two mountains, molten copper poured on it.
  zulqarnain: {
    sky: ['#F2E4D4', '#D6B693'],
    draw: () => (
      <G>
        <Circle cx={32} cy={8} r={5} fill={SUN} opacity={0.85} />
        <Path d="M0 64V30L10 16L20 30L25 64Z" fill="#8B6A4E" />
        <Path d="M64 64V28L54 14L44 30L39 64Z" fill="#7E5F45" />
        <Rect x={21} y={28} width={22} height={36} fill="#6F7782" />
        <Path
          d="M21 34H43M21 40H43M21 46H43M21 52H43M21 58H43M28 28V34M36 28V34M24 34V40M32 34V40M40 34V40M28 40V46M36 40V46M24 46V52M32 46V52M40 46V52M28 52V58M36 52V58"
          stroke="#4D545C"
          strokeWidth={0.7}
        />
        <Path d="M21 28Q32 24 43 28V31H21Z" fill="#D9792B" />
        <Path d={drop(26, 34, 1.1)} fill="#D9792B" transform="rotate(180 26 33)" />
        <Path d={drop(35, 35, 1.3)} fill="#D9792B" transform="rotate(180 35 34)" />
      </G>
    ),
  },
  // Words of wisdom: an open scroll by the light of a lamp.
  luqman: {
    sky: ['#F8EFDD', '#E9D3A9'],
    draw: () => (
      <G>
        <Circle cx={16} cy={26} r={9} fill="#FFE29A" opacity={0.35} />
        <Path d="M10 32Q16 36 24 30L20 28H12Z" fill={GOLD} />
        <Path d="M23 30L27 28" stroke={GOLD} strokeWidth={1.4} strokeLinecap="round" />
        <Path d={drop(27.5, 25.5, 1.4)} fill={FIRE2} />
        {sparkles([[48, 12, 2.2], [56, 24, 1.6]], GOLD)}
        <Rect x={0} y={50} width={64} height={14} fill="#A57446" />
        <Rect x={0} y={50} width={64} height={2.4} fill={WOOD} />
        <Path d="M12 50Q14 40 24 42H42Q52 40 52 50Z" fill={CREAM} />
        <Rect x={9} y={43} width={4} height={9} rx={2} fill="#D9C49A" />
        <Rect x={51} y={43} width={4} height={9} rx={2} fill="#D9C49A" />
        <Path d="M18 45H31M18 48H29M35 45H47M35 48H45" stroke="#9C8461" strokeWidth={0.8} />
      </G>
    ),
  },
  // The great dam of Saba breaking between its two gardens.
  saba: {
    sky: ['#EAF4EF', '#C2DED2'],
    draw: () => (
      <G>
        <Path d="M0 42Q32 38 64 42V64H0Z" fill="#8CC47E" />
        <Circle cx={8} cy={38} r={7} fill={LEAF} />
        <Circle cx={15} cy={43} r={5.5} fill={LEAF2} />
        <Circle cx={50} cy={40} r={6} fill={LEAF2} />
        <Circle cx={58} cy={37} r={7} fill={LEAF} />
        <Rect x={20} y={26} width={24} height={24} fill="#B8A48A" />
        <Path d="M20 32H44M20 38H44M20 44H44" stroke="#8E7B64" strokeWidth={0.7} />
        <Path d="M28 26H36L34 50H30Z" fill={WATER} />
        <Path d="M30 50Q25 58 16 64H48Q39 58 34 50Z" fill={WATER} />
        <Path d="M27 60Q32 57 37 60" stroke="#E3F3FA" strokeWidth={1} fill="none" />
      </G>
    ),
  },
  // The trench of fire, at night.
  ukhdood: {
    sky: ['#3B2432', '#1A101C'],
    draw: () => (
      <G>
        {sparkles([[10, 8, 1.2], [52, 4, 1.3], [40, 14, 1]], '#FFF3C4', 0.8)}
        <Path
          d="M24 34Q28 28 24 22T28 10"
          stroke="#6A5A62"
          strokeWidth={2}
          fill="none"
          opacity={0.6}
        />
        <Rect x={0} y={42} width={64} height={22} fill="#3E2A22" />
        <Ellipse cx={32} cy={50} rx={31} ry={10} fill={FIRE} opacity={0.25} />
        <Path d="M4 50H60L56 60H8Z" fill="#1E120C" />
        {flame(12, 53, 3.2)}
        {flame(22, 53, 4)}
        {flame(32, 53, 4.6)}
        {flame(42, 53, 4)}
        {flame(52, 53, 3.2)}
      </G>
    ),
  },
  // The Kaaba, and stones of baked clay falling on the army.
  feel: {
    sky: ['#F8E0C2', '#E3AE79'],
    draw: () => (
      <G>
        {stones(
          [
            [12, 8],
            [24, 2],
            [37, 10],
            [49, 4],
            [57, 16],
            [18, 20],
            [45, 22],
          ],
          '#5A3A2A',
          '#FFF0DC',
        )}
        <Path d="M0 46L12 36L24 44L36 34L50 42L64 36V64H0Z" fill="#B57D52" />
        <Rect x={0} y={53} width={64} height={11} fill="#D9B98A" />
        <Rect x={21} y={34} width={20} height={21} fill="#1C1C1C" />
        <Path d="M41 34L47 37V57L41 55Z" fill="#0E0E0E" />
        <Rect x={21} y={38} width={20} height={2.4} fill={GOLD} />
        <Path d="M41 38L47 41V43.4L41 40.4Z" fill="#A8863C" />
        <Rect x={33} y={45} width={4} height={8} fill={GOLD} />
      </G>
    ),
  },
  // The Night Journey: Al-Aqsa under the stars, a road of light rising from it.
  meraj: {
    sky: ['#1C2C55', '#0B1430'],
    draw: () => (
      <G>
        {sparkles(
          [
            [8, 4, 1.3],
            [16, 14, 1.1],
            [50, 2, 1.4],
            [56, 14, 1.2],
            [12, 26, 1],
            [54, 28, 1],
            [42, 8, 1],
          ],
          '#FFF3C4',
        )}
        <Path d="M27-14H37L41 26H23Z" fill="#FFF6D8" opacity={0.22} />
        <Rect x={0} y={52} width={64} height={12} fill="#2A3350" />
        <Rect x={12} y={50} width={40} height={3} fill="#C9B98F" />
        <Rect x={18} y={36} width={28} height={15} fill="#2F6DB3" />
        <Rect x={18} y={36} width={28} height={3} fill="#E8D7A8" />
        <Path
          d="M21 50V44Q22.5 42 24 44V50M30.5 50V44Q32 42 33.5 44V50M40 50V44Q41.5 42 43 44V50"
          fill="#E8D7A8"
        />
        <Rect x={24} y={30} width={16} height={6} fill="#2F6DB3" />
        <Path d="M23 30Q23 17 32 15Q41 17 41 30Z" fill={GOLD} />
        <Path d={crescent(32, 12, 1.6)} fill={GOLD} />
      </G>
    ),
  },
  // The cave of Thawr at night, a web across its mouth.
  hijrat: {
    sky: ['#25385E', '#101C36'],
    draw: () => (
      <G>
        {sparkles(
          [
            [30, 4, 1.3],
            [44, 10, 1.1],
            [54, 4, 1.4],
            [22, 16, 1],
          ],
          '#FFF3C4',
        )}
        <Path d={crescent(13, 9, 4.5)} fill={CREAM} />
        <Path d="M0 64V36Q14 24 26 30Q38 20 50 30Q58 34 64 44V64Z" fill="#4E4A5E" />
        <Path d="M21 59Q21 41 32 39Q43 41 43 59Z" fill="#14121C" />
        <Path
          d="M32 49L23 46M32 49L26 41.5M32 49L38 41.5M32 49L41 46M32 49L42 56M32 49L22 56M32 49V40"
          stroke="#D8D8E0"
          strokeWidth={0.5}
        />
        <Path
          d="M28.5 47.5L30 44.5L34 44.5L35.5 47.5L35 51L29 51Z M25.5 46.5L28 42.5L36 42.5L38.5 46.5L38.5 53L25.5 53Z"
          stroke="#D8D8E0"
          strokeWidth={0.5}
          fill="none"
        />
        <Path
          d="M44 64Q50 59 64 57"
          stroke="#8C86A0"
          strokeWidth={1.4}
          strokeDasharray="2 2"
          fill="none"
        />
      </G>
    ),
  },
  // The trench before Madinah, and the wind that drove the armies away.
  ahzab: {
    sky: ['#CDD9E5', '#90A5BB'],
    draw: () => (
      <G>
        <Path
          d="M4 8Q18 2 30 8T58 6"
          stroke="#F2F6FA"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M12 18Q26 12 38 18T62 16"
          stroke="#F2F6FA"
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
          opacity={0.85}
        />
        {palm(54, 44, 18, -2)}
        <Rect x={8} y={32} width={11} height={12} fill="#E6D6B8" />
        <Rect x={20} y={28} width={9} height={16} fill="#EFE2C8" />
        <Rect x={30} y={34} width={12} height={10} fill="#E0CEAA" />
        <Rect x={12} y={36} width={3} height={4} fill="#9C8461" />
        <Rect x={23} y={33} width={3} height={4} fill="#9C8461" />
        <Rect x={0} y={44} width={64} height={20} fill="#C2A27A" />
        <Path d="M0 51L5 50L10 51.5L16 50L22 51.5L28 50L34 51.5L40 50L46 51.5L52 50L58 51.5L64 50V57H0Z" fill="#5A4430" />
      </G>
    ),
  },
};

/** Every picture here, for choosing one. */
export const QISSA_SCENES = Object.keys(SCENES);

/** Whether a story has a picture of its own. */
export const hasQissaArt = (id: string) => id in SCENES;

/** The picture of a story (see ArtFrame for the shapes); nothing for a story without one. */
export function QissaArt({
  id,
  size = 64,
  radius = 16,
  arch = false,
  cover = false,
  svgRef,
}: {
  id: string;
  size?: number;
  radius?: number;
  arch?: boolean;
  cover?: boolean | 'foot';
  svgRef?: React.Ref<Svg>;
}) {
  const scene = SCENES[id];
  if (!scene) return null;
  return (
    <ArtFrame
      id={`qissaSky-${id}`}
      sky={scene.sky}
      size={size}
      radius={radius}
      arch={arch}
      cover={cover}
      svgRef={svgRef}
    >
      {scene.draw()}
    </ArtFrame>
  );
}
