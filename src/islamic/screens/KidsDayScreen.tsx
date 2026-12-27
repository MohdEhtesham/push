import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { GoldFrame } from '../components/Ornament';
import { Card, Notice, Row, UIText } from '../components/ui';
import { dateKey } from '../format';
import { digits } from '../i18n';
import {
  DEEDS,
  nextRank,
  rankOf,
  starsOn,
  streak,
  toggleDeed,
  totalStars,
  weekOf,
} from '../kidsLog';
import { colors, shadow } from '../theme';

const DAY_NAMES = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hi: ['इतवार', 'पीर', 'मंगल', 'बुध', 'जुमेरात', 'जुमा', 'हफ़्ता'],
  ur: ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};
const FULL = 78;

/**
 * The child's day: ten good deeds to tick, a star for each; the stars of the week, all the stars
 * so far with the rank they give, and how many days in a row have had one.
 */
export default function KidsDayScreen() {
  const { t, lang, rtl, settings, update } = useApp();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const today = dateKey(now);
  const days = settings.kidsDays;
  const ticked = days[today] ?? [];
  const stars = starsOn(days, today);
  const all = totalStars(days);
  const rank = rankOf(all);
  const next = nextRank(all);
  const direction = { flexDirection: rtl ? 'row-reverse' : 'row' } as const;

  const facts = [
    { label: t('starsAll'), n: all },
    { label: t('starsStreak'), n: streak(days, now) },
    { label: t('starsLearnt'), n: settings.kidsLearnt.length },
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Card style={styles.rank}>
        <GoldFrame inset={6} radius={14} starFill={colors.card} />
        <Text style={styles.rankIcon}>{rank.icon}</Text>
        <Text style={styles.rankName}>{rank.title[lang]}</Text>
        {next ? (
          <Text style={styles.rankNext}>
            {t('starsNext', { n: next.from - all, rank: next.title[lang] })}
          </Text>
        ) : null}
        <View style={[styles.facts, direction]}>
          {facts.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text style={styles.factN}>{digits(f.n, lang)}</Text>
              <Text style={styles.factLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      <UIText style={styles.count}>
        {stars === DEEDS.length
          ? t('starsFull')
          : t('kidsDaySub', { n: stars, total: DEEDS.length })}
      </UIText>
      {DEEDS.map(d => {
        const on = ticked.includes(d.id);
        return (
          <Pressable
            key={d.id}
            onPress={() => update({ kidsDays: toggleDeed(days, today, d.id) })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={[styles.deed, on && styles.deedOn]}
            android_ripple={{ color: colors.goldSoft }}
          >
            <Row style={styles.deedRow}>
              <Text style={styles.deedIcon}>{d.icon}</Text>
              <UIText style={[styles.deedText, on && styles.deedTextOn]}>
                {d.title[lang]}
              </UIText>
              <Text style={[styles.star, !on && styles.starOff]}>
                {on ? '⭐' : '☆'}
              </Text>
            </Row>
          </Pressable>
        );
      })}

      <Card style={styles.week}>
        <UIText style={styles.weekTitle}>{t('starsWeek')}</UIText>
        <View style={[styles.bars, direction]}>
          {weekOf(now).map(d => {
            const n = starsOn(days, dateKey(d));
            const isToday = dateKey(d) === today;
            return (
              <View key={dateKey(d)} style={styles.bar}>
                <Text style={styles.barN}>{n ? digits(n, lang) : ''}</Text>
                <View
                  style={[
                    styles.column,
                    { height: 6 + (FULL * n) / DEEDS.length },
                    n === 0 && styles.columnEmpty,
                  ]}
                />
                <Text
                  style={[styles.barDay, isToday && styles.barToday]}
                  numberOfLines={1}
                >
                  {DAY_NAMES[lang][d.getDay()]}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
      <Notice text={t('kidsDayNote')} style={styles.notice} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 14, gap: 10 },
  rank: { paddingVertical: 22, paddingHorizontal: 18, gap: 4 },
  rankIcon: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontSize: 46,
    lineHeight: 60,
  },
  rankName: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 21,
    lineHeight: 30,
    fontWeight: '900',
  },
  rankNext: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: '#8A6A1F',
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '700',
  },
  facts: { marginTop: 12, gap: 8 },
  fact: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 8,
    backgroundColor: colors.goldSoft,
  },
  factN: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.primary,
    fontSize: 20,
    fontWeight: '900',
  },
  factLabel: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: '#6B5414',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  count: {
    color: colors.primary,
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '800',
    marginTop: 6,
  },
  deed: {
    borderRadius: 18,
    borderWidth: 1.4,
    borderColor: colors.goldLine,
    backgroundColor: colors.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
    overflow: 'hidden',
    ...shadow,
  },
  deedOn: { backgroundColor: '#E3F3E8', borderColor: '#2E8B57' },
  deedRow: { gap: 12 },
  deedIcon: { fontSize: 24, lineHeight: 32 },
  deedText: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '700',
  },
  deedTextOn: { color: colors.primary },
  star: { color: colors.gold, fontSize: 25, lineHeight: 33 },
  starOff: { color: '#CFC7AE' },
  week: { gap: 8, marginTop: 6 },
  weekTitle: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  bars: { alignItems: 'flex-end' },
  bar: { flex: 1, alignItems: 'center', gap: 3 },
  barN: { color: colors.primary, fontSize: 12.5, fontWeight: '800' },
  column: { width: 18, borderRadius: 9, backgroundColor: colors.gold },
  columnEmpty: { backgroundColor: colors.border },
  barDay: {
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.muted,
    fontSize: 10.5,
  },
  barToday: { color: colors.primary, fontWeight: '900' },
  notice: { marginHorizontal: 0, marginTop: 4 },
});
