import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { useApp } from '../AppContext';
import { isForeignTimezone } from '../format';
import { PRAYER_NAMES, StringKey } from '../i18n';
import {
  askNotifications,
  prayerAlarms,
  SALAH,
  useReminderStatus,
} from '../reminders';
import { colors } from '../theme';
import type { ReminderMode, ReminderSettings, SalahKey } from '../types';
import { BellIcon, SoundIcon, StopIcon } from './Icons';
import { Button, Card, Chip, Row, UIText } from './ui';

const MODES: { id: ReminderMode; label: StringKey }[] = [
  { id: 'azan', label: 'remAzan' },
  { id: 'notify', label: 'remNotify' },
  { id: 'off', label: 'remOff' },
];
const BEFORE: ReminderSettings['before'][] = [0, 5, 10, 15, 30];
export const SEHRI: ReminderSettings['sehri'][] = [0, 30, 45, 60, 90];

/** Chips of minutes, the first being "off". */
export function MinuteChips<N extends number>({
  values,
  value,
  onPick,
}: {
  values: N[];
  value: N;
  onPick: (n: N) => void;
}) {
  const { t, rtl } = useApp();
  return (
    <View style={[styles.wrap, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {values.map(n => (
        <Chip
          key={n}
          label={n === 0 ? t('remOff') : t('minutesN', { n })}
          active={value === n}
          onPress={() => onPick(n)}
        />
      ))}
    </View>
  );
}

/** Something Android has switched off, with the button that opens its settings. */
function Blocked({ text, onFix }: { text: string; onFix: () => void }) {
  const { t } = useApp();
  return (
    <View style={styles.blocked}>
      <UIText style={styles.blockedText}>{text}</UIText>
      <Button label={t('remAllow')} onPress={onFix} />
    </View>
  );
}

/** Prayer reminders: what each prayer brings, and what Android still has to allow. */
export function ReminderCard() {
  const { t, lang, settings, prayer, update } = useApp();
  const r = settings.reminders;
  const { status, check } = useReminderStatus(true);
  const [sounding, setSounding] = useState(false);

  const set = (patch: Partial<ReminderSettings>) =>
    update({ reminders: { ...r, ...patch } });
  const setMode = (key: SalahKey, mode: ReminderMode) =>
    set({ modes: { ...r.modes, [key]: mode } });

  const toggle = async (on: boolean) => {
    set({ on });
    if (on) {
      await askNotifications().catch(() => false);
      check();
    }
  };

  const listen = (sound: 'azan' | 'fajr') => {
    prayerAlarms?.play(
      sound,
      t(sound === 'fajr' ? 'remListenFajr' : 'remListen'),
      '',
    );
    setSounding(true);
  };
  // The azan ends by itself, or never began: the phone is on silent, or in a call.
  useEffect(() => {
    if (!sounding) return;
    let first = true;
    const id = setInterval(() => {
      prayerAlarms?.status().then(
        s => {
          if (!s.playing) {
            setSounding(false);
            if (first) ToastAndroid.show(t('remSilent'), ToastAndroid.LONG);
          }
          first = false;
        },
        () => {},
      );
    }, 1200);
    return () => clearInterval(id);
  }, [sounding, t]);
  const stop = () => {
    prayerAlarms?.stop();
    setSounding(false);
  };
  const test = () => {
    prayerAlarms?.test(10, 'azan', t('remTestTitle'), '');
    ToastAndroid.show(t('remTestOn'), ToastAndroid.LONG);
  };

  return (
    <Card style={styles.card}>
      <Row style={styles.head}>
        <BellIcon size={22} color={colors.primary} />
        <View style={styles.flex}>
          <UIText style={styles.title}>{t('remCard')}</UIText>
          <UIText style={styles.sub}>{t('remCardSub')}</UIText>
        </View>
        <Switch
          value={r.on}
          onValueChange={toggle}
          accessibilityLabel={t('remCard')}
          trackColor={{ true: colors.primary2, false: colors.border }}
          thumbColor={colors.white}
        />
      </Row>

      {!r.on ? null : (
        <>
          {!prayer.data ? (
            <UIText style={styles.warn}>{t('remNeedPlace')}</UIText>
          ) : isForeignTimezone(prayer.data.timezone) ? (
            <UIText style={styles.warn}>{t('remForeign')}</UIText>
          ) : null}
          {status && !status.notifications ? (
            <Blocked
              text={t('remNoNotif')}
              onFix={() => prayerAlarms?.openNotificationSettings()}
            />
          ) : null}
          {status && !status.exact ? (
            <Blocked
              text={t('remNoExact')}
              onFix={() => prayerAlarms?.openExactSettings()}
            />
          ) : null}

          {SALAH.map((key, i) => (
            <View key={key} style={[styles.prayer, i > 0 && styles.divider]}>
              <UIText style={styles.name}>{PRAYER_NAMES[lang][key]}</UIText>
              <Row style={styles.modes}>
                {MODES.map(m => {
                  const active = r.modes[key] === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setMode(key, m.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={`${PRAYER_NAMES[lang][key]}: ${t(
                        m.label,
                      )}`}
                      style={[styles.mode, active && styles.modeOn]}
                    >
                      <Text
                        style={[styles.modeText, active && styles.modeTextOn]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {t(m.label)}
                      </Text>
                    </Pressable>
                  );
                })}
              </Row>
            </View>
          ))}

          <UIText style={styles.label}>{t('remBeforeCard')}</UIText>
          <MinuteChips
            values={BEFORE}
            value={r.before}
            onPick={before => set({ before })}
          />
          <UIText style={styles.label}>{t('remSehriCard')}</UIText>
          <MinuteChips
            values={SEHRI}
            value={r.sehri}
            onPick={sehri => set({ sehri })}
          />

          <View style={styles.buttons}>
            {sounding ? (
              <Button
                label={t('stop')}
                icon={<StopIcon size={18} color={colors.white} />}
                onPress={stop}
              />
            ) : (
              <>
                <Button
                  variant="outline"
                  label={t('remListen')}
                  icon={<SoundIcon size={18} color={colors.primary} />}
                  onPress={() => listen('azan')}
                />
                <Button
                  variant="outline"
                  label={t('remListenFajr')}
                  icon={<SoundIcon size={18} color={colors.primary} />}
                  onPress={() => listen('fajr')}
                />
              </>
            )}
            <Button variant="outline" label={t('remTest')} onPress={test} />
          </View>
          <UIText style={styles.sub}>{t('remTips')}</UIText>
          <Pressable
            onPress={() => prayerAlarms?.openAppSettings()}
            hitSlop={8}
          >
            <UIText style={styles.link}>{t('remAppSettings')}</UIText>
          </Pressable>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  flex: { flex: 1 },
  head: { gap: 12 },
  title: { fontSize: 15, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, lineHeight: 20, color: colors.muted },
  warn: { fontSize: 13.5, lineHeight: 20, color: colors.danger },
  blocked: {
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  blockedText: { fontSize: 13.5, lineHeight: 20 },
  prayer: { gap: 8, paddingTop: 10 },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  name: { fontSize: 16, fontWeight: '700' },
  modes: { gap: 8 },
  mode: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeOn: { backgroundColor: colors.primary, borderColor: colors.gold },
  modeText: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  modeTextOn: { color: colors.white },
  label: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  wrap: { flexWrap: 'wrap', gap: 8 },
  buttons: { gap: 10, marginTop: 4 },
  link: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.primary,
    textDecorationLine: 'underline',
  },
});
