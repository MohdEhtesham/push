import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { ReadAloud } from '../components/ReadAloud';
import { HeadingBar } from '../components/HeadingBar';
import { PictureIcon, VideoIcon } from '../components/Icons';
import { MarkButton } from '../components/ItemActions';
import { Divider, Star8 } from '../components/Ornament';
import { RefChips } from '../components/RefChips';
import { TextSizeBar } from '../components/TextSizeBar';
import { Button, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { digits } from '../i18n';
import { LIBRARY, waqiaById } from '../library';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { picture } from '../picture';
import { speechLines } from '../speech';
import { storyVideo } from '../storyVideo';
import { useReading, voice } from '../voice';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Waqia'>;

/**
 * One story of the library, to be read out: its picture, the story in Hindi in large type (A− and
 * A+ change it), its lesson, and its sources, which open the verse or the hadith in the app. The
 * title stays above the text; during a live of the app's screens the text scrolls by itself.
 */
export default function WaqiaScreen({ route, navigation }: Props) {
  const found =
    waqiaById(route.params.book, route.params.id) ??
    waqiaById(LIBRARY[0].id, LIBRARY[0].waqiat[0].id)!;
  const { book, waqia, index } = found;
  const { t, lang, settings } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<ScrollView>();
  const size = settings.storySize;

  useLayoutEffect(() => {
    navigation.setOptions({ title: book.title[lang] });
  }, [navigation, book, lang]);

  const prev = index > 0 ? book.waqiat[index - 1] : null;
  const next = index < book.waqiat.length - 1 ? book.waqiat[index + 1] : null;

  // Read out by the voice: the title, the story, its lesson. Leaving the page ends it.
  const readKey = `waqia/${book.id}/${waqia.id}`;
  const lines = useMemo(
    () => speechLines([waqia.title, ...waqia.paras, waqia.lesson]),
    [waqia],
  );
  useEffect(() => () => voice.stop(), [readKey]);
  const reading = useReading();
  const at = reading.of === readKey ? reading.para : -1;

  const text = { fontSize: size, lineHeight: Math.round(size * 1.75) };
  return (
    <View style={styles.root}>
      <TextSizeBar />
      {/* Kept above the text: during a live the page scrolls by itself, and the title stays. */}
      <HeadingBar
        id="waqiaPattern"
        art={<WaqiaArt art={waqia.art} size={46} arch />}
        kicker={book.title[lang]}
        title={waqia.title}
        meta={t('storyOf', {
          n: digits(index + 1, lang),
          total: digits(book.waqiat.length, lang),
        })}
        end={
          <MarkButton
            mark={{ k: 'w', book: book.id, id: waqia.id }}
            size={24}
            color={colors.goldLight}
            colorOn={colors.goldLight}
          />
        }
      />
      <ScrollView
        {...scroll}
        contentContainerStyle={[styles.content, styles.contentEnd]}
      >
        <View style={styles.picture}>
          <WaqiaArt art={waqia.art} size={132} arch />
        </View>
        <Divider style={styles.divider} />
        {waqia.paras.map((p, i) => (
          <Text
            key={i}
            style={[styles.para, text, at === i + 1 && styles.paraRead]}
          >
            {p}
          </Text>
        ))}

        <View style={styles.lesson}>
          <Row style={styles.lessonHead}>
            <Star8 size={14} dot={colors.gold} />
            <UIText style={styles.lessonTitle}>{t('storyLesson')}</UIText>
          </Row>
          <Text
            style={[
              styles.lessonText,
              { fontSize: size - 1, lineHeight: Math.round((size - 1) * 1.7) },
            ]}
          >
            {waqia.lesson}
          </Text>
        </View>

        <View style={styles.sources}>
          <UIText style={styles.sourcesTitle}>{t('storySources')}</UIText>
          <UIText style={styles.sourcesNote}>{t('storySourcesNote')}</UIText>
          <RefChips refs={waqia.refs} />
        </View>

        <View style={styles.footer}>
          {storyVideo.available ? (
            <Button
              variant="outline"
              label={t('storyVideoMake')}
              icon={<VideoIcon size={18} color={colors.primary} />}
              onPress={() => {
                voice.stop();
                navigation.navigate('StoryVideo', {
                  book: book.id,
                  id: waqia.id,
                });
              }}
            />
          ) : null}
          {picture.available ? (
            <Button
              variant="outline"
              label={t('cardOfStory')}
              icon={<PictureIcon size={18} color={colors.primary} />}
              onPress={() =>
                navigation.navigate('Card', {
                  of: { kind: 'waqia', book: book.id, id: waqia.id },
                })
              }
            />
          ) : null}
          {next ? (
            <Button
              label={`${t('next')}: ${next.title}`}
              onPress={() =>
                navigation.replace('Waqia', { book: book.id, id: next.id })
              }
            />
          ) : null}
          {prev ? (
            <Button
              variant="outline"
              label={`${t('previous')}: ${prev.title}`}
              onPress={() =>
                navigation.replace('Waqia', { book: book.id, id: prev.id })
              }
            />
          ) : null}
        </View>
      </ScrollView>
      {/* At the bottom, clear of the YouTube app's floating controls during a screen share. */}
      <ReadAloud of={readKey} lines={lines} bottom={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingTop: 14 },
  contentEnd: { paddingBottom: 24 },
  // The paragraph being read out.
  paraRead: { color: colors.primary, backgroundColor: colors.cream },
  picture: { alignItems: 'center' },
  divider: { marginVertical: 12 },
  // The stories are in Hindi: left to right whatever the app's language.
  para: {
    color: colors.text,
    marginBottom: 16,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  lesson: {
    backgroundColor: colors.cream,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.goldLine,
    padding: 14,
    marginTop: 4,
    gap: 6,
  },
  lessonHead: { gap: 8 },
  lessonTitle: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  lessonText: {
    color: colors.primary,
    fontWeight: '600',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  sources: { marginTop: 18, gap: 4 },
  sourcesTitle: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  sourcesNote: { color: colors.muted, fontSize: 12.5 },
  footer: { gap: 10, marginTop: 22 },
});
