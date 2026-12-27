import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { Ring } from '../components/Ring';
import { BookIcon, CheckIcon } from '../components/Icons';
import { GoldFrame } from '../components/Ornament';
import {
  Button,
  Card,
  Chip,
  Notice,
  PatternBg,
  Row,
  UIText,
} from '../components/ui';
import { digits } from '../i18n';
import { useNow } from '../hooks';
import {
  finish,
  isRead,
  KHATM_DAYS,
  khatmToday,
  newPlan,
  pagesOf,
  pageVerses,
  readTo,
} from '../khatm';
import { savedPage } from '../mushaf';
import { SURAHS, surahTitle } from '../quranText';
import { ramadanNow } from '../ramadan';
import { colors, HERO } from '../theme';
import type { KhatmPlan, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Khatm'>;

/** Reading the whole Quran in so many days: the plan, today's pages, how far it has come. */
export default function KhatmScreen({ navigation }: Props) {
  const { settings } = useApp();
  const insets = useSafeAreaInsets();
  const now = useNow(60 * 1000);
  const { plan } = settings.khatm;
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      {plan ? (
        <Going plan={plan} now={now} navigation={navigation} />
      ) : (
        <Choose now={now} />
      )}
    </ScrollView>
  );
}

/** No plan yet: in how many days, and from where. */
function Choose({ now }: { now: Date }) {
  const { t, settings, calc, update } = useApp();
  const style = settings.mushafStyle;
  const total = pagesOf(style);
  const at = savedPage(settings, style) ?? 1;
  const [days, setDays] = useState(30);
  const [here, setHere] = useState(false);
  const read = here ? at - 1 : 0;
  const perDay = Math.ceil((total - read) / days);
  const ramadan = ramadanNow(now, calc.adjust);
  const done = settings.khatm.finished.length;

  return (
    <>
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="khatmPattern" />
        <GoldFrame inset={8} radius={18} opacity={0.7} />
        <Text style={styles.heroTitle}>{t('khatm')}</Text>
        <Text style={styles.heroSub}>{t('khatmSub')}</Text>
        {done ? (
          <Text style={styles.heroNote}>{t('khatmCount', { n: done })}</Text>
        ) : null}
      </LinearGradient>
      {ramadan && !ramadan.day && ramadan.daysLeft <= 60 ? (
        <Notice
          text={t('khatmRamadan', { n: ramadan.daysLeft })}
          style={styles.notice}
        />
      ) : null}
      <Card style={styles.card}>
        <UIText style={styles.title}>{t('khatmPick')}</UIText>
        <Row style={styles.wrap}>
          {KHATM_DAYS.map(d => (
            <Chip
              key={d}
              label={t('khatmDays', { n: d })}
              active={d === days}
              onPress={() => setDays(d)}
            />
          ))}
        </Row>
        <UIText style={styles.about}>
          {t('khatmAbout', { n: perDay, m: Math.ceil(perDay / 5) })}
        </UIText>
        {at > 1 ? (
          <>
            <UIText style={styles.title}>{t('khatmFrom')}</UIText>
            <Row style={styles.wrap}>
              <Chip
                label={t('khatmBegin')}
                active={!here}
                onPress={() => setHere(false)}
              />
              <Chip
                label={t('khatmHere', { n: at })}
                active={here}
                onPress={() => setHere(true)}
              />
            </Row>
          </>
        ) : null}
        <Button
          label={t('khatmStart')}
          onPress={() =>
            update({
              khatm: {
                ...settings.khatm,
                plan: newPlan(style, days, read, new Date()),
              },
            })
          }
        />
        <UIText style={styles.sub}>
          {t(style === 'indopak' ? 'styleIndopak' : 'styleMadani')} ·{' '}
          {t('khatmTotal', { n: total })}
        </UIText>
      </Card>
    </>
  );
}

