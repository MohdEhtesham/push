import { NativeModules } from 'react-native';

/**
 * Pictures of a verse, a hadith, a dua or a story's name (android/app/.../PictureModule.kt): made
 * on the phone from a card on the screen (components/ShareCard.tsx), kept in the phone's
 * Pictures folder, and sent to WhatsApp, Instagram or any other app.
 */

type NativePicture = {
  make(
    id: string,
    width: number,
    height: number,
    name: string,
  ): Promise<string>;
  share(uri: string, text: string): void;
};
const Native: NativePicture | undefined = NativeModules.Picture;

export type PictureError = 'old' | 'gone' | 'picture' | 'full';

export const pictureError = (e: unknown): PictureError => {
  const code = (e as { code?: string } | null)?.code;
  return code === 'old' || code === 'gone' || code === 'full'
    ? code
    : 'picture';
};

export const picture = {
  /** Not in an app built before this was added. */
  available: Boolean(Native),
  make: (id: string, width: number, height: number, name: string) =>
    Native
      ? Native.make(id, width, height, name)
      : Promise.reject(Object.assign(new Error('gone'), { code: 'gone' })),
  share: (uri: string, text = '') => Native?.share(uri, text),
};
