import { useSyncExternalStore } from 'react';
import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
} from 'react-native';
import { recitation } from './recitation';
import type { Line } from './speech';

/**
 * The Hindi voice, made on the phone (android/app/.../VoiceModule.kt): free, without a limit, and
 * without internet once its model is there. It speaks the lines of a text one by one; each is
 * played as soon as the next is on its way, through the recitation player, so a live of the app
 * carries it too. While it reads, the sound behind a live waits, and comes back after.
 */

type NativeVoice = {
  status(): Promise<{ ready: boolean; downloading: boolean; total: number }>;
  download(): Promise<boolean>;
  cancelDownload(): void;
  deleteModel(): Promise<boolean>;
  sampleUri(id: string): Promise<string>;
  deleteVoice(id: string): Promise<boolean>;
  startRecording(): Promise<void>;
  stopRecording(id: string): Promise<void>;
  cancelRecording(): void;
  importVoice(uri: string, id: string): Promise<void>;
  speak(job: number, voice: string, lines: Line[]): void;
  cancel(): void;
  save(job: number, count: number, name: string): Promise<string>;
  share(uri: string): void;
};
const Native: NativeVoice | undefined = NativeModules.VoiceStudio;

export type Voice = { id: string; name: string };
/** The voices that come with the app, as the model's makers publish them (made by the model). */
export const BUILT_IN_VOICES = ['male1', 'male2', 'female1'] as const;
export const VOICE_DEFAULT = 'male1';
export const VOICE_MAX_SECONDS = 20;

export type Reading = {
  state: 'idle' | 'preparing' | 'playing' | 'paused';
  /** What is read: the screen's own name for it. */
  of: string;
  /** The paragraph being read, -1 before the first. */
  para: number;
  /** Lines made so far, of how many. */
  made: number;
  total: number;
  /** A finished job, whose files can be saved: its number, or 0. */
  finished: number;
  /** The error's code from the native side, or null. */
  error: string | null;
};
export type Model = {
  /** null: not known yet. */
  ready: boolean | null;
  downloading: boolean;
  got: number;
  total: number;
};

const IDLE: Reading = {
  state: 'idle',
  of: '',
  para: -1,
  made: 0,
  total: 0,
  finished: 0,
  error: null,
};
let reading = IDLE;
let model: Model = { ready: null, downloading: false, got: 0, total: 240e6 };
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(l => l());
const setReading = (p: Partial<Reading>) => {
  reading = { ...reading, ...p };
  tell();
};
const setModel = (p: Partial<Model>) => {
  model = { ...model, ...p };
  tell();
};

let job = 0;
let lines: Line[] = [];
/** Lines made but not given to the player yet; it starts when two are there, or all. */
let waiting: { id: string; url: string }[] = [];
let started = false;

const itemId = (index: number) => `read/${job}/${index}`;
/** The line of an item of this job, or -1. */
const lineOf = (id: string) => {
  const m = /^read\/(\d+)\/(\d+)$/.exec(id);
  return m && Number(m[1]) === job ? Number(m[2]) : -1;
};
let current = -1;
/** Lines made for a video (voice.make): not played, only waited for. */
let making: { done(job: number): void; fail(code: string): void } | null = null;

function feed(all: boolean) {
  if (!waiting.length || (!started && !all && waiting.length < 2)) return;
  const items = waiting;
  waiting = [];
  if (started) recitation.readMore(items);
  else {
    started = true;
    if (!recitation.read(items, () => voice.stop())) voice.stop();
  }
}

