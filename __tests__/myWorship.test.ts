import { dateKey } from '../src/islamic/format';
import {
  finish,
  isRead,
  khatmToday,
  newPlan,
  onDay,
  PAGE_MS,
  pagesOf,
  pageTurned,
  pageVerses,
  readTo,
} from '../src/islamic/khatm';
import {
  addDays,
  changeQaza,
  fullDays,
  isDue,
  lastDays,
  markOn,
  percent,
  prayedOn,
  prayerDay,
  qazaOf,
  qazaTotal,
  SALAH,
  setDay,
  setSalah,
  tapSalah,
} from '../src/islamic/salah';
import type { Khatm, PrayerData, SalahLog } from '../src/islamic/types';
import {
  NISAB,
  readNumber,
  RECEIVERS,
  TOLA,
  Zakat,
  zakat,
  ZAKAT_RULES,
} from '../src/islamic/zakat';

const day = (n: number) => new Date(2027, 1, n, 15, 0);

describe('Quran plan', () => {
  it('shares the pages out over the days, to the last page on the last day', () => {
    for (const style of ['indopak', 'madani'] as const)
      for (const days of [7, 30, 40]) {
        let k: Khatm = {
          plan: newPlan(style, days, 0, day(1)),
          finished: [],
        };
        let next = 1;
        for (let d = 1; d <= days; d++) {
          const today = khatmToday(k.plan!, day(d));
          expect(today.day).toBe(d);
          expect(today.from).toBe(next);
          expect(today.done).toBe(false);
          k = readTo(k, today.to, day(d));
          expect(khatmToday(k.plan!, day(d)).done).toBe(true);
          next = today.to + 1;
        }
        expect(next - 1).toBe(pagesOf(style));
        expect(isRead(k.plan!)).toBe(true);
      }
  });

  it('keeps the share of the day while it is read, and spreads a missed day', () => {
    let k: Khatm = { plan: newPlan('indopak', 30, 0, day(1)), finished: [] };
    const first = khatmToday(k.plan!, day(1));
    k = readTo(k, 5, day(1));
    const half = khatmToday(k.plan!, day(1));
    expect([half.from, half.to]).toEqual([first.from, first.to]);
    expect(half.readToday).toBe(5);
    // Nothing more that day, nothing the next: the third day starts at page 6.
    const third = khatmToday(k.plan!, day(3));
    expect(third.from).toBe(6);
    expect(third.to - third.from + 1).toBe(Math.ceil((610 - 5) / 28));
  });

  it('goes on after its last day, a day at a time', () => {
    const plan = { ...newPlan('madani', 7, 0, day(1)), read: 600 };
    const t = khatmToday(plan, day(12));
    expect(t.late).toBe(true);
    expect([t.from, t.to]).toEqual([601, 604]);
  });

  it('can be set back, and finished', () => {
    let k: Khatm = { plan: newPlan('indopak', 30, 0, day(1)), finished: [] };
    k = readTo(k, 21, day(1));
    k = readTo(k, 10, day(2));
    expect(khatmToday(k.plan!, day(2)).from).toBe(11);
    k = readTo(k, 9999, day(2));
    expect(k.plan!.read).toBe(610);
    k = finish(k, day(2));
    expect(k).toEqual({ plan: null, finished: [dateKey(day(2))] });
  });

  it('counts a page of the book only when it was read and is the next one', () => {
    const k: Khatm = { plan: newPlan('indopak', 30, 3, day(1)), finished: [] };
    expect(pageTurned(k, 'indopak', 4, 5, PAGE_MS, day(1))?.plan?.read).toBe(4);
    expect(pageTurned(k, 'indopak', 4, 5, 3000, day(1))).toBeNull();
    expect(pageTurned(k, 'indopak', 9, 10, PAGE_MS, day(1))).toBeNull();
    expect(pageTurned(k, 'indopak', 4, 3, PAGE_MS, day(1))).toBeNull();
    expect(pageTurned(k, 'madani', 4, 5, PAGE_MS, day(1))).toBeNull();
    expect(
      pageTurned(
        { plan: null, finished: [] },
        'indopak',
        1,
        2,
        PAGE_MS,
        day(1),
      ),
    ).toBeNull();
  });

  it('names the verses of its pages, one share ending where the next begins', () => {
    expect(pageVerses('madani', 1, 604)).toEqual({
      first: { surah: 1, ayah: 1 },
      last: { surah: 114, ayah: 6 },
    });
    expect(pageVerses('madani', 1, 1).last).toEqual({ surah: 1, ayah: 7 });
    expect(pageVerses('madani', 2, 2)).toEqual({
      first: { surah: 2, ayah: 1 },
      last: { surah: 2, ayah: 5 },
    });
  });

  it('starts a new day from what was read by then', () => {
    const plan = { ...newPlan('indopak', 30, 0, day(1)), read: 30 };
    expect(onDay(plan, day(1))).toBe(plan);
    expect(onDay(plan, day(2)).today).toEqual({
      key: dateKey(day(2)),
      from: 30,
    });
  });
});

