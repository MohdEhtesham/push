import React, { memo, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polygon, Rect } from 'react-native-svg';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import { useCompass } from '../compass';
import { CompassIcon, PinIcon } from '../components/Icons';
import { Button, Card, Notice, UIText } from '../components/ui';
import { COMPASS, digits } from '../i18n';
import { distanceToKaaba, qiblaBearing, turnAngle } from '../qibla';
import { colors } from '../theme';

// Facing the Qibla once within 4°, and only "lost" again past 7°, so it does not flicker.
const ALIGN_IN = 4;
const ALIGN_OUT = 7;

export default function QiblaScreen() {
  const { t, lang, settings, prayer, locate } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const loading = prayer.status === 'loading';
  // While live (Stream mode or the app's own live), the distance would tell where the user is.
  const streaming = useStreaming();

  const coords = prayer.data
    ? { lat: prayer.data.lat, lon: prayer.data.lon }
    : settings.place?.mode === 'gps'
      ? { lat: settings.place.lat, lon: settings.place.lon }
      : null;

  const compass = useCompass(coords?.lat ?? null, coords?.lon ?? null);
  const bearing = coords ? qiblaBearing(coords.lat, coords.lon) : 0;
  const live = compass.supported === true && compass.heading !== null;
  const turn = live ? turnAngle(compass.heading as number, bearing) : null;

  const [aligned, setAligned] = useState(false);
  useEffect(() => {
    if (turn === null) {
      setAligned(false);
      return;
    }
    const off = Math.abs(turn);
    if (!aligned && off <= ALIGN_IN) {
      setAligned(true);
      Vibration.vibrate(60);
    } else if (aligned && off > ALIGN_OUT) {
      setAligned(false);
    }
  }, [turn, aligned]);

  const errorText =
    prayer.error === 'denied'
      ? t('locationDenied')
      : prayer.error === 'location'
        ? t('locationError')
        : prayer.error
          ? t('loadError')
          : null;

  if (!coords) {
    return (
      <View style={[styles.root, styles.empty]}>
        <CompassIcon size={64} color={colors.primary} />
        <UIText style={styles.need}>{t('qiblaNeedLocation')}</UIText>
        {errorText ? <Notice text={errorText} style={styles.noticeFlat} /> : null}
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Button label={t('useMyLocation')} icon={<PinIcon size={18} color={colors.white} />} onPress={locate} />
        )}
      </View>
    );
  }

  const km = Math.round(distanceToKaaba(coords.lat, coords.lon));
  const size = Math.min(width - 48, 320);
  const heading = live ? (compass.heading as number) : 0;
  const waiting = compass.supported !== false && !live;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <Text style={styles.title}>{t('qiblaDirection')}</Text>
      <Compass
        size={size}
        heading={heading}
        bearing={bearing}
        labels={COMPASS[lang]}
        aligned={aligned}
      />

      <View style={styles.status}>
        {waiting ? (
          <ActivityIndicator color={colors.primary} />
        ) : turn === null ? null : aligned ? (
          <View style={styles.facing}>
            <Text style={styles.facingText}>{t('facingQibla')}</Text>
          </View>
        ) : (
          <Text style={styles.turnText}>
            {turn > 0 ? t('turnRight', { d: Math.round(turn) }) : t('turnLeft', { d: Math.round(-turn) })}
          </Text>
        )}
      </View>

      <Text style={styles.degrees}>{digits(Math.round(bearing), lang)}°</Text>
      <Text style={styles.sub}>{t('fromNorth', { d: Math.round(bearing) })}</Text>
      {live ? <Text style={styles.sub}>{t('phoneFacing', { d: Math.round(heading) % 360 })}</Text> : null}
      {/* The distance would tell viewers of a live stream roughly where the user is. */}
      {streaming ? null : <Text style={styles.sub}>{t('distanceKaaba', { km })}</Text>}

      {live && compass.accuracy <= 1 ? <Notice text={t('calibrate')} style={styles.noticeFlat} /> : null}
      <Card style={styles.help}>
        <UIText style={styles.helpText}>
          {compass.supported === false ? t('qiblaNoSensor') : t('qiblaHelp')}
        </UIText>
      </Card>
      <Button
        variant="outline"
        label={t('useMyLocation')}
        icon={<PinIcon size={18} color={colors.primary} />}
        onPress={locate}
        disabled={loading}
        style={styles.full}
      />
    </ScrollView>
  );
}

/**
 * The dial turns against the phone's heading so N always points to real North, and the
 * needle points at the Qibla. The gold notch above the dial is "straight ahead"; the user is
 * facing the Qibla when the needle lines up with it.
 */
