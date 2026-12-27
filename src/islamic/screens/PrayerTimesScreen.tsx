import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import { PinIcon } from '../components/Icons';
import { NextPrayerCard } from '../components/NextPrayerCard';
import { ReminderCard } from '../components/ReminderCard';
import {
  Button,
  Card,
  Chip,
  Notice,
  PatternBg,
  Row,
  UIText,
} from '../components/ui';
import {
  gregorianLabel,
  hasPassed,
  hijriLabel,
  isForeignTimezone,
  nextPrayer,
  PRAYER_ORDER,
  prayerName,
  to12h,
} from '../format';
import { useNow } from '../hooks';
import { METHODS } from '../i18n';
import { remindersSupported } from '../reminders';
import { colors, dirText, HERO } from '../theme';

export default function PrayerTimesScreen() {
  const { t, lang, rtl, settings, update, prayer, locate, setCity } = useApp();
  // Where the user is stays hidden while streaming, as in stream mode.
  const streaming = useStreaming();
  const insets = useSafeAreaInsets();
  const now = useNow(30 * 1000);
  const place = settings.place;
  const [city, setCityText] = useState(
    place?.mode === 'city' ? place.city : '',
  );
  const [country, setCountry] = useState(
    place?.mode === 'city' ? place.country : '',
  );
  const [formError, setFormError] = useState<string | null>(null);

  const data = prayer.data;
  const foreign = data ? isForeignTimezone(data.timezone) : false;
  const next = data && !foreign ? nextPrayer(data.timings, now) : null;
  const nextIsToday = next ? next.at.getDate() === now.getDate() : false;
  const loading = prayer.status === 'loading';

  const errorText = prayer.error
    ? {
        denied: t('locationDenied'),
        location: t('locationError'),
        city: t('cityNotFound'),
        network: t('loadError'),
      }[prayer.error]
    : null;

  // On a live stream the place name is not shown. The times themselves still hint at the region
  // (noon gives the longitude, the length of the day the latitude), so this screen is best kept off a stream.
  const placeLabel = streaming
    ? t('locationHidden')
    : place?.mode === 'city'
    ? `${place.city}, ${place.country}`
    : t('currentLocation');

  const submitCity = () => {
    if (!city.trim() || !country.trim()) {
      setFormError(t('enterCity'));
      return;
    }
    setFormError(null);
    Keyboard.dismiss();
    setCity(city, country);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient colors={HERO} style={styles.hero}>
        <PatternBg id="prayerPattern" />
        {place ? (
          <Row style={styles.gap8}>
            <PinIcon size={18} color={colors.gold} />
            <UIText style={styles.place} numberOfLines={1}>
              {placeLabel}
            </UIText>
          </Row>
        ) : null}
        <UIText style={styles.heroDate}>
          {data ? `${hijriLabel(data.hijri, lang)} · ` : ''}
          {gregorianLabel(now, lang)}
        </UIText>
        <NextPrayerCard />
      </LinearGradient>

      {streaming ? null : (
        <Button
          label={t('useMyLocation')}
          icon={<PinIcon size={18} color={colors.white} />}
          onPress={locate}
          disabled={loading}
        />
      )}

      {errorText ? <Notice text={errorText} style={styles.noticeFlat} /> : null}
      {loading && !data ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : null}

      {data ? (
        <Card style={styles.timesCard}>
          {PRAYER_ORDER.map((key, i) => {
            const isNext = !!next && nextIsToday && next.key === key;
            const passed =
              !foreign && !isNext && hasPassed(data.timings[key], now);
            return (
              <Row
                key={key}
                style={[
                  styles.timeRow,
                  i > 0 && styles.divider,
                  isNext && styles.nextRow,
                ]}
              >
                <UIText
                  style={[
                    styles.pName,
                    key === 'Sunrise' && styles.sunrise,
                    passed && styles.passed,
                    isNext && styles.nextText,
                  ]}
                >
                  {prayerName(key, lang, now)}
                </UIText>
                <Text
                  style={[
                    styles.pTime,
                    passed && styles.passed,
                    isNext && styles.nextText,
                  ]}
                >
                  {to12h(data.timings[key], lang)}
                </Text>
              </Row>
            );
          })}
        </Card>
      ) : null}
      {data && foreign && !streaming ? (
        <Notice
          text={t('otherTimezone', { tz: data.timezone })}
          style={styles.noticeFlat}
        />
      ) : null}

      {streaming || !remindersSupported ? null : <ReminderCard />}

      {streaming ? (
        <Notice text={t('streamModeOn')} style={styles.noticeFlat} />
      ) : (
        <Card style={styles.formCard}>
          <UIText style={styles.cardTitle}>{t('orEnterCity')}</UIText>
          <TextInput
            value={city}
            onChangeText={setCityText}
            placeholder={t('city')}
            placeholderTextColor={colors.muted}
            style={[styles.input, dirText(rtl)]}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <TextInput
            value={country}
            onChangeText={setCountry}
            placeholder={t('country')}
            placeholderTextColor={colors.muted}
            style={[styles.input, dirText(rtl)]}
            autoCapitalize="words"
            returnKeyType="search"
            onSubmitEditing={submitCity}
          />
          {formError ? (
            <UIText style={styles.formError}>{formError}</UIText>
          ) : null}
          <Button
            variant="outline"
            label={t('showTimes')}
            onPress={submitCity}
            disabled={loading}
          />
        </Card>
      )}

      <Card style={styles.formCard}>
        <UIText style={styles.cardTitle}>{t('calcMethod')}</UIText>
        <View
          style={[styles.wrap, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
        >
          {METHODS.map(m => (
            <Chip
              key={m.id}
              label={m.name[lang]}
              active={settings.method === m.id}
              onPress={() => update({ method: m.id })}
            />
          ))}
        </View>
        <UIText style={[styles.cardTitle, styles.mt]}>{t('asrMethod')}</UIText>
        <View
          style={[styles.wrap, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
        >
          <Chip
            label={t('hanafi')}
            active={settings.school === 1}
            onPress={() => update({ school: 1 })}
          />
          <Chip
            label={t('standard')}
            active={settings.school === 0}
            onPress={() => update({ school: 0 })}
          />
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14 },
  gap8: { gap: 8 },
  hero: { borderRadius: 24, padding: 18, overflow: 'hidden' },
  place: { color: colors.white, fontSize: 16, fontWeight: '700', flex: 1 },
  heroDate: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 6 },
  noticeFlat: { marginHorizontal: 0, marginTop: 0 },
  loader: { marginVertical: 16 },
  timesCard: { paddingVertical: 4, paddingHorizontal: 0 },
  timeRow: {
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  nextRow: { backgroundColor: colors.goldSoft },
  pName: { fontSize: 17, fontWeight: '700', color: colors.text },
  pTime: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  sunrise: { fontWeight: '500', color: colors.muted },
  passed: { color: '#A3ABA6' },
  nextText: { color: '#5A4410' },
  formCard: { gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  mt: { marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  formError: { color: colors.danger, fontSize: 13.5 },
  wrap: { flexWrap: 'wrap', gap: 8 },
});
