/**
 * The children's corner (src/islamic/kids.ts, quiz.ts, hifz.ts): every lesson complete, every
 * source real, every question with one right answer.
 */
jest.mock('react-native-svg', () => ({}));

import { hifzItem, hifzQueue } from '../src/islamic/hifz';
import {
  KIDS_SURAHS,
  LESSONS,
  letterForms,
  LETTERS,
  letterVowels,
  RAKATS,
  surahVerses,
} from '../src/islamic/kids';
import { KALIMAS_AR } from '../src/islamic/kidsArabic';
import { sectionOf, WaqiaRef } from '../src/islamic/library/refs';
import { newRound, QUIZ, QUIZ_TOPICS, ROUND } from '../src/islamic/quiz';
import {
  BISMILLAH,
  HADITH_BOOKS,
  normalizeArabic,
  SURAHS,
} from '../src/islamic/quranText';
import { parseItemId } from '../src/islamic/recitation';

const LANGS = ['en', 'hi', 'ur', 'ar'] as const;
const NOT_HINDI = /[A-Za-z؀-ۿﭐ-﷿ﹰ-﻿]/;
const hindiOnly = (s: string) => !NOT_HINDI.test(s.replace(/ﷺ/g, ''));

const checkRefs = (of: string, refs: WaqiaRef[]) => {
  for (const r of refs) {
    if ('surah' in r) {
      expect([of, r.from >= 1 && r.to >= r.from]).toEqual([of, true]);
      expect([of, r.to <= SURAHS[r.surah - 1].ayahs]).toEqual([of, true]);
    } else if ('book' in r) {
      const book = HADITH_BOOKS.find(b => b.key === r.book);
      expect([of, r.n <= (book?.total ?? 0)]).toEqual([of, true]);
      expect([of, r.no, sectionOf(r.book, r.n) > 0]).toEqual([of, r.no, true]);
      if (r.book !== 'bukhari' && r.book !== 'muslim')
        expect([of, r.no, !!r.grade]).toEqual([of, r.no, true]);
    }
  }
};

describe('the letters', () => {
  test('are the 28, each once, with a word that starts with it', () => {
    expect(LETTERS).toHaveLength(28);
    expect(new Set(LETTERS.map(l => l.ch)).size).toBe(28);
    for (const l of LETTERS) {
      for (const lang of LANGS) expect(l.name[lang]).toBeTruthy();
      const first = l.word[0].replace(/[أإآ]/, 'ا');
      expect([l.ch, first]).toEqual([l.ch, l.ch]);
      expect(hindiOnly(l.say)).toBe(true);
    }
  });

  test('join as they are written', () => {
    expect(letterForms('ب')).toEqual(['ب', 'بـ', 'ـبـ', 'ـب']);
    // Six letters never join the one after them.
    expect(LETTERS.filter(l => letterForms(l.ch)[1] === l.ch)).toHaveLength(6);
    expect(letterForms('د')).toEqual(['د', 'د', 'ـد', 'ـد']);
    for (const l of LETTERS) expect(new Set(letterVowels(l.ch)).size).toBe(3);
  });
});

describe('the lessons', () => {
  test('are whole: names in four languages, Hindi text, real sources', () => {
    expect(new Set(LESSONS.map(l => l.id)).size).toBe(LESSONS.length);
    for (const l of LESSONS) {
      for (const lang of LANGS) {
        expect(l.title[lang]).toBeTruthy();
        expect(l.sub[lang]).toBeTruthy();
      }
      expect(l.cards.length).toBeGreaterThanOrEqual(6);
      // The list on the page is keyed by them.
      expect(new Set(l.cards.map(c => c.title)).size).toBe(l.cards.length);
      for (const c of l.cards) {
        for (const s of [c.title, ...(c.say ? [c.say] : []), ...c.text])
          expect([c.title, hindiOnly(s)]).toEqual([c.title, true]);
        expect([c.title, c.text.join('').length > 5]).toEqual([c.title, true]);
        if (c.say) expect([c.title, !!c.ar]).toEqual([c.title, true]);
        checkRefs(c.title, c.refs ?? []);
      }
    }
  });

  test('has the six kalimas, each in Arabic with its reading', () => {
    const cards = LESSONS.find(l => l.id === 'kalime')!.cards;
    expect(cards.map(c => c.ar)).toEqual(KALIMAS_AR);
    expect(cards.every(c => !!c.say)).toBe(true);
    expect(KALIMAS_AR).toHaveLength(6);
  });

  test("adds up the day's rakats", () => {
    expect(RAKATS).toHaveLength(5);
    for (const r of RAKATS) {
      const sum = r.parts.reduce((n, p) => n + parseInt(p, 10), 0);
      expect([r.name, sum]).toEqual([r.name, r.total]);
    }
    const farz = RAKATS.flatMap(r => r.parts).filter(p => p.includes('फ़र्ज़'));
    expect(farz.reduce((n, p) => n + parseInt(p, 10), 0)).toBe(17);
  });
});

