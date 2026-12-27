import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme';

/** A gold ring that fills up as `part` goes from 0 to 1, with something in its middle. */
export function Ring({
  part,
  size,
  width = 10,
  color = colors.goldLight,
  ground = 'rgba(255,255,255,0.16)',
  children,
}: {
  part: number;
  size: number;
  width?: number;
  color?: string;
  ground?: string;
  children?: React.ReactNode;
}) {
  const r = (size - width) / 2;
  const round = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, part));
  const line = {
    cx: size / 2,
    cy: size / 2,
    r,
    fill: 'none',
    strokeWidth: width,
  };
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle {...line} stroke={ground} />
        {p > 0 ? (
          <Circle
            {...line}
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={`${round * p} ${round}`}
            // From the top, not from the right.
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
