import { useEffect, useSyncExternalStore } from 'react';
import { getSurah, surahKey } from './api';
import { keep, pinned } from './offline';
import type { QuranTr } from './types';

/**
 * The whole Quran, with the chosen translation, saved on the phone to read without internet:
 * every surah is fetched once and pinned (offline.ts). It goes on when its page is left, and one
 * broken off carries on from where it stopped.
 */
export type QuranSave = {
  /** The translation this is about. */
  tr: QuranTr | null;
  state: 'unknown' | 'none' | 'saving' | 'saved' | 'failed' | 'full';
  /** How many of the 114 surahs are saved. */
  done: number;
};

const SURAH_COUNT = 114;
/** Two at a time, each a while apart: alquran.cloud takes no more than 12 a second. */
const WORKERS = 2;
const APART_MS = 250;
const ALL = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);

let state: QuranSave = { tr: null, state: 'unknown', done: 0 };
const listeners = new Set<() => void>();
const set = (next: QuranSave) => {
  state = next;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

async function missing(tr: QuranTr): Promise<number[]> {
  const have = new Set(await pinned(ALL.map(n => surahKey(n, tr))));
  return ALL.filter(n => !have.has(surahKey(n, tr)));
}

/** Looks up how much of the Quran is saved with this translation. */
export async function checkQuranSave(tr: QuranTr) {
  if (
    state.state === 'saving' ||
    (state.tr === tr && state.state !== 'unknown')
  )
    return;
  const left = (await missing(tr)).length;
  if ((state.state as QuranSave['state']) === 'saving') return;
  set({ tr, state: left ? 'none' : 'saved', done: SURAH_COUNT - left });
}

export async function saveQuran(tr: QuranTr) {
  if (state.state === 'saving') return;
  set({ tr, state: 'saving', done: 0 });
  const left = await missing(tr);
  let done = SURAH_COUNT - left.length;
  set({ tr, state: 'saving', done });
  let end: 'saved' | 'failed' | 'full' = 'saved';
  const work = async () => {
    for (
      let n = left.shift();
      n !== undefined && end === 'saved';
      n = left.shift()
    ) {
      try {
        const [text] = await Promise.all([
          getSurah(n, tr),
          new Promise<void>(next => setTimeout(next, APART_MS)),
        ]);
        if (end !== 'saved') return;
        if (!(await keep(surahKey(n, tr), text, true))) {
          end = 'full';
          return;
        }
        set({ tr, state: 'saving', done: ++done });
      } catch {
        if (end === 'saved') end = 'failed';
      }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, work));
  set({ tr, state: end, done });
}

export function useQuranSave(tr: QuranTr): QuranSave {
  const now = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    checkQuranSave(tr).catch(() => {});
  }, [tr, now.state]);
  // One translation is saved at a time: another one's state says nothing about this one.
  return now.tr === tr ? now : { tr, state: 'unknown', done: 0 };
}
