import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { NumberBadge, Row, UIText } from '../components/ui';
import { chapterName } from '../hadithNames';
import { BOOK_NAMES } from '../i18n';
import { HADITH_BOOKS, normalizeArabic, normalizeHindi } from '../quranText';
import { colors, dirText } from '../theme';
import type { HadithSection, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithChapters'>;

export default function HadithChaptersScreen({ route, navigation }: Props) {
  const book = HADITH_BOOKS.find(b => b.key === route.params.book) ?? HADITH_BOOKS[0];
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  // While the app's screens are live, the list rolls up slowly by itself.
  const scroll = useLiveScroll<FlatList<HadithSection>>();
  const [query, setQuery] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: BOOK_NAMES[book.key]?.[lang] ?? book.name });
  }, [navigation, book, lang]);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return book.sections;
    // In the app's language, or in English.
    const plain = (x: string) => normalizeHindi(normalizeArabic(x.toLowerCase()));
    return book.sections.filter(
      s =>
        String(s.id) === q ||
        s.name.toLowerCase().includes(q) ||
        plain(chapterName(book.key, s, lang)).includes(plain(q)),
    );
  }, [book, query, lang]);

  const label = (s: HadithSection) =>
    s.id === 0 ? t('otherHadiths') : chapterName(book.key, s, lang);

  return (
    <View style={styles.root}>
      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchChapter')}
          placeholderTextColor={colors.muted}
          style={[styles.search, dirText(rtl)]}
          autoCorrect={false}
        />
      </View>
      <FlatList
        {...scroll}
        data={sections}
        keyExtractor={s => String(s.id)}
        ListEmptyComponent={<Text style={styles.empty}>{t('noResults')}</Text>}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item: s }) => (
          <Pressable
            onPress={() =>
              navigation.navigate('HadithList', { book: book.key, section: s.id, title: label(s) })
            }
            android_ripple={{ color: colors.primarySoft }}
            style={styles.row}
          >
            <Row style={styles.gap}>
              <NumberBadge n={s.id === 0 ? '•' : s.id} />
              <View style={styles.flex}>
                <UIText style={styles.name}>{label(s)}</UIText>
                <UIText style={styles.range}>
                  {s.id === 0
                    ? t('hadithsCount', { n: s.count ?? 0 })
                    : t('hadithRange', { a: s.first, b: s.last })}
                </UIText>
              </View>
            </Row>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap: { gap: 12 },
  searchWrap: { padding: 16, paddingBottom: 8 },
  search: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: { fontSize: 15.5, fontWeight: '700', color: colors.text, lineHeight: 22 },
  range: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40, fontSize: 15 },
});
