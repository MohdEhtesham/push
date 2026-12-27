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
import { DuaArt } from '../components/DuaArt';
import { DuaCard } from '../components/DuaCard';
import { SearchIcon } from '../components/Icons';
import {
  Divider,
  GoldFrame,
  Lantern,
  SectionTitle,
  Star8,
} from '../components/Ornament';
import { Appear, Shine } from '../components/Motion';
import { Notice, PatternBg, Row, UIText } from '../components/ui';
import { Dua, DUA_BANNER, DUA_CATS, DuaCatId, DUAS, duasOf } from '../duas';
import { SURAHS, surahTitle } from '../quranText';
import { colors, dirText, HERO, quranStyle, shadow } from '../theme';
import type { Lang, RootStackParamList } from '../types';
import { digits } from '../i18n';

type Props = NativeStackScreenProps<RootStackParamList, 'Duas'>;

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/** Text compared without Arabic diacritics, alef forms or case. */
export const foldForSearch = (s: string) =>
  s
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

/** Duas whose title (in any language), Arabic, or meaning in `lang` has the words searched. */
export function searchDuas(query: string, lang: Lang): Dua[] {
  const q = foldForSearch(query.trim());
  if (!q) return [];
  return DUAS.filter(d => {
    const texts = [
      ...Object.values(d.title),
      ...d.segs.map(s => s.ar),
      ...d.segs.map(s => (s.tr && lang !== 'ar' ? s.tr[lang] : '')),
    ];
    return texts.some(x => foldForSearch(x).includes(q));
  });
}

/** All the duas: kinds of dua with a picture each, and a search over every dua. */
export default function DuasScreen({ navigation }: Props) {
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const grid = useLiveScroll<FlatList<(typeof DUA_CATS)[number]>>();
  const list = useLiveScroll<FlatList<Dua>>();
  const results = useMemo(
    () => (query.trim() ? searchDuas(query, lang) : null),
    [query, lang],
  );

  const banner = (
    <LinearGradient colors={HERO} style={styles.banner}>
      <PatternBg id="duasPattern" opacity={0.16} />
      <Shine />
      <GoldFrame inset={8} radius={16} starFill={colors.ink} />
      <View style={[styles.lantern, styles.lanternStart]}>
        <Lantern height={58} id="duasLanternA" />
      </View>
      <View style={[styles.lantern, styles.lanternEnd]}>
        <Lantern height={58} id="duasLanternB" delay={1300} />
      </View>
      <Text style={[quranStyle(31), styles.bannerAr]}>{DUA_BANNER.ar}</Text>
      <Divider line={40} star={13} spin />
      <Text style={styles.bannerRef}>
        {surahTitle(SURAHS[DUA_BANNER.surah - 1], lang)}{' '}
        {digits(DUA_BANNER.ayah, lang)}
      </Text>
    </LinearGradient>
  );

  const search = (
    <View style={styles.searchWrap}>
      <Row style={styles.searchBox}>
        <SearchIcon size={20} color={colors.gold} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchDuas')}
          placeholderTextColor={colors.muted}
          style={[styles.search, dirText(rtl)]}
          autoCorrect={false}
          returnKeyType="search"
        />
      </Row>
    </View>
  );

  if (results) {
    return (
      <FlatList
        key="results"
        {...list}
        style={styles.root}
        data={results}
        keyExtractor={d => d.id}
        renderItem={({ item }) => <DuaCard dua={item} />}
        ListHeaderComponent={search}
        ListEmptyComponent={
          <Notice text={t('noDuaFound')} style={styles.notice} />
        }
        keyboardShouldPersistTaps="handled"
        initialNumToRender={4}
        windowSize={7}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    );
  }

  const tile = ({
    item,
    index,
  }: {
    item: { id: DuaCatId; title: Record<Lang, string> };
    index: number;
  }) => (
    <Appear delay={index < 10 ? index * 50 : 0} style={styles.tileBox}>
      <Pressable
        onPress={() => navigation.navigate('DuaList', { cat: item.id })}
        style={styles.tile}
        android_ripple={{ color: colors.primarySoft }}
      >
        <DuaArt cat={item.id} size={70} arch />
        <UIText style={styles.tileTitle} numberOfLines={2}>
          {item.title[lang]}
        </UIText>
        <Row style={styles.count}>
          <Star8 size={10} dot={colors.gold} />
          <Text style={styles.countText}>
            {t('duasCount', { n: duasOf(item.id).length })}
          </Text>
        </Row>
      </Pressable>
    </Appear>
  );

  return (
    <FlatList
      key="grid"
      {...grid}
      style={styles.root}
      data={DUA_CATS}
      keyExtractor={c => c.id}
      numColumns={2}
      columnWrapperStyle={[
        styles.gridRow,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
      ]}
      renderItem={tile}
      ListHeaderComponent={
        <View>
          {banner}
          {search}
          <SectionTitle title={t('duaKinds')} style={styles.section} />
        </View>
      }
      ListFooterComponent={
        <View>
          <Divider style={styles.footDivider} />
          <Notice text={t('duasNote')} style={styles.notice} />
        </View>
      }
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  banner: {
    margin: 16,
    marginBottom: 6,
    borderRadius: 22,
    paddingTop: 26,
    paddingBottom: 24,
    paddingHorizontal: 64,
    alignItems: 'center',
    overflow: 'hidden',
  },
  lantern: { position: 'absolute', top: 9 },
  lanternStart: { left: 24 },
  lanternEnd: { right: 24 },
  bannerAr: { color: '#FFF8E7', textAlign: 'center' },
  bannerRef: {
    color: colors.goldLight,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 0.3,
  },
  searchWrap: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4 },
  searchBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingHorizontal: 14,
    gap: 10,
    ...shadow,
  },
  search: { flex: 1, paddingVertical: 12, fontSize: 16, color: colors.text },
  section: { marginTop: 20, marginBottom: 2, paddingHorizontal: 16 },
  notice: { marginHorizontal: 16, marginTop: 10, marginBottom: 4 },
  footDivider: { marginTop: 22 },
  gridRow: { paddingHorizontal: 16, gap: 12, marginTop: 12 },
  tileBox: { flex: 1 },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  // Full width: a centred text sized to itself is measured short on Android and loses a line.
  tileTitle: {
    alignSelf: 'stretch',
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
    textAlign: 'center',
  },
  count: {
    gap: 5,
    backgroundColor: colors.goldSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  countText: { color: '#6B5414', fontSize: 12, fontWeight: '700' },
});
