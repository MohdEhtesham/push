import { useSyncExternalStore } from 'react';
import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
} from 'react-native';
import { QueueItem, recitation, verseUrl } from './recitation';
import { voice } from './voice';

/**
 * Learning a surah by heart: its verses played over and over, each as many times as chosen. It
 * uses the recitation player the way the reading voice does (voice.ts), so the live recitation
 * keeps its own queue, and the sound behind a live waits and comes back after.
 */
export type Hifz = {
  state: 'idle' | 'loading' | 'playing' | 'paused';
  surah: number;
  /** The verse being heard, and which time it is (from 1). */
  ayah: number;
  time: number;
  /** Why nothing plays: the live recitation has the player, or a file could not be loaded. */
  trouble: 'busy' | 'offline' | null;
};

const IDLE: Hifz = { state: 'idle', surah: 0, ayah: 0, time: 0, trouble: null };
let now = IDLE;
let job = 0;
const listeners = new Set<() => void>();
const set = (h: Hifz) => {
  now = h;
  listeners.forEach(l => l());
};

/** The files to play: each verse `times` times before the next. */
export function hifzQueue(
  jobNo: number,
  surah: number,
  ayahs: number[],
  times: number,
): QueueItem[] {
  const items: QueueItem[] = [];
  for (const a of ayahs)
    for (let i = 1; i <= times; i++)
      items.push({
        id: `hifz/${jobNo}/${surah}/${a}/${i}`,
        url: verseUrl(surah, a),
      });
  return items;
}

/**
 * The two azans of the app, for the children's lesson: played as "verses" of surah 0. Their
 * files are in the APK, so they need no internet.
 */
const AZANS = { azan: 1, fajr: 2 } as const;
export const azanNo = (sound: keyof typeof AZANS) => AZANS[sound];

/** The verse of an item, and which time it is; null for an item of another job or another sound. */
export function hifzItem(id: string, jobNo: number) {
  const m = /^hifz\/(\d+)\/(\d+)\/(\d+)\/(\d+)$/.exec(id);
  return m && Number(m[1]) === jobNo
    ? { surah: Number(m[2]), ayah: Number(m[3]), time: Number(m[4]) }
    : null;
}

// Listen once for the whole app; a Fast Refresh re-runs this file.
const g = globalThis as { __hifzSubs?: EmitterSubscription[] };
g.__hifzSubs?.forEach(s => s.remove());
g.__hifzSubs = [];
if (NativeModules.RecitationPlayer) {
  const emitter = new NativeEventEmitter(NativeModules.RecitationPlayer);
  g.__hifzSubs.push(
    emitter.addListener('RecitationItem', (e: { id: string }) => {
      const item = now.state === 'idle' ? null : hifzItem(e.id, job);
      if (item) set({ ...now, ...item });
    }),
    emitter.addListener('RecitationState', (e: { state: string }) => {
      if (now.state === 'idle') return;
      if (e.state === 'playing')
        set({ ...now, state: 'playing', trouble: null });
      else if (e.state === 'paused') set({ ...now, state: 'paused' });
      else if (e.state === 'buffering') set({ ...now, state: 'loading' });
      else if (e.state === 'ended') hifz.stop();
    }),
    emitter.addListener('RecitationError', () => {
      if (now.state !== 'idle') set({ ...now, trouble: 'offline' });
    }),
  );
}

/** Starts a new job; its files carry the job's number, so `queue` is asked for them after. */
function begin(surah: number, ayah: number, queue: () => QueueItem[]) {
  voice.stop();
  hifz.stop();
  job += 1;
  const ok = recitation.read(queue(), () => set(IDLE));
  set(
    ok
      ? { state: 'loading', surah, ayah, time: 1, trouble: null }
      : { ...IDLE, trouble: 'busy' },
  );
}

export const hifz = {
  available: Boolean(NativeModules.RecitationPlayer),
  play(surah: number, ayahs: number[], times: number) {
    begin(surah, ayahs[0], () => hifzQueue(job, surah, ayahs, times));
  },
  playAzan(sound: keyof typeof AZANS) {
    const ayah = AZANS[sound];
    begin(0, ayah, () => [
      { id: `hifz/${job}/0/${ayah}/1`, url: `asset:///azan/${sound}.m4a` },
    ]);
  },
  pause: () => recitation.readPause(),
  resume: () => recitation.readResume(),
  stop() {
    if (now.state !== 'idle') recitation.readEnd();
    if (now !== IDLE) set(IDLE);
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useHifz = () => useSyncExternalStore(subscribe, () => now);
