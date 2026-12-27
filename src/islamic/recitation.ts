import { useSyncExternalStore } from 'react';
import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
} from 'react-native';
import type { TrInfo } from './api';
import { Nasheed, nasheedCredit } from './nasheeds';
import { SURAHS } from './quranText';
import type { Lang } from './types';

/**
 * The live recitation: verse after verse, until it is stopped. At the end of a surah it starts
 * the same surah again or goes on to the next one, and after An-Nas to Al-Fatiha. Sound comes
 * from the RecitationPlayer native module (android/app/.../RecitationPlayerModule.kt); this file
 * keeps its queue one surah ahead and tells the screen which verse is playing.
 *
 * The screen-only mode has no recitation: the screen moves the verses on by itself (the
 * screen times them, as it knows how long each text is), optionally over a background sound
 * the user chose, played on repeat.
 */

/**
 * Sheikh Ali Al-Huthify, Hafs 'an 'Asim, recorded by the King Fahd Glorious Qur'an Printing
 * Complex, which offers its recordings "for their free general use in computer apps,
 * broadcasting channels, internet websites". EveryAyah.com serves the same recording verse by
 * verse (checked against the Complex's own files).
 */
export const RECITER = {
  name: {
    en: 'Sheikh Ali Al-Huthify',
    hi: 'शेख़ अली अल-हुज़ैफ़ी',
    ur: 'شیخ علی الحذیفی',
    ar: 'الشيخ علي الحذيفي',
  } as Record<Lang, string>,
  base: 'https://everyayah.com/data/Hudhaify_128kbps/',
};

/** The Complex's page with the usage licence, as archived (the Complex's new site has no audio yet). */
export const RECITATION_LICENCE_URL =
  'https://web.archive.org/web/20250730204114/https://qurancomplex.gov.sa/en/sounds/';

/**
 * Credits for the description of a stream or video: every source seen or heard on the live
 * screen, with its licence. QuranEnc asks for the translation's publisher, source and version.
 */
export function streamCredits(o: {
  recitation: boolean;
  pages: boolean;
  translation: TrInfo | null;
  /** A nasheed of the app's behind the verses (screen-only mode). */
  nasheed?: Nasheed | null;
}): string {
  // The sound's credit comes first: some of its artists ask for their link at the top.
  const lines = o.nasheed ? [nasheedCredit(o.nasheed)] : [];
  if (o.recitation) {
    lines.push(
      "Quran recitation: Sheikh Ali Al-Huthify, recorded by the King Fahd Glorious Qur'an Printing Complex, " +
        `which offers its recordings free for use in apps and broadcasting. Licence: ${RECITATION_LICENCE_URL}`,
    );
  }
  if (o.translation) {
    const { title, version, source, url } = o.translation;
    lines.push(
      `Translation: ${title}${
        version ? `, version ${version}` : ''
      }, from ${source}: ${url}`,
    );
  }
  lines.push(
    o.pages
      ? 'Quran pages: DigitalKhatt (text: MIT licence; fonts: SIL Open Font License): https://github.com/DigitalKhatt/digitalkhatt-js'
      : 'Quran text: Tanzil Project (Creative Commons Attribution 3.0): https://tanzil.net',
  );
  return lines.join('\n\n');
}

/**
 * Credits for a live of the app's own screens: every source the app shows, as any of its pages
 * may be on screen, and the sound behind it (first).
 */
export function appScreenCredits(nasheed: Nasheed | null): string {
  // The sound's credit comes first: some of its artists ask for their link at the top.
  const lines = nasheed ? [nasheedCredit(nasheed)] : [];
  lines.push(
    'Quran text: Tanzil Project (Creative Commons Attribution 3.0): https://tanzil.net',
    'Quran pages: DigitalKhatt (text: MIT licence; fonts: SIL Open Font License): https://github.com/DigitalKhatt/digitalkhatt-js',
    'Kanz-ul-Iman, the Urdu translation by Imam Ahmad Raza Khan (1856–1921), public domain; text from the Tanzil Project',
    'Hadith: Hadith API by fawazahmed0 (public domain, Unlicense): https://github.com/fawazahmed0/hadith-api',
    'Hadiths by subject, with their grades and explanations: HadeethEnc.com, shown unchanged: https://hadeethenc.com',
    'AI voice of the stories read out: Pocket TTS Hindi by Saryps Labs (CC BY 4.0): https://huggingface.co/saryps-labs/pocket-tts-hindi',
    'Translations of the Quran on screen (English, Hindi, Urdu by Junagarhi): QuranEnc.com, shown unchanged with their publisher and version: https://quranenc.com',
  );
  return lines.join('\n\n');
}

