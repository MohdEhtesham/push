/**
 * Live to YouTube from the app itself (native LiveStreamModule).
 *
 * The stream carries the app's own window and the recitation player's own sound, and nothing
 * else: no microphone, no notifications, no other app. So no other streaming app is needed, and
 * the phone's volume does not matter. A video live carries video files from the phone instead,
 * on repeat, in a vertical picture (useVideoLiveStream); a screen live carries the phone's
 * screen, whatever app is in front, with the sound apps play.
 */
import { useEffect, useRef, useState } from 'react';
import type { LiveTo, Settings } from './types';
import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Rationale,
} from 'react-native';

/** How a video of other proportions fills the vertical picture (VideoFileSource.Fit). */
export type VideoFit = 'blur' | 'fill' | 'whole';
export type VideoFile = { uri: string; name: string };

type StartOptions = {
  long: number;
  short: number;
  portrait: boolean;
  bitrate: number;
  fps: number;
  background: string;
  /** A video live: the files (content:// addresses) instead of the app's window. */
  videos?: string[];
  fit?: VideoFit;
  phoneSound?: boolean;
  /**
   * YouTube's dual format (the app's window or a video live): the vertical picture goes here,
   * and a horizontal copy of it (the same size, turned) to the main address.
   */
  verticalUrl?: string;
  /** A screen live: the phone's screen (after requestScreen) instead of videos. */
  screen?: boolean;
  /** One more stream of the same picture, to Facebook. */
  facebookUrl?: string;
};

type Native = {
  start(url: string, options: StartOptions): Promise<void>;
  stop(): void;
  pickVideos(): Promise<VideoFile[] | null>;
  requestScreen(title: string, text: string, quiet: boolean): Promise<boolean>;
  quietAllowed(): Promise<boolean>;
  /** Missing from builds made before it was added. */
  setQuiet?(on: boolean): Promise<boolean>;
  openQuietSettings(): void;
  /** Missing in a build made before Dec 25, 2026. */
  soundOut?(): Promise<{ volume: number; speaker: boolean }>;
  setOrientation(mode: 'portrait' | 'landscape' | 'auto'): void;
};

const Native: Native | undefined = NativeModules.LiveStream;

/** Android 8 has the window copy the stream is made of. */
export const liveSupported =
  Platform.OS === 'android' &&
  Number(Platform.Version) >= 26 &&
  Native !== undefined;

/** Android 10 copies the sound apps play, which a screen live carries. */
export const screenSupported = liveSupported && Number(Platform.Version) >= 29;

/**
 * Gets a screen live ready: asks for the audio permission (Android counts copying the sound
 * apps play as audio recording; the microphone is never used, and without it the live is
 * silent), then Android's own screen-sharing dialog. True once the screen copy is ready;
 * `title` and `text` are the notification shown while it runs. `quiet`: Do Not Disturb while
 * the screen is live, so notifications and calls stay off it (needs quietAllowed).
 */
export async function requestScreen(
  title: string,
  text: string,
  quiet: boolean,
  ask: Rationale,
) {
  if (!Native || !screenSupported) return false;
  await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ask,
  ).catch(() => null);
  return Native.requestScreen(title, text, quiet);
}

/** Whether the user gave the app Do Not Disturb access (once, in Android's settings). */
export const quietAllowed = () =>
  Native ? Native.quietAllowed() : Promise.resolve(false);

/**
 * What may keep the app's sound from the YouTube app, which takes only the microphone: the sound
 * goes to earphones or Bluetooth ('away'), or is turned low ('low'); null when neither.
 */
export async function soundTrouble(): Promise<'away' | 'low' | null> {
  if (!Native?.soundOut) return null;
  try {
    const { volume, speaker } = await Native.soundOut();
    return !speaker ? 'away' : volume < 0.6 ? 'low' : null;
  } catch {
    return null;
  }
}

/** Opens Android's list of apps with Do Not Disturb access. */
export const openQuietSettings = () => Native?.openQuietSettings();

/**
 * Do Not Disturb on or off for a live the YouTube app makes of the phone's screen (needs
 * quietAllowed). Resolves whether it is on.
 */
