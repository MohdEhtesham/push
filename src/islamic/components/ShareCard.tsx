import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PixelRatio,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { CardText, Look, nextFit, seeThrough, ShapeId, SHAPES } from '../card';
import { arabicStyle, quranStyle } from '../theme';
import { Divider } from './Ornament';
import { WaqiaArt } from './WaqiaArt';

/** A card is laid out at its real size, in the picture's own pixels, and shown smaller. */
const px = (n: number) => n / PixelRatio.get();

const APP = 'IslamicNoor';

type Common = {
  /** The name the native side finds it by (picture.ts). */
  id: string;
  shape: ShapeId;
  look: Look;
  /** How wide it shows on the page. */
  width: number;
  /** Told whether the text fits, each time it has settled. */
  onFit: (fits: boolean) => void;
};

/** A verse, a hadith or a dua: Arabic, meaning and source. `art` is a drawing behind it. */
export function TextCard({
  text,
  arabic,
  meaning,
  art,
  ...c
}: Common & {
  text: CardText;
  arabic: boolean;
  meaning: boolean;
  art: string | null;
}) {
  const { look, shape } = c;
  const { h } = SHAPES[shape];
  const thumb = shape === 'thumb';
  const side = thumb ? 84 : 96;
  const kicker = thumb ? 30 : 38;
  // Room for the text: between the name at the top and the source at the foot.
  const top = thumb ? 118 : shape === 'story' ? 250 : 168;
  const foot =
    (thumb ? 132 : shape === 'story' ? 250 : 190) +
    (text.credit && meaning ? 30 : 0);
  const blocks = text.blocks
    .map(b => ({
      ...b,
      ar: arabic || !b.text ? b.ar : undefined,
      text: meaning || !b.ar ? b.text : undefined,
    }))
    .filter(b => b.ar || b.text);
  const big = shape === 'story' ? 84 : thumb ? 62 : 74;
  const small = shape === 'story' ? 50 : thumb ? 38 : 44;
  return (
    <Sheet {...c} art={art} veil={0.8}>
      <View
        style={[
          styles.top,
          { top: px(thumb ? 52 : shape === 'story' ? 130 : 78) },
        ]}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.kicker,
            {
              color: look.gold,
              fontSize: px(kicker),
              lineHeight: px(kicker * 1.7),
              paddingHorizontal: px(side),
            },
          ]}
        >
          {text.kicker}
        </Text>
      </View>
      <Fit
        key={`${shape}/${arabic}/${meaning}/${JSON.stringify(blocks)}`}
        room={px(h - top - foot)}
        onFit={c.onFit}
        most={largest(blocks)}
        style={{ top: px(top), left: px(side), right: px(side) }}
      >
        {fit =>
          blocks.map((b, i) => (
            <View key={i} style={{ marginTop: px(i ? 34 * fit : 0) }}>
              {b.ar ? (
                <Text
                  allowFontScaling={false}
                  style={[
                    b.quran
                      ? quranStyle(px(big * fit))
                      : arabicStyle(px(big * 0.82 * fit)),
                    styles.center,
                    { color: look.ar },
                  ]}
                >
                  {b.ar}
                </Text>
              ) : null}
              {b.times ? (
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.center,
                    styles.times,
                    {
                      color: look.gold,
                      fontSize: px(small * 0.8 * fit),
                      lineHeight: px(small * 1.4 * fit),
                    },
                  ]}
                >
                  {b.times}
                </Text>
              ) : null}
              {b.ar && b.text ? (
                <Divider
                  color={look.gold}
                  line={px(150)}
                  star={px(34)}
                  style={{ marginVertical: px(26 * fit) }}
                />
              ) : null}
              {b.text ? (
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.center,
                    text.rtl ? styles.rtl : styles.ltr,
                    {
                      color: look.text,
                      fontSize: px(small * (text.rtl ? 1.1 : 1) * fit),
                      lineHeight: px(small * (text.rtl ? 2 : 1.6) * fit),
                    },
                  ]}
                >
                  {b.text}
                </Text>
              ) : null}
            </View>
          ))
        }
      </Fit>
      <View
        style={[
          styles.foot,
          {
            bottom: px(thumb ? 46 : shape === 'story' ? 124 : 74),
            paddingHorizontal: px(side),
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[
            styles.source,
            {
              color: look.gold,
              fontSize: px(thumb ? 28 : 33),
              lineHeight: px(thumb ? 44 : 52),
            },
          ]}
        >
          {text.source}
        </Text>
        {text.credit && meaning ? (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.center,
              styles.faint,
              { color: look.text, fontSize: px(19), lineHeight: px(30) },
            ]}
          >
            {text.credit}
          </Text>
        ) : null}
        <AppName look={look} />
      </View>
    </Sheet>
  );
}

/** A few words fill a card better in larger letters. */
const largest = (blocks: { ar?: string; text?: string }[]) => {
  const n = blocks.reduce(
    (sum, b) => sum + (b.ar?.length ?? 0) + (b.text?.length ?? 0),
    0,
  );
  return n < 110 ? 1.4 : n < 220 ? 1.2 : 1;
};

