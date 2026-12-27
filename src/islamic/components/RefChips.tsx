import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../AppContext';
import { BOOK_NAMES, digits, StringKey } from '../i18n';
import type { HadithGrade, WaqiaRef } from '../library/refs';
import { SURAHS, surahTitle } from '../quranText';
import { colors, shadow } from '../theme';
import type { Lang, RootStackParamList } from '../types';
import { BookIcon, ScrollIcon } from './Icons';
import { Row } from './ui';

const GRADE: Record<HadithGrade, StringKey> = {
  sahih: 'gradeSahih',
  hasan: 'gradeHasan',
  hasanSahih: 'gradeHasanSahih',
};

type T = (key: StringKey, vars?: Record<string, string | number>) => string;

/** "Al-Kahf 9–26", "Sahih al-Bukhari 3470", "Sunan Abu Dawud 1678 · Al-Albani: Hasan", or a book's name. */
export function refLabel(r: WaqiaRef, lang: Lang, t: T): string {
  if ('surah' in r) {
    const name = surahTitle(SURAHS[r.surah - 1], lang);
    return r.from === r.to
      ? `${name} ${digits(r.from, lang)}`
      : `${name} ${digits(r.from, lang)}–${digits(r.to, lang)}`;
  }
  if ('book' in r) {
    const book = `${BOOK_NAMES[r.book]?.[lang] ?? r.book} ${digits(
      r.no,
      lang,
    )}`;
    return r.grade
      ? `${book} · ${t('albaniGrade', { g: t(GRADE[r.grade]) })}`
      : book;
  }
  return r.text;
}

/** The sources of a text, as small buttons that open the verse or the hadith in the app. */
export function RefChips({ refs }: { refs: WaqiaRef[] }) {
  const { t, lang } = useApp();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const open = (r: WaqiaRef) => {
    if ('surah' in r) {
      navigation.navigate('Surah', { n: r.surah, ayah: r.from });
    } else if ('book' in r && r.section > 0) {
      navigation.navigate('HadithList', {
        book: r.book,
        section: r.section,
        title: `${BOOK_NAMES[r.book]?.[lang] ?? r.book} ${digits(r.no, lang)}`,
        only: r.n,
        no: r.no,
      });
    }
  };

  return (
    <View style={styles.chips}>
      {refs.map((r, i) => {
        const opens = 'surah' in r || ('book' in r && r.section > 0);
        return (
          <Pressable
            key={i}
            disabled={!opens}
            onPress={() => open(r)}
            style={[styles.source, !opens && styles.sourcePlain]}
            android_ripple={opens ? { color: colors.primarySoft } : undefined}
          >
            <Row style={styles.sourceRow}>
              {'surah' in r ? (
                <BookIcon size={14} color={colors.primary} />
              ) : (
                <ScrollIcon
                  size={14}
                  color={opens ? colors.primary : colors.muted}
                />
              )}
              <Text
                style={[styles.sourceText, !opens && styles.sourceTextPlain]}
              >
                {refLabel(r, lang, t)}
              </Text>
            </Row>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  source: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    paddingVertical: 6,
    paddingHorizontal: 10,
    ...shadow,
  },
  sourcePlain: { backgroundColor: colors.bg, elevation: 0, shadowOpacity: 0 },
  sourceRow: { gap: 6 },
  sourceText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  sourceTextPlain: { color: colors.muted },
});
