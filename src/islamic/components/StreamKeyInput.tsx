import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useApp } from '../AppContext';
import { useAppLiveOn } from '../appLive';
import { colors } from '../theme';
import { EyeIcon } from './Icons';

/**
 * The YouTube stream key, hidden as a password; the eye shows it, to check it against YouTube
 * Studio. Left to right in every app language: the key is in Latin letters. While the app's
 * screens are live it cannot be shown: the page goes out, and anyone with the key can stream
 * to the channel.
 */
export function StreamKeyInput({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (key: string) => void;
  /** Shown while empty; the stream key's name by default. */
  placeholder?: string;
}) {
  const { t } = useApp();
  const live = useAppLiveOn();
  const [eye, setShown] = useState(false);
  const shown = eye && !live;
  return (
    <View style={styles.box}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? t('liveKey')}
        placeholderTextColor={colors.muted}
        secureTextEntry={!shown}
        // Shown, the keyboard still makes no suggestions from it and does not learn it.
        keyboardType={shown ? 'visible-password' : 'default'}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      {live ? null : (
        <Pressable
          onPress={() => setShown(s => !s)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={shown ? t('liveKeyHide') : t('liveKeyShow')}
          style={styles.eye}
        >
          <EyeIcon size={22} color={shown ? colors.primary : colors.muted} off={shown} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  eye: { paddingHorizontal: 12, paddingVertical: 8 },
});
