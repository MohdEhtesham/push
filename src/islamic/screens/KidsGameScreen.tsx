import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { HearButton } from '../components/KidsHear';
import { GoldFrame } from '../components/Ornament';
import { Button, Card, Chip, NumberBadge, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { hifz } from '../hifz';
import { digits, StringKey } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import {
  GameId,
  mixed,
  newFind,
  newMissing,
  newPairs,
  ORDERS,
  PAIR_SETS,
  PairSet,
} from '../kidsGames';
import { SURAHS, surahTitle } from '../quranText';
import { colors, quranStyle, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'KidsGame'>;

const RIGHT = '#2E8B57';
const TITLES: Record<GameId, StringKey> = {
  find: 'gameFind',
  pairs: 'gamePairs',
  order: 'gameOrder',
  missing: 'gameMissing',
};

/** The children's games (kidsGames.ts): each a small page of its own, played as often as liked. */
export default function KidsGameScreen({ route, navigation }: Props) {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const id: GameId =
    route.params.id in TITLES ? (route.params.id as GameId) : 'find';
  useLayoutEffect(() => {
    navigation.setOptions({ title: t(TITLES[id]) });
  }, [navigation, id, t]);
  useFocusEffect(useCallback(() => () => hifz.stop(), []));

  const Game = { find: Find, pairs: Pairs, order: Order, missing: Missing }[id];
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Game />
    </ScrollView>
  );
}

/** How a round ended: a word of praise, the count, and another round. */
function Result({
  art,
  text,
  share,
  onAgain,
}: {
  art: string;
  text: string;
  /** How much was right, 0 to 1. */
  share: number;
  onAgain: () => void;
}) {
  const { t } = useApp();
  return (
    <Card style={styles.result}>
      <GoldFrame inset={6} radius={14} starFill={colors.card} />
      <WaqiaArt art={art} size={120} arch />
      <Text style={styles.resultText}>{text}</Text>
      <Text style={styles.praise}>
        {t(share >= 0.8 ? 'quizGreat' : share >= 0.5 ? 'quizGood' : 'quizTry')}
      </Text>
      <Button label={t('gameNew')} onPress={onAgain} style={styles.wide} />
    </Card>
  );
}

function Find() {
  const { t, lang } = useApp();
  const [asks, setAsks] = useState(() => newFind());
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [found, setFound] = useState(false);
  /** Letters found at the first tap. */
  const [right, setRight] = useState(0);
  const over = at >= asks.length;

  useEffect(() => {
    if (!found) return;
    const id = setTimeout(() => {
      setFound(false);
      setWrong([]);
      setAt(n => n + 1);
    }, 900);
    return () => clearTimeout(id);
  }, [found]);

  if (over)
    return (
      <Result
        art="find"
        text={t('quizScore', { n: right, total: asks.length })}
        share={right / asks.length}
        onAgain={() => {
          setAsks(newFind());
          setAt(0);
          setRight(0);
        }}
      />
    );
  const { letter, options } = asks[at];
  return (
    <>
      <Card style={styles.ask}>
        <GoldFrame inset={6} radius={14} starFill={colors.card} />
        <Text style={styles.count}>
          {digits(`${at + 1} / ${asks.length}`, lang)}
        </Text>
        <Text style={styles.askText}>{t('gameFindAsk')}</Text>
        <Text style={styles.big}>{letter.name[lang]}</Text>
      </Card>
      <View style={styles.grid}>
        {options.map(o => {
          const isRight = found && o.ch === letter.ch;
          const isWrong = wrong.includes(o.ch);
          return (
            <View key={o.ch} style={styles.third}>
              <Pressable
                disabled={found || isWrong}
                onPress={() => {
                  if (o.ch !== letter.ch) return setWrong([...wrong, o.ch]);
                  if (!wrong.length) setRight(right + 1);
                  setFound(true);
                }}
                accessibilityRole="button"
                style={[
                  styles.letter,
                  isRight && styles.right,
                  isWrong && styles.wrong,
                ]}
                android_ripple={{ color: colors.goldSoft }}
              >
                <Text
                  style={[
                    quranStyle(40, 1.9),
                    styles.center,
                    styles.lower,
                    (isRight || isWrong) && styles.white,
                  ]}
                >
                  {o.ch}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </>
  );
}

const SET_NAMES: Record<PairSet, StringKey> = {
  letters: 'pairsLetters',
  words: 'writeWords',
  anbiya: 'pairsAnbiya',
  bolo: 'pairsBolo',
};

function Pairs() {
  const { t } = useApp();
  const [set, setSet] = useState<PairSet>('letters');
  const [cards, setCards] = useState(() => newPairs('letters'));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [tries, setTries] = useState(0);

  const start = (s: PairSet) => {
    setSet(s);
    setCards(newPairs(s));
    setOpen([]);
    setMatched([]);
    setTries(0);
  };
  // Two cards that do not match are seen for a moment, then turned back.
  useEffect(() => {
    if (open.length < 2) return;
    const id = setTimeout(() => setOpen([]), 1100);
    return () => clearTimeout(id);
  }, [open]);

  const turn = (i: number) => {
    // A tap while two wrong ones still show turns those back at once.
    const others = open.length === 2 ? [] : open;
    if (others.includes(i)) return;
    if (!others.length) return setOpen([i]);
    setTries(tries + 1);
    if (cards[others[0]].pair === cards[i].pair) {
      setMatched([...matched, cards[i].pair]);
      setOpen([]);
    } else setOpen([others[0], i]);
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sets}
        contentContainerStyle={styles.setsIn}
      >
        {PAIR_SETS.map(s => (
          <Chip
            key={s}
            label={t(SET_NAMES[s])}
            active={s === set}
            onPress={() => start(s)}
          />
        ))}
      </ScrollView>
      <Row style={styles.head}>
        <UIText style={styles.hint}>{t('gamePairsAsk')}</UIText>
        <Text style={styles.count}>{t('gameTries', { n: tries })}</Text>
      </Row>
      {matched.length === cards.length / 2 ? (
        <Result
          art="pairs"
          text={t('gameTries', { n: tries })}
          share={(cards.length / 2 + 6) / Math.max(tries, 1)}
          onAgain={() => start(set)}
        />
      ) : (
        <View style={styles.grid}>
          {cards.map((c, i) => {
            const done = matched.includes(c.pair);
            const up = done || open.includes(i);
            return (
              <View key={i} style={styles.third}>
                <Pressable
                  disabled={done}
                  onPress={() => turn(i)}
                  accessibilityRole="button"
                  style={[
                    styles.card,
                    up && styles.cardUp,
                    done && styles.cardDone,
                  ]}
                >
                  {!up ? (
                    <Text style={styles.back}>✦</Text>
                  ) : c.ar ? (
                    <Text style={[quranStyle(28, 1.9), styles.center]}>
                      {c.text}
                    </Text>
                  ) : (
                    <Text style={styles.cardText}>{c.text}</Text>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </>
  );
}

function Order() {
  const { t } = useApp();
  const [at, setAt] = useState(0);
  const set = ORDERS[at];
  const [order, setOrder] = useState(() => mixed(ORDERS[0].items.length));
  const [placed, setPlaced] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);

  const start = (i: number) => {
    setAt(i);
    setOrder(mixed(ORDERS[i].items.length));
    setPlaced(0);
    setMistakes(0);
    setWrong(null);
  };
  useEffect(() => {
    if (wrong === null) return;
    const id = setTimeout(() => setWrong(null), 700);
    return () => clearTimeout(id);
  }, [wrong]);

  const item = (i: number) =>
    set.surah ? (
      <Text style={[quranStyle(23), styles.flex]}>{set.items[i]}</Text>
    ) : (
      <Text style={styles.orderText}>{set.items[i]}</Text>
    );
  const all = placed === set.items.length;
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sets}
        contentContainerStyle={styles.setsIn}
      >
        {ORDERS.map((o, i) => (
          <Chip
            key={o.id}
            label={o.title}
            active={i === at}
            onPress={() => start(i)}
          />
        ))}
      </ScrollView>
      <Row style={styles.head}>
        <UIText style={styles.hint}>{t('gameOrderAsk')}</UIText>
        <Text style={styles.count}>{t('gameMistakes', { n: mistakes })}</Text>
      </Row>
      {/* What is in place already, in order. */}
      {set.items.slice(0, placed).map((x, i) => (
        <View key={x} style={[styles.orderItem, styles.orderDone]}>
          <NumberBadge n={i + 1} size={34} />
          {item(i)}
        </View>
      ))}
      {all ? (
        <Result
          art="order"
          text={set.title}
          share={1 - mistakes / (set.items.length * 2)}
          onAgain={() => start((at + 1) % ORDERS.length)}
        />
      ) : (
        order
          .filter(i => i >= placed)
          .map(i => (
            <Pressable
              key={i}
              onPress={() => {
                if (i === placed) return setPlaced(placed + 1);
                setMistakes(mistakes + 1);
                setWrong(i);
              }}
              accessibilityRole="button"
              style={[styles.orderItem, i === wrong && styles.orderWrong]}
              android_ripple={{ color: colors.goldSoft }}
            >
              {item(i)}
            </Pressable>
          ))
      )}
    </>
  );
}

function Missing() {
  const { t, lang } = useApp();
  const [asks, setAsks] = useState(() => newMissing());
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);

  if (at >= asks.length)
    return (
      <Result
        art="missing"
        text={t('quizScore', { n: right, total: asks.length })}
        share={right / asks.length}
        onAgain={() => {
          setAsks(newMissing());
          setAt(0);
          setPicked(null);
          setRight(0);
        }}
      />
    );
  const { surah, ayah, words, gap, options } = asks[at];
  const open = picked === null;
  return (
    <>
      <Card style={styles.ask}>
        <GoldFrame inset={6} radius={14} starFill={colors.card} />
        <Text style={styles.count}>
          {`${digits(`${at + 1} / ${asks.length}`, lang)}  ·  ${surahTitle(
            SURAHS[surah - 1],
            lang,
          )} ${digits(ayah, lang)}`}
        </Text>
        <Text style={styles.askText}>{t('gameMissingAsk')}</Text>
        <Text style={[quranStyle(27), styles.center]}>
          {words.map((x, i) => (
            <Text key={i} style={i === gap ? styles.gap : undefined}>
              {`${i === gap && open ? '……' : x} `}
            </Text>
          ))}
        </Text>
      </Card>
      <View style={styles.grid}>
        {options.map(o => {
          const isRight = !open && o === words[gap];
          const isWrong = !open && o === picked && !isRight;
          return (
            <View key={o} style={styles.half}>
              <Pressable
                disabled={!open}
                onPress={() => {
                  setPicked(o);
                  if (o === words[gap]) setRight(right + 1);
                }}
                accessibilityRole="button"
                style={[
                  styles.letter,
                  isRight && styles.right,
                  isWrong && styles.wrong,
                ]}
                android_ripple={{ color: colors.goldSoft }}
              >
                <Text
                  style={[
                    quranStyle(26),
                    styles.center,
                    (isRight || isWrong) && styles.white,
                  ]}
                >
                  {o}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      {open ? null : (
        <View style={styles.after}>
          <HearButton of={{ surah, ayahs: [ayah] }} />
          <Button
            label={t('gameNextOne')}
            onPress={() => {
              hifz.stop();
              setPicked(null);
              setAt(at + 1);
            }}
          />
        </View>
      )}
    </>
  );
}

const ltr = { textAlign: 'left', writingDirection: 'ltr' } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 12 },
  // Full width: a centred text sized to itself is measured short on Android.
  center: { alignSelf: 'stretch', textAlign: 'center' },
  // The font keeps more room under a line than over it.
  lower: { transform: [{ translateY: 6 }] },
  white: { color: colors.white },
  ask: { paddingVertical: 20, paddingHorizontal: 20, gap: 4 },
  count: { color: '#8A6A1F', fontSize: 14, fontWeight: '800' },
  askText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
  },
  big: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 38,
    lineHeight: 56,
    fontWeight: '900',
  },
  // Right to left in every language, as Arabic is read.
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', margin: -5 },
  third: { width: '33.33%', padding: 5 },
  half: { width: '50%', padding: 5 },
  letter: {
    borderRadius: 20,
    borderWidth: 1.6,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    paddingVertical: 4,
    overflow: 'hidden',
    ...shadow,
  },
  right: { backgroundColor: RIGHT, borderColor: RIGHT },
  wrong: { backgroundColor: colors.danger, borderColor: colors.danger },
  sets: { flexGrow: 0, marginHorizontal: -14, marginTop: -4 },
  setsIn: { gap: 8, paddingHorizontal: 14 },
  head: { gap: 10 },
  hint: { flex: 1, color: colors.muted, fontSize: 13.5, lineHeight: 20 },
  card: {
    height: 92,
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1.6,
    borderColor: colors.gold,
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  cardUp: { backgroundColor: colors.cream },
  cardDone: { backgroundColor: '#DDF1E2', borderColor: RIGHT },
  back: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.goldLight,
    fontSize: 30,
  },
  cardText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: '800',
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1.4,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 6,
    overflow: 'hidden',
    ...shadow,
  },
  orderDone: { backgroundColor: '#DDF1E2', borderColor: RIGHT },
  orderWrong: { backgroundColor: '#F6D9D3', borderColor: colors.danger },
  orderText: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '700',
    ...ltr,
  },
  gap: { color: '#B7791F' },
  after: { gap: 10 },
  result: { alignItems: 'center', gap: 10, paddingVertical: 26 },
  resultText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 21,
    lineHeight: 30,
    fontWeight: '900',
  },
  praise: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
  },
  wide: { alignSelf: 'stretch' },
});
