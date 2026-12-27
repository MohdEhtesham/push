import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { KidsBanner, KidsTile } from '../components/KidsCards';
import { Appear } from '../components/Motion';
import { SectionTitle } from '../components/Ornament';
import { Notice, UIText } from '../components/ui';
import { dateKey } from '../format';
import type { StringKey } from '../i18n';
import { KIDS_SURAHS, lessonById } from '../kids';
import type { GameId } from '../kidsGames';
import type { LessonId } from '../kidsLesson';
import { cardKey, DEEDS, starsOn, surahKey } from '../kidsLog';
import { bookById } from '../library';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Kids'>;

type Tile = {
  key: string;
  art: string;
  title: string;
  done?: number;
  total?: number;
  go: () => void;
};

const TINTS = [
  '#FDEBCB',
  '#DDF0FA',
  '#DDF1E2',
  '#F0E6FA',
  '#FBE0DA',
  '#E9F2CF',
  '#FAF0C2',
  '#D9EBF9',
];

/**
 * The children's corner, by subject: reading, salah, the deen, habits, games and stories, each
 * lesson behind its own picture with how much of it is learnt; the day's stars above them. During
 * a live it scrolls by itself.
 */
export default function KidsScreen({ navigation }: Props) {
  const { t, lang, rtl, settings } = useApp();
  const insets = useSafeAreaInsets();
  const scroll = useLiveScroll<ScrollView>();
  const stories = bookById('bachche');
  const learnt = new Set(settings.kidsLearnt);
  const stars = starsOn(settings.kidsDays, dateKey(new Date()));

  const lesson = (id: LessonId): Tile => {
    const l = lessonById(id);
    return {
      key: id,
      art: l.art,
      title: l.title[lang],
      done: l.cards.filter(c => learnt.has(cardKey(id, c.title))).length,
      total: l.cards.length,
      go: () => navigation.navigate('KidsLesson', { id }),
    };
  };
  const page = (
    title: StringKey,
    art: string,
    go: () => void,
    more?: Partial<Tile>,
  ): Tile => ({ key: title, art, title: t(title), go, ...more });
  const game = (id: GameId, title: StringKey, art: string) =>
    page(title, art, () => navigation.navigate('KidsGame', { id }));

  const sections: { title: StringKey; tiles: Tile[] }[] = [
    {
      title: 'kidsSecRead',
      tiles: [
        page('kidsLetters', 'letters', () =>
          navigation.navigate('KidsLetters'),
        ),
        page('kidsWrite', 'write', () => navigation.navigate('KidsWrite')),
        page('kidsQaida', 'qaida', () => navigation.navigate('KidsQaida')),
        page('kidsWords', 'words', () => navigation.navigate('KidsWords')),
        page('kidsSurahs', 'quran', () => navigation.navigate('KidsSurahs'), {
          done: KIDS_SURAHS.filter(n => learnt.has(surahKey(n))).length,
          total: KIDS_SURAHS.length,
        }),
        page('names', 'stars', () => navigation.navigate('Names')),
      ],
    },
    {
      title: 'kidsSecPray',
      tiles: (
        ['kalime', 'wuzu', 'namaz', 'azan', 'namaz2', 'duain'] as const
      ).map(lesson),
    },
    {
      title: 'kidsSecDeen',
      tiles: (
        [
          'buniyad',
          'zindagi',
          'anbiya',
          'sahaba',
          'ibadat',
          'aakhirat',
        ] as const
      ).map(lesson),
    },
    {
      title: 'kidsSecHabits',
      tiles: (['adaab', 'alfaaz', 'bacho'] as const).map(lesson),
    },
    {
      title: 'kidsSecPlay',
      tiles: [
        page('kidsQuiz', 'quiz', () => navigation.navigate('KidsQuiz')),
        game('find', 'gameFind', 'find'),
        game('pairs', 'gamePairs', 'pairs'),
        game('order', 'gameOrder', 'order'),
        game('missing', 'gameMissing', 'missing'),
        page('kidsColour', 'colours', () => navigation.navigate('KidsColour')),
      ],
    },
  ];
  const hadiths = lesson('hadisein');

  const direction = { flexDirection: rtl ? 'row-reverse' : 'row' } as const;
  let tint = 0;
  return (
    <ScrollView
      {...scroll}
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Appear>
        <UIText style={styles.hello}>{t('kidsHello')}</UIText>
        <KidsBanner
          id="kidsDay"
          look="sky"
          art="sitare"
          title={t('kidsDay')}
          sub={t('kidsDaySub', { n: stars, total: DEEDS.length })}
          onPress={() => navigation.navigate('KidsDay')}
        />
      </Appear>
      {sections.map((s, i) => (
        <Appear key={s.title} delay={60 + i * 50}>
          <SectionTitle title={t(s.title)} style={styles.section} />
          <View style={[styles.grid, direction]}>
            {s.tiles.map(x => (
              <View key={x.key} style={styles.tileBox}>
                <KidsTile
                  tint={TINTS[tint++ % TINTS.length]}
                  art={x.art}
                  title={x.title}
                  done={x.done}
                  total={x.total}
                  onPress={x.go}
                />
              </View>
            ))}
          </View>
          {s.title === 'kidsSecHabits' ? (
            <View style={styles.after}>
              <KidsBanner
                id="kidsHadiths"
                look="leaf"
                art={hadiths.art}
                title={hadiths.title}
                sub={lessonById('hadisein').sub[lang]}
                onPress={hadiths.go}
              />
            </View>
          ) : null}
        </Appear>
      ))}
      <SectionTitle title={t('kidsSecStories')} style={styles.section} />
      <KidsBanner
        id="kidsStories"
        look="berry"
        art={stories.art}
        title={stories.title[lang]}
        sub={`${stories.sub[lang]} · ${t('storiesN', {
          n: stories.waqiat.length,
        })}`}
        onPress={() => navigation.navigate('LibraryBook', { book: stories.id })}
      />
      <Notice text={t('kidsHindi')} style={styles.notice} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 14 },
  hello: {
    color: colors.primary,
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '900',
    marginBottom: 8,
  },
  section: { marginTop: 20, marginBottom: 10 },
  // Three to a row; the gaps are the tiles' own padding, so that a row always fits.
  grid: { flexWrap: 'wrap', marginHorizontal: -5 },
  tileBox: { width: '33.33%', padding: 5 },
  after: { marginTop: 10 },
  notice: { marginHorizontal: 0, marginTop: 16 },
});
