import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { timesLabel } from '../components/DuaCard';
import { HeadingBar } from '../components/HeadingBar';
import { HearButton } from '../components/KidsHear';
import { Star8 } from '../components/Ornament';
import { ReadAloud } from '../components/ReadAloud';
import { RefChips } from '../components/RefChips';
import { TextSizeBar } from '../components/TextSizeBar';
import { Card, Notice, NumberBadge, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { hifz } from '../hifz';
import { digits } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { lessonById, RAKATS } from '../kids';
import type { LessonCard } from '../kidsLesson';
import { cardKey, toggleLearnt } from '../kidsLog';
import { speechLines } from '../speech';
import { colors, quranStyle } from '../theme';
import type { RootStackParamList } from '../types';
import { voice } from '../voice';

type Props = NativeStackScreenProps<RootStackParamList, 'KidsLesson'>;

/**
 * One lesson for children: its cards in order, each with the Arabic to learn, how it is read in
 * Hindi letters, what it means or what to do, and its sources. The AI voice reads the Hindi (not
 * the Arabic: that is to be learnt from a teacher).
 */
export default function KidsLessonScreen({ route, navigation }: Props) {
  const lesson = lessonById(route.params.id);
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<FlatList<LessonCard>>();
  const size = settings.storySize;
  const text = { fontSize: size, lineHeight: Math.round(size * 1.6) };

  useLayoutEffect(() => {
    navigation.setOptions({ title: lesson.title[lang] });
  }, [navigation, lesson, lang]);

  const readKey = `kids/${lesson.id}`;
  const lines = useMemo(
    () => speechLines(lesson.cards.flatMap(c => [c.title, ...c.text])),
    [lesson],
  );
  useEffect(() => () => voice.stop(), [readKey]);
  useFocusEffect(useCallback(() => () => hifz.stop(), []));

  const learnt = settings.kidsLearnt;
  const done = lesson.cards.filter(c =>
    learnt.includes(cardKey(lesson.id, c.title)),
  ).length;

  const renderItem = ({ item, index }: { item: LessonCard; index: number }) => (
    <Card style={styles.card}>
      <Row style={styles.head}>
        {lesson.steps ? (
          <NumberBadge n={index + 1} size={38} />
        ) : (
          <Star8 size={18} dot={colors.gold} />
        )}
        {/* The lessons are in Hindi: left to right whatever the app's language. */}
        <Text style={styles.title}>{item.title}</Text>
        {item.times ? (
          <View style={styles.times}>
            <Text style={styles.timesText}>
              {timesLabel(item.times, lang, t)}
            </Text>
          </View>
        ) : null}
      </Row>
      {item.ar ? (
        <View style={styles.arPanel}>
          <Text style={quranStyle(Math.max(24, settings.arabicSize))}>
            {item.ar}
          </Text>
        </View>
      ) : null}
      {item.say ? (
        <View style={styles.say}>
          <UIText style={styles.sayLabel}>{t('kidsSay')}</UIText>
          <Text style={[styles.sayText, text]}>{item.say}</Text>
        </View>
      ) : null}
      {item.text.map((p, i) => (
        <Text key={i} style={[styles.para, text]}>
          {p}
        </Text>
      ))}
      {item.listen ? <HearButton of={item.listen} /> : null}
      {item.refs?.length ? <RefChips refs={item.refs} /> : null}
      <LearntTick
        on={learnt.includes(cardKey(lesson.id, item.title))}
        onPress={() =>
          update({
            kidsLearnt: toggleLearnt(learnt, cardKey(lesson.id, item.title)),
          })
        }
      />
    </Card>
  );

  return (
    <View style={styles.root}>
      <TextSizeBar />
      <HeadingBar
        id="kidsLessonPattern"
        art={<WaqiaArt art={lesson.art} size={46} arch />}
        kicker={t('kids')}
        title={lesson.title[lang]}
        meta={lesson.sub[lang]}
        end={
          <Text style={styles.done}>
            {digits(`${done}/${lesson.cards.length}`, lang)} ⭐
          </Text>
        }
      />
      <FlatList
        {...scroll}
        data={lesson.cards}
        extraData={learnt}
        keyExtractor={c => c.title}
        renderItem={renderItem}
        initialNumToRender={6}
        ListHeaderComponent={
          lesson.note ? (
            <Notice text={lesson.note} style={styles.notice} />
          ) : null
        }
        ListFooterComponent={lesson.rakats ? <RakatTable /> : null}
        contentContainerStyle={styles.list}
      />
      <ReadAloud of={readKey} lines={lines} bottom={insets.bottom} />
    </View>
  );
}

/** Ticked by the child when a card is learnt; it counts on the children's page. */
export function LearntTick({
  on,
  onPress,
}: {
  on: boolean;
  onPress: () => void;
}) {
  const { t } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.tick, on && styles.tickOn]}
    >
      <Text style={styles.tickStar}>{on ? '⭐' : '☆'}</Text>
      <UIText style={[styles.tickText, on && styles.tickTextOn]}>
        {t(on ? 'learntDone' : 'learntMark')}
      </UIText>
    </Pressable>
  );
}

