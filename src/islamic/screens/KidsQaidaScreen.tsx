import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { HeadingBar } from '../components/HeadingBar';
import { SoundIcon } from '../components/Icons';
import { Card, Notice, NumberBadge, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { hifz, useHifz } from '../hifz';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { QAIDA, QaidaPart } from '../kidsQaida';
import { colors, quranStyle } from '../theme';

/**
 * The qaida, part by part: look-alike letters, the names of the letters from the qari, zabar and
 * the other marks, and words of the Quran to read; a tap on a word plays the verse it is in.
 */
export default function KidsQaidaScreen() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<FlatList<QaidaPart>>();
  const h = useHifz();
  useFocusEffect(useCallback(() => () => hifz.stop(), []));

  const renderItem = ({ item, index }: { item: QaidaPart; index: number }) => (
    <Card style={styles.card}>
      <Row style={styles.head}>
        <NumberBadge n={index + 1} size={38} />
        <Text style={styles.title}>{item.title}</Text>
      </Row>
      {item.text.map(p => (
        <Text key={p} style={styles.text}>
          {p}
        </Text>
      ))}
      <View style={styles.grid}>
        {item.items.map(x => {
          const v = x.verse;
          const on =
            !!v &&
            h.state !== 'idle' &&
            h.surah === v.surah &&
            h.ayah === v.ayah;
          return (
            <View key={x.ar} style={styles.cell}>
              <Pressable
                disabled={!v}
                onPress={() =>
                  v && (on ? hifz.stop() : hifz.play(v.surah, [v.ayah], 1))
                }
                accessibilityRole="button"
                style={[styles.box, !!v && styles.boxVerse, on && styles.boxOn]}
                android_ripple={{ color: colors.goldSoft }}
              >
                <Text style={[quranStyle(28), styles.center]}>{x.ar}</Text>
                <Text style={styles.say}>{x.say}</Text>
                {v ? (
                  <View style={styles.speaker}>
                    <SoundIcon size={13} color={colors.gold} />
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </Card>
  );

  return (
    <View style={styles.root}>
      <HeadingBar
        id="kidsQaidaPattern"
        art={<WaqiaArt art="qaida" size={46} arch />}
        kicker={t('kids')}
        title={t('kidsQaida')}
        meta={t('kidsQaidaSub')}
      />
      {h.trouble ? (
        <UIText style={styles.trouble}>
          {t(h.trouble === 'busy' ? 'hifzBusy' : 'hifzOffline')}
        </UIText>
      ) : null}
      <FlatList
        {...scroll}
        data={QAIDA}
        extraData={h}
        keyExtractor={p => p.id}
        renderItem={renderItem}
        ListHeaderComponent={
          <Notice text={t('kidsQaidaNote')} style={styles.notice} />
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </View>
  );
}

const ltr = { textAlign: 'left', writingDirection: 'ltr' } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  notice: { marginHorizontal: 14, marginTop: 10 },
  trouble: {
    color: colors.danger,
    fontSize: 13,
    marginHorizontal: 14,
    marginTop: 8,
  },
  card: { marginHorizontal: 14, marginTop: 12, gap: 10 },
  head: { gap: 10 },
  title: {
    flex: 1,
    color: colors.primary,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
    ...ltr,
  },
  text: { color: colors.text, fontSize: 15.5, lineHeight: 25, ...ltr },
  // Right to left in every language, as Arabic is read.
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', margin: -4 },
  cell: { width: '33.33%', padding: 4 },
  box: {
    flex: 1,
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    backgroundColor: colors.primarySoft,
    paddingBottom: 8,
    overflow: 'hidden',
  },
  boxVerse: { backgroundColor: colors.cream },
  boxOn: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  center: { alignSelf: 'stretch', textAlign: 'center' },
  say: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  speaker: { position: 'absolute', top: 6, left: 7 },
});
