import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useLiveScroll, useStreaming } from '../appLive';
import { DuaCard } from '../components/DuaCard';
import { PinIcon, ShareIcon } from '../components/Icons';
import { Divider, Lantern } from '../components/Ornament';
import { MinuteChips, SEHRI } from '../components/ReminderCard';
import { Button, Card, Chip, PatternBg, Row, UIText } from '../components/ui';
import { DUAS } from '../duas';
import { countdown, gregorianLabel, to12h } from '../format';
import { dayNumber } from '../hijri';
import { useNow } from '../hooks';
import { digits, MONTHS, WEEKDAYS } from '../i18n';
import { clockIn, spotOf } from '../prayerCalc';
import {
  changeQaza,
  counts,
  fastMark,
  nextFastEvent,
  nightMark,
  qazaLeft,
  RAMADAN_DAYS,
  RamadanDay,
  ramadanDays,
  ramadanNow,
  tapFast,
  tapNight,
  trackedYear,
} from '../ramadan';
import { colors, HERO } from '../theme';
import type { Lang, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Ramadan'>;

const IFTAR_DUA = DUAS.find(d => d.id === 'iftar');
/** Made once: the countdown draws the screen again every second, and the dua does not change. */
const IFTAR_CARD = IFTAR_DUA ? <DuaCard dua={IFTAR_DUA} /> : null;
/** How far the Hijri date can be moved from the calendar. */
const MAX_ADJUST = 2;

const shortDate = (d: Date, lang: Lang) =>
  `${digits(d.getDate(), lang)} ${MONTHS[lang][d.getMonth()]}`;

export default function RamadanScreen({ navigation }: Props) {
  const { t, lang, rtl, settings, calc, update } = useApp();
  const insets = useSafeAreaInsets();
  const scroll = useLiveScroll<ScrollView>();
  // On a live, the user's own record and what tells where they are stay off the screen.
  const streaming = useStreaming();
  const now = useNow(1000);
  const today = dayNumber(now);

  const spot = useMemo(() => spotOf(settings.place), [settings.place]);
  const ramadan = useMemo(
    () => ramadanNow(new Date(), calc.adjust),
    // Again on a new day.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calc.adjust, today],
  );
  const days = useMemo(
    () => (spot && ramadan ? ramadanDays(ramadan.start, spot, calc) : null),
    [spot, ramadan, calc],
  );
  if (!ramadan) return null;

  const clock = (d: Date) => to12h(clockIn(spot?.tz ?? null, d), lang);
  // From the evening before the first fast on, the countdown is to sehri and iftar.
  const event = days && ramadan.daysLeft <= 1 ? nextFastEvent(days, now) : null;
  const move = (by: number) => update({ hijriAdjust: calc.adjust + by });

  const share = () => {
    if (!days) return;
    const place =
      settings.place?.mode === 'city' && !streaming
        ? ` · ${settings.place.city}`
        : '';
    const lines = days.map(
      d =>
        `${digits(d.n, lang)}. ${shortDate(d.date, lang)}: ${clock(
          d.sehri,
        )} – ${clock(d.iftar)}`,
    );
    Share.share({
      message: [
        `${t('ramadanYear', { y: ramadan.year })}${place}`,
        `${t('sehriEnds')} – ${t('iftarAt')}`,
        '',
        ...lines,
        '',
        t('day30Note'),
      ].join('\n'),
    }).catch(() => {});
  };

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
        <PatternBg id="ramadanPattern" />
        <View style={[styles.lantern, styles.lanternStart]}>
          <Lantern height={58} id="ramadanLanternA" />
        </View>
        <View style={[styles.lantern, styles.lanternEnd]}>
          <Lantern height={58} id="ramadanLanternB" delay={1300} />
        </View>
        <Text style={styles.heroYear}>
          {t('ramadanYear', { y: ramadan.year })}
        </Text>
        <Divider line={40} star={12} spin />
        {event ? (
          <>
            <Text style={styles.heroDay}>
              {t('ramadanDay', { n: event.n })}
            </Text>
            <Text style={styles.heroLabel}>
              {t(event.kind === 'sehri' ? 'sehriEnds' : 'iftarAt')} ·{' '}
              {clock(event.at)}
            </Text>
            <Text style={styles.heroCount}>
              {countdown(event.at.getTime() - now.getTime(), lang)}
            </Text>
          </>
        ) : ramadan.day ? (
          <Text style={styles.heroDay}>
            {t('ramadanDay', { n: ramadan.day })}
          </Text>
        ) : (
          <>
            <Text style={styles.heroBig}>{digits(ramadan.daysLeft, lang)}</Text>
            <Text style={styles.heroLabel}>{t('daysWord')}</Text>
          </>
        )}
      </LinearGradient>

      <Card style={styles.card}>
        <UIText style={styles.title}>
          {t('firstFast', { d: gregorianLabel(ramadan.start, lang) })}
        </UIText>
        <UIText style={styles.sub}>{t('moonNote')}</UIText>
        <View
          style={[styles.wrap, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
        >
          <Chip
            label={t('dayEarlier')}
            disabled={calc.adjust >= MAX_ADJUST}
            onPress={() => move(1)}
          />
          <Chip
            label={t('dayLater')}
            disabled={calc.adjust <= -MAX_ADJUST}
            onPress={() => move(-1)}
          />
        </View>
      </Card>

      {streaming ? null : <Tracker today={today} />}

      {IFTAR_CARD ? <View style={styles.dua}>{IFTAR_CARD}</View> : null}

      {days ? (
        <Card style={styles.tableCard}>
          <UIText style={[styles.title, styles.tableTitle]}>
            {t('ramadanTable')}
          </UIText>
          <Row style={[styles.tr, styles.th]}>
            <Text style={[styles.colN, styles.thText]}>{t('colFast')}</Text>
            <Text style={[styles.colDate, styles.thText]}>{t('colDate')}</Text>
            <Text style={[styles.colTime, styles.thText]}>
              {t('sehriEnds')}
            </Text>
            <Text style={[styles.colTime, styles.thText]}>{t('iftarAt')}</Text>
          </Row>
          {days.map(d => (
            <DayRow
              key={d.n}
              day={d}
              clock={clock}
              isToday={dayNumber(d.date) === today}
            />
          ))}
          <UIText style={[styles.sub, styles.tableNote]}>
            {t('day30Note')} {t('tableNote')}
          </UIText>
          <Button
            variant="outline"
            style={styles.shareBtn}
            label={t('shareTable')}
            icon={<ShareIcon size={18} color={colors.primary} />}
            onPress={share}
          />
        </Card>
      ) : (
        <Card style={styles.card}>
          <UIText style={styles.title}>{t('ramadanTable')}</UIText>
          <UIText style={styles.sub}>{t('setLocation')}</UIText>
          <Button
            label={t('prayerTimes')}
            icon={<PinIcon size={18} color={colors.white} />}
            onPress={() => navigation.navigate('Prayer')}
          />
        </Card>
      )}

      {streaming ? null : (
        <Card style={styles.card}>
          <UIText style={styles.title}>{t('remSehriCard')}</UIText>
          {settings.reminders.on ? (
            <MinuteChips
              values={SEHRI}
              value={settings.reminders.sehri}
              onPick={sehri =>
                update({ reminders: { ...settings.reminders, sehri } })
              }
            />
          ) : (
            <Button
              variant="outline"
              label={t('remCard')}
              onPress={() => navigation.navigate('Prayer')}
            />
          )}
        </Card>
      )}
    </ScrollView>
  );
}

const DayRow = React.memo(
  function DayRowView({
    day,
    clock,
    isToday,
  }: {
    day: RamadanDay;
    clock: (d: Date) => string;
    isToday: boolean;
  }) {
    const { lang } = useApp();
    return (
      <Row style={[styles.tr, isToday && styles.trToday]}>
        <Text style={[styles.colN, styles.tdN]}>
          {digits(day.n, lang)}
          {day.n === RAMADAN_DAYS ? '*' : ''}
        </Text>
        <View style={styles.colDate}>
          <Text style={styles.tdDate}>{shortDate(day.date, lang)}</Text>
          <Text style={styles.tdWeekday}>
            {WEEKDAYS[lang][day.date.getDay()]}
          </Text>
        </View>
        <Text style={[styles.colTime, styles.tdTime]}>{clock(day.sehri)}</Text>
        <Text style={[styles.colTime, styles.tdTime]}>{clock(day.iftar)}</Text>
      </Row>
    );
  },
  // `clock` is made again every second; it only changes with the day's own times.
  (a, b) => a.day === b.day && a.isToday === b.isToday,
);

/** The user's fasts, tarawih and fasts to make up. */
const Tracker = React.memo(function TrackerView({ today }: { today: number }) {
  const { t, lang, rtl, settings, calc, update } = useApp();
  const [tab, setTab] = useState<'fasts' | 'nights'>('fasts');
  const log = settings.ramadan;
  // Made again on a new day (`today`).
  const now = useMemo(
    () => ramadanNow(new Date(), calc.adjust),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calc.adjust, today],
  );
  // Tomorrow's fast begins with tonight's tarawih, so the eve of Ramadan already counts.
  const on = !!now && (now.day > 0 || now.daysLeft === 1);
  const year = on ? now.year : trackedYear(new Date(), calc.adjust);
  const c = counts(log, year);
  const left = qazaLeft(log);
  const show = on || c.kept + c.missed + c.nights > 0;
  // What has come so far: fasts up to today's, tarawih up to tonight's (for tomorrow's fast).
  const reached = on ? now.day + (tab === 'nights' ? 1 : 0) : RAMADAN_DAYS;

  return (
    <>
      <Card style={styles.card}>
        <Row style={styles.tabs}>
          <Chip
            label={t('myFasts')}
            active={tab === 'fasts'}
            onPress={() => setTab('fasts')}
          />
          <Chip
            label={t('myTarawih')}
            active={tab === 'nights'}
            onPress={() => setTab('nights')}
          />
        </Row>
        {show ? (
          <>
            <UIText style={styles.sub}>
              {t(tab === 'fasts' ? 'fastsHow' : 'nightsHow')}
            </UIText>
            <View
              style={[
                styles.grid,
                { flexDirection: rtl ? 'row-reverse' : 'row' },
              ]}
            >
              {Array.from({ length: RAMADAN_DAYS }, (_, i) => i + 1).map(n => {
                const mark =
                  tab === 'fasts'
                    ? fastMark(log, year, n)
                    : nightMark(log, year, n)
                    ? 'kept'
                    : undefined;
                const off = n > reached;
                return (
                  <View key={n} style={styles.cellBox}>
                    <Pressable
                      disabled={off}
                      onPress={() =>
                        update({
                          ramadan:
                            tab === 'fasts'
                              ? tapFast(log, year, n)
                              : tapNight(log, year, n),
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`${n}${mark ? `, ${mark}` : ''}`}
                      style={[
                        styles.cell,
                        mark === 'kept' && styles.cellKept,
                        mark === 'missed' && styles.cellMissed,
                        off && styles.cellOff,
                      ]}
                    >
                      <Text
                        style={[styles.cellText, !!mark && styles.cellTextOn]}
                      >
                        {digits(n, lang)}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
            <UIText style={styles.count}>
              {tab === 'fasts'
                ? t('fastsCount', { k: c.kept, m: c.missed })
                : t('nightsCount', { n: c.nights })}
            </UIText>
          </>
        ) : (
          <UIText style={styles.sub}>{t('trackerLater')}</UIText>
        )}
      </Card>

      <Card style={styles.card}>
        <Row style={styles.between}>
          <UIText style={styles.title}>{t('qazaTitle')}</UIText>
          <UIText style={styles.qaza}>
            {left ? t('qazaLeft', { n: left }) : t('qazaNone')}
          </UIText>
        </Row>
        <View
          style={[styles.wrap, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
        >
          <Chip
            label={t('qazaDone')}
            disabled={!left}
            onPress={() => update({ ramadan: changeQaza(log, -1) })}
          />
          <Chip
            label={t('qazaAdd')}
            onPress={() => update({ ramadan: changeQaza(log, 1) })}
          />
        </View>
      </Card>
    </>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14 },
  hero: {
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 190,
    justifyContent: 'center',
  },
  lantern: { position: 'absolute', top: 0 },
  lanternStart: { left: 18 },
  lanternEnd: { right: 18 },
  heroYear: {
    color: colors.goldLight,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroDay: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 8,
  },
  heroBig: { color: colors.white, fontSize: 56, fontWeight: '800' },
  heroLabel: {
    color: colors.goldSoft,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  heroCount: {
    color: colors.gold,
    fontSize: 38,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  card: { gap: 12 },
  title: { fontSize: 15.5, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, lineHeight: 20, color: colors.muted },
  wrap: { flexWrap: 'wrap', gap: 8 },
  tabs: { gap: 8 },
  between: { justifyContent: 'space-between', gap: 12 },
  // The dua's card has margins of its own.
  dua: { marginHorizontal: -16 },
  grid: { flexWrap: 'wrap', rowGap: 8 },
  cellBox: { width: '16.66%', alignItems: 'center' },
  cell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.gold,
    backgroundColor: colors.cream,
  },
  cellKept: { backgroundColor: colors.primary, borderColor: colors.primary },
  cellMissed: { backgroundColor: colors.danger, borderColor: colors.danger },
  cellOff: { opacity: 0.35 },
  cellText: { fontSize: 15, fontWeight: '700', color: colors.text },
  cellTextOn: { color: colors.white },
  count: { fontSize: 14, fontWeight: '700', color: colors.primary },
  qaza: { fontSize: 15, fontWeight: '800', color: colors.primary },
  tableCard: { paddingHorizontal: 0, paddingVertical: 14 },
  tableTitle: { paddingHorizontal: 16, marginBottom: 8 },
  tr: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  th: { backgroundColor: colors.primarySoft, borderTopWidth: 0 },
  thText: { fontSize: 12.5, fontWeight: '800', color: colors.primary },
  trToday: { backgroundColor: colors.goldSoft },
  colN: { width: 48, textAlign: 'center' },
  colDate: { flex: 1.2, alignItems: 'center', textAlign: 'center' },
  colTime: { flex: 1, textAlign: 'center' },
  tdN: { fontSize: 15, fontWeight: '800', color: colors.primary },
  tdDate: { fontSize: 14.5, fontWeight: '600', color: colors.text },
  tdWeekday: { fontSize: 11.5, color: colors.muted },
  tdTime: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  tableNote: { paddingHorizontal: 16, paddingTop: 10 },
  shareBtn: { marginHorizontal: 16, marginTop: 12 },
});
