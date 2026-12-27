import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { ChevronIcon, ScrollIcon } from '../components/Icons';
import { ArchIcon, SectionTitle } from '../components/Ornament';
import { TopicArt } from '../components/TopicArt';
import { Button, Row, UIText } from '../components/ui';
import { ENC_TOPICS } from '../encHadith';
import { BOOK_NAMES } from '../i18n';
import { HADITH_BOOKS } from '../quranText';
import { colors, shadow } from '../theme';
import type { HadithBook, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithBooks'>;

/** How many subjects show before "all subjects" is asked for. */
const FIRST = 9;
const ACROSS = 3;

export default function HadithBooksScreen({ navigation }: Props) {
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  // While the app's screens are live, the list rolls up slowly by itself.
  const scroll = useLiveScroll<FlatList<HadithBook>>();
  const [all, setAll] = useState(false);
  const topics = all ? ENC_TOPICS : ENC_TOPICS.slice(0, FIRST);
  // The last row filled up, so that its pictures keep the others' width.
  const blanks = (ACROSS - (topics.length % ACROSS)) % ACROSS;

  const subjects = (
    <View style={styles.subjects}>
      <SectionTitle title={t('encTitle')} />
      <UIText style={styles.lead}>{t('encLead')}</UIText>
      <View style={[styles.grid, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        {topics.map(x => (
          <Pressable
            key={x.id}
            onPress={() => navigation.navigate('HadithTopic', { topic: x.id })}
            style={styles.topic}
            android_ripple={{ color: colors.primarySoft }}
          >
            <TopicArt topic={x} size={62} />
            <Text style={[styles.topicText, rtl && styles.topicRtl]} numberOfLines={2}>
              {x.title[lang]}
            </Text>
          </Pressable>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank-${i}`} style={styles.blank} />
        ))}
      </View>
      {all ? null : (
        <Button
          variant="outline"
          label={t('encAll', { n: ENC_TOPICS.length })}
          onPress={() => setAll(true)}
        />
      )}
      <SectionTitle title={t('hadithBooks')} style={styles.booksTitle} />
    </View>
  );

  return (
    <FlatList
      {...scroll}
      style={styles.root}
      data={HADITH_BOOKS}
      ListHeaderComponent={subjects}
      keyExtractor={b => b.key}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
      renderItem={({ item: b }) => {
        const name = BOOK_NAMES[b.key]?.[lang] ?? b.name;
        const single = b.sections.length === 1;
        const meta = [
          single ? null : t('chaptersCount', { n: b.sections.length }),
          t('hadithsCount', { n: b.total }),
        ]
          .filter(Boolean)
          .join(' · ');
        const langs = ['العربية', 'English', b.urdu ? 'اردو' : null].filter(Boolean) as string[];
        return (
          <Pressable
            onPress={() =>
              single
                ? navigation.navigate('HadithList', { book: b.key, section: b.sections[0].id, title: name })
                : navigation.navigate('HadithChapters', { book: b.key })
            }
            android_ripple={{ color: colors.primarySoft }}
            style={styles.card}
          >
            <Row style={styles.gap}>
              <ArchIcon size={44}>
                <ScrollIcon size={21} color={colors.primary} />
              </ArchIcon>
              <View style={styles.flex}>
                <UIText style={styles.title}>{name}</UIText>
                {lang !== 'en' ? <UIText style={styles.sub}>{BOOK_NAMES[b.key]?.en ?? b.name}</UIText> : null}
                <UIText style={styles.meta}>{meta}</UIText>
                <Row style={styles.tags}>
                  {langs.map(l => (
                    <View key={l} style={styles.tag}>
                      <Text style={styles.tagText}>{l}</Text>
                    </View>
                  ))}
                </Row>
              </View>
              <ChevronIcon size={20} color={colors.muted} flip={rtl} />
            </Row>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  subjects: { gap: 12 },
  lead: { color: colors.muted, fontSize: 13.5, lineHeight: 20, textAlign: 'center', alignSelf: 'stretch' },
  grid: { flexWrap: 'wrap', gap: 10 },
  topic: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
    ...shadow,
  },
  blank: { flexBasis: '30%', flexGrow: 1 },
  topicText: {
    alignSelf: 'stretch',
    minHeight: 38,
    color: colors.primary,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  topicRtl: { fontSize: 15, lineHeight: 26, minHeight: 52 },
  booksTitle: { marginTop: 14 },
  gap: { gap: 14 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  meta: { fontSize: 13, color: colors.primary, marginTop: 6, fontWeight: '600' },
  tags: { gap: 6, marginTop: 8, flexWrap: 'wrap' },
  tag: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
});
