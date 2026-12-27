import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import { useStreaming } from '../appLive';
import type { StringKey } from '../i18n';
import { saveQuran, useQuranSave } from '../quranSave';
import { colors } from '../theme';
import { Star8 } from './Ornament';
import { Row, UIText } from './ui';

/**
 * Saves the whole Quran, with the translation chosen, on the phone. Hidden once that is done,
 * and during a live.
 */
export function SaveQuran() {
  const { t, settings } = useApp();
  const streaming = useStreaming();
  const save = useQuranSave(settings.quranTr);
  if (streaming || save.state === 'unknown' || save.state === 'saved')
    return null;
  const saving = save.state === 'saving';
  const sub: StringKey =
    save.state === 'failed'
      ? 'quranSaveFailed'
      : save.state === 'full'
      ? 'quranSaveFull'
      : 'quranSaveSub';
  return (
    <Pressable
      onPress={() => saveQuran(settings.quranTr)}
      disabled={saving}
      style={styles.box}
      android_ripple={{ color: colors.goldSoft }}
    >
      <Row style={styles.row}>
        {saving ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Star8 size={18} dot={colors.gold} />
        )}
        <View style={styles.flex}>
          <UIText style={styles.title}>{t('quranSave')}</UIText>
          <UIText style={styles.sub}>
            {saving ? t('quranSaving', { n: save.done }) : t(sub)}
          </UIText>
        </View>
      </Row>
      {saving ? (
        <View style={styles.track}>
          <View
            style={[styles.fill, { width: `${(save.done / 114) * 100}%` }]}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.cream,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.goldLine,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    overflow: 'hidden',
  },
  row: { gap: 12 },
  flex: { flex: 1 },
  title: { color: colors.primary, fontSize: 14.5, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.gold },
});
