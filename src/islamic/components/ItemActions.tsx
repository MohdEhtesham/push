import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useApp } from '../AppContext';
import type { CardOf } from '../card';
import { hasMark, NewMark, toggleMark } from '../marks';
import { picture } from '../picture';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';
import { BookmarkIcon, PictureIcon, ShareIcon } from './Icons';
import { Row } from './ui';

/** The ribbon that keeps a verse, a hadith, a dua or a story among the bookmarks. */
export function MarkButton({
  mark,
  size = 20,
  color = colors.muted,
  colorOn = colors.gold,
}: {
  mark: NewMark;
  size?: number;
  color?: string;
  colorOn?: string;
}) {
  const { t, settings, update } = useApp();
  const on = hasMark(settings.marks, mark);
  return (
    <Pressable
      onPress={() =>
        update({ marks: toggleMark(settings.marks, mark, Date.now()) })
      }
      hitSlop={9}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={t(on ? 'markRemove' : 'markAdd')}
    >
      <BookmarkIcon size={size} color={on ? colorOn : color} on={on} />
    </Pressable>
  );
}

/**
 * The small buttons beside a verse, a hadith or a dua: bookmark, picture, and share as text.
 * `children` go before them (a verse's play button).
 */
export function ItemActions({
  mark,
  card,
  onShare,
  before,
  children,
}: {
  mark: NewMark;
  card: CardOf;
  onShare: () => void;
  /** Called before another page opens (a panel over the page closes itself). */
  before?: () => void;
  children?: React.ReactNode;
}) {
  const { t } = useApp();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Row style={styles.row}>
      {children}
      <MarkButton mark={mark} />
      {picture.available ? (
        <Pressable
          onPress={() => {
            before?.();
            navigation.navigate('Card', { of: card });
          }}
          hitSlop={9}
          accessibilityRole="button"
          accessibilityLabel={t('cardMake')}
        >
          <PictureIcon size={20} color={colors.muted} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onShare}
        hitSlop={9}
        accessibilityRole="button"
        accessibilityLabel={t('share')}
      >
        <ShareIcon size={20} color={colors.muted} />
      </Pressable>
    </Row>
  );
}

const styles = StyleSheet.create({ row: { gap: 18 } });