// Listen once for the whole app; a Fast Refresh re-runs this file.
const g = globalThis as { __voiceSubs?: EmitterSubscription[] };
g.__voiceSubs?.forEach(s => s.remove());
g.__voiceSubs = [];
if (Native) {
  const emitter = new NativeEventEmitter(NativeModules.VoiceStudio);
  g.__voiceSubs.push(
    emitter.addListener('VoiceDownload', (e: { got: number }) =>
      setModel({ got: e.got }),
    ),
    emitter.addListener(
      'VoiceLine',
      (e: { job: number; index: number; uri: string }) => {
        if (e.job !== job || reading.state === 'idle') return;
        if (making) {
          setReading({ made: e.index + 1 });
          if (e.index + 1 < lines.length) return;
          const m = making;
          making = null;
          reading = IDLE;
          tell();
          m.done(job);
          return;
        }
        waiting.push({ id: itemId(e.index), url: e.uri });
        setReading({ made: e.index + 1 });
        feed(e.index + 1 === lines.length);
      },
    ),
    emitter.addListener('VoiceError', (e: { job: number; code: string }) => {
      if (e.job !== job) return;
      const m = making;
      making = null;
      voice.stop();
      if (m) m.fail(e.code);
      else setReading({ error: e.code });
    }),
    emitter.addListener('RecitationItem', (e: { id: string }) => {
      const i = lineOf(e.id);
      if (i < 0 || reading.state === 'idle') return;
      current = i;
      setReading({ para: lines[i].para });
    }),
    emitter.addListener('RecitationState', (e: { state: string }) => {
      if (!started || reading.state === 'idle') return;
      if (e.state === 'playing') setReading({ state: 'playing' });
      else if (e.state === 'paused') setReading({ state: 'paused' });
      // Dry before the end: the next line is still being made, and starts by itself.
      else if (e.state === 'ended') {
        if (current < lines.length - 1) setReading({ state: 'preparing' });
        else {
          recitation.readEnd();
          reading = {
            ...IDLE,
            of: reading.of,
            total: lines.length,
            finished: job,
          };
          tell();
        }
      }
    }),
  );
}

export const voice = {
  available: Boolean(Native),
  /** Asks the phone whether the model is there. */
  async check() {
    if (!Native) return;
    const s = await Native.status();
    setModel({ ready: s.ready, downloading: s.downloading, total: s.total });
  },
  /** Fetches the model; throws an error with a code (network, space…). */
  async download() {
    if (!Native || model.downloading) return;
    setModel({ downloading: true });
    try {
      const all = await Native.download();
      setModel({ ready: all });
    } finally {
      setModel({ downloading: false });
    }
  },
  cancelDownload: () => Native?.cancelDownload(),
  async deleteModel() {
    voice.stop();
    await Native?.deleteModel();
    setModel({ ready: false, got: 0 });
  },
  /** Reads lines out in a voice, from the first; what was being read before stops. */
  read(of: string, what: Line[], voiceId: string) {
    voice.stop();
    if (!Native || !what.length) return;
    job += 1;
    lines = what;
    reading = { ...IDLE, state: 'preparing', of, total: what.length };
    tell();
    Native.speak(job, voiceId, what);
  },
  /**
   * Makes lines in a voice without playing them, for a video: resolves the job whose files they
   * are. Rejects with a code ("stopped" when something else is read, or stop() is called).
   */
  make(of: string, what: Line[], voiceId: string): Promise<number> {
    voice.stop();
    return new Promise((done, reject) => {
      const fail = (code: string) =>
        reject(Object.assign(new Error(code), { code }));
      if (!Native || !what.length) {
        fail('voice');
        return;
      }
      job += 1;
      lines = what;
      making = { done, fail };
      reading = { ...IDLE, state: 'preparing', of, total: what.length };
      tell();
      Native.speak(job, voiceId, what);
    });
  },
  pause: () => recitation.readPause(),
  resume: () => recitation.readResume(),
  stop() {
    Native?.cancel();
    const m = making;
    making = null;
    recitation.readEnd();
    waiting = [];
    started = false;
    current = -1;
    if (reading !== IDLE) {
      reading = IDLE;
      tell();
    }
    m?.fail('stopped');
  },
  /** Plays a voice's own sample. */
  async listen(id: string) {
    if (!Native) return;
    voice.stop();
    recitation.preview(await Native.sampleUri(id));
  },
  /** False when the user does not allow the microphone. */
  async record(): Promise<boolean> {
    if (!Native) return false;
    const ok = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    );
    if (ok !== PermissionsAndroid.RESULTS.GRANTED) return false;
    voice.stop();
    recitation.stopPreview();
    await Native.startRecording();
    return true;
  },
  keepRecording: async (id: string) => Native?.stopRecording(id),
  cancelRecording: () => Native?.cancelRecording(),
  importFile: async (uri: string, id: string) => Native?.importVoice(uri, id),
  deleteVoice: async (id: string) => Native?.deleteVoice(id),
  /** Saves a finished reading to the phone's Music folder; its address, to share. */
  save: async (finished: number, count: number, name: string) =>
    Native ? Native.save(finished, count, name) : '',
  share: (uri: string) => Native?.share(uri),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useReading = () => useSyncExternalStore(subscribe, () => reading);
export const useVoiceModel = () => useSyncExternalStore(subscribe, () => model);

/** The code of an error from the native side. */
export const errorCode = (e: unknown) =>
  String((e as { code?: unknown })?.code ?? 'voice');
