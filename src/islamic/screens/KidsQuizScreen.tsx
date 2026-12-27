import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useAppLiveOn } from '../appLive';
import { GoldFrame } from '../components/Ornament';
import { RefChips } from '../components/RefChips';
import { Button, Card, Chip, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { digits } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { newRound, QUIZ_TOPICS, QuizTopic } from '../quiz';
import { colors, shadow } from '../theme';

/** By itself: seconds to think, then seconds with the answer. */
const THINK = 15;
const SHOW = 8;

const RIGHT = '#2E8B57';

type Round = {
  topic: QuizTopic | 'all';
  asked: ReturnType<typeof newRound>;
  at: number;
  /** The answer tapped, or '' when it was shown without one; null while the question is open. */
  picked: string | null;
  right: number;
  done: boolean;
};

const begin = (topic: Round['topic']): Round => ({
  topic,
  asked: newRound(topic),
  at: 0,
  picked: null,
  right: 0,
  done: false,
});

/**
 * Questions for children, ten to a round: a tap on an answer shows the right one, why, and its
 * source; at the end, how many were right. By itself (for a live) the questions come one after
 * the other, each with time to think before its answer.
 */
export default function KidsQuizScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const focused = useIsFocused();
  const live = useAppLiveOn();
  const [r, setR] = useState(() => begin('all'));
  const [auto, setAuto] = useState(live);
  const [left, setLeft] = useState(THINK);
  const { q, options } = r.asked[r.at];
  const answer = q.answers[0];
  const open = r.picked === null;

  const pick = (a: string) =>
    setR(x =>
      x.picked === null
        ? { ...x, picked: a, right: x.right + (a === answer ? 1 : 0) }
        : x,
    );
  const next = () =>
    setR(x =>
      x.at + 1 < x.asked.length
        ? { ...x, at: x.at + 1, picked: null }
        : { ...x, done: true },
    );

  // By itself: count down, show the answer, go on; after the last, a new round.
  const running = auto && focused && !r.done;
  useEffect(() => {
    if (!running) return;
    if (!open) {
      const id = setTimeout(
        () =>
          setR(x =>
            x.at + 1 < x.asked.length
              ? { ...x, at: x.at + 1, picked: null }
              : begin(x.topic),
          ),
        SHOW * 1000,
      );
      return () => clearTimeout(id);
    }
    setLeft(THINK);
    let s = THINK;
    const id = setInterval(() => {
      s -= 1;
      setLeft(s);
      if (s <= 0) {
        clearInterval(id);
        setR(x => (x.picked === null ? { ...x, picked: '' } : x));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, open, r.at, r.asked]);

  const total = r.asked.length;
  const share = r.right / total;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.topics}
          contentContainerStyle={styles.topicsIn}
        >
          <Chip
            label={t('quizAll')}
            active={r.topic === 'all'}
            onPress={() => setR(begin('all'))}
          />
          {QUIZ_TOPICS.map(x => (
            <Chip
              key={x.id}
              label={x.title[lang]}
              active={r.topic === x.id}
              onPress={() => setR(begin(x.id))}
            />
          ))}
        </ScrollView>

        {r.done ? (
          <Card style={styles.result}>
            <GoldFrame inset={6} radius={14} starFill={colors.card} />
            <WaqiaArt art="quiz" size={130} arch />
            <Text style={styles.score}>
              {t('quizScore', { n: r.right, total })}
            </Text>
            <Text style={styles.praise}>
              {t(
                share >= 0.8
                  ? 'quizGreat'
                  : share >= 0.5
                  ? 'quizGood'
                  : 'quizTry',
              )}
            </Text>
            <Button
              label={t('quizAgain')}
              onPress={() => setR(begin(r.topic))}
              style={styles.wide}
            />
          </Card>
        ) : (
          <>
            <Card style={styles.question}>
              <GoldFrame inset={6} radius={14} starFill={colors.card} />
              <Row style={styles.head}>
                <Text style={styles.count}>
                  {digits(`${r.at + 1} / ${total}`, lang)}
                </Text>
                <View style={styles.flex} />
                {running && open ? (
                  <View style={styles.clock}>
                    <Text style={styles.clockText}>{digits(left, lang)}</Text>
                  </View>
                ) : null}
              </Row>
              {/* The questions are in Hindi: left to right whatever the app's language. */}
              <Text style={styles.ask}>{q.ask}</Text>
            </Card>

            {options.map(o => {
              const isRight = !open && o === answer;
              const isWrong = !open && o === r.picked && o !== answer;
              return (
                <Pressable
                  key={o}
                  onPress={() => pick(o)}
                  disabled={!open}
                  accessibilityRole="button"
                  style={[
                    styles.option,
                    isRight && styles.optionRight,
                    isWrong && styles.optionWrong,
                  ]}
                  android_ripple={{ color: colors.goldSoft }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      (isRight || isWrong) && styles.optionTextOn,
                    ]}
                  >
                    {o}
                  </Text>
                </Pressable>
              );
            })}

            {open ? null : (
              <View style={styles.why}>
                {r.picked ? (
                  <UIText style={styles.verdict}>
                    {t(r.picked === answer ? 'quizRight' : 'quizWrong')}
                  </UIText>
                ) : null}
                <Text style={styles.whyText}>{q.why}</Text>
                {q.refs.length ? <RefChips refs={q.refs} /> : null}
                {auto ? null : (
                  <Button
                    label={t(r.at + 1 < total ? 'quizNext' : 'quizFinish')}
                    onPress={next}
                    style={styles.nextButton}
                  />
                )}
              </View>
            )}
          </>
        )}

        <Row style={styles.auto}>
          <Chip
            label={t('quizAuto')}
            active={auto}
            onPress={() => {
              if (!auto && r.done) setR(begin(r.topic));
              setAuto(!auto);
            }}
          />
          <UIText style={styles.autoNote}>
            {t('quizAutoNote', { n: THINK })}
          </UIText>
        </Row>
      </ScrollView>
    </View>
  );
}

