import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../AppContext';
import { colors } from '../theme';
import { Chip, Row, UIText } from './ui';

/** The sizes the text of stories and lessons may take. */
export const STORY_SIZE = { min: 16, max: 30, step: 2 };

/** A− and A+ above a story or a lesson: its text smaller or larger. */
export function TextSizeBar() {
  const { t, settings, update } = useApp();
  const size = settings.storySize;
  return (
    <View style={styles.toolbar}>
      <Row style={styles.row}>
        <UIText style={styles.label}>{t('textSize')}</UIText>
        <Chip
          label="A−"
          onPress={() =>
            update({
              storySize: Math.max(STORY_SIZE.min, size - STORY_SIZE.step),
            })
          }
          disabled={size <= STORY_SIZE.min}
        />
        <Chip
          label="A+"
          onPress={() =>
            update({
              storySize: Math.min(STORY_SIZE.max, size + STORY_SIZE.step),
            })
          }
          disabled={size >= STORY_SIZE.max}
        />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  row: { gap: 8 },
  label: { color: colors.muted, fontSize: 13, flex: 1 },
});
