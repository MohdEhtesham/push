import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { HeadingBar } from '../components/HeadingBar';
import { ItemActions } from '../components/ItemActions';
import { Divider, Star8 } from '../components/Ornament';
import { TopicArt } from '../components/TopicArt';
import { Button, ErrorState, Loader, Row, UIText } from '../components/ui';
import { ENC_SOURCE, encTopic, getEncHadith, getEncTopic } from '../encHadith';
import { useAsync } from '../hooks';
import { digits, isRtlLang } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { arabicStyle, colors, dirText, shadow } from '../theme';
import type { RootStackParamList } from '../types';
import { TextSizeBar } from '../components/TextSizeBar';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithOne'>;

/**
 * One hadith of a subject: in Arabic and the app's language, who reported it and its grade, and,
 * once asked for, what it means and teaches (HadeethEnc's explanation: not the hadith's own
 * words, so it is never open by itself).
 */
export default function HadithOneScreen({ route, navigation }: Props) {
  const topic = encTopic(route.params.topic);
  const { t, lang, settings } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const ref = useRef<ScrollView>(null);
  // While the app's screens are live, the page rolls up slowly by itself.
  const scroll = useLiveScroll(ref);
  const [open, setOpen] = useState(false);
  const rtl = isRtlLang(lang);
  const size = settings.storySize - 2;
  const text = {
    fontSize: rtl ? size + 2 : size,
    lineHeight: Math.round(rtl ? (size + 2) * 1.85 : size * 1.65),
  };

  const list = useAsync(() => getEncTopic(topic.id, lang), [topic.id, lang]);
  const total = list.data?.length ?? 0;
  // Opened from a bookmark: by the hadith's own number, as its place may differ by language.
  const wanted = route.params.id;
  const found = wanted ? list.data?.findIndex(x => x.id === wanted) ?? -1 : -1;
  const at = found >= 0 ? found : route.params.at;
  const id = list.data?.[at]?.id;
  const q = useAsync(
    () => (id ? getEncHadith(id, lang) : Promise.resolve(null)),
    [id, lang],
  );
  // The one before stays loaded while the next comes: never show it under the new number.
  const h = q.data && q.data.id === id ? q.data : null;

  // The next one is fetched ahead, so it opens at once.
  const nextId = list.data?.[at + 1]?.id;
  useEffect(() => {
    if (h && nextId) getEncHadith(nextId, lang).catch(() => {});
  }, [h, nextId, lang]);

  const go = (to: number) => {
    ref.current?.scrollTo({ y: 0, animated: false });
    navigation.setParams({ at: to, id: undefined });
  };
  const share = () => {
    if (!h) return;
    Share.share({
      message: [
        h.arabic,
        h.text,
        [h.source, h.grade].filter(Boolean).join(' · '),
        `— ${ENC_SOURCE}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    }).catch(() => {});
  };

  const failed = list.error || q.error;
  return (
    <View style={styles.root}>
      <TextSizeBar />
      <HeadingBar
        id="hadithPattern"
        art={<TopicArt topic={topic} size={46} />}
        title={topic.title[lang]}
        meta={
          total
            ? t('encOf', {
                n: digits(at + 1, lang),
                total: digits(total, lang),
              })
            : ENC_SOURCE
        }
      />
      {h ? (
        <ScrollView
          {...scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={styles.card}>
            {h.arabic ? (
              <View style={styles.arPanel}>
                <Text
                  style={arabicStyle(Math.max(20, settings.arabicSize - 5))}
                >
                  {h.arabic}
                </Text>
              </View>
            ) : null}
            {h.text ? (
              <Text style={[styles.text, text, dirText(rtl)]}>{h.text}</Text>
            ) : null}
            <ItemActions
              mark={{
                k: 'e',
                topic: topic.id,
                id: h.id,
                text: h.text || h.arabic,
              }}
              card={{
                kind: 'hadith',
                arabic: h.arabic,
                text: h.text,
                rtl,
                source: [h.source, h.grade].filter(Boolean).join(' · '),
                credit: ENC_SOURCE,
              }}
              onShare={share}
            />
            <Row style={styles.tags}>
              {h.source ? (
                <View style={styles.tag}>
                  <UIText style={styles.tagText}>{h.source}</UIText>
                </View>
              ) : null}
              {h.grade ? (
                <View style={[styles.tag, styles.grade]}>
                  <UIText style={[styles.tagText, styles.gradeText]}>
                    {h.grade}
                  </UIText>
                </View>
              ) : null}
            </Row>
          </View>

          {h.meaning || h.lessons.length ? (
            <Button
              variant="outline"
              label={t(open ? 'encHide' : 'encShow')}
              onPress={() => setOpen(v => !v)}
            />
          ) : null}
          {open && (h.meaning || h.lessons.length) ? (
            <View style={styles.meaning}>
              {h.meaning ? (
                <>
                  <UIText style={styles.head}>{t('encMeaning')}</UIText>
                  <Text style={[styles.text, text, dirText(rtl)]}>
                    {h.meaning}
                  </Text>
                </>
              ) : null}
              {h.lessons.length ? (
                <>
                  <Divider style={styles.divider} />
                  <UIText style={styles.head}>{t('encLessons')}</UIText>
                  {h.lessons.map((x, i) => (
                    <Row key={i} style={styles.lesson}>
                      <Star8 size={13} dot={colors.gold} style={styles.star} />
                      <Text
                        style={[styles.text, styles.flex, text, dirText(rtl)]}
                      >
                        {x}
                      </Text>
                    </Row>
                  ))}
                </>
              ) : null}
            </View>
          ) : null}

          <Row style={styles.footer}>
            {at > 0 ? (
              <Button
                variant="outline"
                label={t('previous')}
                onPress={() => go(at - 1)}
                style={styles.flex}
              />
            ) : null}
            {at < total - 1 ? (
              <Button
                label={t('next')}
                onPress={() => go(at + 1)}
                style={styles.flex}
              />
            ) : null}
          </Row>
          <UIText style={styles.credit}>{t('encCredit')}</UIText>
        </ScrollView>
      ) : failed ? (
        <ErrorState onRetry={list.error ? list.reload : q.reload} />
      ) : (
        <Loader />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 14,
    gap: 12,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    ...shadow,
  },
  arPanel: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  text: { color: colors.text },
  tags: { flexWrap: 'wrap', gap: 6 },
  tag: {
    backgroundColor: colors.primarySoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  tagText: {
    color: colors.primary,
    fontSize: 12.5,
    lineHeight: 20,
    fontWeight: '700',
  },
  grade: { backgroundColor: colors.goldSoft },
  gradeText: { color: '#6B5414' },
  meaning: {
    backgroundColor: colors.cream,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.goldLine,
    padding: 14,
    gap: 8,
  },
  head: { color: colors.primary, fontSize: 15.5, fontWeight: '800' },
  divider: { marginVertical: 4 },
  lesson: { gap: 8, alignItems: 'flex-start' },
  star: { marginTop: 7 },
  footer: { gap: 10 },
  credit: { color: colors.muted, fontSize: 12.5, lineHeight: 19 },
});
