import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import type { StringKey } from '../i18n';
import type { Line } from '../speech';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';
import { useReading, useVoiceModel, voice } from '../voice';
import { PauseIcon, PlayIcon, StopIcon } from './Icons';
import { Button, Row, UIText } from './ui';

/** What went wrong with the voice, in the app's language, for an error's code. */
export const voiceError = (code: string): StringKey =>
  ((
    {
      network: 'voiceErrNetwork',
      download: 'voiceErrNetwork',
      space: 'voiceErrSpace',
      short: 'voiceErrShort',
      mic: 'voiceErrMic',
      file: 'voiceErrFile',
      save: 'voiceErrSave',
      old: 'voiceErrSave',
      gone: 'voiceErrSave',
    } as Record<string, StringKey>
  )[code] ?? 'voiceErr');

/** Play, pause and stop of what the voice reads, named `of`. */
export function ReadControls({
  of,
  lines,
  onStart,
}: {
  of: string;
  lines: Line[];
  onStart?: () => void;
}) {
  const { t, settings } = useApp();
  const r = useReading();
  const mine = r.of === of && r.state !== 'idle';
  if (!mine)
    return (
      <Button
        label={t('voiceSpeak')}
        icon={<PlayIcon size={18} color={colors.white} />}
        disabled={!lines.length}
        onPress={() => {
          onStart?.();
          voice.read(of, lines, settings.voice);
        }}
        style={styles.flex}
      />
    );
  return (
    <>
      {r.state === 'preparing' ? (
        <UIText style={[styles.flex, styles.status]}>
          {t('voicePreparing')}
        </UIText>
      ) : (
        <Button
          label={t(r.state === 'paused' ? 'voiceResume' : 'voicePause')}
          icon={
            r.state === 'paused' ? (
              <PlayIcon size={18} color={colors.white} />
            ) : (
              <PauseIcon size={18} color={colors.white} />
            )
          }
          onPress={r.state === 'paused' ? voice.resume : voice.pause}
          style={styles.flex}
        />
      )}
      <Button
        variant="outline"
        label={t('stop')}
        icon={<StopIcon size={18} color={colors.primary} />}
        onPress={voice.stop}
      />
    </>
  );
}

/**
 * The bar under a story: the AI voice reads it out, on a live too. Without the voice's model on
 * the phone yet, its button opens the voice studio, where it is downloaded.
 */
export function ReadAloud({
  of,
  lines,
  bottom,
}: {
  of: string;
  lines: Line[];
  bottom: number;
}) {
  const { t } = useApp();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const model = useVoiceModel();
  const { error } = useReading();
  useEffect(() => {
    voice.check().catch(() => {});
  }, []);
  if (!voice.available) return null;
  return (
    <View style={[styles.bar, { paddingBottom: bottom + 8 }]}>
      {error ? (
        <UIText style={styles.error}>{t(voiceError(error))}</UIText>
      ) : null}
      <Row style={styles.row}>
        <UIText style={styles.ai}>{t('voiceAi')}</UIText>
        {model.ready ? (
          <ReadControls of={of} lines={lines} />
        ) : (
          <Button
            label={t('voiceSpeak')}
            icon={<PlayIcon size={18} color={colors.white} />}
            disabled={model.ready === null}
            onPress={() => navigation.navigate('Voice')}
            style={styles.flex}
          />
        )}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 16,
    gap: 6,
  },
  row: { gap: 10 },
  flex: { flex: 1 },
  ai: { color: colors.muted, fontSize: 12.5, fontWeight: '700' },
  status: { color: colors.text, fontSize: 14 },
  error: { color: colors.danger, fontSize: 13 },
});