describe('prayer record', () => {
  const empty: SalahLog = { days: {}, qaza: {} };
  const key = dateKey(day(10));

  it('ticks and unticks a prayer', () => {
    let log = tapSalah(empty, key, 'Fajr');
    expect(markOn(log, key, 'Fajr')).toBe('done');
    log = setSalah(log, key, 'Asr', 'jamaat');
    expect(prayedOn(log, key)).toBe(2);
    log = tapSalah(tapSalah(log, key, 'Fajr'), key, 'Asr');
    expect(log.days).toEqual({});
  });

  it('adds a missed prayer to those to make up, and takes one off when made up', () => {
    let log = setSalah(empty, key, 'Fajr', 'missed');
    expect(qazaOf(log, 'Fajr')).toBe(1);
    log = changeQaza(log, 'Fajr', -1);
    expect(qazaTotal(log)).toBe(0);
    log = changeQaza(log, 'Fajr', -1);
    expect(qazaTotal(log)).toBe(0);
    // It was prayed after all: the next one missed is still counted.
    log = setSalah(log, key, 'Fajr', 'done');
    log = setSalah(log, key, 'Fajr', 'missed');
    expect(qazaOf(log, 'Fajr')).toBe(1);
  });

  it('adds old prayers, with the witr or without', () => {
    const log = addDays(empty, 30, true);
    expect(qazaTotal(log)).toBe(180);
    expect(qazaTotal(addDays(log, 354, false))).toBe(180 + 354 * 5);
  });

  it('never loses a missed prayer with the old days it drops', () => {
    let log = setSalah(empty, dateKey(new Date(2025, 0, 1)), 'Isha', 'missed');
    for (let i = 0; i < 405; i++)
      log = setSalah(log, dateKey(new Date(2026, 0, 1 + i)), 'Fajr', 'done');
    expect(Object.keys(log.days)).toHaveLength(400);
    expect(log.days['01-01-2025']).toBeUndefined();
    expect(qazaOf(log, 'Isha')).toBe(1);
  });

  it('counts full days in a row, and days without prayer do not break them', () => {
    let log = empty;
    for (const d of [7, 9]) log = setDay(log, dateKey(day(d)), 'done');
    log = setDay(log, dateKey(day(8)), 'excused');
    expect(fullDays(log, day(10))).toBe(3);
    log = setDay(log, key, 'jamaat');
    expect(fullDays(log, day(10))).toBe(4);
    expect(qazaTotal(log)).toBe(0);
    log = setSalah(log, dateKey(day(9)), 'Asr', 'missed');
    expect(fullDays(log, day(10))).toBe(1);
    expect(percent(log, day(10), 30)).toBe(93);
    expect(percent(empty, day(10), 30)).toBeNull();
  });

  it('starts a new day with Fajr, not at midnight', () => {
    const data = {
      timings: {
        Fajr: '05:40',
        Dhuhr: '12:30',
        Asr: '16:10',
        Maghrib: '18:05',
        Isha: '19:25',
      },
    } as unknown as PrayerData;
    const time = (h: number, m: number) => new Date(2027, 2, 1, h, m);
    expect(dateKey(prayerDay(data, time(1, 15)))).toBe('28-02-2027');
    expect(isDue('Isha', data, time(1, 15))).toBe(true);
    expect(dateKey(prayerDay(data, time(5, 40)))).toBe('01-03-2027');
    expect(isDue('Fajr', data, time(5, 40))).toBe(true);
    expect(isDue('Dhuhr', data, time(5, 40))).toBe(false);
    expect(dateKey(prayerDay(null, time(3, 0)))).toBe('28-02-2027');
    expect(dateKey(prayerDay(null, time(4, 0)))).toBe('01-03-2027');
  });

  it('lists the last days across a month', () => {
    const days = lastDays(new Date(2027, 2, 3), 14).map(dateKey);
    expect(days[0]).toBe('18-02-2027');
    expect(days[13]).toBe('03-03-2027');
    expect(new Set(days).size).toBe(14);
    expect(SALAH).toHaveLength(5);
  });
});