describe('the short surahs', () => {
  test('have every verse in the app, the bismillah apart', () => {
    for (const n of KIDS_SURAHS) {
      const verses = surahVerses(n);
      expect([n, verses.length]).toEqual([n, SURAHS[n - 1].ayahs]);
      for (const v of verses) expect(v.trim().length).toBeGreaterThan(2);
      // Compared without the vowel marks: copies differ in the order of stacked ones.
      const first = normalizeArabic(verses[0]);
      const starts = first.startsWith(normalizeArabic(BISMILLAH));
      expect([n, starts]).toEqual([n, n === 1]);
    }
  });

  test('play each verse as many times as chosen, apart from the live recitation', () => {
    const queue = hifzQueue(4, 112, [1, 2], 3);
    expect(queue.map(i => hifzItem(i.id, 4))).toEqual([
      { surah: 112, ayah: 1, time: 1 },
      { surah: 112, ayah: 1, time: 2 },
      { surah: 112, ayah: 1, time: 3 },
      { surah: 112, ayah: 2, time: 1 },
      { surah: 112, ayah: 2, time: 2 },
      { surah: 112, ayah: 2, time: 3 },
    ]);
    expect(queue[3].url).toMatch(/112002\.mp3$/);
    expect(hifzItem(queue[0].id, 5)).toBeNull();
    expect(parseItemId(queue[0].id)).toBeNull();
  });
});

describe('the quiz', () => {
  test('has four different answers to each question, in Hindi, with real sources', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(100);
    expect(new Set(QUIZ.map(x => x.ask)).size).toBe(QUIZ.length);
    for (const x of QUIZ) {
      expect(new Set(x.answers).size).toBe(4);
      for (const s of [x.ask, x.why, ...x.answers])
        expect([x.id, hindiOnly(s)]).toEqual([x.id, true]);
      checkRefs(x.id, x.refs);
    }
    for (const topic of QUIZ_TOPICS)
      expect(QUIZ.filter(x => x.topic === topic.id).length).toBeGreaterThan(5);
  });

  test('a round shuffles questions and answers and loses none', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const round = newRound('all', random);
    expect(round).toHaveLength(ROUND);
    expect(new Set(round.map(r => r.q.id)).size).toBe(ROUND);
    for (const { q, options } of round)
      expect([...options].sort()).toEqual([...q.answers].sort());
    // The right answer is not always in the same place.
    expect(
      new Set(round.map(r => r.options.indexOf(r.q.answers[0]))).size,
    ).toBeGreaterThan(1);
    expect(newRound('sahaba', random).every(r => r.q.topic === 'sahaba')).toBe(
      true,
    );
  });
});

test('every lesson has its picture', () => {
  const { hasWaqiaArt } = require('../src/islamic/components/WaqiaArt');
  for (const l of LESSONS)
    expect([l.id, hasWaqiaArt(l.art)]).toEqual([l.id, true]);
  for (const a of [
    'letters',
    'write',
    'qaida',
    'words',
    'quran',
    'stars',
    'quiz',
    'find',
    'pairs',
    'order',
    'missing',
    'colours',
    'sitare',
  ])
    expect(hasWaqiaArt(a)).toBe(true);
});
