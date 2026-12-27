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
import { useStreaming } from '../appLive';
import { GoldFrame } from '../components/Ornament';
import { RefChips } from '../components/RefChips';
import { SALAH_COLORS, SalahRow } from '../components/SalahRow';
import { Card, Chip, Notice, PatternBg, Row, UIText } from '../components/ui';
import { dateKey, to12h } from '../format';
import { useNow } from '../hooks';
import { digits, MONTHS, PRAYER_NAMES, StringKey, WEEKDAYS } from '../i18n';
import { bukhari, muslim } from '../library/refs';
import {
  addDays,
  changeQaza,
  fullDays,
  isDue,
  lastDays,
  markOn,
  percent,
  prayedOn,
  prayerDay,
  QAZA,
  qazaOf,
  qazaTotal,
  SALAH,
  setDay,
  setSalah,
} from '../salah';
import { colors, HERO } from '../theme';
import type { SalahKey, SalahMark } from '../types';

const CHOICES: [SalahMark, StringKey][] = [
  ['done', 'salahPrayed'],
  ['jamaat', 'salahJamaat'],
  ['missed', 'salahMissed'],
];
/** Days of a Hijri month and year, to add old prayers by. */
const MONTH = 30;
const YEAR = 354;
/** The river at the door; a prayer forgotten; one slept through; none made up for a period. */
export const SALAH_REFS = [
  bukhari(528),
  bukhari(597),
  muslim(684, 1569),
  bukhari(321),
];

