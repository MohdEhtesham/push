import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { HeadingBar } from '../components/HeadingBar';
import { ChevronIcon } from '../components/Icons';
import { TopicArt } from '../components/TopicArt';
import { ErrorState, Loader, NumberBadge, Row, UIText } from '../components/ui';
import { ENC_SOURCE, EncItem, encTopic, getEncTopic } from '../encHadith';
import { useAsync } from '../hooks';
import { isRtlLang } from '../i18n';
import { colors, shadow } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithTopic'>;

/** The hadiths of one subject, each by what it says; a tap opens it in full. */
export default function HadithTopicScreen({ route, navigation }: Props) {
  const topic = encTopic(route.params.topic);
  const { t, lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  // While the app's screens are live, the list rolls up slowly by itself.
  const scroll = useLiveScroll<FlatList<EncItem>>();
  const q = useAsync(() => getEncTopic(topic.id, lang), [topic.id, lang]);

  const renderItem = useCallback(
    ({ item, index }: { item: EncItem; index: number }) => (
      <Pressable
        onPress={() =>
          navigation.navigate('HadithOne', { topic: topic.id, at: index })
        }
        android_ripple={{ color: colors.primarySoft }}
        style={styles.card}
      >
        <Row style={styles.row}>
          <NumberBadge n={index + 1} size={36} />
          <UIText style={[styles.text, isRtlLang(lang) && styles.textRtl]}>
            {item.title}
          </UIText>
          <ChevronIcon size={18} color={colors.muted} flip={rtl} />
        </Row>
      </Pressable>
    ),
    [navigation, topic.id, lang, rtl],
  );

  return (
    <View style={styles.root}>
      <HeadingBar
        id="topicPattern"
        art={<TopicArt topic={topic} size={46} />}
        kicker={t('encTitle')}
        title={topic.title[lang]}
        meta={q.data ? t('hadithsCount', { n: q.data.length }) : ENC_SOURCE}
      />
      {q.data ? (
        <FlatList
          {...scroll}
          data={q.data}
          keyExtractor={h => h.id}
          renderItem={renderItem}
          ListFooterComponent={
            <UIText style={styles.credit}>{t('encCredit')}</UIText>
          }
          initialNumToRender={10}
          windowSize={9}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 20 },
          ]}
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
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  row: { gap: 12 },
  text: {
    flex: 1,
    color: colors.text,
    fontSize: 15.5,
    lineHeight: 24,
    fontWeight: '600',
  },
  textRtl: { fontSize: 17.5, lineHeight: 32, fontWeight: '400' },
  credit: { color: colors.muted, fontSize: 12.5, lineHeight: 19, marginTop: 8 },
});