/** The five prayers and their rakats. */
function RakatTable() {
  const { t } = useApp();
  return (
    <Card style={styles.card}>
      <UIText style={styles.tableTitle}>{t('rakatTable')}</UIText>
      {RAKATS.map((r, i) => (
        <View key={r.name} style={[styles.tableRow, i > 0 && styles.tableLine]}>
          <View style={styles.prayer}>
            <Text style={styles.prayerName}>{r.name}</Text>
            <Text style={styles.prayerTotal}>
              {t('rakatTotal', { n: r.total })}
            </Text>
          </View>
          <View style={styles.parts}>
            {r.parts.map((p, k) => (
              <View
                key={k}
                style={[styles.part, p.includes('फ़र्ज़') && styles.farz]}
              >
                <Text
                  style={[
                    styles.partText,
                    p.includes('फ़र्ज़') && styles.farzText,
                  ]}
                >
                  {p}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </Card>
  );
}

const ltr = { textAlign: 'left', writingDirection: 'ltr' } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { paddingBottom: 24 },
  notice: { marginHorizontal: 14, marginTop: 10 },
  card: { marginHorizontal: 14, marginTop: 12, gap: 10 },
  head: { gap: 10 },
  title: {
    flex: 1,
    color: colors.primary,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
    ...ltr,
  },
  times: {
    backgroundColor: colors.goldSoft,
    borderRadius: 10,
    borderWidth: 0.8,
    borderColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  timesText: { color: '#6B5414', fontSize: 13, fontWeight: '800' },
  arPanel: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  say: {
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 2,
  },
  sayLabel: { color: colors.muted, fontSize: 12.5, fontWeight: '700' },
  sayText: { color: colors.primary, fontWeight: '700', ...ltr },
  para: { color: colors.text, ...ltr },
  done: { color: colors.goldLight, fontSize: 14, fontWeight: '800' },
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  tickOn: { backgroundColor: '#2E8B57', borderColor: '#2E8B57' },
  tickStar: { color: colors.gold, fontSize: 16 },
  tickText: {
    flexShrink: 1,
    color: colors.muted,
    fontSize: 13.5,
    fontWeight: '700',
  },
  tickTextOn: { color: colors.white },
  tableTitle: { color: colors.primary, fontSize: 17, fontWeight: '800' },
  tableRow: { flexDirection: 'row', gap: 12, paddingTop: 10 },
  tableLine: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  prayer: { width: 74 },
  prayerName: { color: colors.text, fontSize: 17, fontWeight: '800', ...ltr },
  prayerTotal: { color: colors.muted, fontSize: 13 },
  parts: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  part: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: colors.goldSoft,
  },
  farz: { backgroundColor: colors.primary },
  partText: { color: '#6B5414', fontSize: 13.5, fontWeight: '700' },
  farzText: { color: colors.white },
});
