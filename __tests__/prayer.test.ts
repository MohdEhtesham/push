import { defaultAdjust, monthStart, toHijri } from '../src/islamic/hijri';
import { skyPhase } from '../src/islamic/components/HomeSky';
import { inCountry, searchLangs } from '../src/islamic/geocode';
import { translate, StringKey } from '../src/islamic/i18n';
import {
  clockIn,
  prayerDay,
  prayerInstants,
  spotOf,
} from '../src/islamic/prayerCalc';
import {
  changeQaza,
  counts,
  EMPTY_LOG,
  fastMark,
  nextFastEvent,
  qazaLeft,
  ramadanDays,
  ramadanNow,
  tapFast,
  tapNight,
  trackedYear,
} from '../src/islamic/ramadan';
import { reminderList, REMINDERS_DEFAULT } from '../src/islamic/reminders';
import type { PrayerKey } from '../src/islamic/types';

/** A place on the clock of the machine running the test, as the user's place is on the phone's. */
const HERE = {
  lat: 26.85,
  lon: -new Date(2027, 1, 9).getTimezoneOffset() / 4,
  tz: null,
};
const KARACHI_HANAFI = { method: 1, school: 1 as const, adjust: -1 };
const t = (key: StringKey, vars?: Record<string, string | number>) =>
  translate('en', key, vars);
const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

describe('prayer times worked out on the phone', () => {
  // Aladhan's answers for these places, method and school (December 2026).
  const REF: [string, number, number, string, Date, number, 0 | 1, string][] = [
    [
      'Lucknow',
      26.85,
      80.95,
      'Asia/Kolkata',
      new Date(2027, 1, 15),
      1,
      1,
      '05:25 06:43 12:20 16:21 17:58 19:16',
    ],
    [
      'Makkah',
      21.42,
      39.83,
      'Asia/Riyadh',
      new Date(2027, 1, 15),
      4,
      0,
      '05:34 06:52 12:35 15:51 18:18 20:18',
    ],
    [
      'New York',
      40.71,
      -74.01,
      'America/New_York',
      new Date(2027, 5, 21),
      2,
      1,
      '03:45 05:25 12:58 18:12 20:31 22:11',
    ],
  ];
  const KEYS: PrayerKey[] = [
    'Fajr',
    'Sunrise',
    'Dhuhr',
    'Asr',
    'Maghrib',
    'Isha',
  ];

  it.each(REF)(
    'agrees with Aladhan for %s',
    (_, lat, lon, tz, date, method, school, want) => {
      const { timings } = prayerDay({ lat, lon, tz }, date, {
        method,
        school,
        adjust: 0,
      });
      want.split(' ').forEach((w, i) => {
        expect(Math.abs(mins(timings[KEYS[i]]) - mins(w))).toBeLessThanOrEqual(
          KEYS[i] === 'Asr' ? 2 : 1,
        );
      });
    },
  );

  it('has real, ordered times through the year, also far north', () => {
    for (const lat of [26.85, 51.5, 59.9, 69.6]) {
      for (let m = 0; m < 12; m++) {
        const at = prayerInstants(
          { lat, lon: 15, tz: 'UTC' },
          new Date(2027, m, 15),
          {
            method: 3,
            school: 0,
            adjust: 0,
          },
        );
        const list = KEYS.map(k => at[k].getTime());
        expect(list.some(isNaN)).toBe(false);
        // Where the sun hardly rises in winter, Asr has no place before sunset.
        if (lat < 66) expect([...list].sort((a, b) => a - b)).toEqual(list);
      }
    }
  });

  it('shows a moment on the clock of the place', () => {
    const d = new Date(Date.UTC(2027, 1, 8, 18, 30));
    expect(clockIn('Asia/Kolkata', d)).toBe('00:00');
    expect(clockIn('Asia/Karachi', d)).toBe('23:30');
  });

  it('needs coordinates: a city not yet looked up has no times', () => {
    expect(
      spotOf({ mode: 'city', city: 'Lucknow', country: 'India' }),
    ).toBeNull();
    expect(spotOf({ mode: 'gps', lat: 1, lon: 2, tz: 'Asia/Kolkata' })).toEqual(
      { lat: 1, lon: 2, tz: 'Asia/Kolkata' },
    );
    expect(spotOf(null)).toBeNull();
  });
});

