import { digits, HIJRI_MONTHS, HIJRI_SUFFIX, MONTHS, PRAYER_NAMES, WEEKDAYS } from './i18n';
import type { Hijri, Lang, PrayerKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** DD-MM-YYYY, the date format the Aladhan API expects. */
export function dateKey(d: Date): string {
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/**
 * A count with its digits grouped: 1,234,567 in English, 12,34,567 (lakh and crore) in Hindi
 * and Urdu, ١٬٢٣٤٬٥٦٧ in Arabic.
 */
export function groupedNumber(n: number, lang: Lang): string {
  const s = String(Math.max(0, Math.floor(n)));
  const sep = lang === 'ar' ? '٬' : ',';
  let out: string;
  if (lang === 'hi' || lang === 'ur') {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    out = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, sep)}${sep}${last3}` : last3;
  } else {
    out = s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }
  return digits(out, lang);
}

export function parseHM(s: string): { h: number; m: number } | null {
  const m = /(\d{1,2}):(\d{2})/.exec(s);
  return m ? { h: Number(m[1]), m: Number(m[2]) } : null;
}

export function to12h(s: string, lang: Lang): string {
  const p = parseHM(s);
  if (!p) return s;
  const am = p.h < 12;
  const h = p.h % 12 === 0 ? 12 : p.h % 12;
  const suffix = lang === 'ar' ? (am ? 'ص' : 'م') : am ? 'AM' : 'PM';
  return `${digits(`${h}:${pad(p.m)}`, lang)} ${suffix}`;
}

export function countdown(ms: number, lang: Lang): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return digits(`${pad(h)}:${pad(m)}:${pad(s)}`, lang);
}

export function gregorianLabel(d: Date, lang: Lang): string {
  const sep = lang === 'ur' || lang === 'ar' ? '، ' : ', ';
  return `${WEEKDAYS[lang][d.getDay()]}${sep}${digits(d.getDate(), lang)} ${MONTHS[lang][d.getMonth()]} ${digits(d.getFullYear(), lang)}`;
}

export function hijriLabel(h: Hijri, lang: Lang): string {
  const month = HIJRI_MONTHS[lang][h.month - 1] ?? '';
  return `${digits(h.day, lang)} ${month} ${digits(h.year, lang)} ${HIJRI_SUFFIX[lang]}`;
}

export const PRAYER_ORDER: PrayerKey[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const SALAH: PrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function prayerName(key: PrayerKey, lang: Lang, date: Date): string {
  if (key === 'Dhuhr' && date.getDay() === 5) return PRAYER_NAMES[lang].Jumuah;
  return PRAYER_NAMES[lang][key];
}

function at(base: Date, hm: string): Date | null {
  const p = parseHM(hm);
  if (!p) return null;
  const d = new Date(base);
  d.setHours(p.h, p.m, 0, 0);
  return d;
}

/** The next of the five daily prayers after `now`; after Isha it is tomorrow's Fajr (approximated by today's time). */
export function nextPrayer(
  timings: Record<PrayerKey, string>,
  now: Date,
): { key: PrayerKey; at: Date } | null {
  for (const key of SALAH) {
    const d = at(now, timings[key]);
    if (d && d.getTime() > now.getTime()) return { key, at: d };
  }
  const fajr = at(now, timings.Fajr);
  if (!fajr) return null;
  fajr.setDate(fajr.getDate() + 1);
  return { key: 'Fajr', at: fajr };
}

export function hasPassed(hm: string, now: Date): boolean {
  const d = at(now, hm);
  return !!d && d.getTime() <= now.getTime();
}

const TZ_ALIASES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Dacca': 'Asia/Dhaka',
};

// Asking is slow on Android, and a list of times asks for each: the answer is kept a moment.
let device: { tz: string | null; until: number } | null = null;

export function deviceTimezone(): string | null {
  const now = Date.now();
  if (device && now < device.until && device.until - now <= 30000)
    return device.tz;
  let tz: string | null = null;
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    // Not known.
  }
  device = { tz, until: now + 30000 };
  return tz;
}

/** True when the prayer times belong to a different timezone from the phone's clock. */
export function isForeignTimezone(tz: string | undefined): boolean {
  const mine = deviceTimezone();
  if (!tz || !mine) return false;
  const norm = (z: string) => TZ_ALIASES[z] ?? z;
  if (norm(tz) === norm(mine)) return false;
  // Two names for the same clock (Detroit and New York) are not another timezone.
  const now = new Date();
  const [there, here] = [wallClock(tz, now), wallClock(mine, now)];
  return !there || !here || there !== here;
}

function wallClock(tz: string, d: Date): string | null {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return null;
  }
}
