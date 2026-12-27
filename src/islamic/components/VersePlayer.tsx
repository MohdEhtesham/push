import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import { hifz, useHifz } from '../hifz';
import { digits } from '../i18n';
import { SURAHS, surahTitle } from '../quranText';
import { RECITER } from '../recitation';
import { colors } from '../theme';
import { PauseIcon, PlayIcon, StopIcon } from './Icons';
import { Row, UIText } from './ui';

/** The verses of a surah from one of them to its end: what the play button beside it starts. */
export const playFrom = (surah: number, ayah: number) =>
  hifz.play(
    surah,
    Array.from(
      { length: SURAHS[surah - 1].ayahs - ayah + 1 },
      (_, i) => ayah + i,
    ),
    1,
  );

/** The verse of this surah that is being recited, 0 when none is. */
export function useVersePlaying(surah: number): number {
  const h = useHifz();
  return h.state !== 'idle' && h.surah === surah ? h.ayah : 0;
}

/** Plays the surah from this verse on; on the verse being heard, it stops it. */
export function PlayVerse({
  surah,
  ayah,
  playing,
  onPlay,
}: {
  surah: number;
  ayah: number;
  playing: boolean;
  onPlay?: () => void;
}) {
  const { t } = useApp();
  if (!hifz.available) return null;
  return (
    <Pressable
      onPress={() => {
        if (playing) return hifz.stop();
        onPlay?.();
        playFrom(surah, ayah);
      }}
      hitSlop={9}
      accessibilityRole="button"
      accessibilityLabel={t(playing ? 'stop' : 'hearFrom')}
    >
      {playing ? (
        <StopIcon size={20} color={colors.primary} />
      ) : (
        <PlayIcon size={20} color={colors.muted} />
      )}
    </Pressable>
  );
}

/**
 * The strip at the foot of a surah while its verses are heard: which verse, pause and stop. It
 * also says why nothing plays, once a play button of this page was tapped (`asked`).
 */
export function VerseStrip({
  surah,
  asked,
  bottom,
}: {
  surah: number;
  asked: boolean;
  bottom: number;
}) {
  const { t, lang } = useApp();
  const h = useHifz();
  const on = h.state !== 'idle' && h.surah === surah;
  if (!on && !(asked && h.trouble)) return null;
  const paused = h.state === 'paused';
  return (
    <View style={[styles.strip, { paddingBottom: bottom + 10 }]}>
      <Row style={styles.row}>
        {on ? (
          h.state === 'loading' && !h.trouble ? (
            <ActivityIndicator size="small" color={colors.goldLight} />
          ) : (
            <Pressable
              onPress={paused ? hifz.resume : hifz.pause}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t(paused ? 'resume' : 'pause')}
            >
              {paused ? (
                <PlayIcon size={24} color={colors.goldLight} />
              ) : (
                <PauseIcon size={24} color={colors.goldLight} />
              )}
            </Pressable>
          )
        ) : null}
        <View style={styles.flex}>
          {on ? (
            <>
              <UIText style={styles.title} numberOfLines={1}>
                {surahTitle(SURAHS[surah - 1], lang)} · {digits(h.ayah, lang)}
              </UIText>
              <UIText style={styles.sub} numberOfLines={1}>
                {RECITER.name[lang]}
              </UIText>
            </>
          ) : null}
          {h.trouble ? (
            <UIText style={styles.trouble}>
              {t(h.trouble === 'busy' ? 'hifzBusy' : 'hifzOffline')}
            </UIText>
          ) : null}
        </View>
        {on ? (
          <Pressable
            onPress={hifz.stop}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('stop')}
          >
            <StopIcon size={24} color={colors.goldLight} />
          </Pressable>
        ) : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strip: {
    backgroundColor: colors.primary,
    borderTopWidth: 1.5,
    borderTopColor: colors.gold,
    paddingTop: 10,
    paddingHorizontal: 18,
  },
  row: { gap: 16 },
  title: { color: colors.white, fontSize: 15, fontWeight: '700' },
  sub: { color: colors.goldLight, fontSize: 12 },
  trouble: { color: '#FFD9D0', fontSize: 13, lineHeight: 20 },
});
