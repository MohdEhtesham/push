import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useLayoutEffect, useMemo } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getStreamSurah,
  getStreamTrInfo,
  getSurah,
  onScreenTrCredit,
  streamTrRtl,
} from '../api';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import {
  Button,
  Chip,
  ErrorState,
  Loader,
  NumberBadge,
  Row,
  UIText,
} from '../components/ui';
import { useAsync } from '../hooks';
import { digits } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { QISAS, qissaById, qissaVerses, QISSA_GROUPS } from '../qisas';
import { showsBismillah, SURAHS, surahTitle } from '../quranText';
import { colors, dirText, quranStyle } from '../theme';
import { Star8 } from '../components/Ornament';
import { HeadingBar } from '../components/HeadingBar';
import { QissaArt } from '../components/QissaArt';
import type { RootStackParamList, StreamTr } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Qissa'>;

/** The translations allowed on a stream (as on the live recitation screen). */
const TR_OPTIONS: { id: StreamTr; label: string | null }[] = [
  { id: 'urdu_kanzuliman', label: 'کنز الایمان' },
  { id: 'hindi_omari', label: 'हिंदी' },
  { id: 'english_saheeh', label: 'English' },
  { id: 'urdu_junagarhi', label: 'اردو · جوناگڑھی' },
  { id: 'none', label: null },
];

type Line =
  | { kind: 'head'; key: string; surah: number; from: number; to: number }
  | { kind: 'bismillah'; key: string; text: string }
  | {
      kind: 'verse';
      key: string;
      n: number;
      arabic: string;
      tr: string | null;
    };

/**
 * One story from the Quran, read like a book: each passage under its surah's name, verse by
 * verse, the Arabic and the chosen translation, exactly as they are. During a live of the app's
 * screens it scrolls up by itself.
 */
