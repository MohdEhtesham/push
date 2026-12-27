import type { WaqiaRef } from './refs';

/**
 * One story of the library, written for this app in Hindi to be read out: told from the Quran
 * and the hadith books (Bukhari and Muslim first; others only as Al-Albani graded them), and,
 * where they are the only source, from the books of the Seerah, which the text then names.
 * Nothing is added that the sources do not say.
 */
export type Waqia = {
  id: string;
  /** In Hindi. */
  title: string;
  /** Its picture (WaqiaArt). */
  art: string;
  /** The story, paragraph by paragraph. */
  paras: string[];
  /** What it teaches, in a line or two. */
  lesson: string;
  refs: WaqiaRef[];
};
