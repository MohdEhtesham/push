import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ayah, getSurah, liveQuranTr, quranTrRtl } from '../api';
import { useApp } from '../AppContext';
import { useAppLiveOn, useLiveScroll, useStreaming } from '../appLive';
import { ItemActions } from '../components/ItemActions';
import { Button, Chip, ErrorState, Loader, NumberBadge, Row, UIText } from '../components/ui';
import { useAsync } from '../hooks';
import { digits } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { SURAHS, surahTitle } from '../quranText';
import { colors, dirText, quranStyle } from '../theme';
import { HeadingBar } from '../components/HeadingBar';
import { ArchIcon } from '../components/Ornament';
import { PlayVerse, useVersePlaying, VerseStrip } from '../components/VersePlayer';
import { hifz } from '../hifz';
import type { QuranTr, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Surah'>;

const TR_OPTIONS: { id: QuranTr; label: string | null }[] = [
  { id: 'en.sahih', label: 'English' },
  { id: 'ur.kanzuliman', label: 'کنز الایمان' },
  { id: 'ur.jalandhry', label: 'اردو · جالندھری' },
  { id: 'hi.hindi', label: 'हिंदी' },
  { id: 'ar.muyassar', label: 'التفسير الميسر' },
  { id: 'none', label: null },
];


export default function SurahScreen({ route, navigation }: Props) {
  const { n, ayah: startAyah } = route.params;
  const surah = SURAHS[n - 1];
  const { t, lang, settings, update } = useApp();
  // The screen stays on while reading.
  useKeepAwakeWhileFocused();
  const insets = useSafeAreaInsets();
  // While live, only a translation that may go on a stream (liveQuranTr); the choice is kept.
  const streaming = useStreaming();
  const tr = streaming ? liveQuranTr(settings.quranTr) : settings.quranTr;
  const size = settings.arabicSize;
  const q = useAsync(() => getSurah(n, tr), [n, tr]);
  // A reload keeps the old verses on screen until the new ones come: never show their
  // translation once it is no longer the one chosen (or allowed on a live).
  const showTr = tr !== 'none' && q.data?.tr === tr;

  const listRef = useRef<FlatList<Ayah>>(null);
  // While the app's screens are live, the verses roll up slowly by themselves.
  const scroll = useLiveScroll(listRef);
  const didJump = useRef(false);
  const retries = useRef(0);
  const [topAyah, setTopAyah] = useState(startAyah ?? 1);

  // The verse being recited is marked, and the list follows it; during a live of the app's
  // screens the page moves by itself, and only the mark goes along.
  const heard = useVersePlaying(n);
  const [asked, setAsked] = useState(false);
  const appLiveOn = useAppLiveOn();
  const started = useRef(0);
  useEffect(() => {
    if (!heard) {
      started.current = 0;
      return;
    }
    // The first one was tapped where it is: only the ones after it are brought into view.
    if (!started.current) started.current = heard;
    else if (!appLiveOn)
      listRef.current?.scrollToIndex({ index: heard - 1, viewPosition: 0.15, animated: true });
  }, [heard, appLiveOn]);
  // Leaving the page, or turning to another surah, ends it.
  useEffect(() => () => hifz.stop(), []);

  useLayoutEffect(() => {
    navigation.setOptions({ title: `${digits(n, lang)}. ${surahTitle(surah, lang)}` });
  }, [navigation, n, lang, surah]);

  // Remember where the reader is, a moment after scrolling stops.
  useEffect(() => {
    const id = setTimeout(() => update({ lastRead: { surah: n, ayah: topAyah }, readMode: 'list' }), 700);
    return () => clearTimeout(id);
  }, [n, topAyah, update]);

  // Jump to the verse we were opened at (continue reading / verse of the day).
  useEffect(() => {
    if (!q.data || didJump.current || !startAyah || startAyah <= 1) return;
    didJump.current = true;
    const index = Math.min(startAyah - 1, q.data.ayahs.length - 1);
    setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 60);
  }, [q.data, startAyah]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const first = viewableItems.find(v => v.isViewable && v.item);
    if (first) setTopAyah((first.item as Ayah).n);
  }).current;

  const share = useCallback(
    (a: Ayah) => {
      const ref = `${lang === 'hi' ? surahTitle(surah, lang) : surah.en} ${surah.n}:${a.n}`;
      const text = showTr ? a.translation : '';
      Share.share({ message: [a.arabic, text, `— ${ref}`].filter(Boolean).join('\n\n') });
    },
    [surah, showTr, lang],
  );

  const renderItem = useCallback(
    ({ item }: { item: Ayah }) => (
      <View style={[styles.ayah, item.n === heard && styles.heard]}>
        <Row style={styles.ayahTop}>
          <NumberBadge n={item.n} size={36} />
          {item.sajda ? <Text style={styles.sajda}>۩</Text> : null}
          <View style={styles.flex} />
          <ItemActions
            mark={{ k: 'q', surah: n, ayah: item.n, text: item.arabic }}
            card={{ kind: 'ayah', surah: n, ayah: item.n }}
            onShare={() => share(item)}
          >
            <PlayVerse
              surah={n}
              ayah={item.n}
              playing={item.n === heard}
              onPlay={() => setAsked(true)}
            />
          </ItemActions>
        </Row>
        <Text style={quranStyle(size)}>{item.arabic}</Text>
        {showTr && item.translation ? (
          <Text style={[styles.translation, dirText(quranTrRtl(tr)), quranTrRtl(tr) && styles.rtlTranslation]}>
            {item.translation}
          </Text>
        ) : null}
      </View>
    ),
    [size, tr, showTr, share, n, heard],
  );

  // The surah's heading is kept above the verses, not scrolled away with them: during a live or
  // a screen share the page scrolls by itself, and its name stays in sight.
  const heading = (
    <HeadingBar
      id="surahPattern"
      art={
        <ArchIcon size={40} fill="rgba(255,255,255,0.08)" stroke={colors.gold}>
          <Text style={styles.number}>{digits(n, lang)}</Text>
        </ArchIcon>
      }
      title={
        lang === 'en'
          ? `${surah.en} · ${surah.meaning}`
          : lang === 'hi'
          ? surahTitle(surah, lang)
          : surah.en
      }
      meta={`${surah.type === 'Meccan' ? t('meccan') : t('medinan')} · ${t('versesCount', {
        n: surah.ayahs,
      })}`}
      end={<Text style={styles.headingAr}>{surah.ar}</Text>}
    />
  );
  const header = q.data?.bismillah ? (
    <Text style={[quranStyle(size), styles.bismillah]}>{q.data.bismillah}</Text>
  ) : null;

  const footer = (
    <Row style={styles.footer}>
      {n > 1 ? (
        <Button
          variant="outline"
          label={`${t('previous')}: ${surahTitle(SURAHS[n - 2], lang)}`}
          onPress={() => navigation.replace('Surah', { n: n - 1 })}
          style={styles.flex}
        />
      ) : null}
      {n < 114 ? (
        <Button
          label={`${t('next')}: ${surahTitle(SURAHS[n], lang)}`}
          onPress={() => navigation.replace('Surah', { n: n + 1 })}
          style={styles.flex}
        />
      ) : null}
    </Row>
  );

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {TR_OPTIONS.map(o => (
            <Chip
              key={o.id}
              label={o.label ?? t('arabicOnly')}
              active={tr === o.id}
              onPress={() =>
                streaming && liveQuranTr(o.id) !== o.id
                  ? Alert.alert(t('translation'), t('liveTrOnly'))
                  : update({ quranTr: o.id })
              }
            />
          ))}
        </ScrollView>
        <Row style={styles.sizeRow}>
          <UIText style={styles.sizeLabel}>{t('textSize')}</UIText>
          <Chip label="A−" onPress={() => update({ arabicSize: Math.max(20, size - 2) })} disabled={size <= 20} />
          <Chip label="A+" onPress={() => update({ arabicSize: Math.min(44, size + 2) })} disabled={size >= 44} />
          {q.loading && q.data ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          <View style={styles.flex} />
          <Chip label={t('listen')} onPress={() => navigation.navigate('Recitation', { surah: n })} />
          <Chip
            label={t('bookView')}
            onPress={() => navigation.navigate('Mushaf', { surah: n, ayah: topAyah })}
          />
        </Row>
      </View>

      {heading}
      {q.data ? (
        <FlatList
          {...scroll}
          data={q.data.ayahs}
          keyExtractor={a => String(a.n)}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 40 }}
          initialNumToRender={8}
          windowSize={9}
          onScrollToIndexFailed={info => {
            if (retries.current++ > 4) return;
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
            setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, animated: false }), 150);
          }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        />
      ) : q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : (
        <Loader />
      )}
      <VerseStrip surah={n} asked={asked} bottom={insets.bottom} />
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
    gap: 8,
  },
  chips: { gap: 8, paddingHorizontal: 16 },
  sizeRow: { gap: 8, paddingHorizontal: 16 },
  sizeLabel: { color: colors.muted, fontSize: 13 },
  number: { color: colors.goldLight, fontSize: 14, fontWeight: '800' },
  headingAr: { color: '#FFF8E7', fontSize: 20, lineHeight: 38 },
  bismillah: { textAlign: 'center', color: colors.primary, marginTop: 10, marginBottom: 8, paddingHorizontal: 16 },
  ayah: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 6,
  },
  ayahTop: { gap: 8 },
  heard: { backgroundColor: '#F1F6EC' },
  sajda: { color: colors.gold, fontSize: 22 },
  translation: { color: '#2C3A33', fontSize: 15.5, lineHeight: 25 },
  rtlTranslation: { fontSize: 18, lineHeight: 34 },
  footer: { gap: 10, padding: 16 },
});
