import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * What the app has fetched once (surahs, translations, hadiths) is kept on the phone, so it opens
 * again at once and without internet. When it grows too big, what was opened longest ago goes
 * first; the Quran saved by hand (quranSave.ts) is pinned and stays.
 *
 * It shares AsyncStorage's database with the settings, so it must never fill that up: the
 * database may grow to 100 MB (android/gradle.properties) and this stops well below. Should a
 * write fail all the same, this gives its room back.
 */
const PREFIX = 'kept:v1:';
const INDEX = 'kept:v1#index';
const MAX_BYTES = 50 * 1024 * 1024;
/** Android reads at most 2 MB of a value back in one piece. */
const MAX_ITEM_BYTES = 1.5 * 1024 * 1024;
const DAY = 24 * 60 * 60 * 1000;

type Entry = { bytes: number; used: number; pin?: boolean };
type Index = Record<string, Entry>;
type Stored<T> = { t: number; v: T };

let index: Promise<Index> | null = null;
/** Writes go one after another, so that the index and the values stay together. */
let queue: Promise<unknown> = Promise.resolve();

const loadIndex = (): Promise<Index> =>
  (index ??= AsyncStorage.getItem(INDEX)
    .then((raw): Index => (raw ? JSON.parse(raw) : {}))
    .catch((): Index => ({})));

/** The size of a text in the database (UTF-8). */
export function utf8Bytes(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    // Each half of a surrogate pair counts 2 of the pair's 4 bytes.
    n += c < 0x80 ? 1 : c < 0x800 || (c >= 0xd800 && c <= 0xdfff) ? 2 : 3;
  }
  return n;
}

/** What has to go so that everything fits in `max`: the longest unopened first, never pinned. */
export function toDrop(all: Index, max: number): string[] {
  let total = Object.values(all).reduce((sum, e) => sum + e.bytes, 0);
  const out: string[] = [];
  Object.entries(all)
    .filter(([, e]) => !e.pin)
    .sort((a, b) => a[1].used - b[1].used)
    .forEach(([key, e]) => {
      if (total <= max) return;
      out.push(key);
      total -= e.bytes;
    });
  return out;
}

const inTurn = <T>(job: () => Promise<T>): Promise<T> => {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
};

const saveIndex = (all: Index) =>
  AsyncStorage.setItem(INDEX, JSON.stringify(all));

async function drop(all: Index, keys: string[]) {
  if (!keys.length) return;
  await AsyncStorage.multiRemove(keys.map(k => PREFIX + k));
  keys.forEach(k => delete all[k]);
}

/** Keeps a value on the phone. Resolves whether it could be. */
export function keep(
  key: string,
  value: unknown,
  pin = false,
): Promise<boolean> {
  return inTurn(async () => {
    const text = JSON.stringify({ t: Date.now(), v: value });
    const bytes = utf8Bytes(text);
    if (bytes > MAX_ITEM_BYTES) return false;
    const all = await loadIndex();
    try {
      await AsyncStorage.setItem(PREFIX + key, text);
      all[key] = {
        bytes,
        used: Date.now(),
        ...(pin || all[key]?.pin ? { pin: true } : {}),
      };
      await drop(
        all,
        toDrop(all, MAX_BYTES).filter(k => k !== key),
      );
      await saveIndex(all);
      return true;
    } catch {
      // No room: the settings share this database, so everything not pinned makes way for them.
      try {
        await AsyncStorage.removeItem(PREFIX + key);
        delete all[key];
        await drop(all, toDrop(all, 0));
        await saveIndex(all);
      } catch {}
      return false;
    }
  });
}

async function read<T>(key: string): Promise<Stored<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as Stored<T>) : null;
  } catch {
    return null;
  }
}

/** Notes that something was opened, at most once a day for each. */
async function touch(key: string) {
  const all = await loadIndex();
  const e = all[key];
  if (!e || Date.now() - e.used < DAY) return;
  await inTurn(async () => {
    e.used = Date.now();
    await saveIndex(all);
  }).catch(() => {});
}

/** A kept value however old, or null; asks nothing of the internet. */
export async function peek<T>(key: string): Promise<T | null> {
  const hit = await read<T>(key);
  if (hit) touch(key);
  return hit?.v ?? null;
}

/**
 * The kept value of `key` if there is one, otherwise what `load` fetches, which is then kept.
 * One older than `days` is fetched again, but still serves without internet. `whole` says
 * whether a fetched value is complete enough to keep.
 */
export async function kept<T>(
  key: string,
  load: () => Promise<T>,
  {
    days = 60,
    whole = () => true,
  }: { days?: number; whole?: (v: T) => boolean } = {},
): Promise<T> {
  const hit = await read<T>(key);
  if (hit && Date.now() - hit.t < days * DAY) {
    touch(key);
    return hit.v;
  }
  try {
    const v = await load();
    if (whole(v)) keep(key, v);
    return v;
  } catch (e) {
    if (hit) return hit.v;
    throw e;
  }
}

/** Which of these are kept and pinned. */
export async function pinned(keys: string[]): Promise<string[]> {
  const all = await loadIndex();
  return keys.filter(k => all[k]?.pin);
}

/** For the tests: forgets what is held in memory, as a restart of the app does. */
export const forgetIndex = () => {
  index = null;
};
