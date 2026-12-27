import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors } from '../theme';
import { UIText } from './ui';
import { WaqiaArt } from './WaqiaArt';

/** A card that is a picture, its name over the darkened foot of it. */
export function Scene({
  art,
  title,
  sub,
  onPress,
  big = false,
  below = false,
  style,
}: {
  art: string;
  title: string;
  sub?: string;
  onPress: () => void;
  /** Larger letters. */
  big?: boolean;
  /** The words under the picture, for one whose subject stands at its foot. */
  below?: boolean;
  /** Its size. */
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.scene, style]}
    >
      {below ? (
        <View style={styles.picture}>
          <WaqiaArt art={art} cover="foot" />
        </View>
      ) : (
        <WaqiaArt art={art} cover />
      )}
      <LinearGradient
        colors={
          below
            ? [colors.primary, colors.primary]
            : ['rgba(4,24,18,0)', 'rgba(4,24,18,0.55)', 'rgba(4,24,18,0.92)']
        }
        style={[styles.shade, below && styles.foot]}
      >
        <UIText
          style={[styles.title, big && styles.titleBig]}
          numberOfLines={2}
        >
          {title}
        </UIText>
        {sub ? (
          <UIText style={styles.sub} numberOfLines={big ? 2 : 1}>
            {sub}
          </UIText>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scene: {
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.primary,
  },
  picture: { flex: 1, overflow: 'hidden' },
  foot: { paddingTop: 10 },
  shade: { paddingTop: 30, paddingBottom: 12, paddingHorizontal: 14 },
  title: {
    color: colors.white,
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '800',
  },
  titleBig: { fontSize: 19, lineHeight: 26 },
  sub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
});
