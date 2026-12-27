import type { CardOf } from './card';
import type { DuaCatId } from './duas';
import type { Mark } from './marks';

export type Lang = 'en' | 'hi' | 'ur' | 'ar';

/** Printed edition shown in the book view: the 15-line Indo-Pak mushaf or the 604-page Madinah one. */
export type MushafStyle = 'indopak' | 'madani';

/** A Quran translation, by its AlQuran Cloud (Tanzil) edition; ur.kanzuliman is Kanz-ul-Iman. */
export type QuranTr =
  | 'en.sahih'
  | 'ur.kanzuliman'
  | 'ur.jalandhry'
  | 'hi.hindi'
  | 'ar.muyassar'
  | 'none';
export type HadithLang = 'eng' | 'urd' | 'ara';
/**
 * Translation on the live recitation screen: a QuranEnc.com key, or urdu_kanzuliman (Kanz-ul-Iman,
 * from Tanzil.net), or none.
 */
export type StreamTr =
  | 'english_saheeh'
  | 'urdu_kanzuliman'
  | 'urdu_junagarhi'
  | 'hindi_omari'
  | 'none';

/**
 * Where the prayer times are for. `tz` is the clock there: the phone's own when it was located.
 * A typed city gets its lat, lon and tz when it is looked up (geocode.ts); one saved before the
 * app worked the times out itself has none yet.
 */
export type Place =
  | { mode: 'gps'; lat: number; lon: number; tz?: string }
  | {
      mode: 'city';
      city: string;
      country: string;
      lat?: number;
      lon?: number;
      tz?: string;
    };

export type PrayerKey =
  | 'Fajr'
  | 'Sunrise'
  | 'Dhuhr'
  | 'Asr'
  | 'Maghrib'
  | 'Isha';

/** The five prayers: every time but sunrise. */
export type SalahKey = Exclude<PrayerKey, 'Sunrise'>;

/** What a prayer's time brings: the azan, a notification with the phone's own sound, nothing. */
export type ReminderMode = 'azan' | 'notify' | 'off';

export type ReminderSettings = {
  on: boolean;
  modes: Record<SalahKey, ReminderMode>;
  /** One more notification this many minutes before each prayer, 0 = none. */
  before: 0 | 5 | 10 | 15 | 30;
  /** In Ramadan: a notification this many minutes before sehri ends, 0 = none. */
  sehri: 0 | 30 | 45 | 60 | 90;
};

/** The user's fasts and tarawih of each Ramadan, by its Hijri year and the day (1 to 30). */
export type RamadanLog = {
  years: Record<
    number,
    {
      fasts: Record<number, 'kept' | 'missed'>;
      nights: Record<number, true>;
    }
  >;
  /** Fasts to make up besides the missed ones above: older ones added, less those made up. */
  qaza: number;
};

/** A plan to read the Quran through, by the pages of one printed mushaf. */
export type KhatmPlan = {
  style: MushafStyle;
  /** The first day (DD-MM-YYYY), and in how many days it is to be finished. */
  start: string;
  days: number;
  /** Pages read so far, and how many had been read when today began. */
  read: number;
  today: { key: string; from: number };
};
export type Khatm = {
  plan: KhatmPlan | null;
  /** The days on which plans were finished. */
  finished: string[];
};

/** done: prayed; jamaat: with the congregation; missed: to be made up; excused: not due. */
export type SalahMark = 'done' | 'jamaat' | 'missed' | 'excused';
/** What is made up: the five prayers, and the witr, which the Hanafis make up too. */
export type QazaKey = SalahKey | 'Witr';
export type SalahLog = {
  /** By day (DD-MM-YYYY). */
  days: Record<string, Partial<Record<SalahKey, SalahMark>>>;
  /** To make up besides the missed ones above: older ones added, less those made up. */
  qaza: Partial<Record<QazaKey, number>>;
};

export type UmrahState = { done: string[]; tawaf: number; sai: number };

export type Hijri = { day: number; month: number; year: number };

export type PrayerData = {
  timings: Record<PrayerKey, string>;
  hijri: Hijri;
  timezone: string;
  lat: number;
  lon: number;
  dateKey: string;
};

export type TasbihState = {
  dhikr: number;
  count: number;
  round: number;
  total: number;
  target: number;
};

