import { DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './AppContext';
import { useAppLiveOn } from './appLive';
import { AppLiveHost } from './components/AppLiveHost';
import { LiveHeaderButton } from './components/LiveButton';
import { useKeepAwake } from './keepAwake';
import { useQuietReminders } from './reminders';
import { PatternBg } from './components/ui';
import AboutScreen from './screens/AboutScreen';
import CardScreen from './screens/CardScreen';
import DuaListScreen from './screens/DuaListScreen';
import DuasScreen from './screens/DuasScreen';
import HadithBooksScreen from './screens/HadithBooksScreen';
import HadithChaptersScreen from './screens/HadithChaptersScreen';
import HadithListScreen from './screens/HadithListScreen';
import HadithOneScreen from './screens/HadithOneScreen';
import HadithTopicScreen from './screens/HadithTopicScreen';
import HomeScreen from './screens/HomeScreen';
import KhatmScreen from './screens/KhatmScreen';
import MarksScreen from './screens/MarksScreen';
import MushafScreen from './screens/MushafScreen';
import NamesScreen from './screens/NamesScreen';
import PrayerTimesScreen from './screens/PrayerTimesScreen';
import QisasScreen from './screens/QisasScreen';
import QissaScreen from './screens/QissaScreen';
import KidsColourScreen from './screens/KidsColourScreen';
import KidsDayScreen from './screens/KidsDayScreen';
import KidsGameScreen from './screens/KidsGameScreen';
import KidsLessonScreen from './screens/KidsLessonScreen';
import KidsLettersScreen from './screens/KidsLettersScreen';
import KidsQaidaScreen from './screens/KidsQaidaScreen';
import KidsQuizScreen from './screens/KidsQuizScreen';
import KidsScreen from './screens/KidsScreen';
import KidsSurahScreen from './screens/KidsSurahScreen';
import KidsWordsScreen from './screens/KidsWordsScreen';
import KidsWriteScreen from './screens/KidsWriteScreen';
import LibraryScreen from './screens/LibraryScreen';
import LibraryBookScreen from './screens/LibraryBookScreen';
import WaqiaScreen from './screens/WaqiaScreen';
import QiblaScreen from './screens/QiblaScreen';
import RamadanScreen from './screens/RamadanScreen';
import RecitationScreen from './screens/RecitationScreen';
import SurahListScreen from './screens/SurahListScreen';
import SurahScreen from './screens/SurahScreen';
import TasbihScreen from './screens/TasbihScreen';
import SalahScreen from './screens/SalahScreen';
import UmrahScreen from './screens/UmrahScreen';
import ZakatScreen from './screens/ZakatScreen';
import StoryVideoScreen from './screens/StoryVideoScreen';
import VoiceScreen from './screens/VoiceScreen';
import VideoLiveScreen from './screens/VideoLiveScreen';
import { colors } from './theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.bg,
    card: colors.primary,
    text: colors.white,
    border: colors.border,
  },
};

function Splash() {
  return (
    <View style={styles.splash}>
      <PatternBg id="splashPattern" opacity={0.15} />
      <ActivityIndicator size="large" color={colors.gold} />
    </View>
  );
}

/** Every page's top bar: the LIVE sign, or in Stream mode a button to go live from it. */
const liveButton = () => <LiveHeaderButton />;
/** Pages with a live of their own show only the LIVE sign of a live of the app's screens. */
const liveSignOnly = () => <LiveHeaderButton liveOnly />;

