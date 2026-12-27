import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect } from 'react';
import { NativeModules } from 'react-native';

/** The KeepAwake native module (android/app/.../KeepAwakeModule.kt). */
const Native: { setActive(on: boolean): void; setDim(on: boolean): void } | undefined =
  NativeModules.KeepAwake;

/** Keeps the live recitation running behind a call or another app (StageService.kt). */
const Service: { start(title: string, text: string): void; stop(): void } | undefined =
  NativeModules.StageService;

if (!Native && __DEV__) {
  console.warn(
    'KeepAwake native module is missing: rebuild the Android app (npm run android).',
  );
}

// Several screens (and stream mode) may want the screen on at once: it goes off with the last.
let holders = 0;

function hold() {
  holders += 1;
  if (holders === 1) Native?.setActive(true);
  return () => {
    holders -= 1;
    if (holders === 0) Native?.setActive(false);
  };
}

/** Keeps the screen on while the calling screen is the one in front. */
export function useKeepAwakeWhileFocused() {
  useFocusEffect(useCallback(() => hold(), []));
}

/** Keeps the screen on while `on` is true. */
export function useKeepAwake(on: boolean) {
  useEffect(() => (on ? hold() : undefined), [on]);
}

/**
 * Dims the phone's own screen while `on` is true. Only for a stream the app makes itself: it
 * copies the app's window, which the screen's brightness does not touch.
 */
export function useDimScreen(on: boolean) {
  useEffect(() => {
    if (!on) return;
    Native?.setDim(true);
    return () => Native?.setDim(false);
  }, [on]);
}

/**
 * Keeps the app running while the calling screen is up (and `on`), with a notification of its
 * own.
 */
export function useKeepRunning(title: string, text: string, on = true) {
  useEffect(() => {
    if (!on) return;
    Service?.start(title, text);
    return () => Service?.stop();
  }, [title, text, on]);
}
