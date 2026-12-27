import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll } from '../appLive';
import { CheckIcon, ChevronIcon } from '../components/Icons';
import { GoldFrame, Star8 } from '../components/Ornament';
import { RefChips } from '../components/RefChips';
import { Ring } from '../components/Ring';
import { Button, Notice, PatternBg, Row, UIText } from '../components/ui';
import { WaqiaArt } from '../components/WaqiaArt';
import { digits, isRtlLang } from '../i18n';
import { useKeepAwakeWhileFocused } from '../keepAwake';
import {
  arabicStyle,
  colors,
  dirText,
  HERO,
  quranStyle,
  shadow,
} from '../theme';
import {
  countRound,
  EMPTY_UMRAH,
  fromSafa,
  ROUNDS,
  toggleStep,
  UMRAH,
  UmrahStep,
} from '../umrah';

/**
 * Umrah step by step: what to do, what to say, and where it comes from; each step ticked when it
 * is done, and the seven rounds of the tawaf and the sa'i counted by tapping. The ticks and the
 * counts are kept, so the phone may go to sleep on the way.
 */
export default function UmrahScreen() {
  const { t, lang, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  useKeepAwakeWhileFocused();
  const scroll = useLiveScroll<ScrollView>();
  const state = settings.umrah;
  const done = UMRAH.filter(s => state.done.includes(s.id)).length;
  // Opens at the first step that is not done.
  const [open, setOpen] = useState<string | null>(
    () => UMRAH.find(s => !state.done.includes(s.id))?.id ?? null,
  );

  const tick = (step: UmrahStep, i: number) => {
    const was = state.done.includes(step.id);
    update({ umrah: toggleStep(state, step.id) });
    // On to the next one.
    if (!was) setOpen(UMRAH[i + 1]?.id ?? null);
  };
  const again = () =>
    Alert.alert(t('umrahAgain'), t('umrahAgainAsk'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('umrahAgain'),
        onPress: () => {
          update({ umrah: EMPTY_UMRAH });
          setOpen(UMRAH[0].id);
        },
      },
    ]);

  return (
    <ScrollView
      {...scroll}
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="umrahPattern" />
        <GoldFrame inset={7} radius={18} opacity={0.7} />
        <Row style={styles.heroRow}>
          <WaqiaArt art="kaaba" size={96} arch />
          <View style={styles.flex}>
            <UIText style={styles.heroTitle}>{t('umrah')}</UIText>
            <UIText style={styles.heroSub}>{t('umrahSub')}</UIText>
            <UIText style={styles.heroCount}>
              {t('umrahDone', { n: done, total: UMRAH.length })}
            </UIText>
          </View>
        </Row>
      </LinearGradient>
      <Notice text={t('umrahNote')} style={styles.notice} />

      {UMRAH.map((step, i) => (
        <Step
          key={step.id}
          step={step}
          n={i + 1}
          open={open === step.id}
          done={state.done.includes(step.id)}
          onOpen={() => setOpen(o => (o === step.id ? null : step.id))}
          onTick={() => tick(step, i)}
        />
      ))}

      {done || state.tawaf || state.sai ? (
        <Button variant="outline" label={t('umrahAgain')} onPress={again} />
      ) : null}
      <UIText style={styles.credit}>
        {t('umrahSources', { n: digits(UMRAH.length, lang) })}
      </UIText>
    </ScrollView>
  );
}