function Compass({
  size,
  heading,
  bearing,
  labels,
  aligned,
}: {
  size: number;
  heading: number;
  bearing: number;
  labels: [string, string, string, string];
  aligned: boolean;
}) {
  const c = size / 2;
  const r = c - 4;
  const notch = 16;
  // Label sizes differ a lot between languages ("N" vs "पश्चिम"), so each is measured once and
  // placed just inside the big tick at its direction, whatever angle the dial is at.
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  return (
    <View style={{ width: size, height: size + notch }}>
      <Svg width={size} height={notch}>
        <Polygon
          points={`${c - 10},0 ${c + 10},0 ${c},${notch - 2}`}
          fill={aligned ? colors.primary : colors.gold}
        />
      </Svg>
      <View style={{ width: size, height: size }}>
        <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${-heading}deg` }] }]}>
          <Dial size={size} aligned={aligned} />
        </View>
        {labels.map(label => (
          <Text
            key={`measure-${label}`}
            style={[styles.dir, styles.measure]}
            onLayout={e => {
              const { width: w, height: h } = e.nativeEvent.layout;
              setSizes(old => (old[label]?.w === w && old[label]?.h === h ? old : { ...old, [label]: { w, h } }));
            }}
          >
            {label}
          </Text>
        ))}
        {labels.map((label, i) => {
          const box = sizes[label];
          if (!box) return null;
          // Labels move round with the dial but stay upright, so they are always readable.
          const a = ((i * 90 - heading) * Math.PI) / 180;
          const sin = Math.sin(a);
          const cos = Math.cos(a);
          const reach = (Math.abs(sin) * box.w + Math.abs(cos) * box.h) / 2;
          const dist = r - TICK_INNER - 3 - reach;
          return (
            <Text
              key={i}
              style={[
                styles.dir,
                i === 0 && styles.north,
                { left: c + sin * dist - box.w / 2, top: c - cos * dist - box.h / 2 },
              ]}
            >
              {label}
            </Text>
          );
        })}
        <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${bearing - heading}deg` }] }]}>
          <Needle size={size} aligned={aligned} />
        </View>
      </View>
    </View>
  );
}

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
/** How far in from the rim the big N/E/S/W ticks reach. */
const TICK_INNER = 21;

// Memoised: only the wrapping View's rotation changes as the phone turns.
const Dial = memo(function Dial({ size, aligned }: { size: number; aligned: boolean }) {
  const c = size / 2;
  const r = c - 4;
  return (
    <Svg width={size} height={size}>
      <Circle
        cx={c}
        cy={c}
        r={r}
        fill={aligned ? colors.primarySoft : colors.card}
        stroke={aligned ? colors.primary : colors.gold}
        strokeWidth={aligned ? 4 : 3}
      />
      <Circle cx={c} cy={c} r={r * 0.5} fill="none" stroke={colors.border} strokeWidth={1} />
      {TICKS.map(d => {
        const major = d % 90 === 0;
        const len = major ? TICK_INNER - 5 : d % 30 === 0 ? 10 : 5;
        const a = ((d - 90) * Math.PI) / 180;
        const r1 = r - 5;
        const r2 = r - 5 - len;
        return (
          <Line
            key={d}
            x1={c + Math.cos(a) * r1}
            y1={c + Math.sin(a) * r1}
            x2={c + Math.cos(a) * r2}
            y2={c + Math.sin(a) * r2}
            stroke={d === 0 ? colors.danger : major ? colors.primary : '#B9B19C'}
            strokeWidth={major ? 2.5 : 1.2}
          />
        );
      })}
    </Svg>
  );
});

// Arrow and Kaaba stay inside the inner ring, so they never run into the N/E/S/W labels.
const Needle = memo(function Needle({ size, aligned }: { size: number; aligned: boolean }) {
  const c = size / 2;
  const r = c - 4;
  const color = aligned ? colors.primary : colors.primary2;
  const kaaba = c - r * 0.42; // centre of the Kaaba
  const half = 10;
  const tip = kaaba + half + 5;
  const base = tip + 14;
  return (
    <Svg width={size} height={size}>
      <Line x1={c} y1={c} x2={c} y2={base} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <Polygon points={`${c},${tip} ${c - 11},${base} ${c + 11},${base}`} fill={color} />
      <Rect x={c - half} y={kaaba - half} width={half * 2} height={half * 2} rx={2} fill="#1C1C1C" />
      <Rect x={c - half} y={kaaba - half + 5} width={half * 2} height={4} fill={colors.gold} />
      <Circle cx={c} cy={c} r={9} fill={colors.gold} stroke={colors.white} strokeWidth={3} />
    </Svg>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  empty: { alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 },
  need: { textAlign: 'center', fontSize: 16, color: colors.text, lineHeight: 24 },
  noticeFlat: { marginHorizontal: 0, marginTop: 0, alignSelf: 'stretch' },
  content: { alignItems: 'center', padding: 24, gap: 10 },
  title: { fontSize: 18, fontWeight: '800', color: colors.primary, marginBottom: 4 },
  status: { minHeight: 40, justifyContent: 'center', marginTop: 8 },
  facing: { backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 },
  facingText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  turnText: { color: colors.primary, fontSize: 18, fontWeight: '700' },
  degrees: { fontSize: 40, fontWeight: '800', color: colors.primary },
  sub: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  help: { marginTop: 12, alignSelf: 'stretch' },
  helpText: { fontSize: 14.5, lineHeight: 23, color: colors.text },
  full: { alignSelf: 'stretch', marginTop: 6 },
  dir: {
    position: 'absolute',
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  north: { color: colors.danger },
  measure: { left: 0, top: 0, opacity: 0 },
});
