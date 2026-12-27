import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { ChevronIcon, ScrollIcon } from '../components/Icons';
import { ArchIcon, Star8 } from '../components/Ornament';
import { Appear } from '../components/Motion';
import { QissaArt } from '../components/QissaArt';
import { Notice, Row, UIText } from '../components/ui';
import { digits } from '../i18n';
import { HADITH_STORIES, Passage, QISAS, Qissa, QISSA_GROUPS } from '../qisas';
import { SURAHS, surahTitle } from '../quranText';
import { colors, shadow } from '../theme';
import type { Lang, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Qisas'>;

type Item =
  | { kind: 'group'; key: string; title: string }
  | { kind: 'qissa'; key: string; qissa: Qissa; n: number }
  | { kind: 'hadith'; key: string; section: number; title: string };

/** "Al-Kahf 9–26", or "Al-Baqarah 258" for a single verse. */
export function passageLabel(x: Passage, lang: Lang): string {
  const name = surahTitle(SURAHS[x.surah - 1], lang);
  return x.from === x.to
    ? `${name} ${digits(x.from, lang)}`
    : `${name} ${digits(x.from, lang)}–${digits(x.to, lang)}`;
}

export default function QisasScreen({ navigation }: Props) {
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const scroll = useLiveScroll<FlatList<Item>>();

  const items: Item[] = [];
  let n = 0;
  for (const g of QISSA_GROUPS) {
    items.push({ kind: 'group', key: `g-${g.id}`, title: g.title[lang] });
    for (const q of QISAS.filter(x => x.group === g.id)) {
      n += 1;
      items.push({ kind: 'qissa', key: q.id, qissa: q, n });
    }
  }
  items.push({ kind: 'group', key: 'g-hadith', title: t('hadithStories') });
  for (const h of HADITH_STORIES) {
    items.push({
      kind: 'hadith',
      key: `h-${h.section}`,
      section: h.section,
      title: h.title[lang],
    });
  }

  const renderItem = ({ item, index }: { item: Item; index: number }) => {
    // The first rows come in one after another; rows met later by scrolling, at once.
    const delay = index < 10 ? index * 45 : 0;
    if (item.kind === 'group') {
      return (
        <View style={styles.groupWrap}>
          <Row style={styles.groupRow}>
            <Star8 size={14} dot={colors.gold} />
            <UIText style={[styles.group, styles.flex]}>{item.title}</UIText>
          </Row>
          {item.key === 'g-hadith' ? (
            <UIText style={styles.groupNote}>{t('hadithStoriesNote')}</UIText>
          ) : null}
        </View>
      );
    }
    if (item.kind === 'hadith') {
      return (
        <Appear delay={delay}>
          <Pressable
            onPress={() =>
              navigation.navigate('HadithList', {
                book: 'bukhari',
                section: item.section,
                title: item.title,
              })
            }
            style={styles.card}
            android_ripple={{ color: colors.primarySoft }}
          >
            <Row style={styles.gap12}>
              <ArchIcon size={34}>
                <ScrollIcon size={16} color={colors.primary} />
              </ArchIcon>
              <UIText style={[styles.title, styles.flex]}>{item.title}</UIText>
              <ChevronIcon size={20} color={colors.muted} flip={rtl} />
            </Row>
          </Pressable>
        </Appear>
      );
    }
    const q = item.qissa;
    return (
      <Appear delay={delay}>
        <Pressable
          onPress={() => navigation.navigate('Qissa', { id: q.id })}
          style={styles.card}
          android_ripple={{ color: colors.primarySoft }}
        >
          <Row style={styles.gap12}>
            <QissaArt id={q.id} size={44} arch />
            <View style={styles.flex}>
              <UIText style={styles.title}>{q.title[lang]}</UIText>
              <UIText style={styles.meta} numberOfLines={2}>
                {q.passages.map(x => passageLabel(x, lang)).join(' · ')}
              </UIText>
            </View>
            <ChevronIcon size={20} color={colors.muted} flip={rtl} />
          </Row>
        </Pressable>
      </Appear>
    );
  };

  return (
    <FlatList
      {...scroll}
      style={styles.root}
      data={items}
      keyExtractor={i => i.key}
      renderItem={renderItem}
      ListHeaderComponent={
        <Notice text={t('qisasNote')} style={styles.notice} />
      }
      initialNumToRender={14}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap12: { gap: 12 },
  notice: { margin: 16, marginBottom: 4 },
  groupWrap: { marginHorizontal: 16, marginTop: 18, marginBottom: 4, gap: 4 },
  groupRow: { gap: 8 },
  group: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  groupNote: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    padding: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  title: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 3 },
});