/** A verse of the recitation; ayah 0 is the bismillah read before a surah. */
export type Verse = { surah: number; ayah: number };
export type QueueItem = { id: string; url: string };

const pad3 = (n: number) => String(n).padStart(3, '0');
export const verseUrl = (surah: number, ayah: number) =>
  `${RECITER.base}${pad3(surah)}${pad3(ayah)}.mp3`;

/**
 * A queue item's id: its verse and its pass, the number of its surah's run through the queue
 * (`2:255/0`). A repeated surah has the same verses every time; the pass tells the runs apart.
 */
export const itemId = (v: Verse, pass: number) =>
  `${v.surah}:${v.ayah}/${pass}`;

export function parseItemId(id: string): { verse: Verse; pass: number } | null {
  const m = /^(\d{1,3}):(\d{1,3})\/(\d+)$/.exec(id);
  return m
    ? { verse: { surah: Number(m[1]), ayah: Number(m[2]) }, pass: Number(m[3]) }
    : null;
}

/** After An-Nas (114) comes Al-Fatiha again. */
export const nextSurah = (surah: number) => (surah % 114) + 1;

/** The surah that follows this one: itself again when the surah repeats. */
export const surahAfter = (surah: number, repeat: boolean) =>
  repeat ? surah : nextSurah(surah);

/**
 * The files of a surah, from a verse on. Starting at the top, the bismillah comes first (the
 * recording of Al-Fatiha's first verse), except in Al-Fatiha, where it is verse 1 itself, and in
 * At-Tawbah, which has none.
 */
export function surahQueue(surah: number, from = 1, pass = 0): QueueItem[] {
  const count = SURAHS[surah - 1].ayahs;
  const items: QueueItem[] = [];
  if (from <= 1 && surah !== 1 && surah !== 9) {
    items.push({ id: itemId({ surah, ayah: 0 }, pass), url: verseUrl(1, 1) });
  }
  for (let a = Math.max(1, from); a <= count; a++) {
    items.push({
      id: itemId({ surah, ayah: a }, pass),
      url: verseUrl(surah, a),
    });
  }
  return items;
}

export type PlayerState = 'idle' | 'buffering' | 'playing' | 'paused' | 'ended';

export type Recitation = {
  /** recite: the verses follow the recitation; screen: they follow a timer, without recitation. */
  mode: 'recite' | 'screen';
  state: PlayerState;
  verse: Verse | null;
  /** Of the current verse, in ms; duration is 0 until known. In screen mode, the timer's. */
  position: number;
  duration: number;
  /** A file could not be loaded; the player keeps trying. */
  offline: boolean;
  /** At the end of the surah it starts again (else it goes on to the next surah). */
  repeat: boolean;
};

/** An audio file the user chose for the screen-only mode. */
export type PickedAudio = { uri: string; name: string };

type NativePlayer = {
  play(items: QueueItem[]): void;
  playLoop(uri: string): void;
  /** Missing from builds made before it was added. */
  setLoopVolume?(volume: number): void;
  pickAudio(): Promise<PickedAudio | null>;
  append(items: QueueItem[]): void;
  pause(): void;
  resume(): void;
  next(): void;
  stop(): void;
};

const Native: NativePlayer | undefined = NativeModules.RecitationPlayer;

if (!Native && __DEV__) {
  console.warn(
    'RecitationPlayer native module is missing: rebuild the Android app (npm run android).',
  );
}

const IDLE: Recitation = {
  mode: 'recite',
  state: 'idle',
  verse: null,
  position: 0,
  duration: 0,
  offline: false,
  repeat: false,
};
let snapshot = IDLE;
const listeners = new Set<() => void>();

function set(patch: Partial<Recitation>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach(l => l());
}

/** A surah's run through the queue: which surah, and its pass number. */
export type Queued = { surah: number; pass: number };

const NOTHING_QUEUED: Queued = { surah: 0, pass: -1 };

