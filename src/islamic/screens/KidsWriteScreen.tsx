import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../AppContext';
import { GoldFrame } from '../components/Ornament';
import { Button, Chip, Row, UIText } from '../components/ui';
import type { StringKey } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { LETTERS } from '../kids';
import { WORDS } from '../kidsWords';
import { colors, quranStyle } from '../theme';

const INKS = ['#1F6F9C', '#C2452D', '#2E8B57', '#7B3F8C', '#D98A1E'];

type Kind = 'letters' | 'numbers' | 'words';
const KINDS: { id: Kind; label: StringKey }[] = [
  { id: 'letters', label: 'pairsLetters' },
  { id: 'numbers', label: 'writeNumbers' },
  { id: 'words', label: 'writeWords' },
];
/** What there is to write, and how large it is drawn. */
const TO_WRITE: Record<Kind, { list: string[]; size: number }> = {
  letters: { list: LETTERS.map(l => l.ch), size: 0.62 },
  numbers: { list: [...'١٢٣٤٥٦٧٨٩', '١٠'], size: 0.62 },
  words: {
    list: [
      'الله',
      'محمد',
      ...WORDS.map(x => x.ar.replace(/[\u064B-\u0652]/g, '')).filter(
        x => x.length >= 2 && x.length <= 4,
      ),
    ].filter((x, i, a) => a.indexOf(x) === i),
    size: 0.36,
  },
};

type Stroke = { d: string; ink: string };

/**
 * A slate: the letter lies faintly on it, and the finger writes over it. Letters, numbers and
 * short words, one after the other. It does not scroll, so that the finger only writes.
 */
export default function KidsWriteScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const [kind, setKind] = useState<Kind>('letters');
  const [at, setAt] = useState(0);
  const [ink, setInk] = useState(INKS[0]);
  const [side, setSide] = useState(300);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [line, setLine] = useState('');
  /** The line being written, for the end of the touch (the state is a render behind). */
  const now = useRef('');
  const inkNow = useRef(ink);
  inkNow.current = ink;
  const strip = useRef<FlatList<string>>(null);

  const { list, size } = TO_WRITE[kind];
  const text = list[at];
  const name = kind === 'letters' ? LETTERS[at].name[lang] : null;

  const pan = useMemo(() => {
    const point = (x: number, y: number) =>
      `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
    const end = () => {
      const done = { d: now.current, ink: inkNow.current };
      now.current = '';
      if (done.d) setStrokes(s => [...s, done]);
      setLine('');
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        // A touch without a move is a dot.
        now.current = `M${point(x, y)}l0.1 0`;
        setLine(now.current);
      },
      onPanResponderMove: e => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        now.current += `L${point(x, y)}`;
        setLine(now.current);
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  const go = (k: Kind, i: number) => {
    setKind(k);
    setAt(i);
    setStrokes([]);
    strip.current?.scrollToIndex({ index: i, viewPosition: 0.5 });
  };

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 10 }]}>
      <Row style={styles.kinds}>
        {KINDS.map(k => (
          <Chip
            key={k.id}
            label={t(k.label)}
            active={k.id === kind}
            onPress={() => go(k.id, 0)}
          />
        ))}
      </Row>
      <FlatList
        ref={strip}
        horizontal
        inverted
        data={list}
        extraData={at}
        keyExtractor={x => x}
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={styles.stripIn}
        getItemLayout={(_, i) => ({ length: 64, offset: 64 * i, index: i })}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => go(kind, index)}
            accessibilityRole="button"
            style={[styles.small, index === at && styles.smallOn]}
          >
            <Text style={[quranStyle(20, 1.9), styles.center]}>{item}</Text>
          </Pressable>
        )}
      />

      <View style={styles.middle}>
        <View
          style={styles.slate}
          onLayout={e =>
            setSide(
              Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height),
            )
          }
          {...pan.panHandlers}
        >
          <GoldFrame inset={6} radius={18} starFill={colors.card} />
          {/* Nothing on the slate takes the touch, so that its places count from the slate. */}
          <View style={styles.under} pointerEvents="none">
            <Text
              style={[
                quranStyle(Math.round(side * size), 1.8),
                styles.center,
                styles.faint,
                // The font keeps more room under a line than over it.
                { transform: [{ translateY: side * size * 0.13 }] },
              ]}
            >
              {text}
            </Text>
          </View>
          <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
            {[...strokes, ...(line ? [{ d: line, ink }] : [])].map((s, i) => (
              <Path
                key={i}
                d={s.d}
                stroke={s.ink}
                strokeWidth={13}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </Svg>
          {name ? (
            <View style={styles.name} pointerEvents="none">
              <Text style={styles.nameText}>{name}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <UIText style={styles.note}>{t('writeNote')}</UIText>
      <Row style={styles.tools}>
        {INKS.map(c => (
          <Pressable
            key={c}
            onPress={() => setInk(c)}
            accessibilityRole="button"
            accessibilityState={{ selected: c === ink }}
            style={[
              styles.ink,
              { backgroundColor: c },
              c === ink && styles.inkOn,
            ]}
          />
        ))}
        <View style={styles.flex} />
        <Chip
          label={t('writeClear')}
          onPress={() => setStrokes([])}
          disabled={!strokes.length}
        />
      </Row>
      <Row style={styles.moves}>
        <Button
          variant="outline"
          label={t('previous')}
          disabled={at === 0}
          onPress={() => go(kind, at - 1)}
          style={styles.flex}
        />
        <Button
          label={t('next')}
          disabled={at === list.length - 1}
          onPress={() => go(kind, at + 1)}
          style={styles.flex}
        />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  center: { alignSelf: 'stretch', textAlign: 'center' },
  kinds: { gap: 8, paddingHorizontal: 14, paddingTop: 12 },
  strip: { flexGrow: 0, marginTop: 8 },
  stripIn: { paddingHorizontal: 10 },
  small: {
    width: 56,
    height: 52,
    marginHorizontal: 4,
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  smallOn: { borderColor: colors.primary, backgroundColor: colors.goldSoft },
  middle: { flex: 1, padding: 14, paddingBottom: 8 },
  slate: {
    flex: 1,
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  under: { alignSelf: 'stretch' },
  faint: { color: '#D9D3C0' },
  name: { position: 'absolute', top: 18, left: 24 },
  nameText: { color: colors.primary, fontSize: 18, fontWeight: '800' },
  note: {
    color: colors.muted,
    fontSize: 13.5,
    marginHorizontal: 18,
    marginBottom: 8,
  },
  tools: { gap: 10, paddingHorizontal: 14, marginBottom: 10 },
  ink: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  inkOn: { borderColor: colors.gold },
  moves: { gap: 10, paddingHorizontal: 14 },
});
