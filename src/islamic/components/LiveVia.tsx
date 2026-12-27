import React from 'react';
import { Alert, StyleProp, StyleSheet, TextStyle, View } from 'react-native';
import { useApp } from '../AppContext';
import { appLive } from '../appLive';
import { openQuietSettings, quietAllowed, soundTrouble } from '../liveStream';
import { colors } from '../theme';
import { Button, Chip, Row, UIText } from './ui';

type Styles = {
  labelStyle?: StyleProp<TextStyle>;
  noteStyle?: StyleProp<TextStyle>;
};

/**
 * How a live of the app's screens goes out: the app streams itself (with the stream key), or
 * the YouTube app shares the phone's screen and the app only makes its pages move.
 */
export function LiveViaChips({ labelStyle }: Styles) {
  const { t, settings, update } = useApp();
  return (
    <>
      <UIText style={labelStyle}>{t('liveVia')}</UIText>
      <Row style={styles.chips}>
        <Chip
          label={t('liveViaApp')}
          active={settings.liveVia === 'app'}
          onPress={() => update({ liveVia: 'app' })}
        />
        <Chip
          label={t('liveViaYoutube')}
          active={settings.liveVia === 'youtube'}
          onPress={() => update({ liveVia: 'youtube' })}
        />
      </Row>
    </>
  );
}

/**
 * For a live the YouTube app makes: it takes no sound from inside the phone, which is said
 * first and plainly, with the way to a live that has it.
 */
export function YoutubeSoundWarning() {
  const { t, update } = useApp();
  return (
    <View style={styles.warning}>
      <UIText style={styles.warningTitle}>{t('ytSoundTitle')}</UIText>
      <UIText style={styles.warningText}>{t('ytLiveSound')}</UIText>
      <Button
        label={t('ytSoundFix')}
        onPress={() => update({ liveVia: 'app' })}
      />
    </View>
  );
}

/**
 * For a live the YouTube app makes of the screen: notifications kept off the shared screen
 * (Do Not Disturb while it lasts), the same choice as a screen live's.
 */
export function YoutubeQuietChips({ labelStyle, noteStyle }: Styles) {
  const { t, settings, update } = useApp();
  return (
    <>
      <UIText style={labelStyle}>{t('screenQuiet')}</UIText>
      <Row style={styles.chips}>
        <Chip
          label={t('screenQuietOn')}
          active={settings.screenQuiet}
          onPress={() => update({ screenQuiet: true })}
        />
        <Chip
          label={t('screenQuietOff')}
          active={!settings.screenQuiet}
          onPress={() => update({ screenQuiet: false })}
        />
      </Row>
      <UIText style={noteStyle}>{t('ytQuietNote')}</UIText>
    </>
  );
}

/**
 * The user says the YouTube app is live with the screen: from now on the pages move by
 * themselves and the sound plays (AppLiveHost). Notifications to be kept off it need Do Not
 * Disturb access first; without it the user may open the settings or go on without.
 */
export function useGoLiveViaYoutube(then?: () => void) {
  const { t, settings } = useApp();
  const start = () => {
    const go = () => {
      appLive.start('youtube');
      then?.();
    };
    if (!settings.screenQuiet) {
      go();
      return;
    }
    quietAllowed()
      .catch(() => false)
      .then(allowed => {
        if (allowed) {
          go();
          return;
        }
        Alert.alert(
          t('screenQuiet'),
          t('ytQuietAsk', { go: t('ytLiveStart') }),
          [
            { text: t('cancel'), style: 'cancel' },
            { text: t('screenQuietSkip'), onPress: go },
            { text: t('openSettings'), onPress: openQuietSettings },
          ],
        );
      });
  };
  // First what would leave the live without sound: earphones, or the volume turned down.
  return () => {
    soundTrouble().then(trouble => {
      if (!trouble) {
        start();
        return;
      }
      Alert.alert(
        t('ytSoundTitle'),
        t(trouble === 'away' ? 'ytSoundAway' : 'ytSoundLow'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('ytSoundAnyway'), onPress: start },
        ],
      );
    });
  };
}

const styles = StyleSheet.create({
  warning: {
    backgroundColor: '#FBECEC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(164,40,42,0.35)',
    padding: 12,
    gap: 8,
  },
  warningTitle: { color: colors.danger, fontSize: 15, fontWeight: '800' },
  warningText: { color: colors.text, fontSize: 13, lineHeight: 20 },
  chips: { flexWrap: 'wrap', gap: 8 },
});
