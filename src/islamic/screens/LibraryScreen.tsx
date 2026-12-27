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
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { ChevronIcon, StoriesIcon } from '../components/Icons';
import { Appear } from '../components/Motion';
import { ArchIcon, Star8 } from '../components/Ornament';
import { Notice, PatternBg, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { findWaqiat, LIBRARY, LibraryBook, Waqia } from '../library';
import { colors, dirText, HERO, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Library'>;

type Item =
  | { kind: 'book'; book: LibraryBook }
  | { kind: 'quran' }
  | { kind: 'story'; book: LibraryBook; waqia: Waqia };

/**
 * The library of stories: its books, each a cover with its picture, its name and how many stories
 * it holds; and, at the end, the way to the Quran's own stories (Qisas). Typing in the search box
 * shows the stories by their titles instead. During a live of the app's screens it scrolls by
 * itself.
 */
export default function LibraryScreen({ navigation }: Props) {
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const scroll = useLiveScroll<FlatList<Item>>();
  const [query, setQuery] = useState('');
  const items = useMemo<Item[]>(
    () =>
      query.trim()
        ? findWaqiat(query).map(x => ({ kind: 'story' as const, ...x }))
        : [
            ...LIBRARY.map(book => ({ kind: 'book' as const, book })),
            { kind: 'quran' as const },
          ],
    [query],
  );

  const renderItem = ({ item, index }: { item: Item; index: number }) => {
    if (item.kind === 'story') {
      const { book, waqia } = item;
      return (
        <Pressable
          onPress={() =>
            navigation.navigate('Waqia', { book: book.id, id: waqia.id })
          }
          style={styles.quran}
          android_ripple={{ color: colors.primarySoft }}
        >
          <Row style={styles.gap12}>
            <WaqiaArt art={waqia.art} size={46} arch />
            <View style={styles.flex}>
              <Text style={styles.found}>{waqia.title}</Text>
              <UIText style={styles.quranSub}>{book.title[lang]}</UIText>
            </View>
            <ChevronIcon size={20} color={colors.muted} flip={rtl} />
          </Row>
        </Pressable>
      );
    }
    if (item.kind === 'quran') {
      return (
        <Appear delay={index * 60}>
          <Pressable
            onPress={() => navigation.navigate('Qisas')}
            style={styles.quran}
            android_ripple={{ color: colors.primarySoft }}
          >
            <Row style={styles.gap12}>
              <ArchIcon size={38}>
                <StoriesIcon size={18} color={colors.primary} />
              </ArchIcon>
              <View style={styles.flex}>
                <UIText style={styles.quranTitle}>{t('qisas')}</UIText>
                <UIText style={styles.quranSub}>{t('quranOwnWords')}</UIText>
              </View>
              <ChevronIcon size={20} color={colors.muted} flip={rtl} />
            </Row>
          </Pressable>
        </Appear>
      );
    }
    const b = item.book;
    return (
      <Appear delay={index * 60}>
        <Pressable
          onPress={() => navigation.navigate('LibraryBook', { book: b.id })}
          style={styles.cardWrap}
          android_ripple={{ color: colors.primary2 }}
        >
          <LinearGradient colors={HERO} style={styles.card}>
            <PatternBg id={`libPattern-${b.id}`} opacity={0.12} />
            <Row style={styles.gap14}>
              <WaqiaArt art={b.art} size={70} arch />
              <View style={styles.flex}>
                <UIText style={styles.title}>{b.title[lang]}</UIText>
                <UIText style={styles.sub} numberOfLines={2}>
                  {b.sub[lang]}
                </UIText>
                <Row style={styles.metaRow}>
                  <Star8 size={10} dot={colors.goldLight} />
                  <UIText style={styles.meta}>
                    {t('storiesN', { n: b.waqiat.length })}
                  </UIText>
                  {lang !== 'hi' ? (
                    <View style={styles.badge}>
                      <UIText style={styles.badgeText}>
                        {t('libraryHindi')}
                      </UIText>
                    </View>
                  ) : null}
                </Row>
              </View>
              <ChevronIcon size={20} color={colors.goldLight} flip={rtl} />
            </Row>
          </LinearGradient>
        </Pressable>
      </Appear>
    );
  };

  return (
    <FlatList
      {...scroll}
      style={styles.root}
      data={items}
      keyExtractor={i =>
        i.kind === 'book'
          ? i.book.id
          : i.kind === 'story'
          ? `${i.book.id}/${i.waqia.id}`
          : 'quran'
      }
      keyboardShouldPersistTaps="handled"
      renderItem={renderItem}
      ListHeaderComponent={
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('searchStories')}
            placeholderTextColor={colors.muted}
            style={[styles.search, dirText(rtl)]}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.trim() ? null : (
            <Notice text={t('libraryNote')} style={styles.notice} />
          )}
        </>
      }
      ListEmptyComponent={<UIText style={styles.none}>{t('noResults')}</UIText>}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap12: { gap: 12 },
  gap14: { gap: 14 },
  notice: { margin: 16, marginBottom: 6 },
  search: {
    marginHorizontal: 14,
    marginTop: 14,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15.5,
    color: colors.text,
  },
  found: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 23,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  none: { color: colors.muted, margin: 20, fontSize: 15 },
  cardWrap: {
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 20,
    overflow: 'hidden',
    ...shadow,
  },
  card: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(201,162,75,0.6)',
    overflow: 'hidden',
  },
  title: {
    color: '#FFF8E7',
    fontSize: 17.5,
    fontWeight: '800',
    lineHeight: 24,
  },
  sub: { color: '#E9EFE9', fontSize: 13, lineHeight: 19, marginTop: 2 },
  metaRow: { gap: 6, marginTop: 6 },
  meta: { color: colors.goldLight, fontSize: 12.5, fontWeight: '700' },
  badge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderWidth: 0.8,
    borderColor: colors.goldLight,
  },
  badgeText: { color: colors.goldLight, fontSize: 11 },
  quran: {
    backgroundColor: colors.card,
    marginHorizontal: 14,
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  quranTitle: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
  quranSub: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
});
