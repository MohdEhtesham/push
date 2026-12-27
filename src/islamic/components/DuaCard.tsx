import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { getStreamSurah, getStreamTrInfo, VERSE_TR, verseTrCredit } from '../api';
import { useApp } from '../AppContext';
import { Dua, DUA_LABELS, DuaGrade, DuaSeg, DuaSource } from '../duas';
import { useAsync } from '../hooks';
import { BOOK_NAMES, digits, isRtlLang, StringKey } from '../i18n';
import { SURAHS, surahTitle } from '../quranText';
import { colors, dirText, quranStyle, shadow } from '../theme';
import type { Lang, RootStackParamList } from '../types';
import { BookIcon, ScrollIcon } from './Icons';
import { ItemActions } from './ItemActions';
import { Divider, Star8 } from './Ornament';
import { Row, UIText } from './ui';

const GRADE: Record<DuaGrade, StringKey> = {
  sahih: 'gradeSahih',
  hasan: 'gradeHasan',
  hasanSahih: 'gradeHasanSahih',
  hasanIsnad: 'gradeHasanIsnad',
};

type T = (key: StringKey, vars?: Record<string, string | number>) => string;

/** "3 times"; in Arabic مرات up to ten and مرة above. */
export function timesLabel(n: number, lang: Lang, t: T): string {
  if (lang === 'ar') return `${digits(n, lang)} ${n <= 10 ? 'مرات' : 'مرة'}`;
  return t('timesN', { n });
}

/** "Sahih al-Bukhari 6306", "Sunan Abu Dawud 5088 · Al-Albani: Sahih", "Al-Baqarah 255". */
export function sourceLabel(s: DuaSource, lang: Lang, t: T): string {
  if ('surah' in s) {
    const name = surahTitle(SURAHS[s.surah - 1], lang);
    return s.from === s.to
      ? `${name} ${digits(s.from, lang)}`
      : `${name} ${digits(s.from, lang)}–${digits(s.to, lang)}`;
  }
  const book = `${BOOK_NAMES[s.book]?.[lang] ?? s.book} ${digits(s.no, lang)}`;
  return s.grade ? `${book} · ${t('albaniGrade', { g: t(GRADE[s.grade]) })}` : book;
}

/** The dua as text, to share. */
export function duaText(dua: Dua, lang: Lang, t: T): string {
  const parts = [dua.title[lang]];
  for (const s of dua.segs) {
    const lines = [];
    if (s.label) lines.push(`${DUA_LABELS[s.label][lang]}:`);
    lines.push(s.times ? `${s.ar} (${timesLabel(s.times, lang, t)})` : s.ar);
    if (s.tr && lang !== 'ar') lines.push(s.tr[lang]);
    parts.push(lines.join('\n'));
  }
  parts.push(`— ${dua.sources.map(x => sourceLabel(x, lang, t)).join(' · ')}`);
  return parts.join('\n\n');
}

/**
 * One dua: its title, when to say it, each part in Arabic with how many times and its meaning,
 * and its sources, which open the hadith or the verse in the app.
 */