/** The user's own record: the five prayers day by day, and those to make up. */
export default function SalahScreen() {
  const { t, lang, rtl, settings, prayer, update } = useApp();
  const insets = useSafeAreaInsets();
  // On a live the user's own record stays off the screen.
  const streaming = useStreaming();
  const now = useNow(60 * 1000);
  const log = settings.salah;
  const current = prayerDay(prayer.data, now);
  const today = dateKey(current);
  // Until another day is chosen, the page follows the clock.
  const [chosen, setChosen] = useState<string | null>(null);
  const day = chosen ?? today;
  const [picked, setPicked] = useState<SalahKey | null>(null);
  const [witr, setWitr] = useState(true);
  const direction = { flexDirection: rtl ? 'row-reverse' : 'row' } as const;

  if (streaming)
    return (
      <View style={styles.root}>
        <Notice text={t('salahPrivate')} />
      </View>
    );

  const isToday = day === today;
  const due = (p: SalahKey) => !isToday || isDue(p, prayer.data, now);
  // The one to mark next: the first one that is due and has no mark.
  const at = picked ?? SALAH.find(p => due(p) && !markOn(log, day, p)) ?? null;
  const mark = at ? markOn(log, day, at) : undefined;
  const set = (m: SalahMark | null) => {
    if (!at) return;
    update({ salah: setSalah(log, day, at, m) });
    setPicked(null);
  };
  const days = lastDays(current, 14);
  const shown = days.find(d => dateKey(d) === day) ?? current;
  const good = percent(log, current, 30);
  const excused = SALAH.every(p => markOn(log, day, p) === 'excused');

  const facts = [
    { label: t('salahStreak'), n: digits(fullDays(log, current), lang) },
    {
      label: t('salahPercent'),
      n: good === null ? '–' : `${digits(good, lang)}%`,
    },
    { label: t('salahQazaAll'), n: digits(qazaTotal(log), lang) },
  ];

  const old = (n: number) =>
    Alert.alert(t('salahOld'), t('salahAddAsk', { n }), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('salahOld'),
        onPress: () => update({ salah: addDays(log, n, witr) }),
      },
    ]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="salahPattern" />
        <GoldFrame inset={7} radius={18} opacity={0.6} />
        <View style={[styles.facts, direction]}>
          {facts.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text style={styles.factN}>{f.n}</Text>
              <Text style={styles.factLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <Card style={styles.card}>
        <Row style={styles.between}>
          <UIText style={styles.title}>
            {day === dateKey(now)
              ? t('salahToday')
              : `${WEEKDAYS[lang][shown.getDay()]}, ${digits(
                  shown.getDate(),
                  lang,
                )} ${MONTHS[lang][shown.getMonth()]}`}
          </UIText>
          <Text style={styles.ofFive}>
            {t('salahOf', { n: prayedOn(log, day) })}
          </Text>
        </Row>
        <SalahRow
          marks={log.days[day] ?? {}}
          due={due}
          picked={at}
          onPress={setPicked}
        />
        {at ? (
          <View style={styles.choose}>
            <UIText style={styles.which}>
              {PRAYER_NAMES[lang][at]}
              {isToday && prayer.data
                ? ` · ${to12h(prayer.data.timings[at], lang)}`
                : ''}
            </UIText>
            <View style={[styles.choices, direction]}>
              {CHOICES.map(([m, name]) => (
                <Pressable
                  key={m}
                  onPress={() => set(m)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mark === m }}
                  style={[
                    styles.choice,
                    { borderColor: SALAH_COLORS[m] },
                    mark === m && { backgroundColor: SALAH_COLORS[m] },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      mark === m && styles.choiceTextOn,
                    ]}
                  >
                    {t(name)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {mark ? (
              <Pressable onPress={() => set(null)} hitSlop={8}>
                <UIText style={styles.link}>{t('salahClear')}</UIText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <Pressable
          onPress={() => {
            update({ salah: setDay(log, day, excused ? null : 'excused') });
            setPicked(null);
          }}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: excused }}
        >
          <UIText style={styles.link}>
            {excused ? t('salahClear') : t('salahExcused')}
          </UIText>
        </Pressable>
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('salahWeeks')}</UIText>
        <View style={[styles.table, direction]}>
          {days.map(d => {
            const key = dateKey(d);
            return (
              <Pressable
                key={key}
                onPress={() => {
                  setChosen(key === today ? null : key);
                  setPicked(null);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${d.getDate()} ${
                  MONTHS[lang][d.getMonth()]
                }`}
                style={[styles.column, key === day && styles.columnOn]}
              >
                {SALAH.map(p => {
                  const m = markOn(log, key, p);
                  return (
                    <View
                      key={p}
                      style={[
                        styles.dot,
                        m && {
                          backgroundColor: SALAH_COLORS[m],
                          borderColor: SALAH_COLORS[m],
                        },
                      ]}
                    />
                  );
                })}
                <Text style={[styles.date, key === today && styles.dateToday]}>
                  {digits(d.getDate(), lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Row style={styles.legend}>
          {CHOICES.map(([m, name]) => (
            <Row key={m} style={styles.key}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: SALAH_COLORS[m],
                    borderColor: SALAH_COLORS[m],
                  },
                ]}
              />
              <Text style={styles.keyText}>{t(name)}</Text>
            </Row>
          ))}
        </Row>
        <UIText style={styles.sub}>{t('salahWeeksHow')}</UIText>
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.title}>{t('salahQaza')}</UIText>
        <UIText style={styles.sub}>{t('salahQazaHow')}</UIText>
        <View style={[styles.qazas, direction]}>
          {QAZA.map(p => {
            const n = qazaOf(log, p);
            return (
              <View key={p} style={styles.qaza}>
                <Text style={styles.qazaName}>
                  {p === 'Witr' ? t('witr') : PRAYER_NAMES[lang][p]}
                </Text>
                <Text style={[styles.qazaN, !n && styles.zero]}>
                  {digits(n, lang)}
                </Text>
                <View style={styles.steps}>
                  <Step
                    label="−"
                    name={`${PRAYER_NAMES[lang][p as SalahKey] ?? t('witr')} −`}
                    disabled={!n}
                    onPress={() => update({ salah: changeQaza(log, p, -1) })}
                  />
                  <Step
                    label="+"
                    name={`${PRAYER_NAMES[lang][p as SalahKey] ?? t('witr')} +`}
                    disabled={false}
                    onPress={() => update({ salah: changeQaza(log, p, 1) })}
                  />
                </View>
              </View>
            );
          })}
        </View>
        <UIText style={[styles.title, styles.older]}>{t('salahOld')}</UIText>
        <UIText style={styles.sub}>{t('salahOldHow')}</UIText>
        <Row style={styles.wrap}>
          <Chip label={t('salahAddDay')} onPress={() => old(1)} />
          <Chip label={t('salahAddMonth')} onPress={() => old(MONTH)} />
          <Chip label={t('salahAddYear')} onPress={() => old(YEAR)} />
          <Chip
            label={`${t('salahWitr')} ${witr ? '✓' : '✕'}`}
            active={witr}
            onPress={() => setWitr(v => !v)}
          />
        </Row>
      </Card>

      <Card style={styles.card}>
        <UIText style={styles.note}>{t('salahNote')}</UIText>
        <RefChips refs={SALAH_REFS} />
        <UIText style={styles.sub}>{t('salahPrivate')}</UIText>
      </Card>
    </ScrollView>
  );
}

function Step({
  label,
  name,
  disabled,
  onPress,
}: {
  label: string;
  name: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={5}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={[styles.step, disabled && styles.off]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 14, gap: 14 },
  hero: {
    borderRadius: 24,
    paddingVertical: 26,
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  facts: { justifyContent: 'space-between' },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  factN: { color: colors.white, fontSize: 25, fontWeight: '900' },
  factLabel: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.goldLight,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  card: { marginHorizontal: 0, marginTop: 0, padding: 16, gap: 12 },
  between: { justifyContent: 'space-between', gap: 10 },
  title: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  ofFive: { color: '#8A6A1F', fontSize: 14.5, fontWeight: '800' },
  choose: { gap: 10 },
  which: { color: colors.text, fontSize: 15, fontWeight: '700' },
  choices: { gap: 8 },
  choice: {
    flex: 1,
    borderWidth: 1.6,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  choiceTextOn: { color: colors.white },
  link: { color: colors.muted, fontSize: 13.5, fontWeight: '600' },
  sub: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  table: { justifyContent: 'space-between' },
  column: {
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    borderRadius: 10,
    flex: 1,
  },
  columnOn: { backgroundColor: colors.goldSoft },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.4,
    borderColor: colors.border,
  },
  date: { color: colors.muted, fontSize: 11.5, fontWeight: '600' },
  dateToday: { color: colors.primary, fontWeight: '900' },
  legend: { gap: 14, flexWrap: 'wrap' },
  key: { gap: 6 },
  keyText: { color: colors.muted, fontSize: 12.5 },
  qazas: { flexWrap: 'wrap', rowGap: 14 },
  qaza: { width: '33.33%', alignItems: 'center', gap: 4 },
  qazaName: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
  qazaN: { color: colors.danger, fontSize: 21, fontWeight: '900' },
  zero: { color: colors.muted },
  steps: { flexDirection: 'row', gap: 10 },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  off: { opacity: 0.3 },
  stepText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  older: { marginTop: 6 },
  wrap: { flexWrap: 'wrap', gap: 8 },
  note: { color: colors.text, fontSize: 14.5, lineHeight: 23 },
});
