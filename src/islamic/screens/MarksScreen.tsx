import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { HeadingBar } from '../components/HeadingBar';
import {
  BeadsIcon,
  BookIcon,
  BookmarkIcon,
  ScrollIcon,
  StoriesIcon,
} from '../components/Icons';
import { MarkButton } from '../components/ItemActions';
import { ArchIcon } from '../components/Ornament';
import { Chip, Row, UIText } from '../components/ui';
import { digits, StringKey } from '../i18n';
import { Mark, markKey, MarkKind, markKind, markView } from '../marks';
import { arabicStyle, colors, dirText, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Marks'>;

const KINDS: [MarkKind, StringKey][] = [
  ['quran', 'quran'],
  ['hadith', 'hadith'],
  ['duas', 'duas'],
  ['stories', 'marksStories'],
];
const ICONS = {
  quran: BookIcon,
  hadith: ScrollIcon,
  duas: BeadsIcon,
  stories: StoriesIcon,
};

/** The user's bookmarks, the newest first, all together or one kind at a time. */
export default function MarksScreen({ navigation }: Props) {
  const { t, lang, settings } = useApp();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<MarkKind | null>(null);
  const marks = settings.marks;
  const list = kind ? marks.filter(m => markKind(m) === kind) : marks;

  const open = (m: Mark) => {
    const to = markView(m, lang, t)?.open;
    if (!to) return;
    // Told apart for the types: each page has its own parameters.
    switch (to.to) {
      case 'Surah':
        return navigation.navigate('Surah', to.params);
      case 'DuaList':
        return navigation.navigate('DuaList', to.params);
      case 'Waqia':
        return navigation.navigate('Waqia', to.params);
      case 'HadithList':
        return navigation.navigate('HadithList', to.params);
      case 'HadithOne':
        return navigation.navigate('HadithOne', to.params);
    }
  };

  const renderItem = ({ item }: { item: Mark }) => {
    const v = markView(item, lang, t);
    if (!v) return null;
    const Icon = ICONS[markKind(item)];
    return (
      <Pressable
        onPress={() => open(item)}
        style={styles.card}
        accessibilityRole="button"
        android_ripple={{ color: colors.goldSoft }}
      >
        <Row style={styles.head}>
          <View style={styles.icon}>
            <Icon size={18} color={colors.primary} />
          </View>
          <UIText style={styles.title} numberOfLines={2}>
            {v.title}
          </UIText>
          <MarkButton mark={item} size={22} />
        </Row>
        <Text
          numberOfLines={2}
          style={
            v.arabic
              ? [arabicStyle(19), styles.arabic]
              : [styles.text, dirText(false)]
          }
        >
          {v.text}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <HeadingBar
        id="marksPattern"
        art={
          <ArchIcon size={40} fill="rgba(255,255,255,0.08)">
            <BookmarkIcon size={18} color={colors.goldLight} on />
          </ArchIcon>
        }
        title={t('marks')}
        meta={digits(marks.length, lang)}
      />
      {marks.length ? (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label={t('marksAll')}
              active={!kind}
              onPress={() => setKind(null)}
            />
            {KINDS.filter(([k]) => marks.some(m => markKind(m) === k)).map(
              ([k, name]) => (
                <Chip
                  key={k}
                  label={t(name)}
                  active={kind === k}
                  onPress={() => setKind(k)}
                />
              ),
            )}
          </ScrollView>
        </View>
      ) : null}
      <FlatList
        data={list}
        keyExtractor={markKey}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.empty}>
            <BookmarkIcon size={44} color={colors.gold} />
            <Text style={styles.emptyText}>{t('marksEmpty')}</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 18,
    padding: 14,
    gap: 6,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  head: { gap: 10 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
  },
  title: { flex: 1, color: colors.primary, fontSize: 15.5, fontWeight: '800' },
  arabic: { color: colors.text },
  text: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  empty: { alignItems: 'center', gap: 14, padding: 40 },
  emptyText: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
});
