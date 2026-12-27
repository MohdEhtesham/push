import { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#0B3D2E',
  primary2: '#155C44',
  primarySoft: '#E5EFEA',
  gold: '#C9A24B',
  goldSoft: '#F6EDD5',
  bg: '#F7F4EC',
  card: '#FFFFFF',
  text: '#18231D',
  muted: '#66716B',
  border: '#E7E0CC',
  danger: '#A4282A',
  white: '#FFFFFF',
  /** The deepest green, at the top of the big headers. */
  ink: '#062A1F',
  /** Gold that reads well on the dark green. */
  goldLight: '#E8CF8E',
  /** Warm paper behind Arabic text. */
  cream: '#FCF8EE',
  /** A gold hairline. */
  goldLine: 'rgba(201,162,75,0.45)',
};

/** The big green headers: from the deepest green down to the lighter one. */
export const HERO = [colors.ink, colors.primary, colors.primary2];

export const shadow: ViewStyle = {
  elevation: 2,
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
};

/** Alignment for a block of text written in a right-to-left or left-to-right script. */
export function dirText(rtl: boolean): TextStyle {
  return rtl
    ? { textAlign: 'right', writingDirection: 'rtl' }
    : { textAlign: 'left', writingDirection: 'ltr' };
}

/** Amiri Quran (SIL Open Font License), bundled in android/app/src/main/assets/fonts. */
export const QURAN_FONT = 'AmiriQuran';

/** Arabic needs extra line height so the diacritics are not clipped on Android. */
export function arabicStyle(size: number): TextStyle {
  return {
    fontSize: size,
    lineHeight: Math.round(size * 1.95),
    color: colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  };
}

// Amiri Quran, in em: the font's ascent and descent, and how far its marks really reach.
const AMIRI = { ascent: 1.815, descent: 0.634, inkTop: 1.57, inkBottom: 0.82 };

/**
 * Quran text in the Amiri Quran typeface. A line height below the font's own shrinks the line
 * box equally above and below, and Android cuts off what a text view draws outside its box, so
 * the lowest marks of the last line (and the highest of the first) would be lost. Padding gives
 * them that room.
 */
export function quranStyle(size: number, lineEm = 2.1): TextStyle {
  const half = (lineEm - AMIRI.ascent - AMIRI.descent) / 2;
  return {
    ...arabicStyle(size),
    fontFamily: QURAN_FONT,
    lineHeight: Math.round(size * lineEm),
    paddingTop: Math.ceil(size * Math.max(0.05, AMIRI.inkTop - AMIRI.ascent - half)),
    paddingBottom: Math.ceil(size * Math.max(0.05, AMIRI.inkBottom - AMIRI.descent - half)),
  };
}