export type Settings = {
  /** The voice that reads out: one of the app's, or one of `voices`, the user's own. */
  voice: string;
  voices: { id: string; name: string }[];
  lang: Lang;
  langChosen: boolean;
  quranTr: QuranTr;
  hadithLang: HadithLang;
  arabicSize: number;
  method: number;
  school: 0 | 1;
  place: Place | null;
  /** Days to move the Hijri date by, for the local moon; null = by the country (hijri.ts). */
  hijriAdjust: number | null;
  /** The children's corner (kidsLog.ts): good deeds ticked by day, and what is learnt by heart. */
  kidsDays: Record<string, string[]>;
  kidsLearnt: string[];
  /** Bookmarks: verses, hadiths, duas and stories (marks.ts). */
  marks: Mark[];
  /** The plan to read the whole Quran in so many days (khatm.ts). */
  khatm: Khatm;
  /** The five prayers ticked day by day, and those to make up (salah.ts). */
  salah: SalahLog;
  /** The Umrah guide: its steps ticked, and the rounds counted so far (umrah.ts). */
  umrah: UmrahState;
  /** Prayer reminders on the phone (reminders.ts). */
  reminders: ReminderSettings;
  ramadan: RamadanLog;
  lastRead: { surah: number; ayah: number } | null;
  /** Last page read in the book view, in the Madinah mushaf. */
  lastPage: number | null;
  /** Last page read in the book view, in the Indo-Pak mushaf. */
  lastPageIndopak: number | null;
  mushafStyle: MushafStyle;
  /** Which Quran view the reader used last, for "Continue reading" on the home screen. */
  readMode: 'list' | 'book';
  /** The "tap a verse" tip in the book view has been seen. */
  bookTipSeen: boolean;
  /**
   * For live streams: hides where the user is (city, distance to the Kaaba) and keeps the
   * screen on everywhere in the app.
   */
  streamMode: boolean;
  /** Where the live recitation stopped, to continue from there. */
  recitationFrom: { surah: number; ayah: number } | null;
  streamTr: StreamTr;
  /**
   * Live recitation screen: the mushaf pages, turning as the verses go on (in mushafStyle), or
   * one verse at a time.
   */
  streamView: 'page' | 'verse';
  /**
   * Live recitation screen: with the recitation, the verses alone on a timer, or "app": the live
   * shows whatever screen of the app is open (see appLive.ts).
   */
  recitationMode: 'recite' | 'screen' | 'app';
  /** Screen-only mode: seconds per verse, 0 = by the length of the verse. */
  screenSecs: 0 | 10 | 20 | 30;
  /** Screen-only mode: start the surah again at its end (else go on to the next). */
  screenRepeat: boolean;
  /** With the recitation: start the surah again at its end (else go on to the next). */
  reciteRepeat: boolean;
  /** Live screen: a background that changes colour by itself (else the app's green). */
  stageColors: boolean;
  /** Screen-only mode: an audio file chosen by the user, played on repeat behind the verses. */
  screenSound: { uri: string; name: string } | null;
  /**
   * The sound behind a live without recitation (screen-only and app screens): a nasheed that
   * comes with the app (its id, see nasheeds.ts), the user's own file (screenSound), or none.
   */
  bgSound: string;
  /** How loud that sound plays, on the phone and in the stream alike: 0.25, 0.5, 0.75 or 1. */
  bgVolume: number;
  /**
   * Live recitation and app-screen live: the stream's shape; horizontal turns the app sideways.
   * dual: YouTube's dual format, the window upright to liveKeyVertical and a horizontal copy of
   * it to liveKey (two streams at once, the way to the Shorts feed).
   */
  liveShape: 'vertical' | 'horizontal' | 'dual';
  /** App-screen live: how fast long pages scroll up by themselves, 0 = not at all. */
  liveScroll: 0 | 1 | 2 | 3;
  /** Live recitation: the app itself streams its own screen and sound to YouTube. */
  liveYoutube: boolean;
  /** The YouTube stream key (or a whole rtmp:// address). It stays on the phone. */
  liveKey: string;
  /** The stream's picture: HD, or less data for a phone on mobile internet. */
  liveQuality: 'hd' | 'saver';
  /** Video live: videos chosen on the phone, streamed one after the other, on repeat. */
  videoFiles: { uri: string; name: string }[];
  /** Video live: how a video of other proportions fills the vertical picture. */
  videoFit: 'blur' | 'fill' | 'whole';
  /** Video live: the phone plays the sound too (the stream has it either way). */
  videoPhoneSound: boolean;
  /**
   * Video live: the shape it goes out in. dual: YouTube's dual format, vertical to
   * liveKeyVertical and a horizontal copy to liveKey (the way to the Shorts feed; YouTube does
   * not start it with the vertical one alone). vertical / horizontal: one stream, to
   * liveKeyVertical / liveKey.
   */
  videoFormat: 'dual' | 'vertical' | 'horizontal';
  /** Video live: what goes out, the chosen videos or the phone's whole screen (screen live). */
  liveSource: 'videos' | 'screen';
  /** Screen live: Do Not Disturb while it runs, so notifications and calls stay off the live. */
  screenQuiet: boolean;
  /**
   * The vertical stream key (YouTube Studio → Vertical canvas → Encoder), for a video live and
   * the dual format of the others. Kept after a live.
   */
  liveKeyVertical: string;
  tasbih: TasbihState;
  /**
   * The tasbih counts by itself while its page is open, the same as taps, with nothing on the
   * screen saying so (for a live). Kept, so it goes on when the page is opened again.
   */
  tasbihAuto: boolean;
  /** How fast it counts by itself: slow, medium, fast (PACE_MS). */
  tasbihPace: 0 | 1 | 2;
  /**
   * How a live of the app's screens goes out: the app streams itself ("app", with the stream
   * key), or the YouTube app shares the phone's screen ("youtube"): the app then only makes its
   * pages move and plays the sound on the speaker (see appLive.ts).
   */
  liveVia: LiveVia;
  /**
   * Where a live from the app goes (Live Recitation, app screens, Video Live): YouTube, Facebook,
   * or both at once (the same picture as one more stream, to fbKey).
   */
  liveTo: LiveTo;
  /**
   * The Facebook stream key (Live Producer → Streaming software), or a whole rtmps:// address.
   * Kept after a live: Facebook's persistent key stays the same.
   */
  fbKey: string;
  /** The text size of the library's stories (library/). */
  storySize: number;
};