/** The last surah run in the native queue: when it starts, the next one is added. */
let queuedTo = NOTHING_QUEUED;

/** At the end of the surah, start it again (true) or go on to the next one. */
let repeatSurah = false;

/**
 * The verse after this one in screen mode. A surah opens with its bismillah slide, except
 * Al-Fatiha (where it is verse 1) and At-Tawbah (which has none).
 */
export function followingVerse(v: Verse, repeat: boolean): Verse {
  if (v.ayah < SURAHS[v.surah - 1].ayahs)
    return { surah: v.surah, ayah: v.ayah + 1 };
  const surah = surahAfter(v.surah, repeat);
  return { surah, ayah: surah === 1 || surah === 9 ? 1 : 0 };
}

/**
 * What to do when a verse of the given pass starts: keep the queue one surah ahead. When the
 * last run in the queue starts, the next run is added, the same surah or the next one. A verse
 * reported twice adds nothing twice. Exported for tests.
 */
export function onVerseStarted(
  pass: number,
  last: Queued,
  repeat: boolean,
): { append: QueueItem[] | null; last: Queued } {
  if (pass !== last.pass) return { append: null, last };
  const next = { surah: surahAfter(last.surah, repeat), pass: last.pass + 1 };
  return { append: surahQueue(next.surah, 1, next.pass), last: next };
}

// Listen once for the whole app. A Fast Refresh re-runs this file, so earlier listeners are removed first.
const g = globalThis as { __recitationSubs?: EmitterSubscription[] };
g.__recitationSubs?.forEach(s => s.remove());
g.__recitationSubs = [];
if (Native) {
  const emitter = new NativeEventEmitter(NativeModules.RecitationPlayer);
  g.__recitationSubs.push(
    emitter.addListener('RecitationItem', (e: { id: string }) => {
      const item = parseItemId(e.id);
      if (!item || snapshot.mode !== 'recite') return;
      const step = onVerseStarted(item.pass, queuedTo, repeatSurah);
      queuedTo = step.last;
      if (step.append) Native.append(step.append);
      set({ verse: item.verse, position: 0, duration: 0, offline: false });
    }),
    // In screen mode the timer, not the background sound, says where things are.
    emitter.addListener('RecitationState', (e: { state: PlayerState }) => {
      if (snapshot.mode !== 'recite' || snapshot.state === 'idle') return;
      set(
        e.state === 'playing'
          ? { state: e.state, offline: false }
          : { state: e.state },
      );
    }),
    emitter.addListener(
      'RecitationProgress',
      (e: { position: number; duration: number }) => {
        if (snapshot.mode === 'recite')
          set({ position: e.position, duration: e.duration });
      },
    ),
    emitter.addListener('RecitationError', () => {
      // A preview plays only while nothing else does, so the error is its own: end it, or its
      // button would show it playing.
      if (previewing && snapshot.state === 'idle' && !background)
        recitation.stopPreview();
      else if (snapshot.mode === 'recite' && snapshot.state !== 'idle')
        set({ offline: true });
    }),
  );
}