function Step({
  step,
  n,
  open,
  done,
  onOpen,
  onTick,
}: {
  step: UmrahStep;
  n: number;
  open: boolean;
  done: boolean;
  onOpen: () => void;
  onTick: () => void;
}) {
  const { t, lang, rtl, settings } = useApp();
  const trRtl = isRtlLang(lang);
  const size = Math.max(21, settings.arabicSize - 5);
  return (
    <View style={[styles.step, open && styles.stepOpen]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        android_ripple={{ color: colors.goldSoft }}
        style={styles.stepHead}
      >
        <Row style={styles.headRow}>
          <WaqiaArt art={step.art} size={52} arch />
          <View style={styles.flex}>
            <UIText style={styles.stepN}>{t('umrahStep', { n })}</UIText>
            <UIText style={styles.stepTitle}>{step.title[lang]}</UIText>
          </View>
          {done ? (
            <View style={styles.tick}>
              <CheckIcon size={18} color={colors.white} />
            </View>
          ) : (
            <View style={open ? styles.chevronOpen : styles.chevron}>
              <ChevronIcon size={20} color={colors.muted} flip={rtl && !open} />
            </View>
          )}
        </Row>
      </Pressable>
      {open ? (
        <View style={styles.body}>
          {step.counter ? <Counter of={step.counter} /> : null}
          {step.points.map((p, i) => (
            <Row key={i} style={styles.point}>
              <Star8 size={12} dot={colors.gold} style={styles.star} />
              <UIText style={styles.pointText}>{p[lang]}</UIText>
            </Row>
          ))}
          {step.say?.map((s, i) => (
            <View key={i} style={styles.say}>
              <UIText style={styles.when}>{s.when[lang]}</UIText>
              <Text style={s.quran ? quranStyle(size) : arabicStyle(size)}>
                {s.ar}
              </Text>
              {lang === 'ar' ? null : (
                <Text style={[styles.meaning, dirText(trRtl)]}>
                  {s.meaning[lang]}
                </Text>
              )}
            </View>
          ))}
          <RefChips refs={step.refs} />
          <Button
            variant={done ? 'outline' : 'primary'}
            label={t(done ? 'umrahUntick' : 'umrahTick')}
            onPress={onTick}
          />
        </View>
      ) : null}
    </View>
  );
}

/** The seven rounds: a large button to tap at the end of each, felt as a short buzz. */
function Counter({ of }: { of: 'tawaf' | 'sai' }) {
  const { t, lang, settings, update } = useApp();
  const state = settings.umrah;
  const n = state[of];
  const full = n >= ROUNDS;
  const add = (by: 1 | -1) => {
    if (by > 0) Vibration.vibrate(n + 1 >= ROUNDS ? [0, 90, 90, 90] : 45);
    update({ umrah: countRound(state, of, by) });
  };
  const say = full
    ? t(of === 'tawaf' ? 'tawafFull' : 'saiFull')
    : of === 'sai'
    ? t(fromSafa(n + 1) ? 'saiOut' : 'saiBack')
    : n < 3
    ? t('tawafBrisk')
    : t('tawafWalk');
  return (
    <LinearGradient colors={HERO} style={styles.counter}>
      <PatternBg id={`${of}Pattern`} />
      <Pressable
        onPress={() => add(1)}
        disabled={full}
        accessibilityRole="button"
        accessibilityLabel={t('roundAdd')}
        style={({ pressed }) => [styles.ring, pressed && styles.pressed]}
      >
        <Ring part={n / ROUNDS} size={164} width={12}>
          <Text style={styles.roundN}>{digits(full ? n : n + 1, lang)}</Text>
          <Text style={styles.roundOf}>
            {full ? t('roundsDone') : t('roundOf', { total: ROUNDS })}
          </Text>
        </Ring>
      </Pressable>
      <Text style={styles.roundSay}>{say}</Text>
      {full ? null : <Text style={styles.tap}>{t('roundTap')}</Text>}
      {n ? (
        <Pressable
          onPress={() => add(-1)}
          hitSlop={10}
          accessibilityRole="button"
        >
          <Text style={styles.undo}>{t('roundUndo')}</Text>
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 12 },
  hero: { borderRadius: 24, padding: 22, overflow: 'hidden' },
  heroRow: { gap: 16 },
  heroTitle: {
    color: colors.white,
    fontSize: 23,
    lineHeight: 33,
    fontWeight: '900',
  },
  heroSub: { color: colors.goldLight, fontSize: 13.5, lineHeight: 21 },
  heroCount: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  notice: { marginHorizontal: 0, marginTop: 0 },
  step: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    ...shadow,
  },
  stepOpen: { borderColor: colors.gold, borderWidth: 1.2 },
  stepHead: { padding: 12 },
  headRow: { gap: 12 },
  stepN: { color: '#8A6A1F', fontSize: 12, fontWeight: '800' },
  stepTitle: {
    color: colors.primary,
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '800',
  },
  tick: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary2,
  },
  chevron: {},
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  body: { paddingHorizontal: 14, paddingBottom: 16, gap: 12 },
  point: { gap: 10, alignItems: 'flex-start' },
  star: { marginTop: 7 },
  pointText: { flex: 1, color: colors.text, fontSize: 15.5, lineHeight: 25 },
  say: {
    backgroundColor: colors.cream,
    borderRadius: 16,
    borderWidth: 0.8,
    borderColor: colors.goldLine,
    padding: 12,
    gap: 4,
  },
  when: { color: '#8A6A1F', fontSize: 13, fontWeight: '800' },
  meaning: { color: '#2C3A33', fontSize: 14.5, lineHeight: 24 },
  counter: {
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
    overflow: 'hidden',
  },
  ring: { borderRadius: 82, backgroundColor: 'rgba(255,255,255,0.06)' },
  pressed: { backgroundColor: 'rgba(255,255,255,0.18)' },
  roundN: { color: colors.white, fontSize: 58, fontWeight: '900' },
  roundOf: { color: colors.goldLight, fontSize: 13.5, fontWeight: '700' },
  roundSay: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.white,
    fontSize: 15.5,
    lineHeight: 24,
    fontWeight: '700',
  },
  tap: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.goldLight,
    fontSize: 13,
    lineHeight: 20,
  },
  undo: { color: colors.goldLight, fontSize: 14, fontWeight: '700' },
  credit: { color: colors.muted, fontSize: 12.5, lineHeight: 20 },
});
