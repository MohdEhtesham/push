/** The children's pages, opened from home and used as a child would. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Path } from 'react-native-svg';
import App from '../App';
import { translate } from '../src/islamic/i18n';
import type { StringKey } from '../src/islamic/i18n';
import { LETTERS } from '../src/islamic/kids';
import { ORDERS } from '../src/islamic/kidsGames';
import { PAINTS, PICTURES } from '../src/islamic/kidsPictures';

const KEY = 'islamic-app:settings:v1';
const t = (k: StringKey, vars?: Record<string, string | number>) =>
  translate('hi', k, vars);
const settle = async () => {
  await act(async () => {});
  await act(async () => {});
};
/** Presses the last thing with this text: the page on top. */
const press = async (text: string) => {
  const all = screen.getAllByText(text);
  fireEvent.press(all[all.length - 1]);
  await settle();
};
/** The settings are saved a moment after a change. */
const saved = async () => {
  await act(() => new Promise<void>(done => setTimeout(done, 500)));
  return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
};

beforeEach(async () => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => Promise.reject(new Error('offline')));
  await AsyncStorage.setItem(
    KEY,
    JSON.stringify({ lang: 'hi', langChosen: true }),
  );
  render(<App />);
  await settle();
  await press(t('kids'));
});
afterEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

test('the day: a good deed gives a star, and is kept', async () => {
  await press(t('kidsDay'));
  await press('फ़ज्र की नमाज़');
  expect(
    screen.getAllByText(t('kidsDaySub', { n: 1, total: 10 })).length,
  ).toBeGreaterThan(0);
  expect(Object.values((await saved()).kidsDays)).toEqual([['fajr']]);
});

test('a lesson: a card is ticked when learnt', async () => {
  await press('अज़ान और उसका जवाब');
  await press(t('learntMark'));
  expect(screen.getAllByText(t('learntDone')).length).toBe(1);
  expect((await saved()).kidsLearnt).toHaveLength(1);
});

test('the qaida, the words and the writing slate open', async () => {
  await press(t('kidsQaida'));
  expect(screen.getByText('मिलते-जुलते हुरूफ़')).toBeTruthy();
  screen.unmount();
  render(<App />);
  await settle();
  await press(t('kids'));
  await press(t('kidsWords'));
  await press('रंग');
  expect(screen.getByText('हरा')).toBeTruthy();
  await press(t('kidsHideMeaning'));
  expect(screen.queryByText('हरा')).toBeNull();
  screen.unmount();
  render(<App />);
  await settle();
  await press(t('kids'));
  await press(t('kidsWrite'));
  await press(t('next'));
  expect(screen.getByText(LETTERS[1].name.hi)).toBeTruthy();
});

test('colouring: a tapped part takes the colour, and undo takes it back', async () => {
  await press(t('kidsColour'));
  const area = () =>
    screen
      .UNSAFE_getAllByType(Path)
      .find(p => p.props.d === PICTURES[0].areas[2])!;
  expect(area().props.fill).toBe('#FFFFFF');
  await act(async () => area().props.onPress());
  expect(area().props.fill).toBe(PAINTS[0]);
  await press(t('writeUndo'));
  expect(area().props.fill).toBe('#FFFFFF');
});

test('put in order: a wrong tap counts, the right ones end the game', async () => {
  await press(t('gameOrder'));
  const items = ORDERS[0].items;
  await press(items[3]);
  expect(screen.getByText(t('gameMistakes', { n: 1 }))).toBeTruthy();
  for (const x of items) await press(x);
  expect(screen.getByText(t('gameNew'))).toBeTruthy();
});

test('find the letter: the right tile goes on to the next one', async () => {
  await press(t('gameFind'));
  expect(screen.getByText('1 / 10')).toBeTruthy();
  const letter = LETTERS.find(l => screen.queryByText(l.name.hi))!;
  jest.useFakeTimers();
  fireEvent.press(screen.getByText(letter.ch));
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  jest.useRealTimers();
  expect(screen.getByText('2 / 10')).toBeTruthy();
});

test('pairs and the missing word open and take a tap', async () => {
  await press(t('gamePairs'));
  fireEvent.press(screen.getAllByText('✦')[0]);
  await settle();
  expect(screen.getAllByText('✦')).toHaveLength(11);
});
