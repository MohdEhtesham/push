import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import { dateKey } from '../format';
import { useNow } from '../hooks';
import { digits, MONTHS, WEEKDAYS } from '../i18n';
import { khatmToday } from '../khatm';
import { isDue, prayedOn, prayerDay, tapSalah } from '../salah';
import { colors, shadow } from '../theme';
import type { RootStackParamList } from '../types';
import { BookIcon, BookmarkIcon, ChevronIcon } from './Icons';
import { Ring } from './Ring';
import { SalahRow } from './SalahRow';
import { Row, UIText } from './ui';

/**
 * The user's own day on the home page: the five prayers to tick, today's pages of the Quran
 * plan, and the bookmarks. On a live only the bookmarks stay: the record is the user's own.
 */
export function MyDay({
  onOpen,
}: {
  onOpen: (
    page: keyof Pick<RootStackParamList, 'Salah' | 'Khatm' | 'Marks'>,
  ) => void;
}) {
  const { t, lang, rtl, settings, prayer, update } = useApp();
  const streaming = useStreaming();
  const now = useNow(60 * 1000);
  // After midnight, and until Fajr, still the day before: its Isha may be prayed late.
  const salahDay = prayerDay(prayer.data, now);
  const key = dateKey(salahDay);
  const log = settings.salah;
  const { plan } = settings.khatm;
  const day = plan ? khatmToday(plan, now) : null;
  const share = day ? day.to - day.from + 1 : 1;

  return (
    <View style={styles.box}>
      {streaming ? null : (
        <>
          <Pressable
            onPress={() => onOpen('Salah')}
            accessibilityRole="button"
            hitSlop={6}
          >
            <Row style={styles.head}>
              <UIText style={styles.title}>
                {key === dateKey(now)
                  ? t('salahToday')
                  : `${WEEKDAYS[lang][salahDay.getDay()]}, ${digits(
                      salahDay.getDate(),
                      lang,
                    )} ${MONTHS[lang][salahDay.getMonth()]}`}
              </UIText>
              <Text style={styles.count}>
                {t('salahOf', { n: prayedOn(log, key) })}
              </Text>
              <ChevronIcon size={18} color={colors.muted} flip={rtl} />
            </Row>
          </Pressable>
          <SalahRow
            marks={log.days[key] ?? {}}
            due={p => isDue(p, prayer.data, now)}
            onPress={p => update({ salah: tapSalah(log, key, p) })}
          />
          <View style={styles.line} />
        </>
      )}
      <Row style={styles.pair}>
        {streaming ? null : (
          <Pressable
            onPress={() => onOpen('Khatm')}
            accessibilityRole="button"
            style={styles.half}
            android_ripple={{ color: colors.goldSoft }}
          >
            <Ring
              part={day ? day.readToday / share : 0}
              size={46}
              width={5}
              color={colors.gold}
              ground={colors.goldSoft}
            >
              <BookIcon size={20} color={colors.primary} />
            </Ring>
            <View style={styles.flex}>
              <UIText style={styles.name} numberOfLines={1}>
                {t('khatm')}
              </UIText>
              <UIText style={styles.sub} numberOfLines={2}>
                {day
                  ? t('khatmPages', { a: day.from, b: day.to })
                  : t('khatmPick')}
              </UIText>
            </View>
          </Pressable>
        )}
        <Pressable
          onPress={() => onOpen('Marks')}
          accessibilityRole="button"
          style={styles.half}
          android_ripple={{ color: colors.goldSoft }}
        >
          <View style={styles.round}>
            <BookmarkIcon size={21} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <UIText style={styles.name} numberOfLines={1}>
              {t('marks')}
            </UIText>
            <UIText style={styles.sub}>
              {digits(settings.marks.length, lang)}
            </UIText>
          </View>
        </Pressable>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  box: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 22,
    padding: 14,
    gap: 12,
    backgroundColor: colors.card,
    ...shadow,
  },
  head: { gap: 8 },
  title: { flex: 1, color: colors.primary, fontSize: 16, fontWeight: '800' },
  count: { color: '#8A6A1F', fontSize: 14, fontWeight: '800' },
  line: { height: 1, backgroundColor: colors.border },
  pair: { gap: 10 },
  half: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    overflow: 'hidden',
  },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
  },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
});