export function DuaCard({ dua }: { dua: Dua }) {
  const { t, lang, rtl, settings } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const size = Math.max(22, settings.arabicSize - 2);
  const trRtl = isRtlLang(lang);

  // Quran duas: the translation of their verses.
  const tr = VERSE_TR[lang];
  const surahs = useMemo(
    () => [...new Set(dua.segs.filter(s => s.quran).map(s => s.quran!.surah))],
    [dua],
  );
  const verses = useAsync(
    () =>
      !tr || !surahs.length
        ? Promise.resolve(null)
        : Promise.all(surahs.map(n => getStreamSurah(tr, n))).then(list => ({ tr, list })),
    [tr, surahs],
  );
  const info = useAsync(
    () =>
      !tr || !surahs.length
        ? Promise.resolve(null)
        : getStreamTrInfo(tr).then(data => ({ tr, data })),
    [tr, surahs.length > 0],
  );
  // A translation shows only with its credit, and never under another one's name.
  const trInfo = tr && info.data?.tr === tr ? info.data.data : null;
  const verseTexts = tr && trInfo && verses.data?.tr === tr ? verses.data.list : null;
  const credit = tr && trInfo ? verseTrCredit(tr, trInfo) : null;
  const partial = dua.segs.some(s => s.quran && !s.quran.whole);

  const meaningOf = (s: DuaSeg): string | null => {
    if (lang === 'ar') return null;
    if (s.tr) return s.tr[lang];
    if (s.quran && verseTexts) {
      return verseTexts[surahs.indexOf(s.quran.surah)]?.[s.quran.ayah - 1] ?? null;
    }
    return null;
  };

  const open = (s: DuaSource) => {
    if ('surah' in s) {
      navigation.navigate('Surah', { n: s.surah, ayah: s.from });
    } else {
      navigation.navigate('HadithList', {
        book: s.book,
        section: s.section,
        title: `${BOOK_NAMES[s.book]?.[lang] ?? s.book} ${digits(s.no, lang)}`,
        only: s.n,
        no: s.no,
      });
    }
  };

  const share = useCallback(() => {
    Share.share({ message: duaText(dua, lang, t) });
  }, [dua, lang, t]);

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[colors.gold, colors.goldLight, colors.gold]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topBand}
      />
      <Row style={styles.head}>
        <Star8 size={16} dot={colors.gold} style={styles.headStar} />
        <UIText style={styles.title}>{dua.title[lang]}</UIText>
      </Row>
      {dua.when ? <UIText style={styles.when}>{dua.when[lang]}</UIText> : null}

      {dua.segs.map((s, i) => {
        const meaning = meaningOf(s);
        return (
          <View key={i} style={styles.seg}>
            {i > 0 ? <Divider line={34} star={11} style={styles.segDivider} /> : null}
            {s.label || s.times ? (
              <Row style={styles.segTop}>
                {s.label ? (
                  <UIText style={styles.label}>{DUA_LABELS[s.label][lang]}</UIText>
                ) : (
                  <View />
                )}
                {s.times ? (
                  <View style={styles.times}>
                    <Text style={styles.timesText}>{timesLabel(s.times, lang, t)}</Text>
                  </View>
                ) : null}
              </Row>
            ) : null}
            <View style={styles.arPanel}>
              <Text style={[quranStyle(size), s.bismillah && styles.bismillah]}>{s.ar}</Text>
            </View>
            {meaning ? (
              <Text style={[styles.meaning, dirText(trRtl), trRtl && styles.meaningRtl]}>
                {meaning}
              </Text>
            ) : null}
          </View>
        );
      })}

      {credit && verseTexts ? (
        <UIText style={styles.credit}>
          {partial ? `${t('duaWholeVerse')} · ${credit}` : credit}
        </UIText>
      ) : null}

      <View style={[styles.sources, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        {dua.sources.map((s, i) => (
          <Pressable
            key={i}
            onPress={() => open(s)}
            style={styles.source}
            android_ripple={{ color: colors.primarySoft }}
          >
            <Row style={styles.sourceRow}>
              {'surah' in s ? (
                <BookIcon size={14} color={colors.primary} />
              ) : (
                <ScrollIcon size={14} color={colors.primary} />
              )}
              <Text style={styles.sourceText}>{sourceLabel(s, lang, t)}</Text>
            </Row>
          </Pressable>
        ))}
      </View>
      <View style={styles.actions}>
        <ItemActions
          mark={{ k: 'd', id: dua.id }}
          card={{ kind: 'dua', id: dua.id }}
          onShare={share}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 20,
    padding: 16,
    paddingTop: 18,
    gap: 8,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  topBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  head: { gap: 10, alignItems: 'flex-start' },
  headStar: { marginTop: 4 },
  title: { flex: 1, color: colors.primary, fontSize: 16.5, fontWeight: '800', lineHeight: 24 },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: 6,
    paddingTop: 12,
    paddingHorizontal: 4,
  },
  when: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  seg: { gap: 6 },
  segDivider: { marginTop: 8, marginBottom: 2 },
  arPanel: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  segTop: { justifyContent: 'space-between', gap: 8 },
  label: { color: '#8A6A1F', fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
  times: {
    backgroundColor: colors.goldSoft,
    borderRadius: 10,
    borderWidth: 0.8,
    borderColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  timesText: { color: '#6B5414', fontSize: 12.5, fontWeight: '800' },
  bismillah: { textAlign: 'center', color: colors.primary },
  meaning: { color: '#2C3A33', fontSize: 15, lineHeight: 23 },
  meaningRtl: { fontSize: 17.5, lineHeight: 31 },
  credit: { color: colors.muted, fontSize: 11.5, lineHeight: 16 },
  sources: { flexWrap: 'wrap', gap: 6, marginTop: 4 },
  source: {
    backgroundColor: colors.primarySoft,
    borderRadius: 12,
    borderWidth: 0.8,
    borderColor: 'rgba(11,61,46,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  sourceRow: { gap: 5 },
  sourceText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
});
