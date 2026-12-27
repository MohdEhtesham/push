import { useSyncExternalStore } from 'react';
import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
} from 'react-native';
import { nasheedCredit } from './nasheeds';
import type { Nasheed } from './nasheeds';
import { speechLines } from './speech';
import type { Line } from './speech';
import { errorCode, voice } from './voice';

/**
 * A video of a story, made on the phone (android/app/.../StoryVideoModule.kt): the Hindi voice
 * reads it, its pictures move slowly in an arched window, its words are under them, and a
 * nasheed plays softly behind. Free, without a limit and without internet; the file is kept in
 * the phone's Movies folder.
 */

type NativeStoryVideo = {
  make(options: object): Promise<{ uri: string; name: string; seconds: number }>;
  cancel(): void;
  pickPhotos(): Promise<string[] | null>;
  watch(uri: string): void;
  share(uri: string): void;
};
const Native: NativeStoryVideo | undefined = NativeModules.StoryVideo;

/** The voice's name for the lines of a video (Reading.of). */
export const VIDEO_OF = 'storyVideo';

/** What a video is made of. All its texts are in Hindi, the language it is spoken in. */
export type Plan = {
  title: string;
  /** Above the title: the book's name. */
  kicker: string;
  paras: string[];
  lesson: string;
  /** The name put above the lesson. */
  lessonLabel: string;
  /** Shown at the end: its heading, the sources, and the credits in small letters. */
  sources: { label: string; text: string; small: string };
  /** Images as base64 PNGs, or content:// addresses of photos. */
  pictures: string[];
  /** The sound behind: its address, or null; and how loud, 0..1. */
  sound: string | null;
  volume: number;
  portrait: boolean;
  voice: string;
  /** The file's name, without its ending. */
  name: string;
};

export type VideoLine = {
  kind: 'title' | 'line' | 'lesson';
  label: string;
  text: string;
};

/** The lines the voice reads for a video, and what is on the screen with each. */
export function videoLines(
  p: Pick<Plan, 'title' | 'kicker' | 'paras' | 'lesson' | 'lessonLabel'>,
): { spoken: Line[]; shown: VideoLine[] } {
  const paras = [p.title, ...p.paras, p.lesson];
  const spoken = speechLines(paras);
  return {
    spoken,
    shown: spoken.map(l =>
      l.para === 0
        ? { kind: 'title', label: p.kicker, text: p.title }
        : l.para === paras.length - 1
        ? { kind: 'lesson', label: p.lessonLabel, text: l.shown }
        : { kind: 'line', label: '', text: l.shown },
    ),
  };
}

/**
 * About how long a video of these lines is, in seconds: the voice says some 2.6 words a second
 * (measured on a story), and there is a moment before the first line and after the last.
 */
export const videoSeconds = (lines: Line[]) =>
  lines.length
    ? Math.round(
        7 +
          lines.reduce(
            (n, l) => n + l.text.split(' ').length / 2.6 + l.pause / 1000,
            0,
          ),
      )
    : 0;

/** YouTube takes an upright video of up to three minutes as a Short. */
export const SHORTS_SECONDS = 180;

const VOICE_CREDIT =
  'AI voice: Pocket TTS Hindi by Saryps Labs, CC BY 4.0, https://huggingface.co/saryps-labs/pocket-tts-hindi';

/** The credits in small letters at the video's end. */
export const endCredits = (sound: Nasheed | null) =>
  [
    'AI आवाज़: Pocket TTS Hindi, Saryps Labs (CC BY 4.0)',
    sound
      ? `${sound.kind === 'nature' ? 'Sound' : 'Nasheed'}: "${sound.title}" by ${
          sound.artist
        }, ${sound.licence} (edited), ${sound.source.replace(
          /^https?:\/\/(www\.)?/,
          '',
        )}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

/** The text to paste under the video where it is published. */
export function videoDescription(o: {
  title: string;
  kicker: string;
  sources: string;
  sourcesLabel: string;
  sound: Nasheed | null;
}): string {
  return [
    [o.title, o.kicker].filter(Boolean).join(' | '),
    // Before the rest: some of the nasheeds' artists ask for their link at the top.
    o.sound ? nasheedCredit(o.sound) : '',
    o.sources ? `${o.sourcesLabel}: ${o.sources}` : '',
    VOICE_CREDIT,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export type Making = {
  /** voice: the lines are being spoken (useReading says how many); video: `done`, 0..1. */
  step: 'idle' | 'voice' | 'video';
  done: number;
  /** An error's code, or null. */
  error: string | null;
  /** The video last made. */
  made: { uri: string; name: string; seconds: number } | null;
};

const IDLE: Making = { step: 'idle', done: 0, error: null, made: null };
let state = IDLE;
/** The video being made; another number stops what the one before was about to do. */
let run = 0;
const listeners = new Set<() => void>();
const set = (s: Making) => {
  state = s;
  listeners.forEach(l => l());
};

// Listen once for the whole app; a Fast Refresh re-runs this file.
const g = globalThis as { __storyVideoSub?: EmitterSubscription };
g.__storyVideoSub?.remove();
if (Native) {
  g.__storyVideoSub = new NativeEventEmitter(
    NativeModules.StoryVideo,
  ).addListener('StoryVideoProgress', (e: { done: number }) => {
    if (state.step === 'video') set({ ...state, done: e.done });
  });
}

export const storyVideo = {
  available: Boolean(Native) && voice.available,
  async make(p: Plan) {
    if (!Native || state.step !== 'idle') return;
    const mine = ++run;
    set({ ...IDLE, step: 'voice' });
    try {
      const { spoken, shown } = videoLines(p);
      const job = await voice.make(VIDEO_OF, spoken, p.voice);
      if (mine !== run) return;
      set({ ...IDLE, step: 'video' });
      const made = await Native.make({
        job,
        lines: shown,
        title: p.title,
        sources: p.sources,
        pictures: p.pictures,
        sound: p.sound ?? '',
        volume: p.volume,
        portrait: p.portrait,
        name: p.name,
      });
      if (mine === run) set({ ...IDLE, made });
    } catch (e) {
      if (mine !== run) return;
      const code = errorCode(e);
      set({ ...IDLE, error: code === 'stopped' ? null : code });
    }
  },
  /** Stops the video being made, and forgets the last one and its error. */
  clear() {
    run += 1;
    const { step } = state;
    if (state !== IDLE) set(IDLE);
    if (step === 'voice') voice.stop();
    if (step === 'video') Native?.cancel();
  },
  pickPhotos: async () => (Native ? Native.pickPhotos() : null),
  watch: (uri: string) => Native?.watch(uri),
  share: (uri: string) => Native?.share(uri),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useStoryVideo = () =>
  useSyncExternalStore(subscribe, () => state);