export default function QissaScreen({ route, navigation }: Props) {
  const qissa = qissaById(route.params.id) ?? QISAS[0];
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<FlatList<Line>>();
  const tr = settings.streamTr;
  const size = settings.arabicSize;
  const surahs = useMemo(
    () => [...new Set(qissa.passages.map(x => x.surah))],
    [qissa],
  );

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('qisas') });
  }, [navigation, t]);

  const arabic = useAsync(
    () => Promise.all(surahs.map(n => getSurah(n, 'none'))),
    [surahs],
  );
  // Each result carries the translation it is of: a reload keeps the old result for a moment.
  const trText = useAsync(
    () =>
      tr === 'none'
        ? Promise.resolve(null)
        : Promise.all(surahs.map(n => getStreamSurah(tr, n))).then(list => ({
            tr,
            list,
          })),
    [surahs, tr],
  );
  const info = useAsync(
    () =>
      tr === 'none'
        ? Promise.resolve(null)
        : getStreamTrInfo(tr).then(data => ({ tr, data })),
    [tr],
  );

  // A translation shows only with its own credit beside it, and never under another's name.
  const trInfo = info.data?.tr === tr ? info.data.data : null;
  const credit = onScreenTrCredit(tr, trInfo);
  const translations =
    tr !== 'none' && trInfo && trText.data?.tr === tr ? trText.data.list : null;
  const lines = useMemo(() => {
    if (!arabic.data) return null;
    const out: Line[] = [];
    for (const x of qissa.passages) {
      const i = surahs.indexOf(x.surah);
      const text = arabic.data[i];
      const translation = translations?.[i] ?? null;
      out.push({ kind: 'head', key: `h${x.surah}:${x.from}`, ...x });
      if (x.from === 1 && showsBismillah(x.surah) && text.bismillah) {
        out.push({
          kind: 'bismillah',
          key: `b${x.surah}`,
          text: text.bismillah,
        });
      }
      for (let v = x.from; v <= x.to; v++) {
        out.push({
          kind: 'verse',
          key: `${x.surah}:${v}`,
          n: v,
          arabic: text.ayahs[v - 1]?.arabic ?? '',
          tr: translation ? translation[v - 1] ?? '' : null,
        });
      }
    }
    return out;
  }, [arabic.data, translations, qissa, surahs]);

  const trRtl = streamTrRtl(tr);
  const renderItem = useCallback(
    ({ item }: { item: Line }) => {
      if (item.kind === 'head') {
        const s = SURAHS[item.surah - 1];
        const range =
          item.from === item.to
            ? t('qissaOne', {
                surah: surahTitle(s, lang),
                n: digits(item.from, lang),
              })
            : t('qissaRange', {
                surah: surahTitle(s, lang),
                from: digits(item.from, lang),
                to: digits(item.to, lang),
              });
        return (
          <Row style={styles.head}>
            <Text style={styles.headAr}>{s.ar}</Text>
            <Star8 size={10} dot={colors.gold} />
            <UIText style={styles.headRange}>{range}</UIText>
          </Row>
        );
      }
      if (item.kind === 'bismillah') {
        return (
          <Text style={[quranStyle(size), styles.bismillah]}>{item.text}</Text>
        );
      }
      return (
        <View style={styles.verse}>
          <Row>
            <NumberBadge n={digits(item.n, lang)} size={32} />
          </Row>
          <Text style={quranStyle(size)}>{item.arabic}</Text>
          {item.tr ? (
            <Text style={[styles.tr, dirText(trRtl), trRtl && styles.trRtl]}>
              {item.tr}
            </Text>
          ) : null}
        </View>
      );
    },
    [lang, size, t, trRtl],
  );

  const index = QISAS.findIndex(x => x.id === qissa.id);
  const prev = index > 0 ? QISAS[index - 1] : null;
  const next = index < QISAS.length - 1 ? QISAS[index + 1] : null;
  const group = QISSA_GROUPS.find(g => g.id === qissa.group);

  // Kept above the verses rather than scrolled away with them: during a live the page scrolls
  // by itself, and the story's name stays in sight.
  const header = (
    <HeadingBar
      id="qissaPattern"
      art={<QissaArt id={qissa.id} size={46} arch />}
      kicker={group?.title[lang]}
      title={qissa.title[lang]}
      meta={t('versesCount', { n: qissaVerses(qissa) })}
    />
  );

  const footer = (
    <Row style={styles.footer}>
      {prev ? (
        <Button
          variant="outline"
          label={`${t('previous')}: ${prev.title[lang]}`}
          onPress={() => navigation.replace('Qissa', { id: prev.id })}
          style={styles.flex}
        />
      ) : null}
      {next ? (
        <Button
          label={`${t('next')}: ${next.title[lang]}`}
          onPress={() => navigation.replace('Qissa', { id: next.id })}
          style={styles.flex}
        />
      ) : null}
    </Row>
  );

  const failed = arabic.error || trText.error || info.error;
  // With the credit bar below the list, it takes the bottom inset instead.
  const listPad = { paddingBottom: credit ? 16 : insets.bottom + 24 };
  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {TR_OPTIONS.map(o => (
            <Chip
              key={o.id}
              label={o.label ?? t('arabicOnly')}
              active={tr === o.id}
              onPress={() => update({ streamTr: o.id })}
            />
          ))}
        </ScrollView>
      </View>
      {header}
      {lines && (tr === 'none' || translations) ? (
        <FlatList
          {...scroll}
          data={lines}
          keyExtractor={l => l.key}
          renderItem={renderItem}
          ListFooterComponent={footer}
          initialNumToRender={8}
          windowSize={9}
          contentContainerStyle={listPad}
        />
      ) : failed ? (
        <ErrorState
          onRetry={() => {
            arabic.reload();
            trText.reload();
            info.reload();
          }}
        />
      ) : (
        <Loader />
      )}
      {credit && translations ? (
        // Kept in sight, not scrolled away with the page: the translation's terms ask for it
        // beside the text, and a live scrolls the page by itself.
        <View style={[styles.creditBar, { paddingBottom: insets.bottom + 8 }]}>
          <Text style={styles.creditText} numberOfLines={2}>
            {credit}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  toolbar: {
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
  chips: { gap: 8, paddingHorizontal: 16 },
  creditBar: {
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  creditText: {
    color: colors.muted,
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
  },
  // One slim line: the surah's name and the verses read from it.
  head: {
    marginTop: 14,
    marginHorizontal: 16,
    paddingVertical: 2,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.cream,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    justifyContent: 'center',
    gap: 8,
  },
  headAr: { color: colors.primary, fontSize: 18, lineHeight: 34 },
  headRange: {
    color: colors.primary,
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  bismillah: {
    textAlign: 'center',
    color: colors.primary,
    marginTop: 12,
    paddingHorizontal: 16,
  },
  verse: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 6,
  },
  tr: { color: '#2C3A33', fontSize: 15.5, lineHeight: 25 },
  trRtl: { fontSize: 18, lineHeight: 34 },
  footer: { gap: 10, padding: 16 },
});
