import { useSyncExternalStore } from 'react';
import type { StringKey } from './i18n';
import type { Settings, TasbihState } from './types';

/** The speeds offered for counting by itself, on the Tasbih page and in the live's controls. */
export const TASBIH_PACES: { id: Settings['tasbihPace']; label: StringKey }[] = [
  { id: 0, label: 'scrollSlow' },
  { id: 1, label: 'scrollMedium' },
  { id: 2, label: 'scrollFast' },
];

/** One count: past the target a new round starts at 1. */
export function nextCount(p: TasbihState): TasbihState {
  const newRound = p.target > 0 && p.count >= p.target;
  return {
    ...p,
    count: newRound ? 1 : p.count + 1,
    round: newRound ? p.round + 1 : p.round,
    total: p.total + 1,
  };
}

/** Time between two counts when the tasbih counts by itself, for settings.tasbihPace. */
export const PACE_MS: Record<Settings['tasbihPace'], number> = { 0: 1600, 1: 1100, 2: 700 };

/** The rest after a finished round, as a hand would take before the next. */
export const ROUND_REST_MS = 2400;

/**
 * How long until the next count, `r` being a random number in [0, 1): each gap is up to 15%
 * shorter or longer, so the counting has the uneven rhythm of a hand rather than a clock.
 */
export function autoDelay(pace: Settings['tasbihPace'], r: number, roundDone: boolean): number {
  const base = PACE_MS[pace] ?? PACE_MS[1];
  return Math.round(base * (0.85 + 0.3 * r)) + (roundDone ? ROUND_REST_MS : 0);
}

// Whether the Tasbih page is the one in front, for the live's control sheet.
let open = false;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function setTasbihOpen(on: boolean) {
  if (open === on) return;
  open = on;
  listeners.forEach(l => l());
}

export function useTasbihOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open);
}
