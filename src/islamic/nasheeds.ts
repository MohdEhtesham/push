/**
 * Sounds that come with the app, to play behind a live without recitation: humming (voices
 * without words), nasheeds and naats (voices only) and sounds of nature, no instruments. Only recordings whose own maker released them
 * under a licence that allows streaming them, checked at the source: CC BY (credit asked) or
 * CC0 (none asked; credited all the same). Each has a credit for the stream's description.
 * Nature sounds are a part of the recording made into a seamless loop (its end fades into its
 * start), levelled to about -20 LUFS.
 */
import type { Lang, Settings } from './types';

export type Nasheed = {
  id: string;
  kind: 'humming' | 'nasheed' | 'nature';
  /** Its name in the credits (English, as the source gives it). */
  title: string;
  /** Its name in the app, in each language (humming and nature sounds); the title otherwise. */
  names?: Record<Lang, string>;
  artist: string;
  /** The language a nasheed is sung in, in English (a name in Urdu script would reorder the line). */
  language?: string;
  /** Its length, in seconds. */
  secs: number;
  /** Where the app keeps it (android/app/src/main/assets). */
  uri: string;
  /** The maker's own upload, which shows the licence. */
  source: string;
  /** The copy kept by Wikimedia Commons, with its licence, where there is one. */
  archive?: string;
  licence: string;
  licenceUrl: string;
  /** What was changed in the app's copy of a nasheed or humming, for its credit (CC BY asks for it). */
  changes?: string;
};

/** YouTube's "Creative Commons Attribution licence (reuse allowed)" is CC BY 3.0. */
const YOUTUBE_CC_BY = {
  licence: 'CC BY 3.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
};
/** Kept whole: only the silence at its ends shortened. */
const TRIMMED =
  'the silence at its ends shortened, converted to AAC and its volume levelled';
/** A long humming track: the app keeps its first minutes (it plays on repeat). */
const SHORTENED = (length: string) =>
  `shortened to its first ${length} and faded out at its end, converted to AAC and its volume levelled`;

/**
 * Checked Dec 13, 2026, each on its maker's own YouTube channel, marked there "Creative Commons
 * Attribution licence (reuse allowed)". The humming tracks: "you are free to use this Nasheed
 * in your videos… It neither contains sounds from musical instruments nor from beatboxing".
 * Muhammad Noman Khan: "You are welcome to use my nasheeds/audio, please make sure to mention
 * my YouTube channel video link in the description box on the top" (the credit comes first).
 * Every one was also measured for a drum's steady beat (a daff) and has none.
 */
const HALAL_VOCALS = 'Halal Vocals for Videos (Huzaifa Rizwan)';
const NOMAN_KHAN = 'Muhammad Noman Khan';

