import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string };

// Simple line icons drawn for this app (no third-party icon set).
const base = (size: number, children: React.ReactNode) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
);

export const BookIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinejoin="round">
      <Path d="M12 6.5C9.8 5 7 4.6 3.5 5.2v13c3.5-.6 6.3-.2 8.5 1.3 2.2-1.5 5-1.9 8.5-1.3v-13C17 4.6 14.2 5 12 6.5Z" />
      <Path d="M12 6.5v13" />
    </G>,
  );

export const ScrollIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7 3.5h11a2 2 0 0 1 2 2v1.5h-4" />
      <Path d="M16 5.5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V17h10" />
      <Path d="M7 3.5a2 2 0 0 0-2 2V17" />
      <Path d="M8.5 9h4.5M8.5 12.5h4.5" />
    </G>,
  );

export const ClockIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round">
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 7.5V12l3 2" />
    </G>,
  );

export const BellIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5Z" />
      <Path d="M12 5.5V4M10 20.5a2.2 2.2 0 0 0 4 0" />
    </G>,
  );

export const MoonIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinejoin="round">
      <Path d="M13.5 4a8 8 0 1 0 6.3 11.6A6.6 6.6 0 0 1 13.5 4Z" />
      <Path d="m18 5 .8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2L18 5Z" strokeWidth={1.2} />
    </G>,
  );

export const CompassIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinejoin="round">
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="m14.8 9.2-1.6 4-4 1.6 1.6-4 4-1.6Z" />
    </G>,
  );

export const BeadsIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.5}>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        return <Circle key={i} cx={12 + Math.cos(a) * 7} cy={10 + Math.sin(a) * 7} r={1.4} />;
      })}
      <Path d="M12 17v4" strokeLinecap="round" />
    </G>,
  );

export const StarIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.6} strokeLinejoin="round">
      <Rect x={6} y={6} width={12} height={12} />
      <Rect x={6} y={6} width={12} height={12} transform="rotate(45 12 12)" />
    </G>,
  );

export const GlobeIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.6}>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z" />
    </G>,
  );

export const InfoIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round">
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 11v5M12 8h.01" />
    </G>,
  );

export const PinIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7}>
      <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <Circle cx={12} cy={10} r={2.3} />
    </G>,
  );

export const ShareIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 15V4M8 7.5 12 3.5l4 4" />
      <Path d="M6 11H5v9h14v-9h-1" />
    </G>,
  );

export const ChevronIcon = ({ size = 24, color = '#000', flip = false }: P & { flip?: boolean }) =>
  base(
    size,
    <Path
      d={flip ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'}
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  );

export const ListIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <Path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <Circle cx={4.5} cy={6.5} r={1.1} fill={color} />
      <Circle cx={4.5} cy={12} r={1.1} fill={color} />
      <Circle cx={4.5} cy={17.5} r={1.1} fill={color} />
    </G>,
  );

/** Two opposed arrows: switch between two things. */
export const SwapIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8h15M15 4.5 18.5 8 15 11.5" />
      <Path d="M20 16H5M9 12.5 5.5 16 9 19.5" />
    </G>,
  );

/* Player controls for the live recitation (filled, so they read well over the dark stage). */

export const PlayIcon = ({ size = 24, color = '#000' }: P) =>
  base(size, <Path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2Z" fill={color} />);

export const PauseIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G fill={color}>
      <Rect x={6} y={4.5} width={4.2} height={15} rx={1.2} />
      <Rect x={13.8} y={4.5} width={4.2} height={15} rx={1.2} />
    </G>,
  );

export const StopIcon = ({ size = 24, color = '#000' }: P) =>
  base(size, <Rect x={5.5} y={5.5} width={13} height={13} rx={2} fill={color} />);

/** Skip to the next item; flipped for right-to-left layouts. */
export const NextIcon = ({ size = 24, color = '#000', flip = false }: P & { flip?: boolean }) =>
  base(
    size,
    <G fill={color} transform={flip ? 'translate(24 0) scale(-1 1)' : undefined}>
      <Path d="M5 5.6v12.8a.8.8 0 0 0 1.2.7l9.4-6.4a.8.8 0 0 0 0-1.4L6.2 4.9A.8.8 0 0 0 5 5.6Z" />
      <Rect x={16.6} y={5} width={2.6} height={14} rx={1} />
    </G>,
  );

/** An eye, struck through when `off`: show or hide a secret. */
export const EyeIcon = ({ size = 24, color = '#000', off = false }: P & { off?: boolean }) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <Circle cx={12} cy={12} r={3} />
      {off ? <Path d="M4 4l16 16" /> : null}
    </G>,
  );

/** A phone standing up with a play mark: the vertical video live. */
export const VideoIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinejoin="round">
      <Rect x={6.5} y={2.5} width={11} height={19} rx={2.4} />
      <Path d="M10.6 9.3v5.4l4.2-2.7-4.2-2.7Z" fill={color} />
    </G>,
  );

/** An open book under a crescent: the stories from the Quran. */
export const StoriesIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round">
      <Path d="M12 10.2c-2-1.2-4.6-1.5-8-1v10c3.4-.5 6-.2 8 1 2-1.2 4.6-1.5 8-1v-10c-3.4-.5-6-.2-8 1Z" />
      <Path d="M12 10.2v10" />
      <Path d="M12.9 2.6a2.6 2.6 0 1 0 1.7 4.4 2.1 2.1 0 0 1-1.7-4.4Z" />
    </G>,
  );

/** Sound waves from a speaker: the recitation. */
export const SoundIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
      <Path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </G>,
  );

export const SearchIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Path d="M15.5 15.5 20 20" />
    </G>,
  );

/** A Latin "A" beside a few strokes of another script: the translation. */
export const TranslateIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 19 7.5 7 12 19" />
      <Path d="M4.6 15h5.8" />
      <Path d="M13.5 6.5h7M17 4.5v2" />
      <Path d="M19.5 6.5c-.6 3.4-2.6 6.2-5.5 8" />
      <Path d="M15.8 10.2c1.2 1.9 2.9 3.4 4.7 4.3" />
    </G>,
  );

export const PictureIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3.5} y={4.5} width={17} height={15} rx={2.5} />
      <Circle cx={8.5} cy={9.5} r={1.6} />
      <Path d="M4 17l5-4.5 3.2 2.8L16 11.5l4.5 4" />
    </G>,
  );

export const BookmarkIcon = ({ size = 24, color = '#000', on = false }: P & { on?: boolean }) =>
  base(
    size,
    <Path
      d="M6.5 4h11a1 1 0 0 1 1 1v15.2L12 15.8l-6.5 4.4V5a1 1 0 0 1 1-1Z"
      fill={on ? color : 'none'}
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />,
  );

export const CheckIcon = ({ size = 24, color = '#000' }: P) =>
  base(
    size,
    <Path
      d="M5 12.8l4.6 4.6L19.2 7"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  );
