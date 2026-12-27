import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import { PauseIcon, PlayIcon } from '../components/Icons';
import { useReduceMotion } from '../components/Motion';
import { Button, Chip, PatternBg, Row } from '../components/ui';
import { groupedNumber } from '../format';
import { DHIKR, digits } from '../i18n';
import { useKeepAwake } from '../keepAwake';
import { autoDelay, nextCount, setTasbihOpen, TASBIH_PACES } from '../tasbih';
import { colors } from '../theme';
import type { TasbihState } from '../types';

const TARGETS = [33, 99, 100, 0];

/** How often the count is handed to the settings (and so saved on the phone) while it changes. */
const SAVE_EVERY_MS = 2000;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function TasbihScreen() {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const streaming = useStreaming();
  const focused = useIsFocused();
  // Counted locally so fast taps never lose a count; handed to the settings every 2 s, and at
  // once when the page or the app is left, so the next time goes on from the same number.
  const [tb, setTb] = useState<TasbihState>(settings.tasbih);
  const auto = settings.tasbihAuto;
  const pace = settings.tasbihPace;
  // Who made the last count: only a finger's tap makes the phone vibrate.
  const by = useRef<'tap' | 'auto'>('tap');

  // The live's control sheet offers the counting while this page is in front.
  useFocusEffect(
    useCallback(() => {
      setTasbihOpen(true);
      return () => setTasbihOpen(false);
    }, []),
  );

  const latest = useRef(tb);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    latest.current = tb;
    if (saveTimer.current) return; // one is on its way, and takes the latest count
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      update({ tasbih: latest.current });
    }, SAVE_EVERY_MS);
  }, [tb, update]);
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = null;
      update({ tasbih: latest.current });
    };
    const sub = AppState.addEventListener('change', s => s !== 'active' && flush());
    return () => {
      sub.remove();
      flush();
    };
  }, [update]);

  // Counting by itself: a count after each gap, while the page is in front. A tap meanwhile
  // starts the gap again, as a hand would.
  const running = auto && focused;
  useKeepAwake(running);
  const roundDone = tb.target > 0 && tb.count >= tb.target;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => {
      by.current = 'auto';
      setTb(nextCount);
    }, autoDelay(pace, Math.random(), roundDone));
    return () => clearTimeout(id);
  }, [running, pace, roundDone, tb.total, tb.count]);

  const tap = () => {
    by.current = 'tap';
    setTb(nextCount);
  };
  const toggleAuto = () => update({ tasbihAuto: !auto });
  const holdToggle = () => {
    Vibration.vibrate(30);
    toggleAuto();
  };

  const d = DHIKR[tb.dhikr] ?? DHIKR[0];
  const done = tb.target > 0 && tb.count === tb.target;
  const size = Math.min(width - 64, 280);
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const progress = tb.target > 0 ? Math.min(1, tb.count / tb.target) : 0;

  // Motion on every count, a tap's or its own alike: the disc dips as if pressed, the number
  // springs, a gold ring spreads out, and the beads move on by one.
  const beat = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(1)).current;
  const burst = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(progress)).current;
  const lastTotal = useRef(tb.total);
  useEffect(() => {
    const grew = tb.total > lastTotal.current;
    lastTotal.current = tb.total;
    if (!grew) return;
    if (by.current === 'tap') Vibration.vibrate(done ? [0, 70, 90, 70] : 12);
    if (reduce) return;
    beat.setValue(0);
    Animated.sequence([
      Animated.timing(beat, { toValue: 1, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(beat, { toValue: 0, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
    ]).start();
    wave.setValue(0);
    Animated.timing(wave, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(
      ({ finished }) => finished && slide.setValue(0),
    );
    if (done) {
      burst.setValue(0);
      Animated.timing(burst, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }
  }, [tb.total, done, reduce, beat, wave, burst, slide]);

  // The progress ring fills smoothly and empties at once for a new round.
  const shown = useRef(progress);
  useEffect(() => {
    const back = progress < shown.current;
    shown.current = progress;
    if (back || reduce) ring.setValue(progress);
    else Animated.timing(ring, { toValue: progress, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [progress, reduce, ring]);

  const discScale = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 0.965] });
  const numberScale = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <Text style={styles.dhikrAr}>{d.ar}</Text>
      {d.meaning[lang] ? <Text style={styles.meaning}>{d.meaning[lang]}</Text> : null}

      <View style={[styles.counterBox, { width: size, height: size }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.wave,
            {
              borderRadius: size / 2,
              opacity: wave.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.6, 0] }),
              transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.burst,
            {
              borderRadius: size / 2,
              opacity: burst.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
              transform: [{ scale: burst.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
            },
          ]}
        />
        <Animated.View style={{ transform: [{ scale: discScale }] }}>
          <Pressable
            onPress={tap}
            onLongPress={holdToggle}
            delayLongPress={700}
            style={[styles.counter, { width: size, height: size, borderRadius: size / 2 }]}
            android_ripple={{ color: 'rgba(255,255,255,0.18)', borderless: true, radius: size / 2 }}
            accessibilityRole="button"
            accessibilityLabel={t('tapToCount')}
          >
            <LinearGradient
              colors={[colors.primary2, colors.primary]}
              style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
            />
            <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: size / 2 }]}>
              <PatternBg id="tasbihPattern" opacity={0.1} />
            </View>
            <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
              <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(246,237,213,0.18)" strokeWidth={8} fill="none" />
              {tb.target > 0 ? (
                <AnimatedCircle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={colors.gold}
                  strokeWidth={8}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${circ} ${circ}`}
                  strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [circ, 0] })}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              ) : null}
            </Svg>
            <Animated.Text
              style={[styles.count, { maxWidth: size * 0.78, transform: [{ scale: numberScale }] }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {groupedNumber(tb.count, lang)}
            </Animated.Text>
            {tb.target > 0 ? <Text style={styles.of}>/ {digits(tb.target, lang)}</Text> : null}
            <Text style={[styles.hint, done && styles.hintDone]}>{done ? t('targetDone') : t('tapToCount')}</Text>
          </Pressable>
        </Animated.View>
      </View>

      <BeadString slide={slide} width={Math.min(width - 48, 320)} />

      {/* Under the counter, not at the top: during a screen share the YouTube app's floating
          controls lie over the top of the page and take the taps there. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsRow}
        contentContainerStyle={styles.chips}
      >
        {DHIKR.map((x, i) => (
          <Chip
            key={x.ar}
            label={x.label[lang]}
            active={tb.dhikr === i}
            onPress={() => setTb(p => ({ ...p, dhikr: i, count: 0, round: 1 }))}
          />
        ))}
      </ScrollView>

      <Row style={[styles.statsCard, { width: Math.min(width - 32, 360) }]}>
        <View style={styles.statTile}>
          <Text style={styles.statLabel}>{t('roundLabel')}</Text>
          <Text style={styles.roundValue}>{groupedNumber(tb.round, lang)}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={[styles.statTile, styles.totalTile]}>
          <Text style={styles.statLabel}>{t('total')}</Text>
          <Text style={styles.totalValue} numberOfLines={1} adjustsFontSizeToFit>
            {groupedNumber(tb.total, lang)}
          </Text>
        </View>
      </Row>

      <Text style={styles.sectionLabel}>{t('target')}</Text>
      <Row style={styles.targets}>
        {TARGETS.map(n => (
          <Chip
            key={n}
            label={n ? digits(n, lang) : '∞'}
            active={tb.target === n}
            onPress={() => setTb(p => ({ ...p, target: n, count: 0, round: 1 }))}
          />
        ))}
      </Row>

      <Button
        variant="outline"
        label={t('reset')}
        onPress={() => setTb(p => ({ ...p, count: 0, round: 1, total: 0 }))}
        style={styles.reset}
      />

      {/* Not on a live: nothing on the screen says the tasbih counts by itself. */}
      {!streaming ? (
        <View style={styles.autoBox}>
          <Button
            variant={auto ? 'primary' : 'outline'}
            label={auto ? t('tasbihAutoStop') : t('tasbihAutoStart')}
            icon={
              auto ? (
                <PauseIcon size={18} color={colors.white} />
              ) : (
                <PlayIcon size={18} color={colors.primary} />
              )
            }
            onPress={toggleAuto}
            style={styles.autoButton}
          />
          <Text style={styles.sectionLabel}>{t('tasbihPace')}</Text>
          <Row style={styles.targets}>
            {TASBIH_PACES.map(p => (
              <Chip
                key={p.id}
                label={t(p.label)}
                active={pace === p.id}
                onPress={() => update({ tasbihPace: p.id })}
              />
            ))}
          </Row>
          <Text style={styles.note}>{t('tasbihAutoNote')}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const BEAD = 18;
const BEAD_GAP = 30;

/**
 * A string of tasbih beads that moves on by one bead at every count, the bead under the gold
 * mark swelling as it passes. The beads are all alike, so after each step the string can jump
 * back to where it started without it showing.
 */
function BeadString({ slide, width }: { slide: Animated.Value; width: number }) {
  const half = width / 2;
  const side = Math.ceil(half / BEAD_GAP) + 1;
  // How close a bead `x` from the middle is to the mark (1 on it), and to the ends (0 past them).
  const near = (x: number) => Math.max(0, 1 - Math.abs(x) / BEAD_GAP);
  const inside = (x: number) => Math.max(0, Math.min(1, (half - Math.abs(x)) / BEAD_GAP));
  const beads = [];
  for (let i = -side; i <= side + 1; i++) {
    const x0 = i * BEAD_GAP;
    const x1 = x0 - BEAD_GAP;
    const along = (a: number, b: number) => slide.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
    beads.push(
      <Animated.View
        key={i}
        style={[
          styles.bead,
          {
            left: half - BEAD / 2,
            opacity: along(inside(x0), inside(x1)),
            transform: [{ translateX: along(x0, x1) }, { scale: along(1 + 0.45 * near(x0), 1 + 0.45 * near(x1)) }],
          },
        ]}
      >
        <Animated.View style={[styles.beadGold, { opacity: along(near(x0), near(x1)) }]} />
      </Animated.View>,
    );
  }
  return (
    <View style={[styles.beads, { width }]} pointerEvents="none">
      <View style={styles.thread} />
      {beads}
      <View style={[styles.mark, { left: half - 5 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { alignItems: 'center', paddingTop: 14, gap: 12 },
  chipsRow: { flexGrow: 0, alignSelf: 'stretch' },
  chips: { flexGrow: 1, justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  dhikrAr: {
    fontSize: 34,
    lineHeight: 66,
    color: colors.primary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  meaning: { fontSize: 15, color: colors.muted, textAlign: 'center', paddingHorizontal: 24, lineHeight: 24 },
  counterBox: { alignItems: 'center', justifyContent: 'center', marginVertical: 18 },
  wave: { ...StyleSheet.absoluteFillObject, borderWidth: 3, borderColor: colors.gold },
  burst: { ...StyleSheet.absoluteFillObject, borderWidth: 6, borderColor: colors.goldLight },
  counter: { alignItems: 'center', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  count: { color: colors.white, fontSize: 68, fontWeight: '800', fontVariant: ['tabular-nums'] },
  of: { color: colors.goldSoft, fontSize: 18, fontWeight: '600', marginTop: -4 },
  hint: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 10 },
  hintDone: { color: colors.gold, fontWeight: '800', fontSize: 15 },
  beads: { height: 44, overflow: 'hidden', justifyContent: 'center' },
  thread: { position: 'absolute', left: 0, right: 0, top: 21, height: 2, backgroundColor: colors.goldLine },
  bead: {
    position: 'absolute',
    top: 22 - BEAD / 2,
    width: BEAD,
    height: BEAD,
    borderRadius: BEAD / 2,
    backgroundColor: colors.primary2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  beadGold: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.gold },
  mark: {
    position: 'absolute',
    top: 0,
    width: 10,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  statsCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    elevation: 2,
  },
  statTile: { flex: 1, alignItems: 'center', gap: 2 },
  totalTile: { flex: 1.6 },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  statLabel: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  roundValue: { fontSize: 26, color: colors.primary, fontWeight: '800', fontVariant: ['tabular-nums'] },
  totalValue: {
    fontSize: 34,
    color: colors.primary,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 8,
  },
  sectionLabel: { fontSize: 13, color: colors.muted, marginTop: 6 },
  targets: { gap: 8 },
  reset: { marginTop: 8, minWidth: 160 },
  autoBox: { alignItems: 'center', gap: 10, marginTop: 14, paddingHorizontal: 24 },
  autoButton: { minWidth: 200 },
  note: { fontSize: 12.5, color: colors.muted, textAlign: 'center', lineHeight: 19 },
});