function Navigator() {
  const { ready, t, settings } = useApp();
  const appLiveOn = useAppLiveOn();
  // While streaming, the screen stays on wherever the user is in the app.
  useKeepAwake(settings.streamMode || appLiveOn);
  useQuietReminders(settings.streamMode || appLiveOn);
  if (!ready) return <Splash />;
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          // Only when there is something to show: a header button that draws nothing still
          // leaves a native view in the top bar, and react-native-screens 4.16 can throw
          // ("The specified child already has a parent") when two pages are closed at once.
          headerRight: settings.streamMode || appLiveOn ? liveButton : undefined,
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SurahList" component={SurahListScreen} options={{ title: t('quran') }} />
        <Stack.Screen name="Surah" component={SurahScreen} options={{ title: '' }} />
        <Stack.Screen name="Mushaf" component={MushafScreen} options={{ title: '' }} />
        <Stack.Screen name="HadithBooks" component={HadithBooksScreen} options={{ title: t('hadith') }} />
        <Stack.Screen name="HadithChapters" component={HadithChaptersScreen} options={{ title: '' }} />
        <Stack.Screen name="HadithList" component={HadithListScreen} options={{ title: '' }} />
        <Stack.Screen name="HadithTopic" component={HadithTopicScreen} options={{ title: t('hadith') }} />
        <Stack.Screen name="HadithOne" component={HadithOneScreen} options={{ title: t('hadith') }} />
        <Stack.Screen name="Prayer" component={PrayerTimesScreen} options={{ title: t('prayerTimes') }} />
        <Stack.Screen name="Ramadan" component={RamadanScreen} options={{ title: t('ramadan') }} />
        <Stack.Screen name="Qibla" component={QiblaScreen} options={{ title: t('qibla') }} />
        <Stack.Screen name="Tasbih" component={TasbihScreen} options={{ title: t('tasbih') }} />
        <Stack.Screen name="Names" component={NamesScreen} options={{ title: t('names') }} />
        <Stack.Screen name="Recitation" component={RecitationScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="VideoLive"
          component={VideoLiveScreen}
          options={{ title: t('videoLive'), headerRight: appLiveOn ? liveSignOnly : undefined }}
        />
        <Stack.Screen name="Qisas" component={QisasScreen} options={{ title: t('qisas') }} />
        <Stack.Screen name="Qissa" component={QissaScreen} options={{ title: t('qisas') }} />
        <Stack.Screen name="Duas" component={DuasScreen} options={{ title: t('duas') }} />
        <Stack.Screen name="DuaList" component={DuaListScreen} options={{ title: t('duas') }} />
        <Stack.Screen name="Library" component={LibraryScreen} options={{ title: t('library') }} />
        <Stack.Screen name="LibraryBook" component={LibraryBookScreen} options={{ title: t('library') }} />
        <Stack.Screen name="Waqia" component={WaqiaScreen} options={{ title: t('library') }} />
        <Stack.Screen name="Kids" component={KidsScreen} options={{ title: t('kids') }} />
        <Stack.Screen name="KidsLetters" component={KidsLettersScreen} options={{ title: t('kidsLetters') }} />
        <Stack.Screen name="KidsLesson" component={KidsLessonScreen} options={{ title: t('kids') }} />
        <Stack.Screen name="KidsSurahs" component={KidsSurahScreen} options={{ title: t('kidsSurahs') }} />
        <Stack.Screen name="KidsQuiz" component={KidsQuizScreen} options={{ title: t('kidsQuiz') }} />
        <Stack.Screen name="KidsQaida" component={KidsQaidaScreen} options={{ title: t('kidsQaida') }} />
        <Stack.Screen name="KidsWords" component={KidsWordsScreen} options={{ title: t('kidsWords') }} />
        <Stack.Screen name="KidsWrite" component={KidsWriteScreen} options={{ title: t('kidsWrite') }} />
        <Stack.Screen name="KidsColour" component={KidsColourScreen} options={{ title: t('kidsColour') }} />
        <Stack.Screen name="KidsGame" component={KidsGameScreen} options={{ title: t('kids') }} />
        <Stack.Screen name="KidsDay" component={KidsDayScreen} options={{ title: t('kidsDay') }} />
        <Stack.Screen name="Voice" component={VoiceScreen} options={{ title: t('voiceStudio') }} />
        <Stack.Screen name="StoryVideo" component={StoryVideoScreen} options={{ title: t('storyVideo') }} />
        <Stack.Screen name="Card" component={CardScreen} options={{ title: t('card') }} />
        <Stack.Screen name="Marks" component={MarksScreen} options={{ title: t('marks') }} />
        <Stack.Screen name="Khatm" component={KhatmScreen} options={{ title: t('khatm') }} />
        <Stack.Screen name="Salah" component={SalahScreen} options={{ title: t('salah') }} />
        <Stack.Screen name="Umrah" component={UmrahScreen} options={{ title: t('umrah') }} />
        <Stack.Screen name="Zakat" component={ZakatScreen} options={{ title: t('zakat') }} />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: t('about') }} />
      </Stack.Navigator>
      {/* A live of the app's screens, above every screen (appLive.ts). */}
      <AppLiveHost />
    </NavigationContainer>
  );
}

export default function IslamicApp() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <AppProvider>
        <Navigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
