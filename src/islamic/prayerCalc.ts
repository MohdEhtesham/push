import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
} from 'adhan';
import { dateKey, deviceTimezone } from './format';
import { RAMADAN, toHijri } from './hijri';
import type { Place, PrayerData, PrayerKey } from './types';

/**
 * Prayer times worked out on the phone (Adhan JS, MIT), so they need no internet and the user's
 * location goes nowhere. Checked against Aladhan's for nine cities through the year: within a
 * minute, but for Asr far from the equator, where these are the closer to the sun's real height.
 */

/** A place whose times can be worked out: a city has been looked up (geocode.ts). */
export type Spot = { lat: number; lon: number; tz: string | null };

export function spotOf(place: Place | null): Spot | null {
  if (!place || place.lat === undefined || place.lon === undefined) return null;
  return { lat: place.lat, lon: place.lon, tz: place.tz ?? deviceTimezone() };
}

/** By the numbers of settings.method (i18n's METHODS). */
const METHOD: Record<
  number,
  () => ReturnType<typeof CalculationMethod.Karachi>
> = {
  1: CalculationMethod.Karachi,
  2: CalculationMethod.NorthAmerica,
  3: CalculationMethod.MuslimWorldLeague,
  4: CalculationMethod.UmmAlQura,
  5: CalculationMethod.Egyptian,
};

/** How the times are worked out: the settings they depend on. */
export type CalcSettings = { method: number; school: 0 | 1; adjust: number };

/** The moments of a calendar day's times (`date`: that day, at any hour, on the phone's clock). */
export function prayerInstants(
  spot: Spot,
  date: Date,
  { method, school, adjust }: CalcSettings,
): Record<PrayerKey, Date> {
  const p = (METHOD[method] ?? METHOD[1])();
  p.madhab = school === 1 ? Madhab.Hanafi : Madhab.Shafi;
  // Far north and south, where the sky does not get dark in summer.
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  p.polarCircleResolution = PolarCircleResolution.AqrabYaum;
  // Umm al-Qura: Isha is 90 minutes after Maghrib, and two hours in Ramadan.
  if (method === 4 && toHijri(date, adjust).month === RAMADAN)
    p.ishaInterval = 120;
  const t = new PrayerTimes(new Coordinates(spot.lat, spot.lon), date, p);
  return {
    Fajr: t.fajr,
    Sunrise: t.sunrise,
    Dhuhr: t.dhuhr,
    Asr: t.asr,
    Maghrib: t.maghrib,
    Isha: t.isha,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** HH:MM of a moment on the clock of `tz`. */
export function clockIn(tz: string | null, d: Date): string {
  if (tz && tz !== deviceTimezone()) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(d);
      const get = (type: string) =>
        Number(parts.find(p => p.type === type)?.value);
      const [h, m] = [get('hour'), get('minute')];
      // Some versions write midnight as 24.
      if (!isNaN(h) && !isNaN(m)) return `${pad(h % 24)}:${pad(m)}`;
    } catch {
      // A timezone the phone does not know: its own clock.
    }
  }
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A day's times as the screens show them. */
export function prayerDay(
  spot: Spot,
  date: Date,
  calc: CalcSettings,
): PrayerData {
  const at = prayerInstants(spot, date, calc);
  const timings = {} as Record<PrayerKey, string>;
  (Object.keys(at) as PrayerKey[]).forEach(k => {
    timings[k] = clockIn(spot.tz, at[k]);
  });
  return {
    timings,
    hijri: toHijri(date, calc.adjust),
    timezone: spot.tz ?? '',
    lat: spot.lat,
    lon: spot.lon,
    dateKey: dateKey(date),
  };
}