export const NASHEEDS: Nasheed[] = [
  {
    id: 'humming-relaxing',
    kind: 'humming',
    title: 'Relaxing Humming Nasheed (BGN-19)',
    names: {
      en: 'Relaxing humming',
      hi: 'सुकून भरी गुनगुनाहट',
      ur: 'پرسکون گنگناہٹ',
      ar: 'همهمة مريحة',
    },
    artist: HALAL_VOCALS,
    secs: 279,
    uri: 'asset:///nasheeds/humming-relaxing.m4a',
    source: 'https://www.youtube.com/watch?v=pCIs_sD2VeI',
    ...YOUTUBE_CC_BY,
    changes: SHORTENED('4 min 38 s'),
  },
  {
    id: 'humming-uplifting',
    kind: 'humming',
    title: 'Uplifting Background Nasheed (BGN-21)',
    names: {
      en: 'Uplifting humming',
      hi: 'उमंग भरी गुनगुनाहट',
      ur: 'ولولہ انگیز گنگناہٹ',
      ar: 'همهمة مبهجة',
    },
    artist: HALAL_VOCALS,
    secs: 337,
    uri: 'asset:///nasheeds/humming-uplifting.m4a',
    source: 'https://www.youtube.com/watch?v=AG8f2k2NrwI',
    ...YOUTUBE_CC_BY,
    changes: SHORTENED('5 min 36 s'),
  },
  {
    id: 'humming-calm',
    kind: 'humming',
    title: 'Calm Humming Nasheed (BGN-18)',
    names: {
      en: 'Calm humming',
      hi: 'धीमी गुनगुनाहट',
      ur: 'دھیمی گنگناہٹ',
      ar: 'همهمة هادئة',
    },
    artist: HALAL_VOCALS,
    secs: 144,
    uri: 'asset:///nasheeds/humming-calm.m4a',
    source: 'https://www.youtube.com/watch?v=pNAzTPVKTBg',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'humming-gentle',
    kind: 'humming',
    title: 'Relaxing Background Vocals (BGN-05)',
    names: {
      en: 'Gentle voices',
      hi: 'नर्म आवाज़ें',
      ur: 'نرم آوازیں',
      ar: 'أصوات ناعمة',
    },
    artist: HALAL_VOCALS,
    secs: 341,
    uri: 'asset:///nasheeds/humming-gentle.m4a',
    source: 'https://www.youtube.com/watch?v=tMRyAxNdBwg',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'mustafa-jaan-e-rehmat',
    kind: 'nasheed',
    title: 'Mustafa Jane Rehmat Pe Lakhon Salam',
    // The words are Imam Ahmad Raza Khan's (d. 1921), in the public domain.
    artist: `${NOMAN_KHAN}; words by Imam Ahmad Raza Khan`,
    language: 'Urdu',
    secs: 330,
    uri: 'asset:///nasheeds/mustafa-jaan-e-rehmat.m4a',
    source: 'https://www.youtube.com/watch?v=Vti1u-wDvog',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'darood-un-par',
    kind: 'nasheed',
    title: 'Darood Un Par Salam Un Par',
    artist: NOMAN_KHAN,
    language: 'Urdu',
    secs: 340,
    uri: 'asset:///nasheeds/darood-un-par.m4a',
    source: 'https://www.youtube.com/watch?v=zOacfqYB6xI',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'sarkar-e-do-alam',
    kind: 'nasheed',
    title: 'Sarkar e Do Alam (vocals only)',
    artist: `${NOMAN_KHAN}; words by Muhammad Sami Ullah Abbasi Sarim`,
    language: 'Urdu',
    secs: 260,
    uri: 'asset:///nasheeds/sarkar-e-do-alam.m4a',
    source: 'https://www.youtube.com/watch?v=EKOsn2ljW0Q',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'mere-pyare-muhammad',
    kind: 'nasheed',
    title: 'Mere Pyare Muhammad (no music)',
    artist: NOMAN_KHAN,
    language: 'Urdu',
    secs: 147,
    uri: 'asset:///nasheeds/mere-pyare-muhammad.m4a',
    source: 'https://www.youtube.com/watch?v=swybmz2O8OI',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'mustafa-mustafa',
    kind: 'nasheed',
    title: 'Mustafa Mustafa (complete)',
    artist: NOMAN_KHAN,
    language: 'Arabic',
    secs: 135,
    uri: 'asset:///nasheeds/mustafa-mustafa.m4a',
    source: 'https://www.youtube.com/watch?v=Cl8QZhXngmc',
    ...YOUTUBE_CC_BY,
    changes: TRIMMED,
  },
  {
    id: 'ya-rasulallah',
    kind: 'nasheed',
    title: 'Ya Rasulullah (vocal version, no music)',
    artist: 'Abbus Mirza, Kashiful Lisan',
    language: 'Arabic',
    secs: 242,
    uri: 'asset:///nasheeds/ya-rasulallah.m4a',
    source: 'https://www.youtube.com/watch?v=aEJ3Lfuf-IU',
    ...YOUTUBE_CC_BY,
    changes:
      'its quiet first seconds and the silence at its end cut, converted to AAC and its volume levelled',
  },
  {
    id: 'labbaik',
    kind: 'nasheed',
    title: 'Labbaik Allahumma Labbaik (Hajj talbiyah, second version)',
    artist: NOMAN_KHAN,
    language: 'Arabic',
    secs: 109,
    uri: 'asset:///nasheeds/labbaik.m4a',
    source: 'https://www.youtube.com/watch?v=56u4BoiUUig',
    ...YOUTUBE_CC_BY,
    changes:
      'the silence at its start shortened, faded out at its end, converted to AAC and its volume levelled',
  },
  {
    id: 'nightingale',
    kind: 'nature',
    title: 'Nightingale song',
    names: { en: 'Nightingale', hi: 'बुलबुल', ur: 'بلبل', ar: 'العندليب' },
    artist: 'Digweed1',
    secs: 240,
    uri: 'asset:///sounds/nightingale.m4a',
    source:
      'https://commons.wikimedia.org/wiki/File:Common_Nightingale%27s_song_1.ogg',
    archive:
      'https://commons.wikimedia.org/wiki/File:Common_Nightingale%27s_song_1.ogg',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'rain',
    kind: 'nature',
    title: 'Light rain and distant thunder',
    names: {
      en: 'Light rain',
      hi: 'हल्की बारिश',
      ur: 'ہلکی بارش',
      ar: 'مطر خفيف',
    },
    artist: 'kvgarlic',
    secs: 106,
    uri: 'asset:///sounds/rain.m4a',
    source: 'https://freesound.org/people/kvgarlic/sounds/349454/',
    archive:
      'https://commons.wikimedia.org/wiki/File:Light_Rain_Distant_Thunder_July_5th_2016.wav',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'stream',
    kind: 'nature',
    title: 'Snowmelt flowing into a lake',
    names: {
      en: 'Flowing water',
      hi: 'बहता पानी',
      ur: 'بہتا پانی',
      ar: 'ماء جارٍ',
    },
    artist: 'Extemporalist',
    secs: 240,
    uri: 'asset:///sounds/stream.m4a',
    source:
      'https://commons.wikimedia.org/wiki/File:Snowmelt_flowing_into_lake_at_Okanagan_Mountain_Provincial_Park.flac',
    archive:
      'https://commons.wikimedia.org/wiki/File:Snowmelt_flowing_into_lake_at_Okanagan_Mountain_Provincial_Park.flac',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'brook',
    kind: 'nature',
    title: 'Stream river water, up close',
    names: {
      en: 'Brook',
      hi: 'नदी की कल-कल',
      ur: 'ندی کی کل کل',
      ar: 'خرير الجدول',
    },
    artist: 'jackthemurray',
    secs: 65,
    uri: 'asset:///sounds/brook.m4a',
    source: 'https://freesound.org/people/jackthemurray/sounds/433589/',
    archive:
      'https://commons.wikimedia.org/wiki/File:433589_jackthemurray_stream-river-water-up-close.wav',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
];

/** A sound's name in the app's language. */
export const soundName = (n: Nasheed, lang: Lang) => n.names?.[lang] ?? n.title;

export const nasheedById = (id: string) =>
  NASHEEDS.find(n => n.id === id) ?? null;

/** BG_OWN: the user's own file (settings.screenSound); BG_NONE: silence. */
export const BG_OWN = 'own';
export const BG_NONE = 'none';
/** The sound a new install plays behind a live. */
export const BG_DEFAULT = 'humming-relaxing';
/** The levels the sound behind a live can play at; half by default, as it is a background. */
export const BG_VOLUMES = [0.25, 0.5, 0.75, 1] as const;
export const BG_VOLUME_DEFAULT = 0.5;

/** A saved choice of sound, or the default if the app no longer has that sound. */
export const knownBgSound = (id: string | undefined) =>
  id === BG_OWN || id === BG_NONE || (id && nasheedById(id)) ? id! : BG_DEFAULT;

/** The address of the sound to play behind a live without recitation, or null for none. */
export function bgSoundUri(
  s: Pick<Settings, 'bgSound' | 'screenSound'>,
): string | null {
  if (s.bgSound === BG_OWN) return s.screenSound?.uri ?? null;
  return nasheedById(s.bgSound)?.uri ?? null;
}

/** The nasheed playing behind the live, for the credits; null for none or the user's own file. */
export const bgNasheed = (s: Pick<Settings, 'bgSound'>) =>
  nasheedById(s.bgSound);

/** The credit CC BY asks for: title, artist, where it comes from, the licence, and the changes. */
export function nasheedCredit(n: Nasheed): string {
  return n.kind !== 'nature'
    ? [
        `Nasheed: "${n.title}" by ${n.artist}, ${n.source}`,
        `Licence: ${n.licence}, ${n.licenceUrl} (${
          n.changes ?? 'converted to AAC and its volume levelled'
        }; on repeat)`,
      ].join('\n')
    : [
        `Background sound: "${n.title}" by ${n.artist}, ${n.source}`,
        `Licence: ${n.licence} (public domain), ${n.licenceUrl} (a part of it made into a loop, converted to AAC and its volume levelled; on repeat)`,
      ].join('\n');
}
