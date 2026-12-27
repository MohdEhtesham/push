import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppProvider } from '../src/islamic/AppContext';
import { translate } from '../src/islamic/i18n';
import HomeScreen from '../src/islamic/screens/HomeScreen';

const t = key => translate('en', key);

describe('HomeScreen', () => {
  let navigation;
  beforeEach(async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    navigation = { navigate: jest.fn() };
    render(
      <AppProvider>
        <HomeScreen navigation={navigation} />
      </AppProvider>,
    );
    await act(async () => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['prayerTimes', 'Prayer'],
    ['duas', 'Duas'],
    ['hadith', 'HadithBooks'],
    ['qibla', 'Qibla'],
    ['tasbih', 'Tasbih'],
    ['names', 'Names'],
  ])('opens %s', (title, page) => {
    fireEvent.press(screen.getAllByText(t(title))[0]);
    expect(navigation.navigate).toHaveBeenCalledWith(page);
  });
});
