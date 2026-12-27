/**
 * The library of stories (src/islamic/library): every story complete, every source a real verse
 * range or hadith number, every picture drawn.
 */
jest.mock('react-native-svg', () => ({}));

import { findWaqiat, LIBRARY, waqiaById } from '../src/islamic/library';
import { sectionOf } from '../src/islamic/library/refs';
import { HADITH_BOOKS, SURAHS } from '../src/islamic/quranText';
import { BOOK_NAMES } from '../src/islamic/i18n';

const all = LIBRARY.flatMap(b => b.waqiat.map(w => ({ book: b, w })));

describe('the library of stories', () => {
  test('has nine books and every story in full', () => {
    expect(LIBRARY.map(b => b.id)).toEqual([
      'anbiya',
      'adam',
      'seerat',
      'shaan',
      'sahaba',
      'khawateen',
      'hadith',
      'ibrat',
      'bachche',
    ]);
    expect(all.length).toBeGreaterThanOrEqual(140);
    for (const b of LIBRARY) {
      expect(b.waqiat.length).toBeGreaterThan(5);
      const ids = b.waqiat.map(w => w.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const l of ['en', 'hi', 'ur', 'ar'] as const) {
        expect(b.title[l]).toBeTruthy();
        expect(b.sub[l]).toBeTruthy();
      }
    }
    for (const { w } of all) {
      expect([w.id, w.paras.length >= 4]).toEqual([w.id, true]);
      for (const p of w.paras) expect(p.trim().length).toBeGreaterThan(20);
      expect(w.title.trim()).toBeTruthy();
      expect(w.lesson.trim().length).toBeGreaterThan(20);
      expect([w.id, w.refs.length > 0]).toEqual([w.id, true]);
    }
  });

  test('is written in Hindi only: no Latin or Arabic letters slip in (ﷺ aside)', () => {
    for (const { w } of all) {
      for (const text of [w.title, w.lesson, ...w.paras]) {
        expect([w.id, /[A-Za-z]/.test(text)]).toEqual([w.id, false]);
        const arabic = text.replace(/ﷺ/g, '').match(/[؀-ۿﭐ-﷿ﹰ-﻿]/);
        expect([w.id, arabic?.[0] ?? null]).toEqual([w.id, null]);
      }
    }
  });

  test('every verse it names is in its surah', () => {
    for (const { w } of all) {
      for (const r of w.refs) {
        if (!('surah' in r)) continue;
        const s = SURAHS[r.surah - 1];
        expect([w.id, r.surah, !!s]).toEqual([w.id, r.surah, true]);
        expect(r.from).toBeGreaterThanOrEqual(1);
        expect(r.to).toBeGreaterThanOrEqual(r.from);
        expect([w.id, r.surah, r.to <= s.ayahs]).toEqual([w.id, r.surah, true]);
      }
    }
  });

  test('every hadith it names is in its book, and opens in its chapter', () => {
    for (const { w } of all) {
      for (const r of w.refs) {
        if (!('book' in r)) continue;
        const book = HADITH_BOOKS.find(b => b.key === r.book);
        expect([w.id, r.book, !!book && !!BOOK_NAMES[r.book]]).toEqual([
          w.id,
          r.book,
          true,
        ]);
        expect(r.n).toBeGreaterThanOrEqual(1);
        expect(r.n).toBeLessThanOrEqual(book!.total);
        // Only Muslim numbers its hadiths differently from hadith-api.
        if (r.book !== 'muslim') expect(r.n).toBe(r.no);
        expect(r.section).toBe(sectionOf(r.book, r.n));
        // Sunan Ibn Majah's introduction is the one chapter the app does not open.
        if (!(r.book === 'ibnmajah' && r.n < 267))
          expect([w.id, r.book, r.no, r.section > 0]).toEqual([
            w.id,
            r.book,
            r.no,
            true,
          ]);
      }
    }
  });

  test('names the books of the Seerah the same way every time', () => {
    const texts = new Set(
      all.flatMap(({ w }) =>
        w.refs.filter(r => 'text' in r).map(r => (r as { text: string }).text),
      ),
    );
    expect([...texts].sort()).toEqual(
      [
        'तबक़ात इब्न साद',
        'मुसनद अहमद (हदीस-ए-सलमान फ़ारसी)',
        'सीरत इब्न हिशाम',
      ].sort(),
    );
  });

  test('finds stories by words of their titles, with or without nukta', () => {
    const ids = (q: string) =>
      findWaqiat(q).map(x => `${x.book.id}/${x.waqia.id}`);
    expect(ids('मिक़राज नहीं है')).toEqual([]);
    expect(ids('')).toEqual([]);
    expect(ids('  चींटी ')).toContain('bachche/cheenti');
    expect(ids('हजरत इदरीस')).toEqual(['anbiya/idris']);
    expect(ids('ग़ार में')).toContain('hadith/ghaar-teen');
    expect(ids('गार में')).toEqual(ids('ग़ार में'));
  });

  test('finds a story by its book and id, and nothing for a wrong one', () => {
    const found = waqiaById('hadith', 'ghaar-teen');
    expect(found?.waqia.title).toBe('ग़ार में बंद तीन आदमी');
    expect(found?.index).toBe(0);
    expect(waqiaById('hadith', 'nope')).toBeNull();
    expect(waqiaById('nope', 'ghaar-teen')).toBeNull();
  });
});

describe('the pictures of the library', () => {
  test('every story and every book has one', () => {
    jest.resetModules();
    jest.doMock('react-native-svg', () => ({}));
    const { hasWaqiaArt } = require('../src/islamic/components/WaqiaArt');
    for (const b of LIBRARY) {
      expect([b.id, hasWaqiaArt(b.art)]).toEqual([b.id, true]);
      for (const w of b.waqiat)
        expect([w.id, w.art, hasWaqiaArt(w.art)]).toEqual([w.id, w.art, true]);
    }
  });
});
