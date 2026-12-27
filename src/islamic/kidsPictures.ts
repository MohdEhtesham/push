import type { Lang } from './types';

/**
 * Pictures to colour, drawn for this app on a 200 by 200 sheet: places and things, no living
 * being but plants. Each area is a closed path; later ones lie over earlier ones.
 */
export type ColourPicture = {
  id: string;
  title: Record<Lang, string>;
  areas: string[];
  /** Lines drawn on top, that are not coloured. */
  lines?: string;
};

const f = (n: number) => Math.round(n * 10) / 10;
const circle = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${
    -2 * r
  } 0Z`;
const rect = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
/** A star of n points. */
function star(x: number, y: number, r: number, inner: number, n = 5, turn = 0) {
  const at = (i: number) => {
    const a = (Math.PI * i) / n - Math.PI / 2 + turn;
    const q = i % 2 ? inner : r;
    return `${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`;
  };
  return `M${Array.from({ length: n * 2 }, (_, i) => at(i)).join('L')}Z`;
}
/** A waxing moon. */
const moon = (x: number, y: number, r: number) =>
  `M${f(x + r * 0.35)} ${f(y - r * 0.94)}A${r} ${r} 0 1 0 ${f(
    x + r * 0.94,
  )} ${f(y + r * 0.35)}A${f(r * 0.78)} ${f(r * 0.78)} 0 1 1 ${f(
    x + r * 0.35,
  )} ${f(y - r * 0.94)}Z`;
/** An arched opening, `w` wide, its foot at y + h. */
const arch = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y + h}V${f(y + w * 0.55)}Q${x} ${f(y + w * 0.2)} ${f(
    x + w / 2,
  )} ${y}Q${x + w} ${f(y + w * 0.2)} ${x + w} ${f(y + w * 0.55)}V${y + h}Z`;
/** A petal from the middle outwards. */
function petal(x: number, y: number, len: number, wide: number, turn: number) {
  const p = (d: number, s: number) => {
    const c = Math.cos(turn);
    const n = Math.sin(turn);
    return `${f(x + d * c - s * n)} ${f(y + d * n + s * c)}`;
  };
  return `M${p(0, 0)}Q${p(len * 0.5, wide)} ${p(len, 0)}Q${p(
    len * 0.5,
    -wide,
  )} ${p(0, 0)}Z`;
}
const ring = (n: number, at: (turn: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) =>
    at((2 * Math.PI * i) / n - Math.PI / 2, i),
  );

/** A minaret whose foot is at y = 170. */
const minaret = (x: number, top: number) => [
  rect(x, top + 26, 16, 144 - top),
  rect(x - 3, top + 20, 22, 7),
  `M${x} ${top + 20}Q${x} ${top + 8} ${x + 8} ${top}Q${x + 16} ${top + 8} ${
    x + 16
  } ${top + 20}Z`,
];

export const PICTURES: ColourPicture[] = [
  {
    id: 'masjid',
    title: { en: 'Mosque', hi: 'मस्जिद', ur: 'مسجد', ar: 'المسجد' },
    areas: [
      rect(0, 0, 200, 170),
      rect(0, 170, 200, 30),
      moon(100, 22, 11),
      ...minaret(18, 44),
      ...minaret(166, 44),
      'M58 100Q50 66 100 44Q150 66 142 100Z',
      rect(44, 100, 112, 70),
      arch(84, 114, 32, 56),
      arch(54, 124, 18, 30),
      arch(128, 124, 18, 30),
    ],
    lines: 'M100 44V34M44 108H156',
  },
  {
    id: 'faanoos',
    title: { en: 'Lantern', hi: 'फ़ानूस', ur: 'فانوس', ar: 'فانوس' },
    areas: [
      rect(0, 0, 200, 200),
      star(34, 44, 13, 5.5),
      star(168, 60, 15, 6),
      star(30, 140, 10, 4),
      star(170, 150, 11, 4.6),
      circle(100, 24, 9),
      'M74 62Q76 38 100 34Q124 38 126 62Z',
      rect(66, 62, 68, 10),
      'M66 72H88V150H76Z',
      'M88 72H112V150H88Z',
      'M112 72H134L124 150H112Z',
      rect(70, 150, 60, 9),
      'M80 159H120L110 176H90Z',
      star(100, 111, 11, 5, 8),
    ],
  },
  {
    id: 'kaaba',
    title: {
      en: 'The Kaaba',
      hi: 'काबा शरीफ़',
      ur: 'کعبہ شریف',
      ar: 'الكعبة المشرفة',
    },
    areas: [
      rect(0, 0, 200, 140),
      rect(0, 140, 200, 60),
      circle(28, 30, 14),
      'M48 60L70 48H168L146 60Z',
      'M146 60L168 48V140L146 154Z',
      rect(48, 60, 98, 94),
      rect(48, 76, 98, 14),
      'M146 76L168 64V78L146 90Z',
      rect(112, 104, 20, 40),
      'M40 154H150L176 138V146L152 164H40Z',
    ],
    lines: 'M58 83H68M76 83H86M94 83H104M112 83H122M130 83H140M128 122V126',
  },
  {
    id: 'quran',
    title: { en: 'Quran', hi: 'क़ुरआन मजीद', ur: 'قرآن مجید', ar: 'المصحف' },
    areas: [
      rect(0, 0, 200, 200),
      circle(100, 62, 46),
      star(26, 24, 11, 4.6),
      star(174, 24, 11, 4.6),
      'M100 62Q74 44 30 52V122Q74 114 100 132Z',
      'M100 62Q126 44 170 52V122Q126 114 100 132Z',
      'M24 58L30 57V122Q74 114 100 132V139Q72 122 24 131Z',
      'M176 58L170 57V122Q126 114 100 132V139Q128 122 176 131Z',
      'M52 134L142 188H124L40 140Z',
      'M148 134L58 188H76L160 140Z',
    ],
    lines:
      'M42 66Q68 62 90 72M42 78Q68 74 90 84M42 90Q68 86 90 96M42 102Q68 98 90 108M158 66Q132 62 110 72M158 78Q132 74 110 84M158 90Q132 86 110 96M158 102Q132 98 110 108',
  },
  {
    id: 'sitara',
    title: {
      en: 'Star pattern',
      hi: 'सितारे का नक़्श',
      ur: 'ستارے کا نقش',
      ar: 'زخرفة نجمية',
    },
    areas: [
      rect(4, 4, 192, 192),
      ...ring(8, (a, i) =>
        circle(
          100 + 84 * Math.cos(a + Math.PI / 8),
          100 + 84 * Math.sin(a + Math.PI / 8),
          i % 2 ? 9 : 9,
        ),
      ),
      star(100, 100, 88, 58, 8),
      ...ring(8, a => petal(100, 100, 62, 17, a)),
      star(100, 100, 34, 22, 8),
      circle(100, 100, 12),
    ],
  },
  {
    id: 'chaand',
    title: {
      en: 'Moon and stars',
      hi: 'चाँद और सितारे',
      ur: 'چاند اور ستارے',
      ar: 'القمر والنجوم',
    },
    areas: [
      rect(0, 0, 200, 200),
      moon(92, 84, 54),
      star(140, 66, 20, 8.4),
      star(40, 30, 10, 4.2),
      star(168, 26, 11, 4.6),
      star(174, 112, 10, 4.2),
      star(26, 130, 9, 3.8),
      'M0 176Q30 146 62 164Q86 138 118 160Q150 142 200 172V200H0Z',
      'M20 200Q36 176 62 184Q92 166 122 184Q158 172 182 200Z',
    ],
  },
  {
    id: 'kashti',
    title: { en: 'The ark', hi: 'कश्ती', ur: 'کشتی', ar: 'السفينة' },
    areas: [
      rect(0, 0, 200, 200),
      circle(38, 36, 16),
      'M128 40a10 10 0 0 1 18 -6a13 13 0 0 1 24 4a9 9 0 0 1 2 18H130a9 9 0 0 1 -2 -16Z',
      'M106 30V96H52Q92 74 106 30Z',
      'M112 42V96H150Q124 78 112 42Z',
      rect(106, 24, 6, 88),
      rect(70, 98, 74, 16),
      'M28 112H176L156 150H50Z',
      'M0 140Q16 130 32 140T64 140T96 140T128 140T160 140T200 140V200H0Z',
      'M0 166Q20 156 40 166T80 166T120 166T160 166T200 166V200H0Z',
    ],
    lines: 'M40 126H168M84 106H92M102 106H110M120 106H128',
  },
  {
    id: 'bagh',
    title: { en: 'Garden', hi: 'बाग़', ur: 'باغ', ar: 'الحديقة' },
    areas: [
      rect(0, 0, 200, 200),
      circle(170, 30, 17),
      'M0 140Q50 118 100 136T200 130V200H0Z',
      'M50 84H64V150H50Z',
      circle(38, 74, 22),
      circle(76, 74, 22),
      circle(57, 50, 26),
      ...[
        [44, 52],
        [68, 60],
        [40, 78],
        [74, 82],
      ].map(([x, y]) => circle(x, y, 5)),
      'M124 126H128V176H124Z',
      ...ring(6, a => petal(126, 122, 22, 9, a)),
      circle(126, 122, 7),
      'M170 142H173V182H170Z',
      ...ring(5, a => petal(171.5, 140, 17, 8, a)),
      circle(171.5, 140, 5.5),
      'M126 168Q136 150 150 158Q142 170 126 172Z',
    ],
  },
];

/** The paint box. */
export const PAINTS = [
  '#E5484D',
  '#F28C28',
  '#F7CE46',
  '#8CC152',
  '#2E8B57',
  '#3BAFA9',
  '#4FA3D1',
  '#2F5DA8',
  '#7B52AB',
  '#E57BA6',
  '#8A5A2B',
  '#2B2B2B',
];
