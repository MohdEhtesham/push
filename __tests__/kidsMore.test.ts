/**
 * The rest of the children's corner: the forty hadiths, the qaida, the Arabic words, the games,
 * the colouring sheets, and the day's stars.
 */
jest.mock('react-native-svg', () => ({}));

import { dateKey } from '../src/islamic/format';
import { azanNo, hifzItem } from '../src/islamic/hifz';
import { LESSONS, LETTERS, surahVerses } from '../src/islamic/kids';
import {
  ANBIYA_PAIRS,
  BOLO_PAIRS,
  mixed,
  newFind,
  newMissing,
  newPairs,
  ORDERS,
  PAIR_SETS,
} from '../src/islamic/kidsGames';
import { HADITH_AR, SAY, WORDS_AR } from '../src/islamic/kidsLesson';
import {
  cardKey,
  DEEDS,
  nextRank,
  rankOf,
  starsOn,
  streak,
  toggleDeed,
  toggleLearnt,
  totalStars,
  weekOf,
} from '../src/islamic/kidsLog';
import { PAINTS, PICTURES } from '../src/islamic/kidsPictures';
import { letterHeard, QAIDA } from '../src/islamic/kidsQaida';
import { meaningOf, WORD_GROUPS, WORDS } from '../src/islamic/kidsWords';
import { mushafVerse } from '../src/islamic/mushaf';
import { normalizeArabic, SURAHS } from '../src/islamic/quranText';

const LANGS = ['en', 'hi', 'ur', 'ar'] as const;
const ARABIC = /[ء-ي]/;
const NOT_HINDI = /[A-Za-z؀-ۿﭐ-﷿ﹰ-﻿]/;
const hindiOnly = (s: string) => !NOT_HINDI.test(s.replace(/ﷺ/g, ''));

/** The same random numbers every time. */
const seeded = (seed: number) => () =>
  (seed = (seed * 16807) % 2147483647) / 2147483647;

const lesson = (id: string) => LESSONS.find(l => l.id === id)!;

describe('the new lessons', () => {
  test('have forty short hadiths, each with its Arabic, reading, meaning and source', () => {
    const cards = lesson('hadisein').cards;
    expect(cards).toHaveLength(40);
    expect(new Set(cards.map(c => c.ar)).size).toBe(40);
    for (const c of cards) {
      expect([c.title, ARABIC.test(c.ar ?? '')]).toEqual([c.title, true]);
      expect([c.title, !!c.say, c.refs?.length, c.text.length]).toEqual([
        c.title,
        true,
        1,
        2,
      ]);
    }
  });

  test('name the 25 prophets, and no Arabic is missing', () => {
    expect(lesson('anbiya').cards).toHaveLength(25);
    for (const [k, v] of [
      ...Object.entries(HADITH_AR),
      ...Object.entries(SAY),
      ...Object.entries(WORDS_AR),
    ])
      expect([k, ARABIC.test(v)]).toEqual([k, true]);
    // A key that is not in the data would leave a card without its Arabic.
    for (const l of LESSONS)
      for (const c of l.cards)
        if ('ar' in c) expect([c.title, !!c.ar]).toEqual([c.title, true]);
  });

  test('play only verses there are', () => {
    for (const l of LESSONS)
      for (const { listen, title } of l.cards) {
        if (!listen || 'sound' in listen) continue;
        for (const a of listen.ayahs)
          expect([title, a <= SURAHS[listen.surah - 1].ayahs]).toEqual([
            title,
            true,
          ]);
      }
    expect(hifzItem('hifz/3/0/2/1', 3)).toEqual({
      surah: 0,
      ayah: azanNo('fajr'),
      time: 1,
    });
  });
});

describe('the qaida and the words', () => {
  test('the qaida reads in Hindi, each item once in its part', () => {
    for (const p of QAIDA) {
      for (const s of [p.title, ...p.text, ...p.items.map(i => i.say)])
        expect([p.id, s, hindiOnly(s)]).toEqual([p.id, s, true]);
      expect(new Set(p.items.map(i => i.ar)).size).toBe(p.items.length);
    }
    // The letters whose names open surahs, and no others.
    expect(LETTERS.filter(l => letterHeard(l.ch)).map(l => l.ch)).toHaveLength(
      14,
    );
    for (const l of LETTERS) {
      const h = letterHeard(l.ch);
      if (h)
        expect([l.ch, normalizeArabic(h.ar).includes(l.ch)]).toEqual([
          l.ch,
          true,
        ]);
    }
  });

  test('every word has its reading and meanings, and is in the verse it names', () => {
    expect(WORDS.length).toBeGreaterThan(95);
    // Long a is a small mark in the Quran's spelling, and prayer and zakat have a waw.
    const plain = (s: string) =>
      normalizeArabic(
        // Joiners and marks of the mushaf's own font.
        s.replace(/[\u034F\u08D3-\u08FF]/g, '').replace(/\u0670/g, 'ا'),
      )
        .replace(/[ةه]/g, 'ه')
        .replace(/ا+/g, 'ا')
        .replace(/\s+/g, ' ');
    const SPELT: Record<string, string> = {
      صَلَاة: 'صلواه',
      زَكَاة: 'زكواه',
      // The mushaf sets the hamza of the wolf as a mark of its own.
      ذِئْب: 'ذيب',
    };
    for (const x of WORDS) {
      expect([x.ar, hindiOnly(x.say + x.hi)]).toEqual([x.ar, true]);
      for (const lang of LANGS) expect(meaningOf(x, lang)).toBeTruthy();
      if (!x.verse) continue;
      const verse = mushafVerse('madani', x.verse.surah, x.verse.ayah);
      const has = plain(verse).includes(SPELT[x.ar] ?? plain(x.ar));
      expect([x.ar, x.verse, has]).toEqual([x.ar, x.verse, true]);
    }
    for (const g of WORD_GROUPS)
      expect(new Set(g.words.map(x => x.ar)).size).toBe(g.words.length);
  });
});

