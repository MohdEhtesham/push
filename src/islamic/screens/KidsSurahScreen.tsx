import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { timesLabel } from '../components/DuaCard';
import { HeadingBar } from '../components/HeadingBar';
import {
  BookIcon,
  EyeIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
} from '../components/Icons';
import { ArchIcon } from '../components/Ornament';
import {
  Button,
  Chip,
  Notice,
  NumberBadge,
  Row,
  UIText,
} from '../components/ui';
import { hifz, useHifz } from '../hifz';
import { digits } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { KIDS_SURAHS, surahVerses } from '../kids';
import { surahKey, toggleLearnt } from '../kidsLog';
import { BISMILLAH, showsBismillah, SURAHS, surahTitle } from '../quranText';
import { RECITER } from '../recitation';
import { colors, quranStyle, shadow } from '../theme';
import { LearntTick } from './KidsLessonScreen';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'KidsSurahs'>;

const TIMES = [1, 3, 5, 10];

/**
 * Short surahs to learn by heart: a verse is heard as many times as chosen, or the whole surah,
 * verse by verse; and the verses can be hidden, to recite from memory and then look.
 */
export default function KidsSurahScreen({ route, navigation }: Props) {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<FlatList<string>>();
  const h = useHifz();
  const [n, setN] = useState(route.params?.n ?? KIDS_SURAHS[0]);
  const [times, setTimes] = useState(3);
  const [hidden, setHidden] = useState(false);
  /** Verses looked at while the rest are hidden. */
  const [seen, setSeen] = useState<number[]>([]);
  const surah = SURAHS[n - 1];
  const verses = surahVerses(n);

  // Leaving the page (or opening the surah over it) ends the recitation.
  useFocusEffect(useCallback(() => () => hifz.stop(), []));

  const choose = (s: number) => {
    hifz.stop();
    setSeen([]);
    setN(s);
  };
  const on = h.state !== 'idle';

  return (
    <View style={styles.root}>
      <FlatList
        horizontal
        inverted={false}
        data={KIDS_SURAHS}
        extraData={settings.kidsLearnt}
        keyExtractor={String}
        showsHorizontalScrollIndicator={false}
        style={styles.surahs}
        contentContainerStyle={styles.surahsIn}
        renderItem={({ item }) => (
          <Chip
            label={`${surahTitle(SURAHS[item - 1], lang)}${
              settings.kidsLearnt.includes(surahKey(item)) ? ' ⭐' : ''
            }`}
            active={item === n}
            onPress={() => choose(item)}
          />
        )}
      />
      <HeadingBar
        id="kidsSurahPattern"
        art={
          <ArchIcon
            size={40}
            fill="rgba(255,255,255,0.08)"
            stroke={colors.gold}
          >
            <Text style={styles.number}>{digits(n, lang)}</Text>
          </ArchIcon>
        }
        title={surahTitle(surah, lang)}
        meta={t('versesCount', { n: surah.ayahs })}
        end={<Text style={styles.headAr}>{surah.ar}</Text>}
      />
      <Row style={styles.options}>
        {TIMES.map(x => (
          <Chip
            key={x}
            label={`${digits(x, lang)}×`}
            active={x === times}
            onPress={() => {
              hifz.stop();
              setTimes(x);
            }}
          />
        ))}
        <View style={styles.flex} />
        <Pressable
          onPress={() => {
            setSeen([]);
            setHidden(!hidden);
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: hidden }}
          style={[styles.hide, hidden && styles.hideOn]}
        >
          <EyeIcon
            size={18}
            color={hidden ? colors.white : colors.primary}
            off={!hidden}
          />
          <Text style={[styles.hideText, hidden && styles.hideTextOn]}>
            {t('hifzHide')}
          </Text>
        </Pressable>
      </Row>

      <FlatList
        {...scroll}
        data={verses}
        extraData={[h, hidden, seen]}
        keyExtractor={(_, i) => `${n}:${i}`}
        ListHeaderComponent={
          showsBismillah(n) ? (
            <Text style={[quranStyle(24), styles.bismillah]}>{BISMILLAH}</Text>
          ) : null
        }
        renderItem={({ item, index }) => {
          const ayah = index + 1;
          const heard = on && h.surah === n && h.ayah === ayah;
          const covered = hidden && !seen.includes(ayah);
          return (
            <Pressable
              onPress={() =>
                covered ? setSeen([...seen, ayah]) : hifz.play(n, [ayah], times)
              }
              accessibilityRole="button"
              style={[styles.verse, heard && styles.verseOn]}
              android_ripple={{ color: colors.goldSoft }}
            >
              <View style={styles.side}>
                <NumberBadge n={ayah} size={36} />
                {heard ? (
                  <Text style={styles.time}>
                    {digits(`${h.time}/${times}`, lang)}
                  </Text>
                ) : null}
              </View>
              {covered ? (
                <UIText style={styles.covered}>{t('hifzReveal')}</UIText>
              ) : (
                <Text
                  style={[
                    quranStyle(Math.max(26, settings.arabicSize)),
                    styles.flex,
                  ]}
                >
                  {item}
                </Text>
              )}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View style={styles.foot}>
            <LearntTick
              on={settings.kidsLearnt.includes(surahKey(n))}
              onPress={() =>
                update({
                  kidsLearnt: toggleLearnt(settings.kidsLearnt, surahKey(n)),
                })
              }
            />
            <Button
              variant="outline"
              label={t('hifzMeaning')}
              icon={<BookIcon size={18} color={colors.primary} />}
              onPress={() => navigation.navigate('Surah', { n })}
            />
            <Notice text={t('hifzNote')} style={styles.notice} />
            <UIText style={styles.reciter}>{RECITER.name[lang]}</UIText>
          </View>
        }
        contentContainerStyle={styles.list}
      />

      <View style={[styles.bar, { paddingBottom: insets.bottom + 8 }]}>
        {h.trouble ? (
          <UIText style={styles.trouble}>
            {t(h.trouble === 'busy' ? 'hifzBusy' : 'hifzOffline')}
          </UIText>
        ) : null}
        <Row style={styles.gap}>
          {on ? (
            <>
              <Button
                label={
                  h.state === 'loading'
                    ? t('loading')
                    : t(h.state === 'paused' ? 'voiceResume' : 'voicePause')
                }
                disabled={h.state === 'loading'}
                icon={
                  h.state === 'paused' ? (
                    <PlayIcon size={18} color={colors.white} />
                  ) : (
                    <PauseIcon size={18} color={colors.white} />
                  )
                }
                onPress={h.state === 'paused' ? hifz.resume : hifz.pause}
                style={styles.flex}
              />
              <Button
                variant="outline"
                label={t('stop')}
                icon={<StopIcon size={18} color={colors.primary} />}
                onPress={hifz.stop}
              />
            </>
          ) : (
            <Button
              label={`${t('hifzWhole')} · ${timesLabel(times, lang, t)}`}
              icon={<PlayIcon size={18} color={colors.white} />}
              onPress={() =>
                hifz.play(
                  n,
                  verses.map((_, i) => i + 1),
                  times,
                )
              }
              style={styles.flex}
            />
          )}
        </Row>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  gap: { gap: 10 },
  surahs: { flexGrow: 0, backgroundColor: colors.card },
  surahsIn: { gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  number: { color: colors.goldLight, fontSize: 13, fontWeight: '800' },
  headAr: { color: '#FFF8E7', fontSize: 20, fontWeight: '700' },
  options: { gap: 6, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 },
  hide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 11,
  },
  hideOn: { backgroundColor: colors.primary },
  hideText: { color: colors.primary, fontSize: 13.5, fontWeight: '700' },
  hideTextOn: { color: colors.white },
  list: { paddingBottom: 20 },
  bismillah: {
    textAlign: 'center',
    color: colors.primary,
    marginHorizontal: 14,
  },
  verse: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 10,
    minHeight: 72,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    overflow: 'hidden',
    ...shadow,
  },
  verseOn: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  side: { alignItems: 'center', width: 44 },
  time: { color: '#6B5414', fontSize: 12.5, fontWeight: '800' },
  covered: {
    flex: 1,
    textAlign: 'center',
    color: colors.muted,
    fontSize: 14.5,
    fontStyle: 'italic',
  },
  foot: { marginHorizontal: 14, marginTop: 14, gap: 10 },
  notice: { marginHorizontal: 0, marginTop: 0 },
  reciter: { color: colors.muted, fontSize: 12.5 },
  bar: {
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 14,
    gap: 6,
  },
  trouble: { color: colors.danger, fontSize: 13 },
});