describe('Hijri calendar', () => {
  it('knows the Umm al-Qura dates', () => {
    expect(toHijri(new Date(2025, 5, 26), 0)).toEqual({
      day: 1,
      month: 1,
      year: 1447,
    });
    expect(toHijri(new Date(2026, 1, 18), 0)).toEqual({
      day: 1,
      month: 9,
      year: 1447,
    });
    expect(toHijri(new Date(2027, 1, 8), 0)).toEqual({
      day: 1,
      month: 9,
      year: 1448,
    });
    expect(toHijri(new Date(2027, 1, 10, 23, 59), 0)).toEqual({
      day: 3,
      month: 9,
      year: 1448,
    });
  });

  it('is a day later where the moon is sighted later', () => {
    expect(defaultAdjust('Asia/Kolkata')).toBe(-1);
    expect(defaultAdjust('Asia/Riyadh')).toBe(0);
    expect(monthStart(1448, 9, -1)).toEqual(new Date(2027, 1, 9));
    expect(toHijri(new Date(2027, 1, 9), -1)).toEqual({
      day: 1,
      month: 9,
      year: 1448,
    });
  });

  it('counts every day once, without a gap, for fifty years', () => {
    let before = toHijri(new Date(2025, 5, 26), 0);
    for (let i = 1; i < 18000; i++) {
      const h = toHijri(new Date(2025, 5, 26 + i), 0);
      const next = h.day === before.day + 1 && h.month === before.month;
      const turn =
        h.day === 1 && before.day >= 29 && h.month === (before.month % 12) + 1;
      if (!next && !turn) throw new Error(JSON.stringify([before, h]));
      before = h;
    }
  });
});

describe('Ramadan', () => {
  it('counts the days to it, and the fasts in it', () => {
    expect(ramadanNow(new Date(2026, 11, 25), -1)).toMatchObject({
      year: 1448,
      day: 0,
      daysLeft: 46,
    });
    expect(ramadanNow(new Date(2027, 1, 9), -1)).toMatchObject({
      day: 1,
      daysLeft: 0,
    });
    // After it, the next year's.
    expect(ramadanNow(new Date(2027, 3, 1), -1)).toMatchObject({
      year: 1449,
      day: 0,
    });
    expect(trackedYear(new Date(2026, 11, 25), -1)).toBe(1447);
    expect(trackedYear(new Date(2027, 1, 12), -1)).toBe(1448);
  });

  it('counts down to the end of sehri, then iftar, then the next sehri', () => {
    const days = ramadanDays(new Date(2027, 1, 9), HERE, KARACHI_HANAFI);
    expect(days).toHaveLength(30);
    const min = 60 * 1000;
    expect(
      nextFastEvent(days, new Date(days[0].sehri.getTime() - min)),
    ).toMatchObject({ kind: 'sehri', n: 1 });
    expect(
      nextFastEvent(days, new Date(days[0].sehri.getTime() + min)),
    ).toMatchObject({ kind: 'iftar', n: 1 });
    expect(
      nextFastEvent(days, new Date(days[0].iftar.getTime() + min)),
    ).toMatchObject({ kind: 'sehri', n: 2 });
    expect(
      nextFastEvent(days, new Date(days[29].iftar.getTime() + min)),
    ).toBeNull();
  });

  it('keeps fasts, tarawih and what is to make up', () => {
    let log = tapFast(EMPTY_LOG, 1448, 1);
    log = tapFast(tapFast(log, 1448, 2), 1448, 2);
    log = tapNight(log, 1448, 1);
    expect(counts(log, 1448)).toEqual({ kept: 1, missed: 1, nights: 1 });
    expect(qazaLeft(log)).toBe(1);
    log = changeQaza(log, 1);
    expect(qazaLeft(log)).toBe(2);
    log = changeQaza(changeQaza(changeQaza(log, -1), -1), -1);
    expect(qazaLeft(log)).toBe(0);
    // Unmarking a fast already made up does not hide the next one missed.
    log = tapFast(log, 1448, 2);
    expect(fastMark(log, 1448, 2)).toBeUndefined();
    log = tapFast(tapFast(log, 1448, 5), 1448, 5);
    expect(qazaLeft(log)).toBe(1);
    expect(EMPTY_LOG).toEqual({ years: {}, qaza: 0 });
  });
});