export const recitation = {
  available: Boolean(Native),
  /**
   * Starts at a verse (verse 1 also plays the bismillah) and goes on until stop(); at the end of
   * the surah it starts again or goes on, as `repeat` says.
   */
  start(from: Verse, opts: { repeat: boolean }) {
    if (!Native) return;
    loseReading();
    repeatSurah = opts.repeat;
    const after = surahAfter(from.surah, repeatSurah);
    const queue = [
      ...surahQueue(from.surah, from.ayah, 0),
      ...surahQueue(after, 1, 1),
    ];
    queuedTo = { surah: after, pass: 1 };
    const first = parseItemId(queue[0].id)!.verse;
    set({ ...IDLE, state: 'buffering', verse: first, repeat: repeatSurah });
    Native.play(queue);
  },
  /**
   * Screen-only mode: the verses change by themselves (see advance()), from a verse on; at the
   * end of the surah it starts again or goes on, as `repeat` says. `sound` plays on repeat behind.
   */
  startScreen(from: Verse, opts: { repeat: boolean; sound: string | null }) {
    loseReading();
    Native?.stop();
    repeatSurah = opts.repeat;
    const first =
      from.ayah <= 1 && from.surah !== 1 && from.surah !== 9 ? 0 : from.ayah;
    set({
      ...IDLE,
      mode: 'screen',
      state: 'playing',
      verse: { surah: from.surah, ayah: first },
      repeat: repeatSurah,
    });
    if (opts.sound) Native?.playLoop(opts.sound);
  },
  /** Screen mode: the timer of the current verse. */
  tick(position: number, duration: number) {
    if (snapshot.mode === 'screen') set({ position, duration });
  },
  /** Screen mode: on to the next verse. */
  advance() {
    const v = snapshot.verse;
    if (snapshot.mode !== 'screen' || !v) return;
    set({ verse: followingVerse(v, repeatSurah), position: 0, duration: 0 });
  },
  pause() {
    Native?.pause();
    if (snapshot.mode === 'screen') set({ state: 'paused' });
  },
  resume() {
    Native?.resume();
    if (snapshot.mode === 'screen') set({ state: 'playing' });
  },
  next() {
    if (snapshot.mode === 'screen') recitation.advance();
    else Native?.next();
  },
  /** How loud the sound behind a live plays (0..1), in the stream as on the phone. */
  setLoopVolume(volume: number) {
    Native?.setLoopVolume?.(volume);
  },
  /** Lets the user choose an audio file on the phone, for the screen-only mode. */
  pickAudio: (): Promise<PickedAudio | null> =>
    Native?.pickAudio() ?? Promise.resolve(null),
  /**
   * Plays a sound to listen to before choosing it (a nasheed), on repeat, while nothing else
   * plays; stopPreview() or another sound ends it.
   */
  preview(uri: string) {
    if (!Native || snapshot.state !== 'idle') return;
    loseReading();
    previewing = uri;
    Native.playLoop(uri);
    previewListeners.forEach(l => l());
  },
  /** Ends the preview, if one plays (and nothing else). */
  stopPreview() {
    if (!previewing) return;
    previewing = null;
    previewListeners.forEach(l => l());
    if (snapshot.state === 'idle' && !background) Native?.stop();
  },
  /**
   * The sound behind a live of the app's screens, on repeat until stopBackground() (null:
   * silence). The live stream takes it from the player, as it takes the recitation.
   */
  playBackground(uri: string | null) {
    recitation.stopPreview();
    background = uri;
    // A text being read out goes on; the sound comes after it (readEnd).
    if (!Native || reading) return;
    if (uri) Native.playLoop(uri);
    else Native.stop();
  },
  stopBackground() {
    if (background === null) return;
    background = null;
    if (snapshot.state === 'idle' && !reading) Native?.stop();
  },
  /**
   * A text read out by the voice (voice.ts): its files, one line each. False when a recitation
   * has the player. `lost` is called if another sound takes the player from it.
   */
  read(items: QueueItem[], lost: () => void): boolean {
    if (!Native || snapshot.state !== 'idle') return false;
    recitation.stopPreview();
    // Another reading (the voice, or a surah being learnt) hears that its place is taken.
    loseReading();
    reading = lost;
    Native.play(items);
    return true;
  },
  readMore(items: QueueItem[]) {
    if (reading) Native?.append(items);
  },
  readPause() {
    if (reading) Native?.pause();
  },
  readResume() {
    if (reading) Native?.resume();
  },
  /** The reading is over: the sound behind a live, if there is one, plays again. */
  readEnd() {
    if (!reading) return;
    reading = null;
    if (background) Native?.playLoop(background);
    else Native?.stop();
  },
  stop() {
    loseReading();
    Native?.stop();
    queuedTo = NOTHING_QUEUED;
    set(IDLE);
  },
  current: () => snapshot,
};

/** The sound being previewed, and the one behind a live of the app's screens. */
let previewing: string | null = null;
let background: string | null = null;
/** While a text is read out: what to call when another sound takes the player. */
let reading: (() => void) | null = null;
function loseReading() {
  const lost = reading;
  reading = null;
  lost?.();
}
const previewListeners = new Set<() => void>();
const subscribePreview = (l: () => void) => {
  previewListeners.add(l);
  return () => {
    previewListeners.delete(l);
  };
};

/** The address of the sound being previewed, or null. */
export function usePreviewing(): string | null {
  return useSyncExternalStore(subscribePreview, () => previewing);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The recitation's state, for screens. */
export function useRecitation(): Recitation {
  return useSyncExternalStore(subscribe, () => snapshot);
}
