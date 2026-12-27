import React from 'react';
import { StyleProp, StyleSheet, TextStyle } from 'react-native';
import { useApp } from '../AppContext';
import type { LiveTo } from '../types';
import { StreamKeyInput } from './StreamKeyInput';
import { Chip, Row, UIText } from './ui';

type Styles = {
  labelStyle?: StyleProp<TextStyle>;
  noteStyle?: StyleProp<TextStyle>;
};

const PLACES: { id: LiveTo; label: string | null }[] = [
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'both', label: null },
];

/** Where a live from the app goes: YouTube, Facebook, or both at once. */
export function LiveToChips({ labelStyle }: Styles) {
  const { t, settings, update } = useApp();
  return (
    <>
      <UIText style={labelStyle}>{t('liveTo')}</UIText>
      <Row style={styles.chips}>
        {PLACES.map(p => (
          <Chip
            key={p.id}
            label={p.label ?? t('liveToBoth')}
            active={settings.liveTo === p.id}
            onPress={() => update({ liveTo: p.id })}
          />
        ))}
      </Row>
    </>
  );
}

/**
 * The Facebook stream key, while a live goes to Facebook. Kept after the live: with Facebook's
 * persistent key it is the same every time.
 */
export function FacebookKey({ labelStyle, noteStyle }: Styles) {
  const { t, settings, update } = useApp();
  if (settings.liveTo === 'youtube') return null;
  return (
    <>
      <UIText style={labelStyle}>{t('fbKey')}</UIText>
      <StreamKeyInput
        value={settings.fbKey}
        onChangeText={fbKey => update({ fbKey })}
        placeholder={t('fbKey')}
      />
      <UIText style={noteStyle}>{t('fbKeyHow')}</UIText>
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexWrap: 'wrap', gap: 8 },
});
