import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../AppContext';
import { Card, Chip, Notice, Row } from '../components/ui';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { PAINTS, PICTURES } from '../kidsPictures';
import { colors } from '../theme';

type Paint = Record<string, Record<number, string>>;
/** What has been coloured so far, kept while the app is open. */
let kept: Paint = {};

/** Pictures to colour: a colour is chosen, then each part of the picture tapped. */
export default function KidsColourScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const [at, setAt] = useState(0);
  const [ink, setInk] = useState(PAINTS[0]);
  const [paint, setPaint] = useState(kept);
  /** The areas painted, in turn, with what was there before: to go back a step. */
  const [steps, setSteps] = useState<[number, string | undefined][]>([]);
  const picture = PICTURES[at];
  const done = paint[picture.id] ?? {};

  const put = (areas: Record<number, string>) => {
    kept = { ...paint, [picture.id]: areas };
    setPaint(kept);
  };
  const fill = (i: number) => {
    if (done[i] === ink) return;
    setSteps([...steps, [i, done[i]]]);
    put({ ...done, [i]: ink });
  };
  const undo = () => {
    const last = steps[steps.length - 1];
    if (!last) return;
    const areas = { ...done };
    if (last[1]) areas[last[0]] = last[1];
    else delete areas[last[0]];
    setSteps(steps.slice(0, -1));
    put(areas);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.names}
        contentContainerStyle={styles.namesIn}
      >
        {PICTURES.map((p, i) => (
          <Chip
            key={p.id}
            label={p.title[lang]}
            active={i === at}
            onPress={() => {
              setSteps([]);
              setAt(i);
            }}
          />
        ))}
      </ScrollView>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Card style={styles.sheet}>
          <Svg width="100%" height="100%" viewBox="0 0 200 200">
            {picture.areas.map((d, i) => (
              <Path
                key={`${picture.id}${i}`}
                d={d}
                fill={done[i] ?? '#FFFFFF'}
                stroke="#3A3A3A"
                strokeWidth={1.4}
                strokeLinejoin="round"
                onPress={() => fill(i)}
              />
            ))}
            {picture.lines ? (
              <Path
                d={picture.lines}
                stroke="#3A3A3A"
                strokeWidth={1.4}
                strokeLinecap="round"
                fill="none"
              />
            ) : null}
          </Svg>
        </Card>
        <View style={styles.paints}>
          {PAINTS.map(c => (
            <Pressable
              key={c}
              onPress={() => setInk(c)}
              accessibilityRole="button"
              accessibilityState={{ selected: c === ink }}
              style={[styles.paint, c === ink && styles.paintOn]}
            >
              <View style={[styles.dab, { backgroundColor: c }]} />
            </Pressable>
          ))}
        </View>
        <Row style={styles.tools}>
          <Chip
            label={t('writeUndo')}
            onPress={undo}
            disabled={!steps.length}
          />
          <Chip
            label={t('writeClear')}
            onPress={() => {
              setSteps([]);
              put({});
            }}
            disabled={!Object.keys(done).length}
          />
        </Row>
        <Notice text={t('colourNote')} style={styles.notice} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  names: { flexGrow: 0, backgroundColor: colors.card },
  namesIn: { gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  content: { padding: 14, gap: 14 },
  sheet: { padding: 10, aspectRatio: 1 },
  paints: { flexDirection: 'row', flexWrap: 'wrap' },
  paint: {
    width: '16.66%',
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  paintOn: { borderColor: colors.primary, backgroundColor: colors.card },
  dab: { width: 38, height: 38, borderRadius: 19 },
  tools: { gap: 10 },
  notice: { marginHorizontal: 0, marginTop: 0 },
});