function Going({
  plan,
  now,
  navigation,
}: {
  plan: KhatmPlan;
  now: Date;
  navigation: Props['navigation'];
}) {
  const { t, lang, settings, update } = useApp();
  const day = khatmToday(plan, now);
  const all = isRead(plan);
  const verses = pageVerses(plan.style, day.from, day.to);
  const name = (v: { surah: number; ayah: number }) =>
    `${surahTitle(SURAHS[v.surah - 1], lang)} ${digits(v.ayah, lang)}`;
  const book = savedPage(settings, plan.style);
  const share = day.to - day.from + 1;
  const read = (page: number) =>
    update({ khatm: readTo(settings.khatm, page, new Date()) });

  const open = () => {
    // The plan counts the pages of its own mushaf.
    if (settings.mushafStyle !== plan.style)
      update({ mushafStyle: plan.style });
    navigation.navigate('Mushaf', { page: Math.min(day.total, plan.read + 1) });
  };
  const leave = () =>
    Alert.alert(t('khatmStop'), t('khatmStopAsk'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('khatmStop'),
        style: 'destructive',
        onPress: () => update({ khatm: { ...settings.khatm, plan: null } }),
      },
    ]);

  return (
    <>
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="khatmPattern" />
        <GoldFrame inset={8} radius={18} opacity={0.7} />
        <Ring part={day.part} size={148}>
          <Text style={styles.percent}>
            {digits(Math.floor(day.part * 100), lang)}%
          </Text>
          <Text style={styles.ringSub}>
            {digits(plan.read, lang)} / {digits(day.total, lang)}
          </Text>
        </Ring>
        <Text style={styles.heroSub}>
          {day.late
            ? t('khatmLate')
            : t('khatmDayOf', { n: day.day, total: plan.days })}
        </Text>
      </LinearGradient>

      {all ? (
        <Card style={styles.card}>
          <Text style={styles.full}>🌙</Text>
          <Text style={styles.fullText}>{t('khatmFull')}</Text>
          <Button
            label={t('khatmFinish')}
            onPress={() =>
              update({ khatm: finish(settings.khatm, new Date()) })
            }
          />
        </Card>
      ) : (
        <Card style={styles.card}>
          <UIText style={styles.kicker}>{t('khatmToday')}</UIText>
          <UIText style={styles.pages}>
            {day.from === day.to
              ? t('pageN', { n: day.from })
              : t('khatmPages', { a: day.from, b: day.to })}
          </UIText>
          <UIText style={styles.sub}>
            {name(verses.first)} — {name(verses.last)}
          </UIText>
          <View style={styles.bar}>
            <View
              style={[
                styles.barIn,
                { width: `${(100 * day.readToday) / share}%` },
              ]}
            />
          </View>
          {day.done ? (
            <Row style={styles.done}>
              <CheckIcon size={20} color={colors.primary2} />
              <UIText style={styles.doneText}>{t('khatmDone')}</UIText>
            </Row>
          ) : (
            <UIText style={styles.sub}>
              {t('khatmReadOf', { n: day.readToday, total: share })}
            </UIText>
          )}
          <Button
            label={`${t('khatmOpen')} · ${t('pageN', {
              n: Math.min(day.total, plan.read + 1),
            })}`}
            icon={<BookIcon size={18} color={colors.white} />}
            onPress={open}
          />
          {day.done ? null : (
            <Button
              variant="outline"
              label={t('khatmAllRead')}
              onPress={() => read(day.to)}
            />
          )}
        </Card>
      )}

      <Card style={styles.card}>
        <Row style={styles.between}>
          <UIText style={[styles.title, styles.flex]}>
            {t('khatmReadTo')}
          </UIText>
          <Step
            label="−"
            disabled={plan.read === 0}
            onPress={() => read(plan.read - 1)}
          />
          <Text style={styles.count}>{digits(plan.read, lang)}</Text>
          <Step label="+" disabled={all} onPress={() => read(plan.read + 1)} />
        </Row>
        {book && book > plan.read ? (
          <Chip
            label={t('khatmBookAt', { n: book })}
            onPress={() => read(book)}
          />
        ) : null}
        <UIText style={styles.sub}>{t('khatmAuto')}</UIText>
        <Pressable onPress={leave} hitSlop={8}>
          <UIText style={styles.leave}>{t('khatmStop')}</UIText>
        </Pressable>
      </Card>
    </>
  );
}

function Step({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.step, disabled && styles.off]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 14 },
  hero: {
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 22,
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    minHeight: 170,
  },
  heroTitle: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.white,
    fontSize: 25,
    lineHeight: 36,
    fontWeight: '900',
  },
  heroSub: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.goldLight,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
  },
  heroNote: { color: colors.white, fontSize: 13.5 },
  percent: { color: colors.white, fontSize: 30, fontWeight: '900' },
  ringSub: { color: colors.goldLight, fontSize: 13.5, fontWeight: '700' },
  notice: { marginHorizontal: 0, marginTop: 0 },
  card: { marginHorizontal: 0, marginTop: 0, padding: 18, gap: 12 },
  title: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  kicker: { color: '#8A6A1F', fontSize: 13.5, fontWeight: '800' },
  pages: {
    color: colors.primary,
    fontSize: 23,
    lineHeight: 32,
    fontWeight: '900',
  },
  about: { color: colors.text, fontSize: 15, lineHeight: 23 },
  sub: { color: colors.muted, fontSize: 13.5, lineHeight: 21 },
  wrap: { flexWrap: 'wrap', gap: 8 },
  between: { gap: 12 },
  bar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.goldSoft,
    overflow: 'hidden',
  },
  barIn: { height: 10, borderRadius: 5, backgroundColor: colors.gold },
  done: { gap: 8 },
  doneText: {
    flex: 1,
    color: colors.primary2,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 23,
  },
  full: { alignSelf: 'stretch', textAlign: 'center', fontSize: 44 },
  fullText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 18,
    lineHeight: 28,
    fontWeight: '800',
  },
  count: {
    minWidth: 44,
    textAlign: 'center',
    color: colors.primary,
    fontSize: 20,
    fontWeight: '900',
  },
  step: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  off: { opacity: 0.35 },
  stepText: { color: colors.white, fontSize: 20, fontWeight: '700' },
  leave: { color: colors.danger, fontSize: 14, fontWeight: '700' },
});
