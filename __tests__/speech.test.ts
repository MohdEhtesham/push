import { LIBRARY } from '../src/islamic/library';
import {
  hasOtherScript,
  numberWords,
  speechLines,
  spokenText,
} from '../src/islamic/speech';

test('numbers are read as Hindi words', () => {
  expect(numberWords(0)).toBe('शून्य');
  expect(numberWords(40)).toBe('चालीस');
  expect(numberWords(99)).toBe('निन्यानवे');
  expect(numberWords(309)).toBe('तीन सौ नौ');
  expect(numberWords(1445)).toBe('एक हज़ार चार सौ पैंतालीस');
  expect(numberWords(124000)).toBe('एक लाख चौबीस हज़ार');
  expect(spokenText('१२ लोग').trim()).toBe('बारह  लोग');
  expect(spokenText('1,24,000').trim()).toBe('एक लाख चौबीस हज़ार');
  expect(spokenText('10, 20')).toContain(',');
});

test('the salutation is said in full, and izafat hyphens are spaces', () => {
  expect(speechLines(['नबी-ए-करीम ﷺ ने फ़रमाया।'])).toEqual([
    {
      text: 'नबी ए करीम सल्लल्लाहु अलैहि वसल्लम ने फ़रमाया',
      shown: 'नबी ए करीम सल्लल्लाहु अलैहि वसल्लम ने फ़रमाया।',
      pause: 750,
      para: 0,
    },
  ]);
});

test('lines end at sentences, and other scripts are left out', () => {
  const l = speechLines(['पहला वाक्य। दूसरा, "hello" वाक्य!', '', 'आख़िरी']);
  expect(l.map(x => [x.text, x.para])).toEqual([
    ['पहला वाक्य', 0],
    ['दूसरा वाक्य', 0],
    ['आख़िरी', 2],
  ]);
  expect(speechLines(['only English 😀 …'])).toEqual([]);
  expect(hasOtherScript('नमस्ते hello')).toBe(true);
  expect(hasOtherScript('नमस्ते ﷺ।')).toBe(false);
});

test('every story of the library gives clean lines, and no word is lost', () => {
  for (const book of LIBRARY)
    for (const w of book.waqiat) {
      const paras = [w.title, ...w.paras, w.lesson];
      const lines = speechLines(paras);
      expect(new Set(lines.map(l => l.para)).size).toBe(paras.length);
      for (const l of lines) {
        expect(l.text).toMatch(/^[\u0900-\u097F\u200C\u200D ]+$/);
        expect(l.text).not.toMatch(/[।॥०-९]| {2}/);
        expect(l.text.split(' ').length).toBeLessThanOrEqual(15);
        // On a video: the same words, with their punctuation.
        expect(l.shown.replace(/[।॥.!?؟…,،;؛:]/g, '')).toBe(l.text);
      }
      const count = (s: string) =>
        (s.match(/[\u0900-\u0963\u0970-\u097F\u200C\u200D]+/g) ?? []).length;
      expect(lines.reduce((n, l) => n + l.text.split(' ').length, 0)).toBe(
        paras.reduce((n, p) => n + count(spokenText(p)), 0),
      );
    }
});