describe('the games', () => {
  test('find the letter: ten letters, each among six different ones', () => {
    const asks = newFind(seeded(5));
    expect(new Set(asks.map(a => a.letter.ch)).size).toBe(10);
    for (const { letter, options } of asks) {
      expect(new Set(options.map(o => o.ch)).size).toBe(6);
      expect(options).toContain(letter);
    }
  });

  test('pairs: twelve cards, two of each, none that would match two', () => {
    for (const set of PAIR_SETS)
      for (let s = 1; s < 30; s++) {
        const cards = newPairs(set, seeded(s));
        expect(cards).toHaveLength(12);
        for (let p = 0; p < 6; p++)
          expect(cards.filter(c => c.pair === p)).toHaveLength(2);
        expect(new Set(cards.map(c => c.text)).size).toBe(12);
      }
    for (const [a, b] of [...ANBIYA_PAIRS, ...BOLO_PAIRS])
      expect([a, hindiOnly(a + b)]).toEqual([a, true]);
  });

  test('order: never given already in order', () => {
    for (const o of ORDERS) {
      expect(new Set(o.items).size).toBe(o.items.length);
      expect(o.items.length).toBeGreaterThanOrEqual(3);
      if (!o.surah) expect(o.items.every(hindiOnly)).toBe(true);
      const order = mixed(o.items.length, seeded(11));
      expect([...order].sort((a, b) => a - b)).toEqual(
        o.items.map((_, i) => i),
      );
      expect(order.some((x, i) => x !== i)).toBe(true);
    }
  });

  test('the missing word is one of four, and only it is right', () => {
    for (let s = 1; s < 60; s++)
      for (const q of newMissing(seeded(s))) {
        expect(q.words.join(' ')).toBe(
          surahVerses(q.surah)[q.ayah - 1].split(/\s+/).join(' '),
        );
        expect(q.options).toHaveLength(4);
        const plain = q.options.map(normalizeArabic);
        expect(new Set(plain).size).toBe(4);
        expect(q.options.filter(o => q.words.includes(o))).toEqual([
          q.words[q.gap],
        ]);
      }
  });
});

test('the colouring sheets have closed areas and names', () => {
  expect(new Set(PICTURES.map(p => p.id)).size).toBe(PICTURES.length);
  for (const p of PICTURES) {
    for (const lang of LANGS) expect(p.title[lang]).toBeTruthy();
    expect(p.areas.length).toBeGreaterThanOrEqual(8);
    for (const d of p.areas) {
      expect([p.id, d, /^M.*Z$/.test(d)]).toEqual([p.id, d, true]);
      expect(d).not.toMatch(/NaN|undefined/);
    }
  }
  expect(new Set(PAINTS).size).toBe(PAINTS.length);
});

describe("the day's stars", () => {
  const today = new Date(2026, 11, 25);

  test('are ticked and unticked, and add up', () => {
    const on = dateKey(today);
    const before = dateKey(new Date(2026, 11, 24));
    let days = toggleDeed({}, on, 'fajr');
    days = toggleDeed(days, on, 'quran');
    days = toggleDeed(days, before, 'fajr');
    expect(starsOn(days, on)).toBe(2);
    expect(totalStars(days)).toBe(3);
    expect(streak(days, today)).toBe(2);
    days = toggleDeed(days, on, 'fajr');
    days = toggleDeed(days, on, 'quran');
    expect(days).toEqual({ [before]: ['fajr'] });
    // Today is not over: yesterday's row still counts.
    expect(streak(days, today)).toBe(1);
    expect(streak(days, new Date(2026, 11, 27))).toBe(0);
  });

  test('of long ago are dropped, the oldest first', () => {
    let days = {};
    for (let i = 0; i < 410; i++)
      days = toggleDeed(days, dateKey(new Date(2025, 0, 1 + i)), 'fajr');
    expect(Object.keys(days)).toHaveLength(400);
    expect(starsOn(days, dateKey(new Date(2025, 0, 10)))).toBe(0);
    expect(starsOn(days, dateKey(new Date(2025, 0, 11)))).toBe(1);
    expect(starsOn(days, dateKey(new Date(2025, 0, 410)))).toBe(1);
  });

  test('show the week that ends today, and give ranks', () => {
    const week = weekOf(today);
    expect(week).toHaveLength(7);
    expect(week[6].getDate()).toBe(25);
    expect(week[0].getDate()).toBe(19);
    expect(rankOf(0).from).toBe(0);
    expect(rankOf(120).from).toBe(100);
    expect(nextRank(120)?.from).toBe(300);
    expect(nextRank(100000)).toBeNull();
    for (const d of DEEDS)
      for (const l of LANGS) expect(d.title[l]).toBeTruthy();
  });

  test('what is learnt is ticked and unticked', () => {
    const k = cardKey('kalime', 'x');
    expect(toggleLearnt(toggleLearnt([], k), k)).toEqual([]);
  });
});
