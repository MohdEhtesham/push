import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import App from '../App';
import { translate } from '../src/islamic/i18n';
import type { Lang } from '../src/islamic/types';

/** The whole app, as index.js starts it, with neither internet nor its native modules. */
const open = async (lang: Lang) => {
  await AsyncStorage.setItem(
    'islamic-app:settings:v1',
    JSON.stringify({ lang, langChosen: true }),
  );
  render(<App />);
  await act(async () => {});
  await act(async () => {});
};

beforeEach(() => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => Promise.reject(new Error('offline')));
});
afterEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('App', () => {
  it.each(['en', 'hi', 'ur', 'ar'] as const)(
    'opens on its home page in %s',
    async lang => {
      await open(lang);
      expect(
        screen.getAllByText(translate(lang, 'duas')).length,
      ).toBeGreaterThan(0);
      expect(
        screen.getAllByText(translate(lang, 'hadith')).length,
      ).toBeGreaterThan(0);
    },
  );

  it('opens the hadiths by subject from home', async () => {
    await open('hi');
    fireEvent.press(screen.getAllByText(translate('hi', 'hadith'))[0]);
    await act(async () => {});
    expect(screen.getByText(translate('hi', 'encTitle'))).toBeTruthy();
    fireEvent.press(screen.getByText(translate('hi', 'encAll', { n: 20 })));
    expect(screen.getByText('जनाज़ा')).toBeTruthy();
  });
});
