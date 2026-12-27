import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getHadiths, Hadith } from '../api';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { ItemActions } from '../components/ItemActions';
import { Button, Chip, ErrorState, Loader, Notice, Row, UIText } from '../components/ui';
import { chapterName } from '../hadithNames';
import { useAsync } from '../hooks';
import { BOOK_NAMES, digits } from '../i18n';
import { HADITH_BOOKS } from '../quranText';
import { arabicStyle, colors, dirText, shadow } from '../theme';
import type { HadithLang, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithList'>;

export default function HadithListScreen({ route, navigation }: Props) {
  const { book: bookKey, section, title, only, no } = route.params;
  const book = HADITH_BOOKS.find(b => b.key === bookKey) ?? HADITH_BOOKS[0];
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const [showArabic, setShowArabic] = useState(true);
  // While the app's screens are live, the hadiths roll up slowly by themselves.
  const scroll = useLiveScroll<FlatList<Hadith>>();

  const wanted = settings.hadithLang;
  const shown: HadithLang = wanted === 'urd' && !book.urdu ? 'eng' : wanted;
  const q = useAsync(() => getHadiths(bookKey, section, shown), [bookKey, section, shown]);

  useLayoutEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  const notice =
    wanted === 'urd' && !book.urdu
      ? t('noHadithUrdu')
      : lang === 'hi' && shown === 'eng'
        ? t('noHadithHindi')
        : null;

  const bookName = BOOK_NAMES[bookKey]?.[lang] ?? book.name;
  // Opened from a dua: that one hadith, under the number it is known by. Should this edition
  // lack it, the whole chapter rather than an empty page.
  const one = only === undefined ? undefined : q.data?.filter(h => h.number === only);
  const single = !!one?.length;
  const shownList = single ? one! : q.data;
  const numberOf = useCallback(
    (h: Hadith) => (single && no !== undefined ? no : h.number),
    [single, no],
  );
  const arabicSize = Math.max(20, settings.arabicSize - 6);

  const share = useCallback(
    (h: Hadith) => {
      const ref = `${BOOK_NAMES[bookKey]?.en ?? book.name}, ${numberOf(h)}`;
      Share.share({ message: [h.arabic, h.text, `— ${ref}`].filter(Boolean).join('\n\n') });
    },
    [bookKey, book.name, numberOf],
  );

  const renderItem = useCallback(
    ({ item: h }: { item: Hadith }) => (
      <View style={styles.card}>
        <Row style={styles.top}>
          <View style={styles.numPill}>
            <Text style={styles.numText}>{t('hadithNo', { n: numberOf(h) })}</Text>
          </View>
          <ItemActions
            mark={{
              k: 'h',
              book: bookKey,
              section,
              n: h.number,
              no: numberOf(h),
              text: h.text || h.arabic,
            }}
            card={{
              kind: 'hadith',
              arabic: h.arabic,
              text: h.text,
              rtl: shown === 'urd',
              source: [
                `${bookName} ${digits(numberOf(h), lang)}`,
                h.grades.length ? `${h.grades[0].name}: ${h.grades[0].grade}` : '',
              ]
                .filter(Boolean)
                .join(' · '),
            }}
            onShare={() => share(h)}
          />
        </Row>
        {(shown === 'ara' || showArabic) && h.arabic ? (
          <Text style={arabicStyle(arabicSize)}>{h.arabic}</Text>
        ) : null}
        {h.text ? (
          <Text style={[styles.text, dirText(shown === 'urd'), shown === 'urd' && styles.urdu]}>
            {h.text}
          </Text>
        ) : null}
        {h.grades.length ? (
          <Row style={styles.grades}>
            {h.grades.map(g => (
              <View key={`${g.name}-${g.grade}`} style={styles.grade}>
                <Text style={styles.gradeText}>
                  {g.name}: {g.grade}
                </Text>
              </View>
            ))}
          </Row>
        ) : null}
      </View>
    ),
    [shown, showArabic, arabicSize, share, t, lang, numberOf, bookKey, bookName, section],
  );

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={t('arabicOnly')} active={wanted === 'ara'} onPress={() => update({ hadithLang: 'ara' })} />
          <Chip label="English" active={wanted === 'eng'} onPress={() => update({ hadithLang: 'eng' })} />
          <Chip
            label="اردو"
            active={wanted === 'urd'}
            disabled={!book.urdu}
            onPress={() => update({ hadithLang: 'urd' })}
          />
          {shown !== 'ara' ? (
            <Chip
              label={`${t('arabicText')} ${showArabic ? '✓' : '✕'}`}
              active={showArabic}
              onPress={() => setShowArabic(v => !v)}
            />
          ) : null}
        </ScrollView>
      </View>
      {shownList ? (
        <FlatList
          {...scroll}
          data={shownList}
          keyExtractor={(h, i) => `${h.number}-${i}`}
          renderItem={renderItem}
          ListHeaderComponent={
            <View>
              {notice ? <Notice text={notice} /> : null}
              {lang === 'hi' && !single ? (
                <Button
                  label={t('encRead')}
                  onPress={() => navigation.navigate('HadithBooks')}
                  style={styles.hindi}
                />
              ) : null}
              <UIText style={styles.bookLine}>{bookName}</UIText>
            </View>
          }
          ListFooterComponent={
            single ? (
              <Button
                variant="outline"
                label={t('wholeChapter')}
                onPress={() => {
                  const chapter = book.sections.find(x => x.id === section);
                  navigation.setParams({
                    only: undefined,
                    no: undefined,
                    title: chapter ? chapterName(book.key, chapter, lang) : title,
                  });
                }}
                style={styles.whole}
              />
            ) : null
          }
          initialNumToRender={5}
          windowSize={7}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        />
      ) : q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : (
        <Loader />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  toolbar: {
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
  chips: { gap: 8, paddingHorizontal: 16 },
  whole: { margin: 16 },
  hindi: { marginHorizontal: 16, marginTop: 10 },
  bookLine: { color: colors.muted, fontSize: 13, marginHorizontal: 16, marginTop: 14 },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  top: { justifyContent: 'space-between' },
  numPill: { backgroundColor: colors.goldSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  numText: { color: '#6B5414', fontWeight: '800', fontSize: 13 },
  text: { color: colors.text, fontSize: 15.5, lineHeight: 25 },
  urdu: { fontSize: 18, lineHeight: 34 },
  grades: { flexWrap: 'wrap', gap: 6 },
  grade: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  gradeText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
});
