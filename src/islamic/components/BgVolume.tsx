import React from 'react';
import { StyleProp, StyleSheet, TextStyle } from 'react-native';
import { useApp } from '../AppContext';
import { digits } from '../i18n';
import { BG_VOLUMES } from '../nasheeds';
import { colors } from '../theme';
import { Chip, Row, UIText } from './ui';

/**
 * How loud the sound behind a live plays: four steps. The stream hears the same level as the
 * phone, and a sound already playing (a preview, a live) follows at once.
 */
export function BgVolume({
  labelStyle,
}: {
  labelStyle?: StyleProp<TextStyle>;
}) {
  const { t, lang, settings, update } = useApp();
  return (
    <>
      <UIText style={labelStyle ?? styles.label}>{t('bgVolume')}</UIText>
      <Row style={styles.chips}>
        {BG_VOLUMES.map(v => (
          <Chip
            key={v}
            label={digits(`${v * 100}%`, lang)}
            active={settings.bgVolume === v}
            onPress={() => update({ bgVolume: v })}
          />
        ))}
      </Row>
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.muted,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
  },
  chips: { flexWrap: 'wrap', gap: 8 },
});
