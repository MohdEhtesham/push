import { ApiError, getJson } from './api';

/**
 * Where a typed city is, asked once when it is set (Open-Meteo's search over GeoNames, no key).
 * From then on its prayer times and Qibla are worked out on the phone.
 */
const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search';

type Found = {
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  country_code?: string;
};

export type CityAt = { lat: number; lon: number; tz?: string };

/** Short names, and names in the app's languages, that the search does not answer with. */
const COUNTRIES: Record<string, string[]> = {
  IN: [
    'india',
    'bharat',
    'hindustan',
    'भारत',
    'हिंदुस्तान',
    'हिन्दुस्तान',
    'इंडिया',
    'انڈیا',
    'بھارت',
    'ہندوستان',
    'الهند',
  ],
  PK: ['pakistan', 'पाकिस्तान', 'پاکستان', 'باكستان'],
  BD: ['bangladesh', 'बांग्लादेश', 'بنگلہ دیش', 'بنغلاديش'],
  NP: ['nepal', 'नेपाल', 'نیپال', 'نيبال'],
  LK: ['sri lanka', 'श्रीलंका', 'سری لنکا', 'سريلانكا'],
  AF: ['afghanistan', 'अफ़ग़ानिस्तान', 'अफगानिस्तान', 'افغانستان', 'أفغانستان'],
  SA: [
    'saudi arabia',
    'saudi',
    'ksa',
    'सऊदी अरब',
    'सऊदी',
    'سعودی عرب',
    'سعودیہ',
    'السعودية',
    'المملكة العربية السعودية',
  ],
  AE: [
    'uae',
    'united arab emirates',
    'emirates',
    'यूएई',
    'संयुक्त अरब अमीरात',
    'متحدہ عرب امارات',
    'امارات',
    'الإمارات',
    'الإمارات العربية المتحدة',
  ],
  QA: ['qatar', 'क़तर', 'कतर', 'قطر'],
  KW: ['kuwait', 'कुवैत', 'کویت', 'الكويت'],
  OM: ['oman', 'ओमान', 'عمان', 'عُمان'],
  BH: ['bahrain', 'बहरीन', 'بحرین', 'البحرين'],
  EG: ['egypt', 'मिस्र', 'مصر'],
  TR: ['turkey', 'turkiye', 'türkiye', 'तुर्की', 'ترکی', 'ترکیہ', 'تركيا'],
  GB: [
    'uk',
    'united kingdom',
    'england',
    'scotland',
    'wales',
    'britain',
    'great britain',
    'ब्रिटेन',
    'इंग्लैंड',
    'برطانیہ',
    'انگلینڈ',
    'بريطانيا',
    'المملكة المتحدة',
  ],
  US: [
    'usa',
    'us',
    'united states',
    'united states of america',
    'america',
    'अमेरिका',
    'अमरीका',
    'امریکہ',
    'امریکا',
    'أمريكا',
    'الولايات المتحدة',
  ],
  CA: ['canada', 'कनाडा', 'کینیڈا', 'كندا'],
  AU: ['australia', 'ऑस्ट्रेलिया', 'آسٹریلیا', 'أستراليا'],
  ZA: [
    'south africa',
    'दक्षिण अफ़्रीका',
    'दक्षिण अफ्रीका',
    'جنوبی افریقہ',
    'جنوب أفريقيا',
  ],
  MY: ['malaysia', 'मलेशिया', 'ملائیشیا', 'ماليزيا'],
  ID: ['indonesia', 'इंडोनेशिया', 'انڈونیشیا', 'إندونيسيا'],
  SG: ['singapore', 'सिंगापुर', 'سنگاپور', 'سنغافورة'],
};

const plain = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\./g, '')
    .replace(/\s+/g, ' ');

/** Whether a found place is in the country the user typed. */
export function inCountry(found: Found, typed: string): boolean {
  const want = plain(typed);
  const code = (found.country_code ?? '').toUpperCase();
  if (!want) return false;
  if (want === code.toLowerCase() || want === plain(found.country ?? ''))
    return true;
  return (COUNTRIES[code] ?? []).some(n => plain(n) === want);
}

/** The languages to look a name up in, by its script: the search knows a name in one at a time. */
export function searchLangs(name: string): string[] {
  if (/[\u0900-\u097F]/.test(name)) return ['hi'];
  if (/[\u0600-\u06FF]/.test(name)) return ['ur', 'ar'];
  return ['en'];
}

/** The city's place, or null when there is none of that name in that country. */
export async function findCity(
  city: string,
  country: string,
): Promise<CityAt | null> {
  for (const lang of searchLangs(city)) {
    const json = await getJson<{ results?: Found[] }>(
      `${SEARCH}?name=${encodeURIComponent(
        city.trim(),
      )}&count=50&language=${lang}&format=json`,
    );
    const hit = (json.results ?? []).find(r => inCountry(r, country));
    if (hit) {
      if (typeof hit.latitude !== 'number' || typeof hit.longitude !== 'number')
        throw new ApiError('empty');
      return { lat: hit.latitude, lon: hit.longitude, tz: hit.timezone };
    }
  }
  return null;
}