const ltr = { textAlign: 'left', writingDirection: 'ltr' } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: 14, gap: 10 },
  topics: { flexGrow: 0, marginHorizontal: -14 },
  topicsIn: { gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
  question: { paddingVertical: 22, paddingHorizontal: 22, gap: 8 },
  head: { minHeight: 34 },
  count: { color: '#8A6A1F', fontSize: 14, fontWeight: '800' },
  clock: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  clockText: { color: colors.goldLight, fontSize: 15, fontWeight: '800' },
  ask: {
    color: colors.primary,
    fontSize: 21,
    lineHeight: 32,
    fontWeight: '800',
    ...ltr,
  },
  option: {
    borderRadius: 16,
    borderWidth: 1.4,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    paddingVertical: 14,
    paddingHorizontal: 18,
    overflow: 'hidden',
    ...shadow,
  },
  optionRight: { backgroundColor: RIGHT, borderColor: RIGHT },
  optionWrong: { backgroundColor: colors.danger, borderColor: colors.danger },
  optionText: {
    color: colors.text,
    fontSize: 17.5,
    lineHeight: 26,
    fontWeight: '700',
    ...ltr,
  },
  optionTextOn: { color: colors.white },
  why: {
    backgroundColor: colors.cream,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.goldLine,
    padding: 14,
    gap: 6,
  },
  verdict: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  whyText: { color: colors.text, fontSize: 16, lineHeight: 25, ...ltr },
  nextButton: { marginTop: 8 },
  auto: { gap: 10, marginTop: 4 },
  autoNote: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 19 },
  result: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  score: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  praise: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.text,
    fontSize: 16.5,
    lineHeight: 25,
  },
  wide: { alignSelf: 'stretch' },
});
