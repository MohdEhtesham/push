import { useIsFocused } from '@react-navigation/native';
import { RefObject, useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useApp } from './AppContext';
import type { LiveState } from './liveStream';
import type { LiveVia, Settings } from './types';

/**
 * A live of the app's own screens: once started, whatever page of the app is open goes out
 * (the window copy of a live recitation), with a nasheed behind it, until it is stopped. The
 * live itself runs in AppLiveHost, above every screen, so it carries on from page to page.
 *
 * Or, `via` "youtube", a live the YouTube app makes by sharing the phone's screen: the app sends
 * nothing itself, but everything else is as in its own live (pages scroll by themselves, the
 * sound plays, only stream-safe translations), so the user only says that it has begun.
 */
type AppLive = {
  on: boolean;
  since: number;
  /** The stream's state while on (from AppLiveHost), for the LIVE sign in the headers. */
  state: LiveState;
  /** The sheet open above the page: the quick setup to go live, or the live's controls. */
  sheet: 'none' | 'setup' | 'controls';
  /** Who streams: the app itself, or the YouTube app (then state is "live" throughout). */
  via: LiveVia;
};

let state: AppLive = {
  on: false,
  since: 0,
  state: 'off',
  sheet: 'none',
  via: 'app',
};
const listeners = new Set<() => void>();
const set = (next: AppLive) => {
  state = next;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const appLive = {
  start: (via: LiveVia = 'app') =>
    set({
      on: true,
      since: Date.now(),
      // The YouTube app's live is already on the air when the user says it has begun.
      state: via === 'youtube' ? 'live' : 'connecting',
      sheet: 'none',
      via,
    }),
  stop: () =>
    set({ on: false, since: 0, state: 'off', sheet: 'none', via: 'app' }),
  current: () => state,
  setState: (s: LiveState) => {
    if (state.on && state.via === 'app' && state.state !== s)
      set({ ...state, state: s });
  },
  /** From any page: the quick setup, or the controls if it is already live. */
  openSetup: () => set({ ...state, sheet: state.on ? 'controls' : 'setup' }),
  openControls: () => {
    if (state.on) set({ ...state, sheet: 'controls' });
  },
  closeSheet: () => {
    if (state.sheet !== 'none') set({ ...state, sheet: 'none' });
  },
};

export function useAppLive(): AppLive {
  return useSyncExternalStore(subscribe, () => state);
}

/** Only whether it is live: a caller re-renders when that changes, not with every state. */
export function useAppLiveOn(): boolean {
  return useSyncExternalStore(subscribe, () => state.on);
}

/** Whether the YouTube app is live with the phone's screen (the app sends nothing itself). */
export function useYoutubeAppLive(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.on && state.via === 'youtube',
  );
}

/**
 * True while what is on the screen may be going out: the app's own live, or Stream mode
 * (the switch on the home screen, for a live made with another app).
 */
export function useStreaming(): boolean {
  const { settings } = useApp();
  const live = useAppLiveOn();
  return settings.streamMode || live;
}

/** How fast a page scrolls up by itself, in points a second, for settings.liveScroll. */
export const SCROLL_SPEEDS: Record<Settings['liveScroll'], number> = {
  0: 0,
  1: 10,
  2: 18,
  3: 30,
};
/** At the bottom of a page it waits, goes back to the top, and waits again before going on. */
const END_WAIT_MS = 5000;
const TOP_WAIT_MS = 3000;
/** After the user scrolls by hand, it waits before going on from there. */
const TOUCH_WAIT_MS = 2000;

type Scrollable = {
  scrollToOffset?: (p: { offset: number; animated?: boolean }) => void;
  scrollTo?: (p: { y: number; animated?: boolean }) => void;
};

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

/**
 * While the app's screens are live, the list of the calling screen scrolls up slowly by itself,
 * like the credits at the end of a film; at the bottom it starts again from the top. A hand on
 * the screen takes over, and it goes on from there a moment after. Spread the result on a
 * FlatList or ScrollView (given its own ref, it uses that one).
 */
export function useLiveScroll<T extends Scrollable>(
  given?: RefObject<T | null>,
) {
  const own = useRef<T>(null);
  const ref = given ?? own;
  const { settings } = useApp();
  const live = useAppLive();
  const focused = useIsFocused();
  const speed = SCROLL_SPEEDS[settings.liveScroll] ?? 0;
  const on = live.on && focused && speed > 0;

  const y = useRef(0);
  const box = useRef(0);
  const content = useRef(0);
  const touching = useRef(false);
  const flinging = useRef(false);
  const waitUntil = useRef(0);
  const atEndSince = useRef(0);

  useEffect(() => {
    if (!on) return;
    const scrollTo = (offset: number) => {
      const list = ref.current;
      if (list?.scrollToOffset)
        list.scrollToOffset({ offset, animated: false });
      else list?.scrollTo?.({ y: offset, animated: false });
    };
    waitUntil.current = Date.now() + TOP_WAIT_MS;
    let frame = 0;
    let last = 0;
    const step = (t: number) => {
      frame = requestAnimationFrame(step);
      const dt = last ? Math.min(100, t - last) : 0;
      last = t;
      const now = Date.now();
      if (touching.current || flinging.current || now < waitUntil.current)
        return;
      const end = content.current - box.current;
      if (end <= 0) return;
      if (y.current >= end - 1) {
        if (!atEndSince.current) atEndSince.current = now;
        else if (now - atEndSince.current >= END_WAIT_MS) {
          atEndSince.current = 0;
          y.current = 0;
          scrollTo(0);
          waitUntil.current = now + TOP_WAIT_MS;
        }
        return;
      }
      atEndSince.current = 0;
      // Kept to a fraction of a point: the list itself moves by whole pixels.
      y.current = Math.min(end, y.current + (speed * dt) / 1000);
      scrollTo(y.current);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [on, speed, ref]);

  const handOff = (e: ScrollEvent) => {
    y.current = e.nativeEvent.contentOffset.y;
    waitUntil.current = Date.now() + TOUCH_WAIT_MS;
  };
  return {
    ref,
    scrollEventThrottle: 16,
    // Only a hand moves the place it goes on from: its own steps are finer than the list's.
    onScroll: (e: ScrollEvent) => {
      if (touching.current || flinging.current)
        y.current = e.nativeEvent.contentOffset.y;
    },
    onScrollBeginDrag: () => {
      touching.current = true;
    },
    onScrollEndDrag: (e: ScrollEvent) => {
      touching.current = false;
      handOff(e);
    },
    onMomentumScrollBegin: () => {
      flinging.current = true;
    },
    onMomentumScrollEnd: (e: ScrollEvent) => {
      flinging.current = false;
      handOff(e);
    },
    onLayout: (e: LayoutChangeEvent) => {
      box.current = e.nativeEvent.layout.height;
    },
    onContentSizeChange: (_w: number, h: number) => {
      content.current = h;
    },
  };
}
