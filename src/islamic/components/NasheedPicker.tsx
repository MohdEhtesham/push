import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import { useAppLiveOn } from '../appLive';
import { digits, StringKey } from '../i18n';
import { BG_NONE, BG_OWN, Nasheed, NASHEEDS, soundName } from '../nasheeds';
import { recitation, usePreviewing } from '../recitation';
import { colors } from '../theme';
import { BgVolume } from './BgVolume';
import { PlayIcon, SoundIcon, StopIcon } from './Icons';
import { Card, Chip, Row, UIText } from './ui';

const GROUPS: { kind: Nasheed['kind']; label: StringKey }[] = [
  { kind: 'humming', label: 'bgHumming' },
  { kind: 'nasheed', label: 'bgNasheeds' },
  { kind: 'nature', label: 'bgNature' },
];

const mmss = (secs: number) =>
  `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

/**
 * The sound behind a live without recitation: one of the app's nasheeds or nature sounds (each
 * can be heard first), the user's own file, or none.
 */
export function NasheedPicker({ note }: { note: string }) {
  const { t, lang, rtl, settings, update } = useApp();
  const previewing = usePreviewing();
  const liveOn = useAppLiveOn();
  // No preview while the app's screens are live: its sound is the live's.
  const canPreview = recitation.available && !liveOn;
  useEffect(() => () => recitation.stopPreview(), []);

  const own = settings.screenSound;
  const chooseOwn = () =>
    recitation
      .pickAudio()
      .then(a => a && update({ screenSound: a, bgSound: BG_OWN }))
      .catch(() => {});

  const option = (
    id: string,
    title: string,
    meta: string | null,
    extra?: React.ReactNode,
  ) => {
    const active = settings.bgSound === id;
    return (
      <Row key={id} style={styles.item}>
        <Pressable
          onPress={() => update({ bgSound: id })}
          style={[styles.pick, rtl && styles.pickRtl, active && styles.pickOn]}
          android_ripple={{ color: colors.primarySoft }}
          accessibilityRole="radio"
          accessibilityState={{ checked: active }}
        >
          <View style={[styles.radio, active && styles.radioOn]}>
            {active ? <View style={styles.radioDot} /> : null}
          </View>
          <View style={styles.flex}>
            <UIText style={styles.title} numberOfLines={2}>
              {title}
            </UIText>
            {meta ? (
              <UIText style={styles.meta} numberOfLines={1}>
                {meta}
              </UIText>
            ) : null}
          </View>
        </Pressable>
        {extra}
      </Row>
    );
  };

  // One of the app's sounds, with a button to hear it first.
  const sound = (n: Nasheed) => {
    const playing = previewing === n.uri;
    const meta = [n.artist, n.language, digits(mmss(n.secs), lang)]
      .filter(Boolean)
      .join(' · ');
    return option(
      n.id,
      soundName(n, lang),
      meta,
      <Pressable
        onPress={() =>
          playing ? recitation.stopPreview() : recitation.preview(n.uri)
        }
        disabled={!canPreview}
        hitSlop={8}
        style={[
          styles.listen,
          playing && styles.listenOn,
          !canPreview && styles.disabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={playing ? t('stop') : t('listen')}
      >
        {playing ? (
          <StopIcon size={18} color={colors.white} />
        ) : (
          <PlayIcon size={18} color={colors.primary} />
        )}
      </Pressable>,
    );
  };

  return (
    <Card style={styles.gap10}>
      <Row style={styles.gap10}>
        <SoundIcon size={20} color={colors.primary} />
        <UIText style={styles.cardTitle}>{t('bgSound')}</UIText>
      </Row>
      {GROUPS.map(g => [
        <UIText key={g.kind} style={styles.group}>
          {t(g.label)}
        </UIText>,
        ...NASHEEDS.filter(n => n.kind === g.kind).map(n => sound(n)),
      ])}
      {option(
        BG_OWN,
        t('bgOwnFile'),
        own?.name ?? null,
        <Chip
          label={t('bgChoose')}
          onPress={chooseOwn}
          disabled={!recitation.available}
        />,
      )}
      {option(BG_NONE, t('bgNone'), null)}
      <BgVolume />
      <UIText style={styles.note}>{t('nasheedFree')}</UIText>
      <UIText style={styles.note}>{note}</UIText>
    </Card>
  );
}

const styles = StyleSheet.create({
  gap10: { gap: 10 },
  flex: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.primary },
  item: { gap: 10, alignItems: 'center' },
  pick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pickRtl: { flexDirection: 'row-reverse' },
  pickOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  listen: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenOn: { backgroundColor: colors.primary },
  disabled: { opacity: 0.4 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  group: {
    color: colors.muted,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
  },
});
