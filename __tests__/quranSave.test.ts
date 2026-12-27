import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { getSurah } from '../src/islamic/api';
import { saveQuran, useQuranSave } from '../src/islamic/quranSave';

/** A server like alquran.cloud: no more than 12 answers a second, then 429. */
let online = true;
let refused = 0;
let asked: number[] = [];
const server = (url: unknown) => {
  if (!online) return Promise.reject(new Error('offline'));
  const now = Date.now();
  asked = asked.filter(at => now - at < 1000);
  if (asked.length >= 12) {
    refused += 1;
    return Promise.resolve({ ok: false, status: 429 } as Response);
  }
  asked.push(now);
  const n = Number(/surah\/(\d+)\//.exec(String(url))?.[1]);
  const edition = {
    ayahs: [{ number: n, numberInSurah: 1, text: `surah ${n}` }],
  };
  return Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ data: [edition, edition] }),
  } as Response);
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(globalThis, 'fetch').mockImplementation(server);
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

describe('the whole Quran on the phone', () => {
  it('goes on where the internet broke off, and then opens without it', async () => {
    const { result } = renderHook(() => useQuranSave('hi.hindi'));
    await pass(0);
    expect(result.current).toMatchObject({ state: 'none', done: 0 });

    act(() => {
      saveQuran('hi.hindi');
    });
    await pass(3000);
    expect(result.current.state).toBe('saving');
    online = false;
    await pass(5000);
    expect(result.current.state).toBe('failed');
    const before = result.current.done;
    expect(before).toBeGreaterThan(10);
    expect(before).toBeLessThan(114);

    online = true;
    act(() => {
      saveQuran('hi.hindi');
    });
    await pass(100);
    expect(result.current.done).toBeGreaterThanOrEqual(before);
    await pass(60000);
    expect(result.current).toMatchObject({ state: 'saved', done: 114 });
    // Slow enough for the server never to refuse.
    expect(refused).toBe(0);

    online = false;
    expect((await getSurah(114, 'hi.hindi')).ayahs[0].translation).toBe(
      'surah 114',
    );
  });

  it('asks again when the server says it was too fast', async () => {
    online = true;
    asked = Array.from({ length: 12 }, () => Date.now());
    const text = getSurah(36, 'ur.jalandhry');
    await pass(3000);
    expect((await text).ayahs[0].arabic).toBe('surah 36');
    expect(refused).toBeGreaterThan(0);
  });
});
