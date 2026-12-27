import React from 'react';
import type Svg from 'react-native-svg';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { ArtFrame, crescent, drop, GOLD, sparkle } from './DuaArt';
import { hasQissaArt, QISSA_SCENES, QissaArt } from './QissaArt';

/**
 * A picture for each story of the library (library/), drawn for this app in the same way as the
 * Quran's stories (QissaArt, whose pictures it also uses): places and things only, never a
 * prophet, a companion, any person or an animal, and nothing taken from anywhere else, so it is
 * safe on a live stream.
 */

const CREAM = '#F6EDD5';
const NIGHT_STAR = '#FFF6DC';
const LEAF = '#3C8F5C';
const LEAF2 = '#2E7D4F';
const WOOD = '#8A5A2B';
const WOOD2 = '#6B4220';
const SAND = '#E8C98A';
const SAND2 = '#D9AE68';
const STONE = '#A89886';
const STONE2 = '#857463';
const MUD = '#C9A27A';
const MUD2 = '#B08660';
const WATER = '#4FA3D1';
const SEA = '#2E6A9E';
const FIRE = '#F07C2A';
const FIRE2 = '#FFC54D';
const DATE = '#9A4A1F';
const DATE2 = '#B8622B';

/** A date palm standing at (x, y), `h` tall. */
function palm(x: number, y: number, h: number, lean = 0) {
  const tx = x + lean;
  const ty = y - h;
  return (
    <G>
      <Path
        d={`M${x - 1.4} ${y}Q${x + lean * 0.4} ${y - h / 2} ${tx - 0.8} ${ty}L${
          tx + 0.8
        } ${ty}Q${x + lean * 0.4 + 2} ${y - h / 2} ${x + 1.4} ${y}Z`}
        fill={WOOD}
      />
      {[
        [-10, 3],
        [-7, -4],
        [0, -7],
        [7, -4],
        [10, 3],
      ].map(([dx, dy], i) => (
        <Path
          key={i}
          d={`M${tx} ${ty}Q${tx + dx * 0.5} ${ty + dy - 4} ${tx + dx} ${
            ty + dy
          }`}
          stroke={LEAF}
          strokeWidth={2.2}
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </G>
  );
}

/** The Kaaba, its front face `w` wide from (x, y) at the top left. */
function kaaba(x: number, y: number, w: number, h: number) {
  const side = w * 0.32;
  return (
    <G>
      <Path
        d={`M${x + w} ${y}L${x + w + side} ${y - side * 0.45}V${
          y + h - side * 0.45
        }L${x + w} ${y + h}Z`}
        fill="#2A2A2A"
      />
      <Path
        d={`M${x} ${y}L${x + side} ${y - side * 0.45}H${x + w + side}L${
          x + w
        } ${y}Z`}
        fill="#3A3A3A"
      />
      <Rect x={x} y={y} width={w} height={h} fill="#1B1B1B" />
      <Rect x={x} y={y + h * 0.22} width={w} height={h * 0.1} fill={GOLD} />
      <Path
        d={`M${x + w} ${y + h * 0.22}L${x + w + side} ${
          y + h * 0.22 - side * 0.45
        }V${y + h * 0.32 - side * 0.45}L${x + w} ${y + h * 0.32}Z`}
        fill="#A8853A"
      />
      <Rect
        x={x + w * 0.62}
        y={y + h * 0.48}
        width={w * 0.16}
        height={h * 0.34}
        rx={0.6}
        fill={GOLD}
      />
    </G>
  );
}

/** Stars of one size. */
const stars = (list: [number, number][], r = 0.7, color = NIGHT_STAR) => (
  <G>
    {list.map(([x, y], i) => (
      <Circle key={i} cx={x} cy={y} r={r} fill={color} />
    ))}
  </G>
);

/** Sparkles of one colour. */
const sparkles = (
  list: [number, number, number][],
  color = GOLD,
  opacity = 1,
) => (
  <G opacity={opacity}>
    {list.map(([x, y, s], i) => (
      <Path key={i} d={sparkle(x, y, s)} fill={color} />
    ))}
  </G>
);

/** A soft light: rings of one colour, fading out. */
const glow = (cx: number, cy: number, r: number, color: string) => (
  <G>
    <Circle cx={cx} cy={cy} r={r} fill={color} opacity={0.18} />
    <Circle cx={cx} cy={cy} r={r * 0.66} fill={color} opacity={0.28} />
    <Circle cx={cx} cy={cy} r={r * 0.36} fill={color} opacity={0.5} />
  </G>
);

/** A crescent moon. */
const moon = (cx: number, cy: number, r: number, color = NIGHT_STAR) => (
  <Path d={crescent(cx, cy, r)} fill={color} />
);

/** A flame standing on (x, y). */
const flame = (x: number, y: number, s: number) => (
  <G>
    <Path d={drop(x, y - s * 0.4, s)} fill={FIRE} />
    <Path d={drop(x, y - s * 0.15, s * 0.55)} fill={FIRE2} />
  </G>
);

/** A flat-roofed house of mud brick, `w` × `h`, with its door. */
const house = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill = MUD,
  lit = false,
) => (
  <G>
    <Rect x={x} y={y} width={w} height={h} fill={fill} />
    <Rect x={x - 0.6} y={y - 1.2} width={w + 1.2} height={1.6} fill={MUD2} />
    <Rect
      x={x + w * 0.38}
      y={y + h * 0.45}
      width={w * 0.24}
      height={h * 0.55}
      rx={0.8}
      fill={lit ? FIRE2 : WOOD2}
    />
  </G>
);

/** A cloud. */
const cloud = (
  x: number,
  y: number,
  s: number,
  color = '#FFFFFF',
  opacity = 0.9,
) => (
  <G opacity={opacity}>
    <Ellipse cx={x} cy={y} rx={7 * s} ry={3.2 * s} fill={color} />
    <Circle cx={x - 2.5 * s} cy={y - 2 * s} r={3 * s} fill={color} />
    <Circle cx={x + 2 * s} cy={y - 2.6 * s} r={3.6 * s} fill={color} />
  </G>
);

/** An open book, its spine at (x, y), `w` wide. */
const openBook = (x: number, y: number, w: number) => {
  const h = w * 0.42;
  return (
    <G>
      <Path
        d={`M${x} ${y + 1}Q${x - w * 0.25} ${y - 1.6} ${x - w / 2} ${y}V${
          y + h
        }Q${x - w * 0.25} ${y + h - 1.6} ${x} ${y + h + 1}Z`}
        fill={CREAM}
      />
      <Path
        d={`M${x} ${y + 1}Q${x + w * 0.25} ${y - 1.6} ${x + w / 2} ${y}V${
          y + h
        }Q${x + w * 0.25} ${y + h - 1.6} ${x} ${y + h + 1}Z`}
        fill="#FFFDF5"
      />
      {[0.3, 0.5, 0.7].map(k => (
        <G key={k}>
          <Line
            x1={x - w * 0.4}
            y1={y + h * k}
            x2={x - w * 0.08}
            y2={y + h * k + 0.6}
            stroke="#8C7A55"
            strokeWidth={0.6}
          />
          <Line
            x1={x + w * 0.08}
            y1={y + h * k + 0.6}
            x2={x + w * 0.4}
            y2={y + h * k}
            stroke="#8C7A55"
            strokeWidth={0.6}
          />
        </G>
      ))}
      <Line
        x1={x}
        y1={y + 1}
        x2={x}
        y2={y + h + 1}
        stroke="#C9B58A"
        strokeWidth={0.8}
      />
    </G>
  );
};

/** The first mosque of Madinah: mud walls, palm-trunk pillars, a roof of palm leaves. */
const mosque = (x: number, y: number, w: number, night = false) => (
  <G>
    <Rect x={x} y={y} width={w} height={14} fill={night ? '#7A6650' : MUD} />
    <Rect
      x={x - 1.5}
      y={y - 3}
      width={w + 3}
      height={3.2}
      fill={night ? '#3E5A3A' : LEAF2}
    />
    {[0.18, 0.4, 0.62, 0.84].map(k => (
      <Rect
        key={k}
        x={x + w * k - 1}
        y={y + 1}
        width={2}
        height={13}
        fill={night ? '#4A3622' : WOOD}
      />
    ))}
    <Path
      d={`M${x + w * 0.4} ${y + 14}V${y + 7}Q${x + w * 0.5} ${y + 3.5} ${
        x + w * 0.6
      } ${y + 7}V${y + 14}Z`}
      fill={night ? FIRE2 : '#5C3E22'}
      opacity={night ? 0.85 : 1}
    />
  </G>
);

type Scene = { sky: [string, string]; draw: () => React.ReactNode };

const SCENES: Record<string, Scene> = {
  // Makkah at night, a bright star over the valley and the Kaaba.
  makkah: {
    sky: ['#0E2A47', '#2E5079'],
    draw: () => (
      <G>
        {stars([
          [8, 10],
          [16, 22],
          [50, 12],
          [57, 24],
          [40, 6],
          [26, 8],
        ])}
        {glow(32, 14, 11, FIRE2)}
        {sparkles([[32, 14, 4.2]], '#FFF1C4')}
        <Path
          d="M0 44L12 32L22 40L34 30L46 40L56 33L64 38V64H0Z"
          fill="#1E3A2E"
        />
        <Path d="M0 50Q16 45 32 48T64 47V64H0Z" fill="#2C4A3A" />
        {kaaba(26, 46, 10, 10)}
        <Rect x={0} y={56} width={64} height={8} fill="#3A5444" />
      </G>
    ),
  },
  // The Kaaba at dusk, the circle around it.
  kaaba: {
    sky: ['#F8E2B8', '#E9B87A'],
    draw: () => (
      <G>
        {sparkles([
          [10, 10, 2],
          [54, 12, 2.4],
        ])}
        <Path
          d="M0 40L10 34L20 39L30 33L42 38L54 32L64 36V64H0Z"
          fill="#C79A62"
          opacity={0.7}
        />
        <Ellipse cx={32} cy={54} rx={30} ry={8} fill="#F4EBDD" />
        <Ellipse
          cx={32}
          cy={54}
          rx={22}
          ry={5.6}
          fill="none"
          stroke="#E0D2BC"
          strokeWidth={0.8}
        />
        {kaaba(22, 33, 17, 19)}
      </G>
    ),
  },
  // The cave of Hira on its mountain, a light coming from it.
  hira: {
    sky: ['#13203A', '#36507A'],
    draw: () => (
      <G>
        {stars([
          [8, 8],
          [20, 14],
          [44, 6],
          [56, 16],
          [30, 4],
        ])}
        <Path
          d="M0 64L14 34L26 20L36 14L46 24L58 38L64 44V64Z"
          fill="#4A4038"
        />
        <Path d="M14 34L26 20L36 14L32 30L22 40Z" fill="#5C5046" />
        <Path d="M30 40Q36 31 42 40Z" fill="#1A1410" />
        <Path d="M36 37L14 4H58Z" fill="#FFE7A3" opacity={0.16} />
        <Path d="M36 37L26 4H46Z" fill="#FFE7A3" opacity={0.2} />
        {glow(36, 37, 10, FIRE2)}
        {sparkles([[36, 12, 2.6]], '#FFF1C4')}
      </G>
    ),
  },
  // The hill of Safa in the morning, rocks and a rising sun.
  safa: {
    sky: ['#FCE3B0', '#F4C27E'],
    draw: () => (
      <G>
        <Circle cx={46} cy={26} r={9} fill="#F6A13E" />
        <Path d="M0 64V40Q14 22 30 26T64 42V64Z" fill="#B08A68" />
        <Path d="M0 64V48Q20 36 40 44T64 50V64Z" fill="#9A7656" />
        <Ellipse cx={18} cy={34} rx={5} ry={3} fill="#C8A585" />
        <Ellipse cx={30} cy={28} rx={4} ry={2.6} fill="#C8A585" />
        <Ellipse cx={42} cy={46} rx={5} ry={2.8} fill="#B8957A" />
        <Path
          d="M22 64Q28 50 34 44"
          stroke="#E2CDB0"
          strokeWidth={1.4}
          fill="none"
          strokeDasharray="2 2"
        />
      </G>
    ),
  },
  // Green hills of Taif with gardens, a cloud giving shade.
  taif: {
    sky: ['#DDEFF5', '#A9D3E3'],
    draw: () => (
      <G>
        {cloud(36, 14, 1.4)}
        <Path d="M0 44Q16 28 32 38T64 34V64H0Z" fill="#6FAF74" />
        <Path d="M0 52Q20 42 40 50T64 46V64H0Z" fill="#4F9A5E" />
        {[
          [10, 46],
          [22, 50],
          [48, 44],
          [56, 50],
          [34, 54],
        ].map(([x, y], i) => (
          <G key={i}>
            <Rect x={x - 0.7} y={y} width={1.4} height={4} fill={WOOD} />
            <Circle cx={x} cy={y - 1} r={3.4} fill={LEAF2} />
          </G>
        ))}
      </G>
    ),
  },
  // The first mosque of Madinah among palms.
  masjid: {
    sky: ['#FBEFD3', '#EBCF97'],
    draw: () => (
      <G>
        <Circle cx={50} cy={14} r={6} fill="#F6B54D" />
        {palm(9, 48, 22, 2)}
        {palm(56, 48, 18, -2)}
        <Rect x={0} y={48} width={64} height={16} fill={SAND} />
        {mosque(16, 34, 32)}
      </G>
    ),
  },
  // The same mosque by night, under the crescent.
  'masjid-night': {
    sky: ['#0F2236', '#2C4560'],
    draw: () => (
      <G>
        {stars([
          [8, 10],
          [20, 6],
          [42, 10],
          [58, 20],
          [30, 16],
        ])}
        {moon(50, 12, 5)}
        {palm(8, 48, 20, 2)}
        <Rect x={0} y={48} width={64} height={16} fill="#3B3A35" />
        {mosque(16, 34, 32, true)}
      </G>
    ),
  },
  // The wells of Badr at night, help coming down as light.
  badr: {
    sky: ['#1A2340', '#3E4A78'],
    draw: () => (
      <G>
        {stars([
          [6, 8],
          [18, 16],
          [50, 8],
          [58, 18],
        ])}
        {[16, 32, 48].map(x => (
          <Path
            key={x}
            d={`M${x} 0L${x - 3} 40H${x + 3}Z`}
            fill="#FFF1C4"
            opacity={0.14}
          />
        ))}
        {sparkles(
          [
            [16, 22, 2],
            [32, 14, 2.6],
            [48, 24, 2],
          ],
          '#FFF1C4',
        )}
        <Path d="M0 44Q20 38 40 42T64 40V64H0Z" fill="#B99766" />
        <Path d="M0 52Q22 47 44 51T64 50V64H0Z" fill="#A6845A" />
        {[
          [18, 50],
          [40, 54],
        ].map(([x, y], i) => (
          <G key={i}>
            <Ellipse cx={x} cy={y} rx={5} ry={2} fill={STONE2} />
            <Ellipse cx={x} cy={y - 0.4} rx={3.6} ry={1.2} fill="#1E2C44" />
          </G>
        ))}
      </G>
    ),
  },
  // Mount Uhud, reddish, and the small archers' hill before it.
  uhud: {
    sky: ['#F6D9B5', '#E7A979'],
    draw: () => (
      <G>
        <Path
          d="M0 46L10 30L22 22L34 26L44 18L56 28L64 32V64H0Z"
          fill="#A5583A"
        />
        <Path d="M22 22L34 26L30 36L18 34Z" fill="#B96A48" />
        <Path d="M0 54Q20 48 40 52T64 50V64H0Z" fill={SAND2} />
        <Path d="M30 54Q36 44 44 54Z" fill="#9C6B4A" />
        {sparkles([[52, 10, 2]], '#FFF1C4')}
      </G>
    ),
  },
  // A great acacia in the desert: the tree of the pledge.
  tree: {
    sky: ['#FBEBC8', '#F0CF8E'],
    draw: () => (
      <G>
        <Rect x={0} y={48} width={64} height={16} fill={SAND} />
        <Path
          d="M31 48L30 36L24 30M30 36L37 29M31 42L40 36"
          stroke={WOOD2}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
        />
        <Ellipse cx={32} cy={26} rx={22} ry={7} fill={LEAF2} />
        <Ellipse cx={32} cy={23} rx={16} ry={5} fill={LEAF} />
        <Ellipse
          cx={32}
          cy={50}
          rx={18}
          ry={2.4}
          fill="#C9A469"
          opacity={0.6}
        />
        {sparkles([
          [54, 10, 2],
          [10, 12, 1.6],
        ])}
      </G>
    ),
  },
  // The Mount of Mercy at Arafat, its pillar, and tents below.
  arafat: {
    sky: ['#FDF1D8', '#F2D39C'],
    draw: () => (
      <G>
        <Circle cx={12} cy={14} r={5} fill="#F6B54D" />
        <Path d="M10 46Q32 18 54 46Z" fill="#A88A6A" />
        <Rect x={30.6} y={20} width={2.8} height={12} fill="#FFFFFF" />
        <Rect x={0} y={46} width={64} height={18} fill={SAND} />
        {[
          [8, 56],
          [20, 58],
          [32, 55],
          [44, 58],
          [56, 56],
        ].map(([x, y], i) => (
          <Path
            key={i}
            d={`M${x - 5} ${y}L${x} ${y - 6}L${x + 5} ${y}Z`}
            fill="#FFFFFF"
            stroke="#E5D9C4"
            strokeWidth={0.5}
          />
        ))}
      </G>
    ),
  },
  // A minaret at dawn: the call to prayer.
  minaret: {
    sky: ['#FCD9A6', '#F2A766'],
    draw: () => (
      <G>
        <Circle cx={14} cy={44} r={10} fill="#F7C463" opacity={0.9} />
        <Rect x={0} y={50} width={64} height={14} fill={MUD2} />
        <Rect x={28} y={18} width={8} height={34} fill="#F3E3C3" />
        <Rect x={26} y={26} width={12} height={2.4} fill={GOLD} />
        <Rect x={26.5} y={40} width={11} height={2} fill={GOLD} />
        <Path d="M28 18Q32 9 36 18Z" fill={LEAF2} />
        <Line x1={32} y1={10} x2={32} y2={6} stroke={GOLD} strokeWidth={1} />
        <Path d={crescent(32, 4.4, 1.8)} fill={GOLD} />
        <Rect x={30.5} y={30} width={3} height={5} rx={1.5} fill="#5C3E22" />
        <Rect x={40} y={40} width={20} height={12} fill="#EAD7B2" />
        <Path d="M42 40Q50 31 58 40Z" fill={LEAF2} />
      </G>
    ),
  },
  // The Quran open on its stand, light above it.
  quran: {
    sky: ['#E7F1EA', '#BFDCCB'],
    draw: () => (
      <G>
        {glow(32, 26, 18, '#FFF1C4')}
        {sparkles([
          [14, 12, 2],
          [50, 12, 2.4],
          [32, 8, 1.8],
        ])}
        <Path
          d="M18 56L46 40M46 56L18 40"
          stroke={WOOD}
          strokeWidth={3}
          strokeLinecap="round"
        />
        {openBook(32, 33, 30)}
        <Rect x={0} y={56} width={64} height={8} fill="#9DC2AE" />
      </G>
    ),
  },
  // A stone well with its bucket, and a palm.
  well: {
    sky: ['#E8F3F8', '#B7DDEB'],
    draw: () => (
      <G>
        {palm(52, 50, 24, -3)}
        <Rect x={0} y={50} width={64} height={14} fill={SAND} />
        <Line x1={16} y1={22} x2={16} y2={44} stroke={WOOD2} strokeWidth={2} />
        <Line x1={40} y1={22} x2={40} y2={44} stroke={WOOD2} strokeWidth={2} />
        <Line x1={14} y1={22} x2={42} y2={22} stroke={WOOD} strokeWidth={2.4} />
        <Circle cx={28} cy={22} r={2.4} fill={WOOD2} />
        <Line
          x1={28}
          y1={22}
          x2={28}
          y2={32}
          stroke="#6E5A44"
          strokeWidth={0.8}
        />
        <Path d="M25 32H31L30 37H26Z" fill={WOOD} />
        <Rect x={14} y={40} width={28} height={14} fill={STONE} />
        <Ellipse cx={28} cy={40} rx={14} ry={3.4} fill={STONE2} />
        <Ellipse cx={28} cy={40} rx={11} ry={2.2} fill={SEA} />
        {[46, 50].map(y => (
          <Line
            key={y}
            x1={14}
            y1={y}
            x2={42}
            y2={y}
            stroke={STONE2}
            strokeWidth={0.6}
          />
        ))}
      </G>
    ),
  },
  // A fort on a rocky hill, and a flag raised before it.
  khaibar: {
    sky: ['#F4E3C3', '#DDB984'],
    draw: () => (
      <G>
        <Path d="M0 50Q18 36 34 40T64 38V64H0Z" fill="#A48464" />
        <Rect x={22} y={24} width={30} height={18} fill="#C2A27A" />
        {[22, 28, 34, 40, 46].map(x => (
          <Rect key={x} x={x} y={21} width={3.4} height={3.4} fill="#C2A27A" />
        ))}
        <Rect x={44} y={16} width={8} height={26} fill="#B08F68" />
        {[44, 48.6].map(x => (
          <Rect key={x} x={x} y={13} width={3.4} height={3.4} fill="#B08F68" />
        ))}
        <Path d="M34 42V35Q37 31 40 35V42Z" fill="#5C4430" />
        <Line
          x1={12}
          y1={58}
          x2={12}
          y2={26}
          stroke={WOOD2}
          strokeWidth={1.4}
        />
        <Path d="M12.6 26H24L21 30L24 34H12.6Z" fill={LEAF2} />
        <Rect x={0} y={56} width={64} height={8} fill={SAND2} />
      </G>
    ),
  },
  // A clay lamp in the dark, its flame.
  lamp: {
    sky: ['#1C1A2E', '#332E4D'],
    draw: () => (
      <G>
        {glow(32, 30, 22, FIRE2)}
        <Path d="M16 42Q32 52 46 42L50 38H40Q32 36 24 40Z" fill="#B8703A" />
        <Path
          d="M16 42Q32 50 46 42"
          stroke="#8A4E22"
          strokeWidth={1}
          fill="none"
        />
        <Ellipse cx={32} cy={40} rx={9} ry={2.4} fill="#7A4420" />
        {flame(48, 36, 3.6)}
        <Rect x={0} y={52} width={64} height={12} fill="#2A2438" />
      </G>
    ),
  },
  // Palms heavy with dates under a hot sun, shade below.
  palms: {
    sky: ['#FDE8B8', '#F7C46D'],
    draw: () => (
      <G>
        <Circle cx={50} cy={12} r={7} fill="#F59A2E" />
        <Rect x={0} y={48} width={64} height={16} fill={SAND} />
        <Ellipse cx={24} cy={50} rx={14} ry={2.6} fill={SAND2} />
        {palm(12, 50, 26, 2)}
        {palm(30, 50, 30, -1)}
        {palm(46, 50, 22, -2)}
        {[
          [14, 26],
          [29, 22],
          [44, 30],
        ].map(([x, y], i) => (
          <G key={i}>
            <Circle cx={x} cy={y} r={1.6} fill={DATE2} />
            <Circle cx={x + 2} cy={y + 0.6} r={1.6} fill={DATE} />
            <Circle cx={x + 1} cy={y + 2.2} r={1.6} fill={DATE2} />
          </G>
        ))}
      </G>
    ),
  },
  // A bunch of grapes out of season, shining.
  grapes: {
    sky: ['#EDE3F2', '#CDB6DB'],
    draw: () => (
      <G>
        {glow(32, 32, 20, '#FFFFFF')}
        <Path
          d="M32 14Q34 10 38 9"
          stroke={WOOD2}
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
        />
        <Path d="M33 14Q42 8 48 14Q42 18 33 14Z" fill={LEAF} />
        {[
          [26, 20],
          [32, 19],
          [38, 20],
          [23, 26],
          [29, 26],
          [35, 26],
          [41, 26],
          [26, 32],
          [32, 32],
          [38, 32],
          [29, 38],
          [35, 38],
          [32, 44],
        ].map(([x, y], i) => (
          <G key={i}>
            <Circle cx={x} cy={y} r={3.4} fill="#6B3A87" />
            <Circle cx={x - 1} cy={y - 1.2} r={0.9} fill="#C8A6DA" />
          </G>
        ))}
        {sparkles([
          [12, 16, 2.4],
          [52, 30, 2],
          [16, 46, 1.8],
        ])}
        <Rect x={0} y={54} width={64} height={10} fill="#B79BC9" />
      </G>
    ),
  },
  // A house door opening, light coming out.
  door: {
    sky: ['#FBEFD8', '#EBD2A0'],
    draw: () => (
      <G>
        <Rect x={6} y={14} width={52} height={40} fill="#E2C69A" />
        <Rect x={4} y={12} width={56} height={3} fill={MUD2} />
        <Path d="M22 54V30Q32 18 42 30V54Z" fill="#FFF1C4" />
        <Path d="M22 54V30Q26 25 30 24V54Z" fill={WOOD} />
        <Path d="M42 54L54 62H10L22 54Z" fill="#FFF1C4" opacity={0.5} />
        <Rect x={0} y={54} width={64} height={10} fill={SAND2} />
        <Path d="M48 54H56L55 47H49Z" fill="#B8703A" />
        <Circle cx={52} cy={44} r={4} fill={LEAF} />
      </G>
    ),
  },
  // A night sky full of stars, a beam rising.
  stars: {
    sky: ['#0B1830', '#2B3F66'],
    draw: () => (
      <G>
        <Path d="M28 64L32 0L36 64Z" fill="#FFF1C4" opacity={0.18} />
        {stars(
          [
            [6, 8],
            [14, 20],
            [22, 6],
            [44, 10],
            [52, 22],
            [58, 6],
            [10, 34],
            [54, 38],
            [18, 46],
            [48, 50],
            [40, 30],
            [24, 30],
          ],
          0.8,
        )}
        {sparkles(
          [
            [32, 10, 3.4],
            [12, 14, 1.6],
            [50, 16, 1.6],
          ],
          '#FFF1C4',
        )}
        {moon(54, 54, 5, GOLD)}
        <Path d="M0 58Q32 52 64 58V64H0Z" fill="#162641" />
      </G>
    ),
  },
  // Two heaps of dates by a palm, and a basket.
  dates: {
    sky: ['#FBEBD0', '#EDC891'],
    draw: () => (
      <G>
        {palm(54, 50, 26, -3)}
        <Rect x={0} y={50} width={64} height={14} fill={SAND} />
        {[
          [20, 50, 5],
          [39, 50, 4],
        ].map(([cx, cy, rows], i) => (
          <G key={i}>
            <Ellipse
              cx={cx}
              cy={cy + 0.6}
              rx={rows * 3 + 3}
              ry={2}
              fill="#B08A4E"
            />
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: rows - r }, (__, c) => {
                const x = cx - (rows - r - 1) * 1.6 + c * 3.2;
                const y = cy - 1.4 - r * 2.4;
                return (
                  <G key={`${r}-${c}`}>
                    <Ellipse
                      cx={x}
                      cy={y}
                      rx={1.7}
                      ry={1.2}
                      fill={(r + c) % 2 ? DATE : DATE2}
                    />
                    <Circle cx={x - 0.6} cy={y - 0.4} r={0.35} fill="#E9B27A" />
                  </G>
                );
              }),
            )}
          </G>
        ))}
        {sparkles([
          [18, 26, 2.2],
          [38, 30, 1.8],
        ])}
      </G>
    ),
  },
  // A road winding to a far town among palms.
  road: {
    sky: ['#E9F2DE', '#C7DDAE'],
    draw: () => (
      <G>
        <Path d="M0 40Q32 34 64 40V64H0Z" fill="#A9C98A" />
        <Path
          d="M20 64Q26 54 38 50T40 40H43Q46 48 40 52T30 64Z"
          fill="#E4D2A8"
        />
        {house(36, 33, 6, 6)}
        {house(43, 34, 5, 5, '#D5B48C')}
        {palm(52, 40, 12, -1)}
        {palm(30, 40, 10, 1)}
        {cloud(16, 14, 1)}
      </G>
    ),
  },
  // Safa and Marwah, and the spring in the valley between them.
  zamzam: {
    sky: ['#FBE7BE', '#EFC47E'],
    draw: () => (
      <G>
        <Path d="M0 50V30Q8 24 18 32L22 50Z" fill="#B08A68" />
        <Path d="M64 50V30Q56 24 46 32L42 50Z" fill="#B08A68" />
        <Rect x={0} y={48} width={64} height={16} fill={SAND} />
        <Ellipse cx={32} cy={52} rx={10} ry={3} fill={WATER} />
        <Ellipse
          cx={32}
          cy={52}
          rx={14}
          ry={4.4}
          fill="none"
          stroke={WATER}
          strokeWidth={0.8}
          opacity={0.6}
        />
        <Path d={drop(32, 40, 3)} fill={WATER} />
        <Path d={drop(26, 44, 1.8)} fill={WATER} opacity={0.8} />
        <Path d={drop(38, 44, 1.8)} fill={WATER} opacity={0.8} />
        {sparkles(
          [
            [32, 18, 3],
            [14, 14, 1.8],
            [50, 14, 1.8],
          ],
          '#FFF6DC',
        )}
      </G>
    ),
  },
  // A palace below, and a small house of light above it.
  palace: {
    sky: ['#F3E6F7', '#D9C2E6'],
    draw: () => (
      <G>
        {glow(46, 14, 10, '#FFF1C4')}
        <Path d="M41 18V13L46 9L51 13V18Z" fill={GOLD} />
        <Rect x={44.6} y={14} width={2.8} height={4} fill="#FFF6DC" />
        <Rect x={0} y={52} width={64} height={12} fill="#BCA5CB" />
        <Rect x={8} y={34} width={32} height={18} fill="#E8DCC8" />
        <Path d="M14 34Q24 22 34 34Z" fill="#C9B37E" />
        <Rect x={4} y={30} width={6} height={22} fill="#DDD0BA" />
        <Rect x={38} y={30} width={6} height={22} fill="#DDD0BA" />
        <Path d="M4 30L7 25L10 30Z" fill="#C9B37E" />
        <Path d="M38 30L41 25L44 30Z" fill="#C9B37E" />
        <Path d="M20 52V44Q24 40 28 44V52Z" fill="#8C7356" />
      </G>
    ),
  },
  // Prayer beads in a loop.
  tasbih: {
    sky: ['#E6F2EC', '#BFDCCB'],
    draw: () => {
      const beads: [number, number][] = [];
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        beads.push([32 + Math.cos(a) * 17, 28 + Math.sin(a) * 13]);
      }
      return (
        <G>
          {sparkles([
            [10, 10, 2],
            [54, 12, 2.4],
          ])}
          {beads.map(([x, y], i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={2.3}
              fill={i === 5 ? GOLD : '#7A4A2A'}
            />
          ))}
          <Path d="M32 41V48" stroke={GOLD} strokeWidth={1.4} />
          <Circle cx={32} cy={41.5} r={2.6} fill={GOLD} />
          <Path d="M29 48H35L36.5 58H27.5Z" fill={GOLD} />
          <Rect x={0} y={58} width={64} height={6} fill="#9DC2AE" />
        </G>
      );
    },
  },
  // A necklace lying on the sand at night.
  necklace: {
    sky: ['#22304F', '#46597F'],
    draw: () => (
      <G>
        {stars([
          [8, 10],
          [20, 6],
          [44, 12],
          [30, 16],
        ])}
        {moon(52, 14, 5)}
        <Path d="M0 42Q32 34 64 42V64H0Z" fill="#B89A6A" />
        {Array.from({ length: 15 }, (_, i) => {
          const t = i / 14;
          const x = 14 + t * 36;
          const y = 50 + Math.sin(t * Math.PI) * 6;
          return (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={1.8}
              fill="#1E1E2A"
              stroke="#E8CF8E"
              strokeWidth={0.5}
            />
          );
        })}
        {sparkles([[32, 54, 1.6]], '#FFF1C4')}
      </G>
    ),
  },
  // A house at night, its window lit.
  'house-night': {
    sky: ['#14233A', '#33496B'],
    draw: () => (
      <G>
        {stars([
          [8, 8],
          [22, 14],
          [38, 6],
          [56, 20],
        ])}
        {moon(50, 12, 5)}
        <Rect x={0} y={50} width={64} height={14} fill="#3D3A34" />
        <Rect x={14} y={28} width={36} height={22} fill="#8C7356" />
        <Rect x={12} y={26} width={40} height={3} fill="#6E5A44" />
        {glow(24, 37, 7, FIRE2)}
        <Rect x={20} y={33} width={8} height={8} fill="#FFD27A" />
        <Path d="M38 50V40Q41 36 44 40V50Z" fill="#4A3622" />
      </G>
    ),
  },
  // A provisions bag tied with a strip of cloth, and a water skin.
  bag: {
    sky: ['#FBEFD8', '#EBCF97'],
    draw: () => (
      <G>
        <Rect x={0} y={50} width={64} height={14} fill={SAND} />
        <Path
          d="M12 52Q8 40 18 34L22 30H30L34 34Q44 40 40 52Z"
          fill="#A0693A"
        />
        <Path d="M22 30L20 24H32L30 30Z" fill="#B27A47" />
        <Rect x={19.5} y={28.4} width={13} height={3} rx={1.4} fill="#F3E3B8" />
        <Path
          d="M32 30Q36 31 37 36M32 30Q35 29 38 31"
          stroke="#F3E3B8"
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M16 40Q26 44 36 40"
          stroke="#8A5A30"
          strokeWidth={0.8}
          fill="none"
        />
        <Path d="M44 52Q42 42 48 38Q56 40 56 52Z" fill="#7A5232" />
        <Path d="M47 38L46 33H50L49 38Z" fill="#6A4628" />
        <Rect x={45.4} y={34.4} width={5.2} height={2} rx={1} fill="#F3E3B8" />
        {[
          [22, 54],
          [26, 56],
          [30, 54],
        ].map(([x, y], i) => (
          <Ellipse key={i} cx={x} cy={y} rx={1.8} ry={1.1} fill={DATE} />
        ))}
      </G>
    ),
  },
  // A harsh sun over hot sand and rocks.
  'sun-desert': {
    sky: ['#FFE1A8', '#F7A54D'],
    draw: () => (
      <G>
        {glow(32, 18, 16, '#FFF1C4')}
        <Circle cx={32} cy={18} r={8} fill="#FFF3D1" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
          const r = (a * Math.PI) / 180;
          return (
            <Line
              key={a}
              x1={32 + Math.cos(r) * 11}
              y1={18 + Math.sin(r) * 11}
              x2={32 + Math.cos(r) * 15}
              y2={18 + Math.sin(r) * 15}
              stroke="#FFF3D1"
              strokeWidth={1.4}
              strokeLinecap="round"
            />
          );
        })}
        <Path d="M0 44Q20 40 40 44T64 42V64H0Z" fill="#E2A45A" />
        <Path d="M0 54Q24 50 48 54T64 53V64H0Z" fill="#CF8C45" />
        <Ellipse cx={16} cy={52} rx={5} ry={2.4} fill="#8A6648" />
        <Ellipse cx={46} cy={58} rx={4} ry={2} fill="#8A6648" />
      </G>
    ),
  },
  // Rain on a mountain, its cave shut by a great rock.
  'cave-rock': {
    sky: ['#C9D6E2', '#8FA5BA'],
    draw: () => (
      <G>
        {cloud(18, 10, 1.2, '#E9EEF3')}
        {cloud(46, 8, 1, '#E9EEF3')}
        {[
          [10, 18],
          [20, 22],
          [30, 16],
          [40, 20],
          [52, 18],
          [58, 26],
        ].map(([x, y], i) => (
          <Line
            key={i}
            x1={x}
            y1={y}
            x2={x - 2}
            y2={y + 5}
            stroke="#E9EEF3"
            strokeWidth={0.9}
          />
        ))}
        <Path d="M0 64V36L18 26L36 24L52 32L64 40V64Z" fill="#6E655C" />
        <Path d="M22 50Q32 34 44 50Z" fill="#1E1A16" />
        <Circle cx={36} cy={46} r={9} fill="#9A8E80" />
        <Path
          d="M30 42Q34 38 40 40"
          stroke="#B5AA9C"
          strokeWidth={1.2}
          fill="none"
        />
        <Rect x={0} y={56} width={64} height={8} fill="#5A524A" />
      </G>
    ),
  },
  // Three homes in three valleys.
  three: {
    sky: ['#EAF4E1', '#C5E0AE'],
    draw: () => (
      <G>
        <Path
          d="M0 44Q10 36 21 44Q32 36 43 44Q54 36 64 44V64H0Z"
          fill="#8DBB72"
        />
        <Path d="M0 52Q16 47 32 51T64 50V64H0Z" fill="#76A85E" />
        {house(5, 38, 10, 8)}
        {house(27, 38, 10, 8, '#D5B48C')}
        {house(49, 38, 10, 8)}
        {sparkles([
          [10, 16, 2],
          [32, 12, 2.6],
          [54, 16, 2],
        ])}
      </G>
    ),
  },
  // A shut door with its lock.
  'locked-door': {
    sky: ['#EFE6DA', '#D6C5AE'],
    draw: () => (
      <G>
        <Rect x={6} y={12} width={52} height={42} fill="#CDB696" />
        <Path d="M20 54V28Q32 16 44 28V54Z" fill={WOOD} />
        <Line x1={32} y1={21} x2={32} y2={54} stroke={WOOD2} strokeWidth={1} />
        <Rect x={22} y={36} width={20} height={2} fill={STONE2} />
        <Path
          d="M30 39V37Q32 33.5 34 37V39"
          stroke="#7A6A52"
          strokeWidth={1.2}
          fill="none"
        />
        <Rect x={29} y={39} width={6} height={5} rx={1} fill="#7A6A52" />
        <Rect x={0} y={54} width={64} height={10} fill={SAND2} />
        <Ellipse cx={51} cy={56} rx={4} ry={1.4} fill="#9C8461" />
      </G>
    ),
  },
  // A hermit's tower on a hill.
  hermitage: {
    sky: ['#E4EEF5', '#B9CFE0'],
    draw: () => (
      <G>
        {cloud(48, 12, 1)}
        <Path d="M0 64V46Q22 36 40 44T64 48V64Z" fill="#8FA88A" />
        <Rect x={24} y={18} width={12} height={30} fill="#D8CDB8" />
        <Path d="M22 18L30 10L38 18Z" fill="#8C6E52" />
        <Rect x={28} y={24} width={4} height={6} rx={2} fill="#4A3622" />
        <Path d="M27 48V42Q30 38 33 42V48Z" fill="#4A3622" />
        <Path
          d="M30 64Q32 56 30 48"
          stroke="#D9C9A8"
          strokeWidth={1.6}
          fill="none"
        />
      </G>
    ),
  },
  // A wooden piece floating on the sea, a letter tied to it.
  plank: {
    sky: ['#DCEFF7', '#9ED0E6'],
    draw: () => (
      <G>
        <Circle cx={50} cy={14} r={6} fill="#F6B54D" />
        <Path d="M0 36Q8 33 16 36T32 36T48 36T64 36V64H0Z" fill="#5AA6D0" />
        <Path d="M0 46Q8 43 16 46T32 46T48 46T64 46V64H0Z" fill={SEA} />
        <Rect
          x={16}
          y={36}
          width={30}
          height={6}
          rx={3}
          fill={WOOD}
          transform="rotate(-6 31 39)"
        />
        <Line
          x1={20}
          y1={39}
          x2={42}
          y2={37}
          stroke={WOOD2}
          strokeWidth={0.6}
        />
        <Rect
          x={27}
          y={32}
          width={8}
          height={4}
          rx={2}
          fill={CREAM}
          transform="rotate(-6 31 34)"
        />
        <Line
          x1={31}
          y1={32}
          x2={31}
          y2={36}
          stroke="#B33A3A"
          strokeWidth={0.8}
        />
      </G>
    ),
  },
  // A clay jar of gold in the turned earth.
  jar: {
    sky: ['#F7EAD2', '#E4C89A'],
    draw: () => (
      <G>
        <Rect x={0} y={44} width={64} height={20} fill="#9C7A56" />
        <Path
          d="M0 44Q16 40 32 44T64 43"
          stroke="#7F6243"
          strokeWidth={1}
          fill="none"
        />
        <Path
          d="M22 50Q18 36 26 30H38Q46 36 42 50Q32 56 22 50Z"
          fill="#C0743E"
        />
        <Rect x={26} y={26} width={12} height={4} rx={1.4} fill="#A85F2E" />
        {[
          [28, 26],
          [32, 24.6],
          [36, 26],
          [30, 23],
          [34, 23],
        ].map(([x, y], i) => (
          <Circle
            key={i}
            cx={x}
            cy={y}
            r={2}
            fill={GOLD}
            stroke="#A8853A"
            strokeWidth={0.4}
          />
        ))}
        {[
          [48, 52],
          [52, 55],
        ].map(([x, y], i) => (
          <Ellipse key={i} cx={x} cy={y} rx={2.2} ry={1} fill={GOLD} />
        ))}
        {sparkles([
          [32, 14, 2.6],
          [16, 20, 1.8],
          [48, 18, 1.8],
        ])}
      </G>
    ),
  },
  // Scales of justice.
  scales: {
    sky: ['#EDF1F7', '#C9D3E6'],
    draw: () => (
      <G>
        {sparkles([
          [10, 12, 2],
          [54, 10, 2.4],
        ])}
        <Rect x={30.6} y={14} width={2.8} height={34} fill={GOLD} />
        <Path d="M24 50H40L37 46H27Z" fill="#A8853A" />
        <Line
          x1={14}
          y1={20}
          x2={50}
          y2={20}
          stroke={GOLD}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle cx={32} cy={14} r={2.4} fill={GOLD} />
        {[14, 50].map(x => (
          <G key={x}>
            <Line
              x1={x}
              y1={20}
              x2={x - 6}
              y2={34}
              stroke="#A8853A"
              strokeWidth={0.6}
            />
            <Line
              x1={x}
              y1={20}
              x2={x + 6}
              y2={34}
              stroke="#A8853A"
              strokeWidth={0.6}
            />
            <Path
              d={`M${x - 8} 34H${x + 8}Q${x} 40 ${x - 8} 34Z`}
              fill={GOLD}
            />
          </G>
        ))}
        <Rect x={0} y={50} width={64} height={14} fill="#AEB9D0" />
      </G>
    ),
  },
  // Wind carrying ash over the land.
  wind: {
    sky: ['#DDE8F0', '#AFC6D8'],
    draw: () => (
      <G>
        {[
          'M4 16Q20 8 34 16T60 14',
          'M2 26Q18 20 30 26Q40 32 50 24',
          'M10 36Q24 30 38 36T62 34',
        ].map((d, i) => (
          <Path
            key={i}
            d={d}
            stroke="#F2F6FA"
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
          />
        ))}
        <Path
          d="M50 24Q56 20 54 16Q50 14 49 18"
          stroke="#F2F6FA"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
        {stars(
          [
            [18, 20],
            [26, 30],
            [36, 22],
            [44, 32],
            [52, 28],
            [14, 32],
          ],
          0.9,
          '#8E8E8E',
        )}
        <Path d="M0 50Q20 42 40 48T64 46V64H0Z" fill="#8FA37E" />
      </G>
    ),
  },
  // Coins and the book of debts, its lines struck through.
  coins: {
    sky: ['#F5EDD8', '#E3CF9E'],
    draw: () => (
      <G>
        <Rect x={0} y={50} width={64} height={14} fill="#C9A86E" />
        <Path d="M30 48V24L50 22V46Z" fill={CREAM} />
        {[28, 32, 36, 40].map(y => (
          <G key={y}>
            <Line
              x1={33}
              y1={y}
              x2={47}
              y2={y - 1}
              stroke="#8C7A55"
              strokeWidth={0.6}
            />
            <Line
              x1={33}
              y1={y + 1}
              x2={47}
              y2={y - 2}
              stroke="#B33A3A"
              strokeWidth={0.6}
              opacity={0.8}
            />
          </G>
        ))}
        {[50, 47, 44, 41, 38].map((y, i) => (
          <Ellipse
            key={i}
            cx={18}
            cy={y}
            rx={8}
            ry={2.4}
            fill={i % 2 ? GOLD : '#D8B45C'}
            stroke="#A8853A"
            strokeWidth={0.5}
          />
        ))}
        {sparkles([
          [18, 30, 2.2],
          [54, 14, 2],
        ])}
      </G>
    ),
  },
  // A path, a thorny branch moved off it.
  branch: {
    sky: ['#EEF5E3', '#CFE3B5'],
    draw: () => (
      <G>
        <Path d="M0 40Q32 34 64 40V64H0Z" fill="#9CC27E" />
        <Path d="M22 64Q28 52 30 40H36Q38 52 46 64Z" fill="#E4D2A8" />
        <Path
          d="M2 58L20 46M8 54L13 58M12 51.4L9 46M16 48.7L20 52"
          stroke={WOOD2}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        {[
          [5, 56, 3, 53],
          [10, 52.8, 8, 50],
          [14, 50, 13, 47],
          [18, 47.4, 20, 45],
          [7, 55, 9, 58],
          [11, 52, 14, 54],
        ].map(([x1, y1, x2, y2], i) => (
          <Line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={WOOD2}
            strokeWidth={0.8}
            strokeLinecap="round"
          />
        ))}
        <Path d="M30 52L31 50L32 52Z" fill="#7FB062" />
        {sparkles([
          [12, 40, 1.8],
          [52, 20, 2.2],
        ])}
        {cloud(44, 14, 1)}
      </G>
    ),
  },
  // A scroll with writing and an inkpot.
  scroll: {
    sky: ['#F3ECDD', '#DECBA6'],
    draw: () => (
      <G>
        <Rect x={14} y={14} width={36} height={36} fill="#FFFBEF" />
        <Rect x={12} y={11} width={40} height={4} rx={2} fill="#C9B37E" />
        <Rect x={12} y={49} width={40} height={4} rx={2} fill="#C9B37E" />
        {[20, 25, 30, 35, 40, 45].map(y => (
          <Line
            key={y}
            x1={18}
            y1={y}
            x2={y % 10 ? 46 : 40}
            y2={y}
            stroke="#8C7A55"
            strokeWidth={0.7}
          />
        ))}
        <Path d="M50 56Q48 52 52 50H56Q60 52 58 56Z" fill="#3A3A4A" />
        <Path d="M55 50L46 36" stroke="#5C4A3A" strokeWidth={1} />
        <Rect x={0} y={56} width={64} height={8} fill="#C4AD82" />
      </G>
    ),
  },
  // The gate of the Garden, a river and trees beyond it.
  jannah: {
    sky: ['#E3F4EA', '#A8DCC0'],
    draw: () => (
      <G>
        {glow(32, 26, 20, '#FFF8DC')}
        <Path d="M0 46Q32 40 64 46V64H0Z" fill="#6DB37E" />
        <Path d="M24 64Q30 54 32 46H36Q36 56 44 64Z" fill={WATER} />
        {[
          [10, 40],
          [54, 40],
          [16, 46],
          [50, 46],
        ].map(([x, y], i) => (
          <G key={i}>
            <Rect x={x - 0.8} y={y} width={1.6} height={5} fill={WOOD} />
            <Circle cx={x} cy={y - 1.5} r={4} fill={LEAF2} />
            <Circle cx={x - 1} cy={y - 2.5} r={0.9} fill="#F29E38" />
          </G>
        ))}
        <Path
          d="M20 46V24Q32 10 44 24V46"
          stroke={GOLD}
          strokeWidth={3}
          fill="none"
        />
        <Path
          d="M23.5 46V25Q32 14 40.5 25V46"
          stroke="#E8CF8E"
          strokeWidth={0.8}
          fill="none"
        />
        {sparkles([
          [32, 10, 2.4],
          [12, 16, 1.6],
          [52, 16, 1.6],
        ])}
      </G>
    ),
  },
  // A garden burnt in one night, at dawn.
  'burnt-garden': {
    sky: ['#F4D9C2', '#C99C85'],
    draw: () => (
      <G>
        <Circle cx={50} cy={30} r={7} fill="#F2A562" opacity={0.85} />
        <Rect x={0} y={46} width={64} height={18} fill="#6E5A4C" />
        {[
          [12, 46],
          [26, 46],
          [40, 46],
        ].map(([x, y], i) => (
          <G key={i}>
            <Path
              d={`M${x} ${y}V${y - 14}M${x} ${y - 8}L${x - 5} ${y - 14}M${x} ${
                y - 10
              }L${x + 5} ${y - 16}`}
              stroke="#2E2622"
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </G>
        ))}
        {stars(
          [
            [16, 50],
            [22, 54],
            [34, 52],
            [46, 56],
            [8, 56],
          ],
          0.9,
          '#9C8C80',
        )}
      </G>
    ),
  },
  // A walled town, a road coming in from its far edge.
  town: {
    sky: ['#F6EBD5', '#E2C9A0'],
    draw: () => (
      <G>
        <Rect x={0} y={46} width={64} height={18} fill={SAND} />
        {house(6, 32, 10, 14)}
        {house(18, 28, 9, 18, '#D5B48C')}
        {house(29, 34, 11, 12)}
        {house(42, 30, 9, 16, '#D5B48C')}
        <Rect x={4} y={42} width={50} height={4} fill={MUD2} />
        <Path d="M56 64Q58 54 62 48H64V64Z" fill="#E4D2A8" />
        {palm(58, 46, 14, -1)}
      </G>
    ),
  },
  // A ruined town, roofs fallen in.
  ruins: {
    sky: ['#F3E4C9', '#DCC08F'],
    draw: () => (
      <G>
        <Circle cx={50} cy={14} r={6} fill="#F6B54D" />
        <Rect x={0} y={48} width={64} height={16} fill={SAND2} />
        <Path d="M8 48V30L14 34V26L20 30V48Z" fill="#B9A07E" />
        <Path d="M28 48V36L34 32L38 38V48Z" fill="#A88E6C" />
        <Path d="M44 48V28L50 32L52 40L56 38V48Z" fill="#B9A07E" />
        <Path d="M12 48L22 40L26 48Z" fill="#8E7658" />
        {[
          [36, 52],
          [24, 54],
          [48, 54],
        ].map(([x, y], i) => (
          <Rect
            key={i}
            x={x}
            y={y}
            width={4}
            height={2.6}
            fill="#8E7658"
            transform={`rotate(${i * 20 - 10} ${x + 2} ${y + 1})`}
          />
        ))}
      </G>
    ),
  },
  // Sheaves of wheat before a granary.
  grain: {
    sky: ['#FBEBC0', '#EFCB7A'],
    draw: () => (
      <G>
        <Rect x={0} y={48} width={64} height={16} fill="#D9B46A" />
        <Rect x={34} y={26} width={22} height={22} fill="#E6D2AC" />
        <Path d="M32 26Q45 10 58 26Z" fill="#C9A86E" />
        <Path d="M41 48V40Q45 36 49 40V48Z" fill="#7A5A36" />
        {[12, 20, 28].map(x => (
          <G key={x}>
            <Path d={`M${x} 52V30`} stroke="#B98B32" strokeWidth={1.2} />
            {[0, 1, 2, 3, 4].map(k => (
              <G key={k}>
                <Ellipse
                  cx={x - 1.6}
                  cy={30 + k * 3}
                  rx={1.6}
                  ry={1}
                  fill="#D9A233"
                  transform={`rotate(-30 ${x - 1.6} ${30 + k * 3})`}
                />
                <Ellipse
                  cx={x + 1.6}
                  cy={31 + k * 3}
                  rx={1.6}
                  ry={1}
                  fill="#D9A233"
                  transform={`rotate(30 ${x + 1.6} ${31 + k * 3})`}
                />
              </G>
            ))}
          </G>
        ))}
      </G>
    ),
  },
  // Mountains, and an open book of praise shining before them.
  zabur: {
    sky: ['#E5EEF7', '#B6C9E2'],
    draw: () => (
      <G>
        <Path d="M0 44L14 22L26 36L40 16L54 34L64 26V64H0Z" fill="#8C9AAE" />
        <Path d="M14 22L18 28L10 30Z M40 16L45 23L35 24Z" fill="#F2F6FA" />
        <Rect x={0} y={48} width={64} height={16} fill="#7E8C70" />
        {glow(32, 46, 12, '#FFF1C4')}
        {openBook(32, 42, 26)}
        {sparkles([
          [18, 10, 1.8],
          [50, 8, 2.2],
        ])}
      </G>
    ),
  },
  // A spread table coming down from the sky in light.
  table: {
    sky: ['#E9F0FA', '#BFD0EB'],
    draw: () => (
      <G>
        <Path d="M20 0H44L52 40H12Z" fill="#FFF6DC" opacity={0.4} />
        {cloud(10, 10, 1)}
        {cloud(54, 14, 0.9)}
        <Ellipse cx={32} cy={38} rx={20} ry={5} fill="#FFFFFF" />
        <Ellipse
          cx={32}
          cy={37}
          rx={20}
          ry={5}
          fill="none"
          stroke={GOLD}
          strokeWidth={1}
        />
        <Circle cx={24} cy={35} r={3.2} fill="#E0B070" />
        <Circle cx={32} cy={34} r={3.6} fill="#D99A4E" />
        <Circle cx={40} cy={35} r={2.6} fill="#C23B3B" />
        <Circle cx={43.5} cy={36} r={2} fill="#E4B23A" />
        {sparkles([
          [18, 26, 1.8],
          [46, 24, 2.2],
          [32, 22, 1.6],
        ])}
        <Path d="M0 54Q32 48 64 54V64H0Z" fill="#9FB4D4" />
      </G>
    ),
  },
  // Heaps of the earth's clays, every colour of them.
  clay: {
    sky: ['#FBE6C4', '#EFC590'],
    draw: () => (
      <G>
        {glow(32, 18, 13, '#FFF3CF')}
        <Path d="M0 46Q18 38 34 44T64 42V64H0Z" fill="#C98F5A" />
        <Path d="M4 54L16 34L28 54Z" fill="#9A4F2E" />
        <Path d="M16 34L28 54H18Z" fill="#7F3F24" />
        <Path d="M20 56L33 28L46 56Z" fill="#E7C48E" />
        <Path d="M33 28L46 56H35Z" fill="#D2A768" />
        <Path d="M38 57L50 37L62 57Z" fill="#4A3A30" />
        <Path d="M50 37L62 57H52Z" fill="#382B24" />
        <Path d="M0 56Q32 51 64 56V64H0Z" fill="#B37A48" />
        {sparkles([
          [12, 16, 2],
          [52, 18, 2.2],
        ])}
      </G>
    ),
  },
  // Fire on one side, clay on the other.
  'fire-clay': {
    sky: ['#3B1D2A', '#6E3430'],
    draw: () => (
      <G>
        {glow(18, 32, 16, FIRE)}
        {flame(18, 44, 10)}
        {flame(9, 48, 5)}
        {flame(27, 48, 5)}
        <Path d="M0 52Q32 47 64 52V64H0Z" fill="#2B1720" />
        <Path d="M36 53L48 32L61 53Z" fill="#B97A48" />
        <Path d="M48 32L61 53H50Z" fill="#96602F" />
        <Line
          x1={32}
          y1={16}
          x2={32}
          y2={51}
          stroke={GOLD}
          strokeWidth={0.8}
          strokeDasharray="1.6 2.4"
        />
        {sparkles([[48, 24, 2.6]], '#FFE9B8')}
      </G>
    ),
  },
  // Rain on green hills, the sun coming back.
  rain: {
    sky: ['#BFD8E6', '#E6F1EA'],
    draw: () => (
      <G>
        <Circle cx={51} cy={14} r={7} fill="#F7C65A" />
        {cloud(24, 17, 2.1, '#8FA5B5', 1)}
        {cloud(40, 21, 1.6, '#A9BCC9', 1)}
        {[
          [12, 31],
          [20, 35],
          [28, 30],
          [36, 35],
          [44, 31],
          [16, 42],
          [32, 42],
          [48, 40],
        ].map(([x, y], i) => (
          <Path key={i} d={drop(x, y, 1.7)} fill={WATER} />
        ))}
        <Path d="M0 50Q16 42 34 48T64 46V64H0Z" fill="#6DB07C" />
        <Path d="M0 56Q24 50 64 56V64H0Z" fill={LEAF2} />
      </G>
    ),
  },
  // The tablets, on the mountain.
  tablets: {
    sky: ['#2B3554', '#7A6A86'],
    draw: () => (
      <G>
        {stars([
          [8, 10],
          [18, 6],
          [54, 9],
          [58, 22],
        ])}
        {glow(32, 26, 17, FIRE2)}
        <Path d="M0 58L16 34L26 46L38 30L52 46L64 38V64H0Z" fill="#4A4258" />
        <Path d="M17 48V26Q17 18 24 18T31 26V48Z" fill="#D8CBB4" />
        <Path d="M33 48V26Q33 18 40 18T47 26V48Z" fill="#E7DCC7" />
        {[26, 30, 34, 38, 42].map(y => (
          <G key={y}>
            <Line
              x1={20}
              y1={y}
              x2={28}
              y2={y}
              stroke="#8C7A5E"
              strokeWidth={0.9}
            />
            <Line
              x1={36}
              y1={y}
              x2={44}
              y2={y}
              stroke="#8C7A5E"
              strokeWidth={0.9}
            />
          </G>
        ))}
        <Path d="M0 50Q32 44 64 50V64H0Z" fill="#38324A" />
      </G>
    ),
  },
  // The moon in two halves, a mountain between them.
  'moon-split': {
    sky: ['#0B1B38', '#2C4775'],
    draw: () => (
      <G>
        {stars([
          [6, 8],
          [14, 26],
          [32, 6],
          [56, 8],
          [60, 26],
          [32, 30],
        ])}
        {glow(20, 20, 13, '#F6E7B8')}
        {glow(45, 20, 13, '#F6E7B8')}
        <Path d="M22 10A10 10 0 0 0 22 30L20 25L23 20L20 15Z" fill="#FFF3CC" />
        <Path d="M43 10A10 10 0 0 1 43 30L45 25L42 20L45 15Z" fill="#FFF3CC" />
        <Path
          d="M0 54L16 42L24 47L33 33L44 47L52 41L64 52V64H0Z"
          fill="#1B2B4A"
        />
        <Path d="M0 58Q32 52 64 58V64H0Z" fill="#13203A" />
      </G>
    ),
  },
  // The trunk the sermon was given beside, and the new pulpit.
  mimbar: {
    sky: ['#F7ECD2', '#E8CF9C'],
    draw: () => (
      <G>
        <Rect x={0} y={8} width={64} height={5} fill={LEAF2} />
        <Rect x={0} y={13} width={64} height={1.6} fill={WOOD2} />
        <Rect x={11} y={14.6} width={8} height={39} fill={WOOD} />
        {[20, 27, 34, 41, 48].map(y => (
          <Path
            key={y}
            d={`M11 ${y}L15 ${y + 2.6}L19 ${y}`}
            stroke={WOOD2}
            strokeWidth={1}
            fill="none"
          />
        ))}
        {glow(15, 34, 9, '#FFF3CF')}
        <Rect x={32} y={46} width={8} height={8} fill="#A8713A" />
        <Rect x={39} y={38} width={8} height={16} fill="#96622F" />
        <Rect x={46} y={30} width={11} height={24} fill="#855426" />
        <Rect x={54.4} y={18} width={2.6} height={12} fill="#6B4220" />
        <Circle cx={55.7} cy={17} r={1.8} fill={GOLD} />
        <Rect x={0} y={54} width={64} height={10} fill={SAND2} />
      </G>
    ),
  },
  // A bowl of milk.
  bowl: {
    sky: ['#E7F0EE', '#C6DCD6'],
    draw: () => (
      <G>
        {glow(32, 30, 20, '#FFFFFF')}
        <Rect x={0} y={50} width={64} height={14} fill="#A97B4B" />
        <Rect x={0} y={50} width={64} height={1.8} fill="#C4935E" />
        <Path d="M14 32H50Q49 50 38 51H26Q15 50 14 32Z" fill="#B8703A" />
        <Path d="M50 32Q49 50 38 51H33Q43 47 44 32Z" fill="#96562A" />
        <Ellipse cx={32} cy={32} rx={18} ry={4.6} fill="#8A4E22" />
        <Ellipse cx={32} cy={32.4} rx={16} ry={3.6} fill="#FFFDF6" />
        <Path
          d="M16 39Q32 45 48 39"
          stroke={GOLD}
          strokeWidth={1}
          fill="none"
        />
        {sparkles([
          [13, 18, 2.2],
          [51, 17, 2.6],
          [32, 13, 1.8],
        ])}
      </G>
    ),
  },
  // Barley loaves on a cloth, an ear of barley beside them.
  bread: {
    sky: ['#FBE9C8', '#F0CB92'],
    draw: () => (
      <G>
        {sparkles([
          [12, 14, 2.2],
          [50, 12, 2.4],
        ])}
        <Path d="M4 46L60 46L64 60H0Z" fill="#EFE4CC" />
        <Path d="M4 46L60 46L60.7 48.6H3.3Z" fill="#C0533C" opacity={0.7} />
        <Ellipse cx={24} cy={44} rx={15} ry={6} fill="#B9803F" />
        <Ellipse cx={24} cy={42.4} rx={15} ry={6} fill="#DBA25A" />
        <Ellipse cx={39} cy={49} rx={15} ry={6} fill="#A9702F" />
        <Ellipse cx={39} cy={47.4} rx={15} ry={6} fill="#E3B06B" />
        {[
          [32, 46],
          [39, 48.6],
          [46, 46.4],
          [18, 41],
          [24, 43],
        ].map(([x, y], i) => (
          <Ellipse key={i} cx={x} cy={y} rx={1.8} ry={0.8} fill="#B97E3A" />
        ))}
        <Path
          d="M49 42Q47 28 50 18"
          stroke="#A9872F"
          strokeWidth={1.2}
          fill="none"
        />
        {[20, 24, 28, 32].map(y => (
          <G key={y}>
            <Ellipse cx={47} cy={y} rx={1.5} ry={2.4} fill="#D9A93A" />
            <Ellipse cx={51.6} cy={y - 1} rx={1.5} ry={2.4} fill="#E4B94E" />
          </G>
        ))}
      </G>
    ),
  },
  // A sealed letter, and the silver ring that sealed it.
  letter: {
    sky: ['#E9DFC9', '#CDB68A'],
    draw: () => (
      <G>
        <Rect x={0} y={50} width={64} height={14} fill="#8A5A2B" />
        <G rotation={-8} origin="29, 34">
          <Rect x={9} y={18} width={40} height={28} rx={1.5} fill="#FFF9E8" />
          <Path
            d="M9 19L29 35L49 19"
            stroke="#D8C79C"
            strokeWidth={1.2}
            fill="none"
          />
          <Circle cx={29} cy={35} r={5.4} fill="#A4282A" />
          <Circle
            cx={29}
            cy={35}
            r={3.4}
            fill="none"
            stroke="#E8A79C"
            strokeWidth={0.8}
          />
        </G>
        <Circle
          cx={51}
          cy={48}
          r={5}
          fill="none"
          stroke="#C9D2DA"
          strokeWidth={2}
        />
        <Rect x={48} y={40} width={6} height={4.4} rx={1} fill="#E6ECF1" />
        {sparkles([[57, 39, 1.8]], '#FFFFFF')}
      </G>
    ),
  },
  // Springs breaking out of a rock in the desert, a cloud giving shade.
  springs: {
    sky: ['#FCE5B6', '#F3BE78'],
    draw: () => (
      <G>
        {cloud(24, 14, 2, '#FFFFFF', 0.95)}
        {cloud(43, 17, 1.6, '#FFFFFF', 0.9)}
        <Rect x={0} y={46} width={64} height={18} fill={SAND} />
        <Path d="M16 50L20 32L30 26L42 28L50 50Z" fill={STONE} />
        <Path d="M42 28L50 50H36L34 34Z" fill={STONE2} />
        {[21, 27, 33, 39, 45].map((x, i) => (
          <G key={x}>
            <Path
              d={`M${x} ${40 - (i % 2) * 3}V54`}
              stroke={WATER}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Path
              d={`M${x} 54Q${x + (i - 2) * 4} 58 ${x + (i - 2) * 6} 64`}
              stroke="#6DB9DF"
              strokeWidth={2.4}
              fill="none"
            />
          </G>
        ))}
        <Ellipse cx={33} cy={54.6} rx={16} ry={2.4} fill="#8CCBE6" />
      </G>
    ),
  },
  // A bare room: a mat of palm leaves, a leather pillow, a water skin.
  mat: {
    sky: ['#E7D3AE', '#CBAA78'],
    draw: () => (
      <G>
        <Rect x={0} y={0} width={64} height={42} fill={MUD} />
        <Path d="M12 24V14Q17 8 22 14V24Z" fill="#FBE7B2" />
        <Path
          d="M12 24V14Q17 8 22 14V24Z"
          stroke={MUD2}
          strokeWidth={1.4}
          fill="none"
        />
        <Line x1={46} y1={6} x2={46} y2={13} stroke={WOOD2} strokeWidth={0.9} />
        <Path d="M42 13H50Q54 24 46 27Q38 24 42 13Z" fill="#7A4A24" />
        <Rect x={0} y={42} width={64} height={22} fill="#B08A5C" />
        <Path d="M12 46H54L60 59H6Z" fill="#D9C07C" />
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <Line
            key={i}
            x1={16 + i * 6}
            y1={46}
            x2={12 + i * 7.4}
            y2={59}
            stroke="#B59A55"
            strokeWidth={0.8}
          />
        ))}
        {[49.4, 52.6, 56].map(y => (
          <Line
            key={y}
            x1={10}
            y1={y}
            x2={57}
            y2={y}
            stroke="#B59A55"
            strokeWidth={0.8}
          />
        ))}
        <Rect x={13} y={43} width={14} height={6.4} rx={3} fill="#8A5A2B" />
      </G>
    ),
  },
  // A slate with alif and ba on it, a piece of chalk.
  letters: {
    sky: ['#FCE9B9', '#F6C978'],
    draw: () => (
      <G>
        <Rect x={9} y={12} width={46} height={36} rx={3} fill={WOOD} />
        <Rect x={12} y={15} width={40} height={30} rx={1.6} fill="#174A3A" />
        <Path
          d="M44 21V38"
          stroke="#FFFDF3"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Path
          d="M37 27Q37 35 28 35T19 27"
          stroke="#FFE08A"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={28} cy={40.4} r={1.9} fill="#FFE08A" />
        <Rect x={0} y={52} width={64} height={12} fill="#E3A24C" />
        <Rect x={22} y={52.6} width={13} height={3} rx={1.5} fill="#FFFFFF" />
        {sparkles([
          [7, 8, 2],
          [58, 9, 2.4],
        ])}
      </G>
    ),
  },
  // A star on a cup: a question well answered.
  quiz: {
    sky: ['#D9ECF7', '#A9CFE8'],
    draw: () => (
      <G>
        {glow(32, 26, 20, '#FFFFFF')}
        <Path d="M20 14H44V25Q43 37 32 38Q21 37 20 25Z" fill="#E9BC4A" />
        <Path d="M44 14V25Q43 37 32 38Q39 34 39 24V14Z" fill={GOLD} />
        <Path
          d="M20 18H13Q13 28 21 29M44 18H51Q51 28 43 29"
          stroke={GOLD}
          strokeWidth={2.2}
          fill="none"
        />
        <Rect x={29.6} y={38} width={4.8} height={7} fill="#B78C36" />
        <Rect x={22} y={45} width={20} height={5} rx={1.4} fill={WOOD} />
        <Path d={sparkle(32, 25, 6.4)} fill="#FFF9E4" />
        <Rect x={0} y={50} width={64} height={14} fill="#6DB07C" />
        {sparkles(
          [
            [9, 12, 2.4],
            [55, 11, 2.6],
            [10, 40, 1.8],
            [54, 40, 2],
          ],
          '#FFFFFF',
        )}
      </G>
    ),
  },
  write: {
    sky: ['#E3F1F7', '#BBDCEB'],
    draw: () => (
      <G>
        <Rect x={11} y={10} width={36} height={44} rx={2.4} fill="#FFFDF6" />
        <Path
          d="M16 18H42M16 26H42M16 34H42M16 42H42"
          stroke="#D9D3C0"
          strokeWidth={0.9}
        />
        <Path
          d="M39 23Q39 36 28 36T18 25"
          stroke="#1F6F9C"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={28.4} cy={43} r={1.9} fill="#C2452D" />
        <G transform="rotate(38 46 36)">
          <Rect x={43} y={14} width={7} height={26} rx={1.4} fill="#F2B632" />
          <Rect x={43} y={11} width={7} height={5} rx={1.6} fill="#E57B8C" />
          <Path d="M43 40H50L46.5 48Z" fill="#F3DDB6" />
          <Path d="M45.3 45.2H47.7L46.5 48Z" fill="#2B2B2B" />
        </G>
      </G>
    ),
  },
  qaida: {
    sky: ['#E4F2DE', '#B9DDB4'],
    draw: () => (
      <G>
        <Rect x={13} y={9} width={38} height={46} rx={3} fill="#0B3D2E" />
        <Rect x={16} y={9} width={35} height={43} rx={2} fill="#1C6B4F" />
        <Rect
          x={20}
          y={13}
          width={27}
          height={35}
          rx={1.6}
          fill="none"
          stroke={GOLD}
          strokeWidth={1}
        />
        <Path
          d="M42 19V32"
          stroke="#FFFDF3"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Path
          d="M37.4 24Q37 31.6 30.6 31.6T24.6 24"
          stroke="#FFE08A"
          strokeWidth={2.6}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={31} cy={36} r={1.6} fill="#FFE08A" />
        <Path d={sparkle(33.5, 43, 3.6)} fill={GOLD} />
        <Path d="M16 52H51V55H16Q14 55 14 53.5T16 52Z" fill="#FFFDF6" />
      </G>
    ),
  },
  words: {
    sky: ['#FDF0D2', '#F5CF8C'],
    draw: () => (
      <G>
        <Path
          d="M9 13H41Q45 13 45 17V31Q45 35 41 35H22L14 42V35H9Q5 35 5 31V17Q5 13 9 13Z"
          fill="#FFFFFF"
        />
        <Path
          d="M38 20V28M32 28Q24 30 23 22M14 28Q20 28 19 21"
          stroke="#1F6F9C"
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M30 32H54Q58 32 58 36V46Q58 50 54 50H53V56L46 50H30Q26 50 26 46V36Q26 32 30 32Z"
          fill="#2F8F86"
        />
        <Path
          d="M32 38H50M32 44H44"
          stroke="#FFFDF3"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </G>
    ),
  },
  find: {
    sky: ['#E8E0F6', '#C6B5E6'],
    draw: () => (
      <G>
        {[
          [7, 8, '#FFFFFF'],
          [27, 8, '#FBE3C0'],
          [47, 8, '#D6EBDD'],
          [7, 44, '#D5E8F5'],
          [47, 44, '#F6D9D3'],
        ].map(([x, y, c], i) => (
          <Rect
            key={i}
            x={x as number}
            y={y as number}
            width={12}
            height={12}
            rx={3}
            fill={c as string}
          />
        ))}
        <Path
          d="M42 42L54 55"
          stroke={WOOD}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <Circle
          cx={30}
          cy={31}
          r={16}
          fill="#F8FCFF"
          stroke="#7B52AB"
          strokeWidth={4}
        />
        <Path
          d="M38 27Q37 36 30 36T22 28"
          stroke="#7B3F8C"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={30} cy={25} r={1.9} fill="#C2452D" />
      </G>
    ),
  },
  pairs: {
    sky: ['#DDF3F0', '#A5DBD4'],
    draw: () => (
      <G>
        <G transform="rotate(-9 21 32)">
          <Rect x={8} y={14} width={25} height={35} rx={4} fill="#0B3D2E" />
          <Rect
            x={11}
            y={17}
            width={19}
            height={29}
            rx={2.4}
            fill="none"
            stroke={GOLD}
            strokeWidth={1}
          />
          <Path d={sparkle(20.5, 31.5, 8)} fill={GOLD} />
        </G>
        <G transform="rotate(9 43 32)">
          <Rect x={31} y={14} width={25} height={35} rx={4} fill="#FFFDF6" />
          <Rect
            x={34}
            y={17}
            width={19}
            height={29}
            rx={2.4}
            fill="none"
            stroke={GOLD}
            strokeWidth={1}
          />
          <Path d={sparkle(43.5, 31.5, 8)} fill="#2F8F86" />
        </G>
      </G>
    ),
  },
  order: {
    sky: ['#FBE6DF', '#F2B8A6'],
    draw: () => (
      <G>
        {[
          [6, 40, '#4FA3D1', 1],
          [24, 28, '#F2B632', 2],
          [42, 16, '#2E8B57', 3],
        ].map(([x, y, c, n], i) => (
          <G key={i}>
            <Rect
              x={x as number}
              y={y as number}
              width={16}
              height={56 - (y as number)}
              rx={2.6}
              fill={c as string}
            />
            {Array.from({ length: n as number }, (_, k) => (
              <Circle
                key={k}
                cx={(x as number) + 8}
                cy={(y as number) + 6 + k * 6}
                r={2}
                fill="#FFFDF3"
              />
            ))}
          </G>
        ))}
        <Path d={sparkle(50, 8.6, 5)} fill={GOLD} />
      </G>
    ),
  },
  missing: {
    sky: ['#E9F3D8', '#C3DD9A'],
    draw: () => (
      <G>
        <Rect x={6} y={17} width={52} height={30} rx={4} fill="#FFFDF6" />
        <Path
          d="M52 26V35M47 35Q40 37 40 29"
          stroke="#0B3D2E"
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Rect
          x={23}
          y={24}
          width={12}
          height={14}
          rx={2.4}
          fill={'#F6EDD5'}
          stroke="#C2452D"
          strokeWidth={1.4}
          strokeDasharray="2.6 1.8"
        />
        <Path
          d="M18 28Q18 35 11 35"
          stroke="#0B3D2E"
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={sparkle(29, 31, 4.4)} fill={GOLD} />
        <Path d="M11 42H53" stroke={GOLD} strokeWidth={0.9} />
      </G>
    ),
  },
  colours: {
    sky: ['#FDF3E1', '#F7D9B5'],
    draw: () => (
      <G>
        <Path
          d="M30 12Q53 12 53 31Q53 41 43 41Q35 41 37 47Q38 53 29 53Q8 51 8 32Q8 13 30 12Z"
          fill="#C98B4B"
        />
        <Circle cx={18} cy={28} r={4.4} fill="#E5484D" />
        <Circle cx={27} cy={20.4} r={4.4} fill="#F7CE46" />
        <Circle cx={38.6} cy={20.4} r={4.4} fill="#2E8B57" />
        <Circle cx={45.4} cy={30} r={4.4} fill="#2F73C4" />
        <Circle cx={18.6} cy={40} r={4.4} fill="#7B52AB" />
        <Circle cx={29.6} cy={44.4} r={3.4} fill="#FDF3E1" />
        <G transform="rotate(-38 48 46)">
          <Rect x={46} y={36} width={4.4} height={22} rx={2} fill="#2B7A4B" />
          <Rect x={45.4} y={32} width={5.6} height={5} fill="#C9CDD2" />
          <Path d="M45.4 32Q45 25 48.2 22Q51.4 25 51 32Z" fill="#E5484D" />
        </G>
      </G>
    ),
  },
  sitare: {
    sky: ['#1D3F72', '#4C7DB0'],
    draw: () => (
      <G>
        {stars([
          [8, 9],
          [20, 6],
          [55, 10],
          [10, 25],
          [57, 27],
        ])}
        <Path
          d="M22 22H42V26Q48 29 48 38V50Q48 55 43 55H21Q16 55 16 50V38Q16 29 22 26Z"
          fill="#DDF0FA"
          opacity={0.55}
        />
        <Rect x={20.5} y={17} width={23} height={6} rx={2} fill={GOLD} />
        {[
          [24, 48, 5],
          [34, 49, 5.4],
          [42, 46, 4.4],
          [27, 39, 4.6],
          [38, 38, 5],
          [31, 31, 4.2],
        ].map(([x, y, r], i) => (
          <Path
            key={i}
            d={sparkle(x, y, r)}
            fill={i % 2 ? '#FFE08A' : '#FFC93C'}
          />
        ))}
        <Path d={sparkle(33, 9, 4.6)} fill="#FFE08A" />
      </G>
    ),
  },
};

/** Whether a story of the library has a picture (its own, or one of the Quran's stories). */
export const hasWaqiaArt = (art: string) => art in SCENES || hasQissaArt(art);

/** The picture of a story of the library (see ArtFrame for the shapes). */
export function WaqiaArt({
  art,
  size = 64,
  radius = 16,
  arch = false,
  cover = false,
  svgRef,
}: {
  art: string;
  size?: number;
  radius?: number;
  arch?: boolean;
  cover?: boolean | 'foot';
  svgRef?: React.Ref<Svg>;
}) {
  const scene = SCENES[art];
  if (!scene)
    return (
      <QissaArt
        id={art}
        size={size}
        radius={radius}
        arch={arch}
        cover={cover}
        svgRef={svgRef}
      />
    );
  return (
    <ArtFrame
      id={`waqiaSky-${art}`}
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

/** Every picture of its own, for a test and a preview. */
export const WAQIA_SCENES = Object.keys(SCENES);

/** Every picture there is, the Quran's stories' too, to choose from for a video. */
export const ALL_ART = [...new Set([...WAQIA_SCENES, ...QISSA_SCENES])];