/** Words of the user may be in any script: Urdu and Arabic run from the right. */
const RTL_LETTER = /[\u0590-\u08ff\ufb1d-\ufefc]/;

/** A name in large letters beside, or under, a picture: a story's, or the user's own words. */
export function Poster({
  title,
  line,
  note,
  live,
  art,
  ...c
}: Common & {
  title: string;
  /** A smaller line above the title. */
  line: string;
  /** Under the title, on the upright cards: a story's lesson. */
  note?: string;
  /** The red LIVE sign. */
  live: boolean;
  art: string;
}) {
  const { look, shape } = c;
  const { w, h } = SHAPES[shape];
  const thumb = shape === 'thumb';
  // The picture: the right part of a thumbnail, the upper part of the others.
  const pic = thumb
    ? { left: w * 0.52, top: 0, width: w * 0.48, height: h }
    : {
        left: 0,
        top: 0,
        width: w,
        height: h * (shape === 'story' ? 0.52 : 0.54),
      };
  const big = thumb ? 104 : shape === 'story' ? 112 : 92;
  const room = thumb
    ? { left: 64, right: w * 0.48 - 40, top: 70, height: h - 160 }
    : {
        left: 84,
        right: 84,
        top: pic.height - 10,
        height: h - pic.height - (shape === 'story' ? 180 : 110),
      };
  const ground = thumb ? look.bg[0] : look.bg[1];
  const way = (s: string) => [
    RTL_LETTER.test(s) ? styles.rtl : styles.ltr,
    !thumb ? styles.center : RTL_LETTER.test(s) ? styles.end : styles.start,
  ];
  return (
    <Sheet {...c} art={null} veil={0}>
      <View
        style={[
          styles.pic,
          {
            left: px(pic.left),
            top: px(pic.top),
            width: px(pic.width),
            height: px(pic.height),
          },
        ]}
      >
        <WaqiaArt art={art} cover />
        <LinearGradient
          colors={[ground, seeThrough(ground, 0.35), seeThrough(ground, 0)]}
          start={thumb ? { x: 0, y: 0 } : { x: 0, y: 1 }}
          end={thumb ? { x: 0.45, y: 0 } : { x: 0, y: 0.55 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <Frame shape={shape} color={look.gold} />
      <Fit
        key={`${shape}/${title}/${line}/${note ?? ''}`}
        room={px(room.height)}
        onFit={c.onFit}
        style={{
          top: px(room.top),
          left: px(room.left),
          right: px(room.right),
        }}
      >
        {fit => (
          <>
            {line ? (
              <Text
                allowFontScaling={false}
                style={[
                  way(line),
                  styles.bold,
                  {
                    color: look.gold,
                    fontSize: px(big * 0.4 * fit),
                    lineHeight: px(big * 0.66 * fit),
                  },
                ]}
              >
                {line}
              </Text>
            ) : null}
            <Text
              allowFontScaling={false}
              style={[
                way(title),
                styles.heavy,
                {
                  color: look.ar,
                  fontSize: px(big * fit),
                  lineHeight: px(big * 1.36 * fit),
                },
              ]}
            >
              {title}
            </Text>
            {note && !thumb ? (
              <>
                <Divider
                  color={look.gold}
                  line={px(150)}
                  star={px(34)}
                  style={{ marginVertical: px(24 * fit) }}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.center,
                    {
                      color: look.text,
                      fontSize: px(big * 0.42 * fit),
                      lineHeight: px(big * 0.68 * fit),
                    },
                  ]}
                >
                  {note}
                </Text>
              </>
            ) : null}
          </>
        )}
      </Fit>
      {live ? (
        <View
          style={[
            styles.live,
            {
              top: px(thumb ? 52 : 64),
              right: px(thumb ? 56 : 64),
              borderRadius: px(16),
              paddingHorizontal: px(26),
              paddingVertical: px(8),
              gap: px(14),
            },
          ]}
        >
          <View
            style={[
              styles.dot,
              { width: px(20), height: px(20), borderRadius: px(10) },
            ]}
          />
          <Text
            allowFontScaling={false}
            style={[
              styles.heavy,
              styles.liveText,
              { fontSize: px(44), lineHeight: px(60) },
            ]}
          >
            LIVE
          </Text>
        </View>
      ) : null}
      <View
        style={[
          thumb ? styles.nameStart : styles.foot,
          thumb
            ? { bottom: px(42), left: px(64) }
            : { bottom: px(shape === 'story' ? 84 : 46) },
        ]}
      >
        <AppName look={look} />
      </View>
    </Sheet>
  );
}

const AppName = ({ look }: { look: Look }) => (
  <Text
    allowFontScaling={false}
    style={[
      styles.center,
      styles.app,
      {
        color: look.text,
        fontSize: px(22),
        lineHeight: px(34),
        letterSpacing: px(3),
      },
    ]}
  >
    {APP}
  </Text>
);

