import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import { azanNo, hifz, useHifz } from '../hifz';
import type { Listen } from '../kidsLesson';
import { colors } from '../theme';
import { PlayIcon, StopIcon } from './Icons';
import { Button, UIText } from './ui';

/** Is the player on these verses, or this azan? */
export function useHearing(of: Listen | null) {
  const h = useHifz();
  if (h.state === 'idle' || !of) return false;
  return 'sound' in of
    ? h.surah === 0 && h.ayah === azanNo(of.sound)
    : h.surah === of.surah && of.ayahs.includes(h.ayah);
}

const play = (of: Listen) =>
  'sound' in of ? hifz.playAzan(of.sound) : hifz.play(of.surah, of.ayahs, 1);

/** Plays some verses of the recitation, or the app's azan; a second tap stops it. */
export function HearButton({ of, label }: { of: Listen; label?: string }) {
  const { t } = useApp();
  const h = useHifz();
  const on = useHearing(of);
  /** The last tap was on this one: its trouble is told here, not under every button. */
  const [mine, setMine] = useState(false);
  const own =
    'sound' in of ? (of.sound === 'fajr' ? 'hearFajr' : 'hearAzan') : null;
  return (
    <View style={styles.box}>
      <Button
        variant="outline"
        label={on ? t('stop') : label ?? t(own ?? 'hearVerse')}
        icon={
          on ? (
            <StopIcon size={18} color={colors.primary} />
          ) : (
            <PlayIcon size={18} color={colors.primary} />
          )
        }
        onPress={() => {
          if (on) return hifz.stop();
          setMine(true);
          play(of);
        }}
      />
      {mine && h.trouble ? (
        <UIText style={styles.trouble}>
          {t(h.trouble === 'busy' ? 'hifzBusy' : 'hifzOffline')}
        </UIText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  trouble: { color: colors.danger, fontSize: 13 },
});
