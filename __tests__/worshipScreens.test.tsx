/** The pages of the user's own worship, opened from home and used. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Alert, NativeModules } from 'react-native';
import { dateKey } from '../src/islamic/format';
import { StringKey, translate } from '../src/islamic/i18n';

const KEY = 'islamic-app:settings:v1';
const t = (k: StringKey, vars?: Record<string, string | number>) =>
  translate('hi', k, vars);
const settle = async () => {
  await act(async () => {});
  await act(async () => {});
};
const last = <T,>(all: T[]) => all[all.length - 1];
const press = async (text: string) => {
  fireEvent.press(last(screen.getAllByText(text)));
  await settle();
};
/** The legend below has the same words as the buttons. */
const pressButton = async (name: string) => {
  fireEvent.press(last(screen.getAllByRole('button', { name })));
  await settle();
};
const pressLabel = async (label: string) => {
  fireEvent.press(last(screen.getAllByLabelText(label)));
  await settle();
};
const saved = async () => {
  await act(() => new Promise<void>(done => setTimeout(done, 500)));
  return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
};
const picture = {
  make: jest.fn(async () => 'content://card/1'),
  share: jest.fn(),
};

const open = async (settings: object = {}) => {
  await AsyncStorage.setItem(
    KEY,
    JSON.stringify({ lang: 'hi', langChosen: true, ...settings }),
  );
  // Read again, so that the picture module is there.
  const App = require('../App').default;
  render(<App />);
  await settle();
};

/** Only the date is set; the timers stay real. */
const at = (time: Date) =>
  jest.useFakeTimers({
    now: time,
    doNotFake: [
      'cancelAnimationFrame',
      'cancelIdleCallback',
      'clearImmediate',
      'clearInterval',
      'clearTimeout',
      'hrtime',
      'nextTick',
      'performance',
      'queueMicrotask',
      'requestAnimationFrame',
      'requestIdleCallback',
      'setImmediate',
      'setInterval',
      'setTimeout',
    ],
  });

NativeModules.Picture = picture;
beforeEach(() => {
  at(new Date(2027, 1, 10, 22, 0));
  picture.make.mockClear();
  picture.share.mockClear();
  jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => Promise.reject(new Error('offline')));
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

test('a prayer is ticked on the home page, and marked on its own page', async () => {
  await open();
  await pressLabel('फ़ज्र');
  await press(t('salahToday'));
  // The next one without a mark is chosen by itself.
  await pressButton(t('salahJamaat'));
  await pressButton(t('salahMissed'));
  const s = (await saved()).salah;
  expect(s.days[dateKey(new Date())]).toEqual({
    Fajr: 'done',
    Dhuhr: 'jamaat',
    Asr: 'missed',
  });
  expect(screen.getAllByText('1').length).toBeGreaterThan(0);
});

test('after midnight a late Isha still goes to its own day', async () => {
  at(new Date(2027, 1, 11, 1, 15));
  await open();
  await pressLabel('इशा');
  expect((await saved()).salah.days).toEqual({
    '10-02-2027': { Isha: 'done' },
  });
  // The title gives the day, as it is not today's.
  await press('बुधवार, 10 फ़रवरी');
  await pressButton(t('salahPrayed'));
  expect((await saved()).salah.days).toEqual({
    '10-02-2027': { Fajr: 'done', Isha: 'done' },
  });
});

test('old prayers are added once the user says yes', async () => {
  const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await open();
  await press(t('salahToday'));
  await press(t('salahAddMonth'));
  expect((await saved()).salah.qaza).toEqual({});
  await act(async () => ask.mock.calls[0][2]![1].onPress!());
  expect((await saved()).salah.qaza).toEqual({
    Fajr: 30,
    Dhuhr: 30,
    Asr: 30,
    Maghrib: 30,
    Isha: 30,
    Witr: 30,
  });
});

test('a plan for the Quran: chosen, read, moved on', async () => {
  await open();
  await press(t('khatm'));
  await press(t('khatmDays', { n: 15 }));
  await press(t('khatmStart'));
  expect(
    screen.getAllByText(t('khatmPages', { a: 1, b: 41 })).length,
  ).toBeGreaterThan(0);
  await press(t('khatmAllRead'));
  expect(screen.getAllByText(t('khatmDone')).length).toBeGreaterThan(0);
  const { plan } = (await saved()).khatm;
  expect(plan).toMatchObject({ days: 15, read: 41, style: 'indopak' });
});

test('the tawaf is counted, and kept', async () => {
  await open();
  await press(t('umrah'));
  await press('तवाफ़');
  for (let i = 0; i < 3; i++) await pressLabel(t('roundAdd'));
  expect(screen.getAllByText(t('tawafWalk')).length).toBeGreaterThan(0);
  await press(t('roundUndo'));
  await press(t('umrahTick'));
  expect((await saved()).umrah).toEqual({ done: ['tawaf'], tawaf: 2, sai: 0 });
});

test('zakat is reckoned as it is typed, and nothing of it is saved', async () => {
  await open();
  await press(t('zakat'));
  fireEvent.changeText(
    screen.getByLabelText(t('zakatSilverPrice')),
    '1,00,000',
  );
  fireEvent.changeText(screen.getByLabelText(t('zakatCash')), '80000');
  await settle();
  expect(screen.getAllByText('2,000').length).toBeGreaterThan(0);
  expect(JSON.stringify(await saved())).not.toContain('80000');
});

test('a dua is bookmarked, found among the bookmarks, and opened from there', async () => {
  await open();
  await press(t('duas'));
  await press('सुबह और शाम');
  await pressLabel(t('markAdd'));
  const { marks } = await saved();
  expect(marks).toHaveLength(1);
  screen.unmount();
  await open({ marks });
  await press(t('marks'));
  const { duaById } = require('../src/islamic/card');
  await press(duaById(marks[0].id).title.hi);
  // Only that dua, with a way to the others.
  expect(screen.getAllByText(t('wholeList')).length).toBe(1);
});

test('a poster is made, kept once, and sent', async () => {
  await open();
  await press(t('card'));
  fireEvent.changeText(
    screen.getByPlaceholderText(t('cardYourWords')),
    'लाइव दर्स',
  );
  await settle();
  const share = () => last(screen.getAllByText(t('cardShare')));
  // Until the letters have found their size, no picture is made.
  await act(async () => fireEvent.press(share()));
  expect(picture.make).not.toHaveBeenCalled();
  const fits = screen
    .UNSAFE_getAllByType(require('react-native').View)
    .filter(v => v.props.onLayout && v.props.style?.opacity === 0);
  await act(async () =>
    fits.forEach(v =>
      v.props.onLayout({ nativeEvent: { layout: { height: 20 } } }),
    ),
  );
  await act(async () => fireEvent.press(share()));
  await settle();
  expect(picture.make).toHaveBeenCalledWith(
    expect.stringMatching(/^card-/),
    1280,
    720,
    expect.stringMatching(/^IslamicNoor-\d{14}$/),
  );
  expect(picture.share).toHaveBeenCalledWith('content://card/1', '');
  await act(async () => fireEvent.press(share()));
  await settle();
  // Nothing changed on the card: the same picture is sent again.
  expect(picture.make).toHaveBeenCalledTimes(1);
  expect(picture.share).toHaveBeenCalledTimes(2);
});
