import { colors } from './theme';

/**
 * Background colours for the live screen, made at random: any hue round the colour wheel, any
 * of a range of saturations, but always exactly as dark as the app's own green, so the light
 * translation, the gold lines and the gold page frame read as well on every one.
 *
 * Darkness is measured as relative luminance (as in WCAG contrast), not HSL lightness: at the
 * same lightness a yellow is far brighter than a blue, so each colour's lightness is searched
 * for until it has the luminance wanted.
 */

/** A background: its hue in degrees, and the top, middle and bottom colours of its gradient. */
export type StageBack = { hue: number; colors: [string, string, string] };

/** The app's own green, first on the screen. */
export const GREEN_BACK: StageBack = {
  hue: 162,
  colors: [colors.primary, '#0F4D39', colors.primary],
};

// The luminance of the green's edge (#0B3D2E) and middle (#0F4D39).
const EDGE_LUMINANCE = 0.036;
const MID_LUMINANCE = 0.056;
/** Each new colour is at least this far round the wheel from the last, so the change shows. */
const MIN_HUE_STEP = 90;

type Rgb = [number, number, number];

/** sRGB relative luminance, channels from 0 to 1. */
export function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

/** The colour of this hue and saturation with the given luminance. */
function withLuminance(h: number, s: number, target: number): Rgb {
  // Luminance grows with lightness, so halve the range until it is found.
  let lo = 0;
  let hi = 0.6;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (luminance(hslToRgb(h, s, mid)) < target) lo = mid;
    else hi = mid;
  }
  return hslToRgb(h, s, lo);
}

export const toHex = (rgb: Rgb) =>
  `#${rgb.map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`;

export function hexToRgb(hex: string): Rgb {
  const channel = (i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
  return [channel(0), channel(1), channel(2)];
}

/** A new background at random, its hue well away from the last one's. */
export function randomStageBack(lastHue: number, random: () => number = Math.random): StageBack {
  const hue = (lastHue + MIN_HUE_STEP + random() * (360 - 2 * MIN_HUE_STEP)) % 360;
  const saturation = 0.3 + random() * 0.35;
  const edge = toHex(withLuminance(hue, saturation, EDGE_LUMINANCE));
  const mid = toHex(withLuminance(hue, saturation, MID_LUMINANCE));
  return { hue, colors: [edge, mid, edge] };
}