export type LiveVia = 'app' | 'youtube';
export type LiveTo = 'youtube' | 'facebook' | 'both';

export type Surah = {
  n: number;
  ar: string;
  en: string;
  meaning: string;
  ayahs: number;
  type: 'Meccan' | 'Medinan';
};

export type HadithSection = {
  id: number;
  name: string;
  first: number;
  last: number;
  count?: number;
};
export type HadithBook = {
  key: string;
  name: string;
  total: number;
  urdu: boolean;
  sections: HadithSection[];
};

export type RootStackParamList = {
  Home: undefined;
  SurahList: undefined;
  Surah: { n: number; ayah?: number };
  /** Open at a verse, or at a page of the current mushaf style, or else where the reader left off. */
  Mushaf: { page?: number; surah?: number; ayah?: number };
  HadithBooks: undefined;
  HadithChapters: { book: string };
  /**
   * A chapter of hadiths; `only` shows just that hadith (by its hadith-api number), `no` being the
   * number it is known by (for Muslim, the standard one), as a dua's source opens it.
   */
  HadithList: {
    book: string;
    section: number;
    title: string;
    only?: number;
    no?: number;
  };
  /** Hadiths by subject, with an explanation (encHadith.ts): a subject's list, and one hadith. */
  HadithTopic: { topic: string };
  HadithOne: { topic: string; at: number; id?: string };
  /** A picture of a verse, a hadith, a dua or a story's name, to send out (card.ts). */
  Card: { of: CardOf } | undefined;
  Marks: undefined;
  Khatm: undefined;
  Salah: undefined;
  Umrah: undefined;
  Zakat: undefined;
  Prayer: undefined;
  /** Ramadan: the countdown, the month's timetable, and the user's fasts and tarawih. */
  Ramadan: undefined;
  Qibla: undefined;
  Tasbih: undefined;
  Names: undefined;
  /** Live recitation, optionally starting at a surah. */
  Recitation: { surah?: number } | undefined;
  /** Live to YouTube of video files from the phone, vertical, on repeat. */
  VideoLive: undefined;
  /** Stories from the Quran: the list, and one story (qisas.ts). */
  Qisas: undefined;
  Qissa: { id: string };
  /** Duas: their kinds, and the duas of one kind (duas.ts). */
  Duas: undefined;
  DuaList: { cat: DuaCatId; only?: string };
  /** The library of stories in Hindi (library/): its books, a book, and one story. */
  Library: undefined;
  LibraryBook: { book: string };
  Waqia: { book: string; id: string };
  /** The children's corner (kids.ts): its page, letters, lessons, surahs, games, colouring, stars. */
  Kids: undefined;
  KidsLetters: undefined;
  KidsLesson: { id: string };
  KidsSurahs: { n?: number } | undefined;
  KidsQuiz: undefined;
  KidsQaida: undefined;
  KidsWords: undefined;
  KidsWrite: undefined;
  KidsColour: undefined;
  KidsGame: { id: string };
  KidsDay: undefined;
  /** The Hindi voice: its model, the user's own voices, and any text read out (voice.ts). */
  Voice: undefined;
  /** A video of a story of the library, or of the user's own text (storyVideo.ts). */
  StoryVideo: { book: string; id: string } | undefined;
  About: undefined;
};