export const setQuiet = (on: boolean): Promise<boolean> =>
  Native?.setQuiet ? Native.setQuiet(on) : Promise.resolve(false);

/**
 * The shape of a live of the app's window: one stream, upright or sideways, or both at once in
 * YouTube's dual format (the window upright to the vertical key, a horizontal copy of it to the
 * usual key: the way to the Shorts feed).
 */
export type LiveShape = 'vertical' | 'horizontal' | 'dual';

/**
 * Holds the app upright (vertical, dual) or sideways (horizontal) while the calling screen is
 * up, so the window the live copies has the stream's shape; null leaves it free. Let go after.
 */
export function useOrientation(shape: LiveShape | null) {
  useEffect(() => {
    if (!shape || !Native) return;
    Native.setOrientation(shape === 'horizontal' ? 'landscape' : 'portrait');
    return () => Native.setOrientation('auto');
  }, [shape]);
}

/** YouTube's ingest over TLS: the stream key does not travel in the clear. */
export const YOUTUBE_INGEST = 'rtmps://a.rtmps.youtube.com:443/live2/';

/**
 * Where to stream: a YouTube stream key goes to YouTube's ingest; a whole rtmp:// or rtmps://
 * address (another service, or a test server) is used as it is. Null when there is nothing.
 */
export function liveUrl(keyOrUrl: string): string | null {
  const s = keyOrUrl.trim();
  if (!s) return null;
  if (/^rtmps?:\/\//i.test(s)) return s;
  return YOUTUBE_INGEST + s.replace(/\s+/g, '');
}

/**
 * Where a live of the app's window in `shape` goes: the usual key's address and, in dual format,
 * the vertical key's. Both null when a key it needs is missing, or when the two keys are the
 * same (two streams cannot share one).
 */
export function windowTargets(
  shape: LiveShape,
  key: string,
  verticalKey: string,
): { url: string | null; verticalUrl: string | null } {
  const url = liveUrl(key);
  if (shape !== 'dual') return { url, verticalUrl: null };
  const verticalUrl = liveUrl(verticalKey);
  return url && verticalUrl && url !== verticalUrl
    ? { url, verticalUrl }
    : { url: null, verticalUrl: null };
}

/** Facebook's ingest (Live Producer → Streaming software); it takes RTMPS only. */
export const FACEBOOK_INGEST = 'rtmps://live-api-s.facebook.com:443/rtmp/';

/** Where a Facebook stream key goes; a whole rtmp(s):// address is used as it is. */
export function facebookUrl(keyOrUrl: string): string | null {
  const s = keyOrUrl.trim();
  if (!s) return null;
  if (/^rtmps?:\/\//i.test(s)) return s;
  return FACEBOOK_INGEST + s.replace(/\s+/g, '');
}

/** A Facebook stream key (they start with FB-), which must not go to YouTube's ingest. */
export const looksLikeFacebookKey = (key: string) => /^\s*FB-/i.test(key);

/** Where a live of the app's window goes, from the settings. */
export type LiveDest = {
  shape: LiveShape;
  key: string;
  verticalKey: string;
  to: LiveTo;
  fbKey: string;
};

export const liveDest = (s: Settings): LiveDest => ({
  shape: s.liveShape,
  key: s.liveKey,
  verticalKey: s.liveKeyVertical,
  to: s.liveTo,
  fbKey: s.fbKey,
});

/** Facebook has no dual format: a live only to Facebook is upright instead. */
export const shapeFor = (shape: LiveShape, to: LiveTo): LiveShape =>
  to === 'facebook' && shape === 'dual' ? 'vertical' : shape;

/**
 * The addresses of a live of the app's window: the main stream's (YouTube's, or Facebook's in a
 * live only to Facebook), the vertical one's in dual format, and Facebook's as one more stream
 * when it goes to both. The shape is the one the live goes out in. Null addresses as in
 * windowTargets when a key is missing.
 */
export function liveTargets(d: LiveDest): {
  url: string | null;
  verticalUrl: string | null;
  facebookUrl: string | null;
  shape: LiveShape;
} {
  const shape = shapeFor(d.shape, d.to);
  const fb = d.to === 'youtube' ? null : facebookUrl(d.fbKey);
  if (d.to === 'facebook')
    return { url: fb, verticalUrl: null, facebookUrl: null, shape };
  const yt = windowTargets(shape, d.key, d.verticalKey);
  return { ...yt, facebookUrl: yt.url ? fb : null, shape };
}

/** How many streams a live sends at once (for its data and upload speed). */
export function streamCount(d: Pick<LiveDest, 'shape' | 'to'>): number {
  if (d.to === 'facebook') return 1;
  return (d.shape === 'dual' ? 2 : 1) + (d.to === 'both' ? 1 : 0);
}

/**
 * What is wrong with the keys of a live to `d`, as a message's key; null when nothing. YouTube's
 * keys as in liveKeyProblem; a Facebook key pasted where YouTube's goes is caught, as it would
 * only be refused by YouTube.
 */
export function liveDestProblem(
  d: LiveDest,
): ReturnType<typeof liveKeyProblem> | 'liveNeedFbKey' | 'liveKeyIsFb' {
  if (d.to !== 'youtube' && !facebookUrl(d.fbKey)) return 'liveNeedFbKey';
  if (d.to === 'facebook') return null;
  const shape = shapeFor(d.shape, d.to);
  if (
    looksLikeFacebookKey(d.key) ||
    (shape === 'dual' && looksLikeFacebookKey(d.verticalKey))
  )
    return 'liveKeyIsFb';
  return liveKeyProblem(shape, d.key, d.verticalKey);
}

/** What is wrong with the keys for a live in `shape`, as a message's key; null when nothing. */
export function liveKeyProblem(
  shape: LiveShape,
  key: string,
  verticalKey: string,
): 'liveNeedKey' | 'videoNeedKeys' | 'liveKeysSame' | null {
  if (shape !== 'dual') return liveUrl(key) ? null : 'liveNeedKey';
  const url = liveUrl(key);
  const verticalUrl = liveUrl(verticalKey);
  if (!url || !verticalUrl) return 'videoNeedKeys';
  return url === verticalUrl ? 'liveKeysSame' : null;
}

/** The short side of the stream: 720p, clear enough for the mushaf's small print. */
export const LIVE_SHORT = 720;
export const LIVE_FPS = 30;
export const LIVE_AUDIO_BITRATE = 128_000;

export type LiveQuality = 'hd' | 'saver';

/**
 * The picture's bits per second. YouTube asks 1.5 to 4 Mbps for 720p at 30 fps: HD sits well
 * inside, the data saver at the bottom, still clear for pages that mostly stand still.
 */
export const LIVE_BITRATES: Record<LiveQuality, number> = {
  hd: 3_000_000,
  saver: 1_500_000,
};

/** Internet data a live uses in an hour, picture and sound, in GB, to one decimal. */
export function gbPerHour(quality: LiveQuality, streams = 1): number {
  const bitsPerSecond = (LIVE_BITRATES[quality] + LIVE_AUDIO_BITRATE) * streams;
  return Math.round((bitsPerSecond * 3600) / 8 / 1e8) / 10;
}

/** The upload speed a live needs, in Mbps, to one decimal: what it sends, and a quarter more. */
export function uploadMbps(quality: LiveQuality, streams = 1): number {
  const bitsPerSecond =
    (LIVE_BITRATES[quality] + LIVE_AUDIO_BITRATE) * streams * 1.25;
  return Math.round(bitsPerSecond / 1e5) / 10;
}

/**
 * The stream's size for a screen of w × h: the screen's proportions, the short side 720, the
 * long side a multiple of 16 (as video encoders want), at most 1920.
 */
export function streamSize(w: number, h: number) {
  const portrait = h > w;
  const ratio = Math.max(w, h) / Math.max(1, Math.min(w, h));
  const long = Math.min(
    1920,
    Math.max(LIVE_SHORT, Math.round((LIVE_SHORT * ratio) / 16) * 16),
  );
  return { long, short: LIVE_SHORT, portrait };
}

export type LiveState = 'off' | 'connecting' | 'live' | 'retrying' | 'failed';

/** In a live of several streams, the one a state comes from (LiveStreamModule.kt). */
export type LiveLink = 'vertical' | 'horizontal' | 'youtube' | 'facebook';

/** The name of one of the streams, as a message's key. */
export const linkLabel = (link: LiveLink) =>
  link === 'vertical'
    ? 'liveLinkVertical'
    : link === 'horizontal'
    ? 'liveLinkHorizontal'
    : link === 'facebook'
    ? 'liveLinkFacebook'
    : 'liveLinkYoutube';

/**
 * The message for a stream the service keeps refusing: Facebook's when it is Facebook's stream
 * (or the only one, in a live only to Facebook), else YouTube's (`youtube`: the plain live's or
 * the video live's message).
 */
export function refusedMessage(
  link: LiveLink | null,
  to: LiveTo,
  youtube: 'liveRefused' | 'videoRefused',
): 'liveRefused' | 'videoRefused' | 'liveRefusedFb' {
  return link === 'facebook' || (to === 'facebook' && !link)
    ? 'liveRefusedFb'
    : youtube;
}

/**
 * The reason while retrying when the internet works but YouTube keeps closing the stream: a
 * wrong key, or no stream ready for it in YouTube Studio (one that has ended does not start
 * again by itself). Set by LiveStreamModule.kt.
 */
export const LIVE_REFUSED = 'refused';

/**
 * Streams the app's window to `url` while the component is mounted (null: no stream). The state
 * follows the connection; retry() starts again after a failure. With a shape, the stream has the
 * screen's proportions in that shape (see useOrientation, which turns the app to match);
 * without one, the screen's as it is. In dual format (with `verticalUrl`), two streams: 720 ×
 * 1280 to `verticalUrl` and 1280 × 720 to `url`, the window fitted into each; `link` then says
 * which stream a state comes from.
 */
export function useLiveStream(
  url: string | null,
  screen: { width: number; height: number },
  background: string,
  bitrate: number,
  shape?: LiveShape,
  verticalUrl?: string | null,
  /** One more stream of the same picture, to Facebook. */
  facebook?: string | null,
) {
  const dual = shape === 'dual' && Boolean(verticalUrl);
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const [w, h] =
    shape === 'horizontal'
      ? [long, short]
      : shape === 'vertical'
      ? [short, long]
      : [screen.width, screen.height];
  // The size is the one the stream starts with: turning the phone later is letterboxed.
  return useStream(
    // Dual format without its vertical key: no stream (the screens check the keys first).
    shape === 'dual' && !dual ? null : url,
    () => ({
      ...(dual ? VERTICAL : streamSize(w, h)),
      bitrate,
      fps: LIVE_FPS,
      background,
      ...(dual && verticalUrl ? { verticalUrl } : null),
      ...(facebook ? { facebookUrl: facebook } : null),
    }),
    `${background} ${bitrate} ${shape ?? ''} ${dual ? verticalUrl : ''} ${
      facebook ?? ''
    }`,
  );
}

/**
 * Forgets the stream key when the calling live screen goes, if it streamed: the next live asks
 * for the key again. Copying it means opening YouTube Studio → Go live → Stream, and opening
 * that page is what gets YouTube's next stream ready (one that has ended does not start again
 * by itself, so a second live with the same key used to go nowhere).
 */
export function useForgetKeyAfter(streamed: boolean, forget: () => void) {
  const ref = useRef(forget);
  ref.current = forget;
  useEffect(() => (streamed ? () => ref.current() : undefined), [streamed]);
}

/**
 * A vertical live, 720 × 1280 (9:16): the shape of a phone held upright, which YouTube shows in
 * its vertical (Shorts) feed.
 */
export const VERTICAL = { long: 1280, short: LIVE_SHORT, portrait: true };

/** A horizontal video live, 1280 × 720 (16:9): an ordinary live. */
export const HORIZONTAL = { long: 1280, short: LIVE_SHORT, portrait: false };

/** Lets the user choose videos on the phone; null when nothing was chosen. */
export function pickVideos(): Promise<VideoFile[] | null> {
  return Native ? Native.pickVideos() : Promise.resolve(null);
}

export type VideoLiveSetup = {
  /** The stream's address (null: no stream); the horizontal one in dual format. */
  url: string | null;
  /** YouTube's dual format: the vertical picture goes here, a horizontal copy to `url`. */
  verticalUrl: string | null;
  /** One more stream of the same video, to Facebook. */
  facebookUrl?: string | null;
  /** One stream, horizontal (otherwise vertical). */
  horizontal: boolean;
  /** The phone's screen (after requestScreen) instead of the videos. */
  screen: boolean;
  videos: VideoFile[];
  fit: VideoFit;
  phoneSound: boolean;
  bitrate: number;
};

/**
 * A video live while the component is mounted: the videos one after the other, on repeat (or
 * the phone's screen), in the shape `setup` says. Besides the connection, `video` tells which
 * video plays and the last error of one that could not be played, `ended` that the user
 * stopped the screen copy from Android's controls, and `noSound` that a screen live is silent
 * because Android would not let the phone's sound be copied.
 */
export function useVideoLiveStream(setup: VideoLiveSetup) {
  const { url, verticalUrl, horizontal, screen, fit, phoneSound, bitrate } =
    setup;
  const facebook = setup.facebookUrl ?? null;
  const uris = screen ? [] : setup.videos.map(v => v.uri);
  const live = useStream(
    url,
    () => ({
      ...(horizontal && !verticalUrl ? HORIZONTAL : VERTICAL),
      bitrate,
      fps: LIVE_FPS,
      background: '#000000',
      fit,
      phoneSound,
      ...(screen ? { screen } : { videos: uris }),
      ...(verticalUrl ? { verticalUrl } : null),
      ...(facebook ? { facebookUrl: facebook } : null),
    }),
    [
      facebook ?? '',
      ...uris,
      fit,
      phoneSound,
      bitrate,
      verticalUrl ?? '',
      horizontal,
      screen,
    ].join('\n'),
  );
  const [video, setVideo] = useState<{ index: number; error: string | null }>({
    index: 0,
    error: null,
  });
  const [ended, setEnded] = useState(false);
  const [noSound, setNoSound] = useState(false);
  useEffect(() => {
    if (!url || !Native) return;
    const emitter = new NativeEventEmitter(NativeModules.LiveStream);
    const sub = emitter.addListener(
      'LiveStreamVideo',
      (e: {
        state: 'playing' | 'error' | 'ended' | 'nosound';
        index: number;
        message: string | null;
      }) => {
        if (e.state === 'ended') setEnded(true);
        else if (e.state === 'nosound') setNoSound(true);
        else
          setVideo(v =>
            e.state === 'playing'
              ? { index: e.index, error: null }
              : { index: e.index, error: e.message ?? v.error ?? '' },
          );
      },
    );
    return () => sub.remove();
  }, [url]);
  return { ...live, video, ended, noSound };
}

/**
 * The stream itself: started with `options()` once mounted, and again when `url` or `key`
 * (everything in the options that may change, written out) changes.
 */
function useStream(
  url: string | null,
  options: () => StartOptions,
  key: string,
) {
  const [state, setState] = useState<LiveState>('off');
  const [reason, setReason] = useState<string | null>(null);
  const [link, setLink] = useState<LiveLink | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url || !Native) return;
    const emitter = new NativeEventEmitter(NativeModules.LiveStream);
    const sub = emitter.addListener(
      'LiveStreamState',
      (e: {
        state: LiveState | 'stopped';
        reason: string | null;
        link?: LiveLink | null;
      }) => {
        setState(e.state === 'stopped' ? 'off' : e.state);
        setReason(e.reason);
        setLink(e.link ?? null);
      },
    );
    setState('connecting');
    setReason(null);
    setLink(null);
    // A moment for the stage to be drawn, so the stream opens on it.
    const id = setTimeout(() => {
      Native.start(url, options()).catch((err: Error) => {
        setState('failed');
        setReason(err.message);
      });
    }, 600);
    return () => {
      clearTimeout(id);
      sub.remove();
      Native.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key, attempt]);

  return { state, reason, link, retry: () => setAttempt(a => a + 1) };
}
