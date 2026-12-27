import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { SoundIcon } from '../components/Icons';
import { Chip, Notice, UIText } from '../components/ui';
import { hifz, useHifz } from '../hifz';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { meaningOf, WORD_GROUPS } from '../kidsWords';
import { colors, quranStyle, shadow } from '../theme';

const TINTS = [
  '#FBE3C0',
  '#D6EBDD',
  '#D5E8F5',
  '#F6D9D3',
  '#E6DDF3',
  '#F7EDB9',
];

/**
 * Arabic words by subject, with their reading and meaning; the meaning can be hidden, to be
 * asked. A word that is in the Quran plays a verse that has it.
 */
export default function KidsWordsScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<ScrollView>();
  const h = useHifz();
  const [at, setAt] = useState(0);
  const [hidden, setHidden] = useState(false);
  /** Words opened while the meanings are hidden. */
  const [seen, setSeen] = useState<string[]>([]);
  useFocusEffect(useCallback(() => () => hifz.stop(), []));
  const group = WORD_GROUPS[at];

  return (
    <View style={styles.root}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.groups}
        contentContainerStyle={styles.groupsIn}
      >
        {WORD_GROUPS.map((g, i) => (
          <Chip
            key={g.id}
            label={g.title[lang]}
            active={i === at}
            onPress={() => {
              hifz.stop();
              setSeen([]);
              setAt(i);
            }}
          />
        ))}
      </ScrollView>
      <ScrollView
        {...scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.hide}>
          <Chip
            label={t('kidsHideMeaning')}
            active={hidden}
            onPress={() => {
              setSeen([]);
              setHidden(!hidden);
            }}
          />
        </View>
        {h.trouble ? (
          <UIText style={styles.trouble}>
            {t(h.trouble === 'busy' ? 'hifzBusy' : 'hifzOffline')}
          </UIText>
        ) : null}
        <View style={styles.grid}>
          {group.words.map((x, i) => {
            const v = x.verse;
            const on =
              !!v &&
              h.state !== 'idle' &&
              h.surah === v.surah &&
              h.ayah === v.ayah;
            const covered = hidden && !seen.includes(x.ar);
            return (
              <View key={x.ar} style={styles.cell}>
                <Pressable
                  onPress={() => {
                    if (covered) setSeen([...seen, x.ar]);
                    else if (on) hifz.stop();
                    else if (v) hifz.play(v.surah, [v.ayah], 1);
                  }}
                  accessibilityRole="button"
                  style={[
                    styles.box,
                    { backgroundColor: TINTS[i % TINTS.length] },
                    on && styles.boxOn,
                  ]}
                  android_ripple={{ color: colors.goldSoft }}
                >
                  {x.digit ? <Text style={styles.digit}>{x.digit}</Text> : null}
                  {x.color ? (
                    <View
                      style={[styles.swatch, { backgroundColor: x.color }]}
                    />
                  ) : null}
                  <Text style={[quranStyle(27, 1.9), styles.center]}>
                    {x.ar}
                  </Text>
                  {covered ? (
                    <Text style={styles.covered}>?</Text>
                  ) : (
                    <>
                      {lang === 'hi' ? (
                        <Text style={styles.say}>{x.say}</Text>
                      ) : null}
                      <Text style={styles.means}>{meaningOf(x, lang)}</Text>
                    </>
                  )}
                  {v ? (
                    <View style={styles.speaker}>
                      <SoundIcon size={15} color={colors.primary} />
                    </View>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
        <Notice text={t('kidsWordsNote')} style={styles.notice} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  groups: { flexGrow: 0, backgroundColor: colors.card },
  groupsIn: { gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  content: { padding: 14, gap: 12 },
  hide: { flexDirection: 'row' },
  trouble: { color: colors.danger, fontSize: 13 },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', margin: -5 },
  cell: { width: '50%', padding: 5 },
  box: {
    flex: 1,
    minHeight: 124,
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 8,
    overflow: 'hidden',
    ...shadow,
  },
  boxOn: { borderColor: colors.gold },
  center: { alignSelf: 'stretch', textAlign: 'center' },
  digit: {
    position: 'absolute',
    top: 8,
    right: 14,
    color: colors.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  swatch: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  say: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '800',
  },
  means: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: '#6B5414',
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '700',
  },
  covered: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.muted,
    fontSize: 22,
    fontWeight: '800',
  },
  speaker: { position: 'absolute', top: 10, left: 11 },
  notice: { marginHorizontal: 0, marginTop: 6 },
});
