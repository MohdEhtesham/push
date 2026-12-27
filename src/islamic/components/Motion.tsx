import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

/**
 * Gentle motion for the app: things that come in softly, lanterns that sway, stars that
 * twinkle, a light that passes over the green headers. All of it runs on the native driver and
 * stops when the phone asks for less motion (Settings → Accessibility → remove animations).
 */

/** Whether the phone asks for less motion. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(v => alive && setReduce(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub?.remove();
    };
  }, []);
  return reduce;
}

/**
 * A value that runs 0 → 1 for ever: back and forth (`swing`), or 0 → 1 and again from 0.
 * It stays at 0 when the phone asks for less motion.
 */
export function useLoop(duration: number, { delay = 0, swing = false } = {}) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(0);
      return;
    }
    const ease = Easing.inOut(Easing.sin);
    const loop = swing
      ? Animated.loop(
          Animated.sequence([
            Animated.timing(value, { toValue: 1, duration, easing: ease, useNativeDriver: true }),
            Animated.timing(value, { toValue: 0, duration, easing: ease, useNativeDriver: true }),
          ]),
        )
      : Animated.loop(
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [value, duration, delay, swing, reduce]);
  return value;
}

/** Its children fade in and rise a little when they first show, after `delay` ms. */
export function Appear({
  delay = 0,
  style,
  children,
}: {
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(1);
      return;
    }
    const anim = Animated.timing(value, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [value, delay, reduce]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: value,
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** A soft band of light that passes over its parent now and then. Give the parent overflow: hidden. */
export function Shine({ pause = 5200, opacity = 0.16 }: { pause?: number; opacity?: number }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!width || reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(pause / 2),
        Animated.timing(value, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(pause / 2),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [width, reduce, pause, value]);
  const band = 80;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
    >
      {width && !reduce ? (
        <Animated.View
          style={[
            styles.shine,
            {
              width: band,
              opacity,
              transform: [
                {
                  translateX: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-band * 2, width + band],
                  }),
                },
                { rotate: '18deg' },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shine: { position: 'absolute', top: -60, bottom: -60, left: 0 },
});
