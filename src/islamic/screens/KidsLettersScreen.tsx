import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { HearButton } from '../components/KidsHear';
import { GoldFrame } from '../components/Ornament';
import { Button, Card, Notice, Row, UIText } from '../components/ui';
import { hifz } from '../hifz';
import { StringKey } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import { letterForms, LETTERS, letterVowels } from '../kids';
import { letterHeard } from '../kidsQaida';
import { colors, quranStyle, shadow } from '../theme';

const FORMS: StringKey[] = [
  'letterAlone',
  'letterStart',
  'letterMiddle',
  'letterEnd',
];
/** A colour for each letter's tile, in turn. */
const TINTS = [
  '#FBE3C0',
  '#D6EBDD',
  '#D5E8F5',
  '#F6D9D3',
  '#E6DDF3',
  '#F7EDB9',
];

/**
 * The 28 letters: one large, with how it is written alone, at a word's start, middle and end,
 * with zabar, zer and pesh, and a word that starts with it; under it all of them, right to left,
 * to choose from.
 */
export default function KidsLettersScreen() {
  const { t, lang } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<ScrollView>();
  const [at, setAt] = useState(0);
  const l = LETTERS[at];
  const forms = letterForms(l.ch);
  const joins = forms[0] !== forms[1];
  const heard = letterHeard(l.ch);
  useFocusEffect(useCallback(() => () => hifz.stop(), []));

  return (
    <ScrollView
      {...scroll}
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Card style={styles.panel}>
        <GoldFrame
          inset={6}
          radius={14}
          starFill={colors.card}
          opacity={0.75}
        />
        <Row style={styles.top}>
          <View
            style={[styles.big, { backgroundColor: TINTS[at % TINTS.length] }]}
          >
            <Text style={[quranStyle(66), styles.center, styles.lower]}>
              {l.ch}
            </Text>
          </View>
          <View style={styles.flex}>
            <UIText style={styles.name}>{l.name[lang]}</UIText>
            <Text style={[quranStyle(30), styles.word]}>{l.word}</Text>
            <UIText style={styles.means}>
              {lang === 'hi'
                ? `${l.say}: ${l.means.hi}`
                : lang === 'ar'
                ? l.name.ar
                : l.means[lang]}
            </UIText>
          </View>
        </Row>

        {heard ? (
          <View style={styles.hear}>
            <View style={styles.flex}>
              <HearButton
                of={{ surah: heard.surah, ayahs: [heard.ayah] }}
                label={t('hearName')}
              />
            </View>
            <Text style={quranStyle(24)}>{heard.ar}</Text>
          </View>
        ) : null}

        <View style={styles.boxes}>
          {forms.map((f, i) => (
            <View key={i} style={styles.box}>
              <Text style={[quranStyle(26), styles.center]}>{f}</Text>
              <Text style={styles.boxLabel}>{t(FORMS[i])}</Text>
            </View>
          ))}
        </View>
        {joins ? null : (
          <UIText style={styles.noJoin}>{t('letterNoJoin')}</UIText>
        )}

        <UIText style={styles.vowelsTitle}>{t('letterVowels')}</UIText>
        <View style={styles.boxes}>
          {letterVowels(l.ch).map((v, i) => (
            <View key={i} style={[styles.box, styles.vowel]}>
              <Text style={[quranStyle(30), styles.center]}>{v}</Text>
            </View>
          ))}
        </View>

        <Row style={styles.moves}>
          <Button
            variant="outline"
            label={t('previous')}
            disabled={at === 0}
            onPress={() => setAt(at - 1)}
            style={styles.flex}
          />
          <Button
            label={t('next')}
            disabled={at === LETTERS.length - 1}
            onPress={() => setAt(at + 1)}
            style={styles.flex}
          />
        </Row>
      </Card>

      {/* Right to left in every language, as the letters are read. */}
      <View style={styles.grid}>
        {LETTERS.map((x, i) => (
          <View key={x.ch} style={styles.cell}>
            <Pressable
              onPress={() => setAt(i)}
              accessibilityRole="button"
              accessibilityLabel={x.name[lang]}
              accessibilityState={{ selected: i === at }}
              style={[
                styles.tile,
                { backgroundColor: TINTS[i % TINTS.length] },
                i === at && styles.tileOn,
              ]}
            >
              <Text style={[quranStyle(26, 1.9), styles.center]}>{x.ch}</Text>
              <Text style={styles.tileName} numberOfLines={1}>
                {x.name[lang]}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Notice text={t('letterNote')} style={styles.notice} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 14 },
  // Full width: a centred text sized to itself is measured short on Android.
  center: { alignSelf: 'stretch', textAlign: 'center' },
  // The font keeps more room under a line than over it.
  lower: { transform: [{ translateY: 9 }] },
  panel: { paddingVertical: 22, paddingHorizontal: 20, gap: 12 },
  top: { gap: 16 },
  big: {
    width: 122,
    height: 136,
    borderRadius: 24,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  name: {
    color: colors.primary,
    fontSize: 23,
    lineHeight: 32,
    fontWeight: '900',
  },
  word: { textAlign: 'left', color: colors.text },
  means: { color: '#8A6A1F', fontSize: 15, lineHeight: 22, fontWeight: '700' },
  hear: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  boxes: { flexDirection: 'row-reverse', gap: 8 },
  box: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 14,
    paddingBottom: 6,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    backgroundColor: colors.cream,
  },
  vowel: { backgroundColor: colors.primarySoft },
  boxLabel: { color: colors.muted, fontSize: 12.5, fontWeight: '600' },
  noJoin: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  vowelsTitle: { color: colors.primary, fontSize: 14.5, fontWeight: '800' },
  moves: { gap: 10, marginTop: 2 },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap' },
  cell: { width: '20%', padding: 4 },
  tile: {
    alignItems: 'center',
    borderRadius: 16,
    paddingBottom: 6,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadow,
  },
  tileOn: { borderColor: colors.primary },
  tileName: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.text,
  },
  notice: { marginHorizontal: 0, marginTop: 0 },
});