describe('reminders', () => {
  const on = { ...REMINDERS_DEFAULT, on: true };
  const list = (r: typeof on, now: Date, days: number) =>
    reminderList(r, HERE, KARACHI_HANAFI, 'en', t, now, days);

  it('are none when off, and five a day when on', () => {
    expect(list(REMINDERS_DEFAULT, new Date(2027, 0, 5), 2)).toEqual([]);
    const two = list(on, new Date(2027, 0, 5), 2);
    expect(two).toHaveLength(10);
    expect(two.map(i => i.sound).slice(0, 5)).toEqual([
      'fajr',
      'azan',
      'azan',
      'azan',
      'azan',
    ]);
    expect(two[0].title).toBe('Time for Fajr');
    expect([...two].sort((a, b) => a.at - b.at)).toEqual(two);
  });

  it('leave out what is over, and prayers switched off', () => {
    const noon = prayerInstants(
      HERE,
      new Date(2027, 0, 5),
      KARACHI_HANAFI,
    ).Dhuhr;
    const after = new Date(noon.getTime() + 5 * 60 * 1000);
    expect(list(on, after, 1).map(i => i.title)).toEqual([
      'Time for Asr',
      'Time for Maghrib',
      'Time for Isha',
    ]);
    const some = {
      ...on,
      modes: { ...on.modes, Asr: 'off' as const, Isha: 'notify' as const },
    };
    expect(list(some, after, 1).map(i => i.sound)).toEqual(['azan', 'notify']);
  });

  it('come before a prayer too, and on Friday name Jumuah', () => {
    const friday = list({ ...on, before: 10 }, new Date(2027, 0, 8), 1);
    expect(friday).toHaveLength(10);
    expect(friday[2].title).toBe("Jumu'ah in 10 minutes");
    expect(friday[3].at - friday[2].at).toBe(10 * 60 * 1000);
  });

  it('bring sehri and iftar in Ramadan only', () => {
    const first = list(on, new Date(2027, 1, 9), 1);
    expect(first.map(i => i.title)).toEqual([
      'Time for sehri',
      'Time for Fajr',
      'Time for Dhuhr',
      'Time for Asr',
      'Time for iftar',
      'Time for Isha',
    ]);
    expect(first[1].at - first[0].at).toBe(45 * 60 * 1000);
    expect(first[1].text).toBe('Sehri is over');
    expect(
      list(on, new Date(2027, 1, 8), 1).some(i => i.title === 'Time for sehri'),
    ).toBe(false);
  });
});

describe('finding a city', () => {
  it('knows the country by its name, short name, or in Hindi and Urdu', () => {
    const lucknow = {
      latitude: 1,
      longitude: 1,
      country: 'India',
      country_code: 'IN',
    };
    for (const c of ['India', ' india ', 'IN', 'भारत', 'انڈیا'])
      expect(inCountry(lucknow, c)).toBe(true);
    expect(inCountry(lucknow, 'Canada')).toBe(false);
    expect(inCountry(lucknow, '')).toBe(false);
    const dubai = {
      latitude: 1,
      longitude: 1,
      country: 'United Arab Emirates',
      country_code: 'AE',
    };
    for (const c of ['UAE', 'U.A.E.', 'यूएई'])
      expect(inCountry(dubai, c)).toBe(true);
  });

  it('searches in the language of the letters typed', () => {
    expect(searchLangs('Lucknow')).toEqual(['en']);
    expect(searchLangs('लखनऊ')).toEqual(['hi']);
    expect(searchLangs('لکھنؤ')).toEqual(['ur', 'ar']);
  });
});

describe('the sky on the home screen', () => {
  const day = {
    Fajr: '05:47',
    Sunrise: '07:11',
    Dhuhr: '12:22',
    Asr: '15:54',
    Maghrib: '17:31',
    Isha: '18:55',
  };
  const at = (h: number, m: number) =>
    skyPhase(day, new Date(2026, 11, 25, h, m));

  it('follows the prayer times through the day', () => {
    expect(at(3, 0)).toBe('night');
    expect(at(5, 50)).toBe('fajr');
    expect(at(7, 30)).toBe('fajr');
    expect(at(7, 31)).toBe('day');
    expect(at(15, 53)).toBe('day');
    expect(at(16, 0)).toBe('asr');
    expect(at(17, 6)).toBe('maghrib');
    expect(at(18, 54)).toBe('maghrib');
    expect(at(18, 55)).toBe('night');
  });

  it('has an ordinary day before the location is known', () => {
    expect(skyPhase(null, new Date(2026, 11, 25, 12, 0))).toBe('day');
    expect(skyPhase(null, new Date(2026, 11, 25, 23, 0))).toBe('night');
  });
});