describe('zakat', () => {
  const none: Zakat = {
    goldPrice: 0,
    silverPrice: 0,
    gold: 0,
    silver: 0,
    cash: 0,
    owed: 0,
    goods: 0,
    other: 0,
    debts: 0,
  };

  it('is what Abu Dawud 1573 says: 5 of 200 dirhams, half of 20 dinars', () => {
    const silver = zakat(
      { ...none, silverPrice: 1, silver: NISAB.subcontinent.silver },
      'subcontinent',
      'silver',
    );
    expect(silver.due / NISAB.subcontinent.silver).toBeCloseTo(5 / 200, 10);
    const gold = zakat(
      { ...none, goldPrice: 1, gold: NISAB.arab.gold },
      'arab',
      'silver',
    );
    // Gold alone goes by its own nisab, whichever was chosen.
    expect(gold.onlyGold).toBe(true);
    expect(gold.due / NISAB.arab.gold).toBeCloseTo(0.5 / 20, 10);
  });

  it('is nothing below the nisab, and takes debts off', () => {
    const z = { ...none, silverPrice: 100, cash: 70000 };
    expect(zakat(z, 'subcontinent', 'silver').due).toBe(1750);
    expect(zakat({ ...z, cash: 61235 }, 'subcontinent', 'silver').due).toBe(0);
    expect(zakat({ ...z, debts: 20000 }, 'subcontinent', 'silver').due).toBe(0);
    expect(zakat({ ...z, debts: 90000 }, 'subcontinent', 'silver').total).toBe(
      0,
    );
  });

  it('adds up gold, silver, money, loans and goods', () => {
    const r = zakat(
      {
        goldPrice: 9000,
        silverPrice: 100,
        gold: (50 * 22) / 24,
        silver: 10 * TOLA,
        cash: 100000,
        owed: 20000,
        goods: 50000,
        other: 10000,
        debts: 30000,
      },
      'subcontinent',
      'silver',
    );
    const total = 412500 + 11664 + 100000 + 20000 + 50000 + 10000 - 30000;
    expect(r.total).toBeCloseTo(total, 6);
    expect(r.due).toBeCloseTo(total * 0.025, 6);
  });

  it('asks for a price it needs rather than guess', () => {
    expect(zakat({ ...none, cash: 1e6 }, 'arab', 'silver').need).toBe('silver');
    const gold = { ...none, gold: 10, cash: 5, silverPrice: 90 };
    expect(zakat(gold, 'arab', 'silver').need).toBe('gold');
    expect(zakat(gold, 'arab', 'silver').due).toBe(0);
  });

  it('reads numbers as they are typed', () => {
    expect(readNumber('1,25,000.50')).toBe(125000.5);
    expect(readNumber('१२,५००')).toBe(12500);
    expect(readNumber('۱۲۳')).toBe(123);
    expect(readNumber('١٢٫٥')).toBe(12.5);
    expect(readNumber('')).toBe(0);
    expect(readNumber('.')).toBe(0);
  });

  it('has its rules in every language, each with a source', () => {
    for (const r of ZAKAT_RULES) {
      expect(r.refs.length).toBeGreaterThan(0);
      for (const l of ['en', 'hi', 'ur', 'ar'] as const)
        expect(r.text[l].length).toBeGreaterThan(20);
    }
    expect(RECEIVERS).toHaveLength(8);
  });
});