/** The ground of a card, at its real size, inside a box of the size it shows at. */
function Sheet({
  id,
  shape,
  look,
  width,
  art,
  veil,
  children,
}: Common & {
  art: string | null;
  /** How much of the ground's colour lies over the drawing. */
  veil: number;
  children: React.ReactNode;
}) {
  const w = px(SHAPES[shape].w);
  const h = px(SHAPES[shape].h);
  const scale = width / w;
  return (
    <View style={[styles.window, { width, height: h * scale }]}>
      <View
        nativeID={id}
        collapsable={false}
        style={[
          styles.sheet,
          {
            width: w,
            height: h,
            backgroundColor: look.bg[1],
            // Shrunk about its middle, then moved back to the corner.
            transform: [
              { translateX: (w * (scale - 1)) / 2 },
              { translateY: (h * (scale - 1)) / 2 },
              { scale },
            ],
          },
        ]}
      >
        {art ? <WaqiaArt art={art} cover /> : null}
        <LinearGradient
          colors={art ? look.bg.map(c => seeThrough(c, veil)) : look.bg}
          style={StyleSheet.absoluteFill}
        />
        {/* A poster draws its own frame, over its picture. */}
        {veil ? <Frame shape={shape} color={look.gold} /> : null}
        {children}
      </View>
    </View>
  );
}

/** An eight-pointed star of two squares, about a point. */
const star = (x: number, y: number, r: number) =>
  [0, 45]
    .map(turn => {
      const p = [0, 1, 2, 3].map(i => {
        const a = ((turn + i * 90) * Math.PI) / 180;
        return `${(x + r * Math.cos(a)).toFixed(1)} ${(
          y +
          r * Math.sin(a)
        ).toFixed(1)}`;
      });
      return `M${p.join('L')}Z`;
    })
    .join('');

/** Two gold rules with a star at each corner. It keeps still, unlike the app's GoldFrame. */
function Frame({ shape, color }: { shape: ShapeId; color: string }) {
  const { w, h } = SHAPES[shape];
  const a = 26;
  const b = 40;
  return (
    <Svg
      width={px(w)}
      height={px(h)}
      viewBox={`0 0 ${w} ${h}`}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <G fill="none" stroke={color}>
        <Rect
          x={a}
          y={a}
          width={w - 2 * a}
          height={h - 2 * a}
          rx={34}
          strokeWidth={4}
          opacity={0.85}
        />
        <Rect
          x={b}
          y={b}
          width={w - 2 * b}
          height={h - 2 * b}
          rx={24}
          strokeWidth={1.6}
          opacity={0.6}
        />
        {[
          [b, b],
          [w - b, b],
          [b, h - b],
          [w - b, h - b],
        ].map(([x, y]) => (
          <Path
            key={`${x}/${y}`}
            d={star(x, y, 22)}
            fill={color}
            stroke="none"
          />
        ))}
      </G>
    </Svg>
  );
}

/** Its text as large as there is room for: drawn, measured, and drawn smaller until it fits. */
function Fit({
  room,
  style,
  onFit,
  most = 1,
  children,
}: {
  room: number;
  /** The size to begin with: short texts may be larger than usual. */
  most?: number;
  style: { top: number; left: number; right: number };
  onFit: (fits: boolean) => void;
  children: (fit: number) => React.ReactNode;
}) {
  const [fit, setFit] = useState(most);
  const [settled, setSettled] = useState(false);
  const tell = useRef(onFit);
  tell.current = onFit;
  const measure = (e: LayoutChangeEvent) => {
    const { height } = e.nativeEvent.layout;
    const next = nextFit(fit, height, room + 1);
    if (next !== fit) return setFit(next);
    setSettled(true);
    tell.current(height <= room + 1);
  };
  // Until it has settled the picture may not be taken.
  useEffect(() => tell.current(false), []);
  return (
    <View style={[styles.fit, style, { height: room }]}>
      {/* A new view for each size: one that came out as tall as before would tell nothing. */}
      <View key={fit} onLayout={measure} style={settled ? null : styles.hidden}>
        {children(fit)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden', alignSelf: 'center' },
  sheet: { position: 'absolute', top: 0, left: 0, overflow: 'hidden' },
  pic: { position: 'absolute', overflow: 'hidden' },
  fit: { position: 'absolute', justifyContent: 'center', overflow: 'hidden' },
  hidden: { opacity: 0 },
  top: { position: 'absolute', left: 0, right: 0 },
  foot: { position: 'absolute', left: 0, right: 0 },
  nameStart: { position: 'absolute' },
  center: { textAlign: 'center', alignSelf: 'stretch' },
  start: { textAlign: 'left', alignSelf: 'stretch' },
  end: { textAlign: 'right', alignSelf: 'stretch' },
  rtl: { writingDirection: 'rtl' },
  ltr: { writingDirection: 'ltr' },
  kicker: { textAlign: 'center', alignSelf: 'stretch', fontWeight: '700' },
  times: { fontWeight: '700' },
  source: { textAlign: 'center', alignSelf: 'stretch', fontWeight: '700' },
  faint: { opacity: 0.75 },
  app: { opacity: 0.7, fontWeight: '600' },
  bold: { fontWeight: '700' },
  heavy: { fontWeight: '900' },
  live: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D32F2F',
  },
  dot: { backgroundColor: '#FFFFFF' },
  liveText: { color: '#FFFFFF' },
});
