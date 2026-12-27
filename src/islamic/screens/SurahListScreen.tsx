import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { BookIcon, ChevronIcon } from '../components/Icons';
import { ArchIcon } from '../components/Ornament';
import { SaveQuran } from '../components/SaveQuran';
import { NumberBadge, PatternBg, Row, UIText } from '../components/ui';
import { layoutFor, savedPage } from '../mushaf';
import { findSurahs, surahTitle } from '../quranText';
import { colors, dirText, shadow } from '../theme';
import type { RootStackParamList, Surah } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SurahList'>;

export default function SurahListScreen({ navigation }: Props) {
  const { t, rtl, settings } = useApp();
  const style = settings.mushafStyle;
  const lastPage = savedPage(settings, style);
  const styleName = t(style === 'indopak' ? 'styleIndopak' : 'styleMadani');
  const insets = useSafeAreaInsets();
  // While the app's screens are live, the list rolls up slowly by itself.
  const scroll = useLiveScroll<FlatList<Surah>>();
  const [query, setQuery] = useState('');
  const list = useMemo(() => findSurahs(query), [query]);

  return (
    <View style={styles.root}>
      <Pressable
        onPress={() => navigation.navigate('Mushaf', {})}
        style={styles.book}
        android_ripple={{ color: colors.primarySoft }}
      >
        <PatternBg id="readBookPattern" opacity={0.14} />
        <Row style={styles.bookInner}>
          <ArchIcon size={40} fill="rgba(255,255,255,0.08)" stroke={colors.gold}>
            <BookIcon size={20} color={colors.goldLight} />
          </ArchIcon>
          <View style={styles.flex}>
            <UIText style={styles.bookTitle}>{t('readAsBook')}</UIText>
            <UIText style={styles.bookSub} numberOfLines={1}>
              {styleName} ·{' '}
              {lastPage
                ? t('continuePage', { n: lastPage })
                : t('bookSub', { n: layoutFor(style).count })}
            </UIText>
          </View>
          <ChevronIcon size={20} color={colors.goldSoft} flip={rtl} />
        </Row>
      </Pressable>
      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchSurah')}
          placeholderTextColor={colors.muted}
          style={[styles.search, dirText(rtl)]}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      <FlatList
        {...scroll}
        data={list}
        keyExtractor={s => String(s.n)}
        renderItem={({ item }) => (
          <SurahRow
            s={item}
            onPress={() => navigation.navigate('Surah', { n: item.n })}
          />
        )}
        ListHeaderComponent={query ? null : <SaveQuran />}
        ListEmptyComponent={<Text style={styles.empty}>{t('noResults')}</Text>}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      />
    </View>
  );
}

function SurahRow({ s, onPress }: { s: Surah; onPress: () => void }) {
  const { t, lang } = useApp();
  const arabicFirst = lang === 'ar' || lang === 'ur';
  const sub = [
    lang === 'en' ? s.meaning : null,
    t('versesCount', { n: s.ayahs }),
    s.type === 'Meccan' ? t('meccan') : t('medinan'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.primarySoft }}
      style={styles.row}
    >
      <Row style={styles.rowInner}>
        <NumberBadge n={s.n} />
        <View style={styles.flex}>
          {arabicFirst ? (
            <Text style={styles.arPrimary}>{s.ar}</Text>
          ) : (
            <UIText style={styles.name}>{surahTitle(s, lang)}</UIText>
          )}
          <UIText style={styles.sub}>{sub}</UIText>
        </View>
        {arabicFirst ? (
          <Text style={styles.enSecondary}>{s.en}</Text>
        ) : (
          <Text style={styles.arSecondary}>{s.ar}</Text>
        )}
      </Row>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  searchWrap: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 },
  book: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.gold,
    padding: 14,
    overflow: 'hidden',
    ...shadow,
  },
  bookInner: { gap: 12 },
  bookTitle: { color: colors.white, fontSize: 16.5, fontWeight: '800' },
  bookSub: { color: colors.goldSoft, fontSize: 13, marginTop: 2 },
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
  rowInner: { gap: 12 },
  name: { fontSize: 16.5, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  arPrimary: {
    fontSize: 21,
    lineHeight: 38,
    color: colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  arSecondary: { fontSize: 19, lineHeight: 34, color: colors.primary },
  enSecondary: { fontSize: 13, color: colors.muted },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    marginTop: 40,
    fontSize: 15,
  },
});
