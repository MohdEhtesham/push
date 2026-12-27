import hadithBooks from '../src/islamic/data/hadithBooks.json';
import {
  DUA_BANNER,
  DUA_CATS,
  DUA_LABELS,
  DUAS,
  duasOf,
} from '../src/islamic/duas';
import { LANGS, translate } from '../src/islamic/i18n';
import { BISMILLAH, SURAHS } from '../src/islamic/quranText';
import type { Lang } from '../src/islamic/types';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}) }));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/islamic/AppContext', () => ({ useApp: () => ({}) }));
jest.mock('../src/islamic/appLive', () => ({ useLiveScroll: () => null }));

const { sourceLabel, timesLabel, duaText } =
  require('../src/islamic/components/DuaCard') as typeof import('../src/islamic/components/DuaCard');
const { searchDuas, foldForSearch } =
  require('../src/islamic/screens/DuasScreen') as typeof import('../src/islamic/screens/DuasScreen');

const t = (lang: Lang) => (key: any, vars?: any) => translate(lang, key, vars);
const ALL: Lang[] = LANGS.map(l => l.id);
const MEANING: ('en' | 'hi' | 'ur')[] = ['en', 'hi', 'ur'];
const BOOKS = hadithBooks as {
  key: string;
  total: number;
  sections: { id: number; first: number; last: number }[];
}[];

describe('duas', () => {
  it('has many duas, each with its own id', () => {
    expect(DUAS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(DUAS.map(d => d.id)).size).toBe(DUAS.length);
  });

  it('names every kind of dua in all four languages, and each kind has duas', () => {
    expect(new Set(DUA_CATS.map(c => c.id)).size).toBe(DUA_CATS.length);
    for (const c of DUA_CATS) {
      for (const l of ALL) expect(c.title[l].trim()).toBeTruthy();
      expect(duasOf(c.id).length).toBeGreaterThan(0);
    }
    const ids = new Set(DUA_CATS.map(c => c.id));
    for (const d of DUAS) {
      expect(d.cats.length).toBeGreaterThan(0);
      for (const c of d.cats) expect(ids.has(c)).toBe(true);
    }
  });

  it('gives every title, note and label in all four languages', () => {
    for (const d of DUAS) {
      for (const l of ALL) {
        expect(d.title[l].trim()).toBeTruthy();
        if (d.when) expect(d.when[l].trim()).toBeTruthy();
      }
      for (const s of d.segs) {
        if (s.label) for (const l of ALL) expect(DUA_LABELS[s.label][l]).toBeTruthy();
        if (s.times !== undefined) {
          expect(Number.isInteger(s.times)).toBe(true);
          expect(s.times).toBeGreaterThan(1);
        }
      }
    }
  });

  it('gives a hadith dua its meaning, and a Quran dua none of its own', () => {
    for (const d of DUAS) {
      expect(d.segs.length).toBeGreaterThan(0);
      for (const s of d.segs) {
        if (s.quran || s.bismillah) {
          // The page shows the verse's published translation instead.
          expect(s.tr).toBeUndefined();
        } else {
          for (const l of MEANING) expect(s.tr?.[l].trim()).toBeTruthy();
        }
      }
    }
  });

  it('keeps only the Arabic of the dua: no narration, no Latin, no hidden marks', () => {
    for (const d of DUAS) {
      for (const s of d.segs) {
        expect(s.ar).toBe(s.ar.trim());
        expect(s.ar).toMatch(/[ء-ي]/);
        expect(s.ar).not.toMatch(/[A-Za-z0-9"{}()[\]‎‏]/);
        expect(s.ar).not.toMatch(/صلى الله عليه وسلم|حدثنا|حَدَّثَنَا|أخبرنا|أَخْبَرَنَا/);
      }
    }
  });

  it('cites a real hadith in its chapter, graded where the book needs it', () => {
    for (const d of DUAS) {
      for (const src of d.sources) {
        if ('surah' in src) continue;
        const book = BOOKS.find(b => b.key === src.book);
        expect(book).toBeDefined();
        expect(src.n).toBeGreaterThan(0);
        expect(src.n).toBeLessThanOrEqual(book!.total);
        expect(src.no).toBeGreaterThan(0);
        const sec = book!.sections.find(x => x.id === src.section);
        expect(sec).toBeDefined();
        expect(src.n).toBeGreaterThanOrEqual(sec!.first);
        expect(src.n).toBeLessThanOrEqual(sec!.last);
        if (src.book === 'bukhari' || src.book === 'muslim') {
          expect(src.grade).toBeUndefined();
          if (src.book === 'bukhari') expect(src.no).toBe(src.n);
        } else {
          // Only what Al-Albani graded sahih or hasan.
          expect(['sahih', 'hasan', 'hasanSahih', 'hasanIsnad']).toContain(src.grade);
        }
      }
    }
  });

  it('cites the verses of every Quran dua, and only those', () => {
    for (const d of DUAS) {
      const verses = d.sources.filter(s => 'surah' in s) as {
        surah: number;
        from: number;
        to: number;
      }[];
      for (const v of verses) {
        expect(v.surah).toBeGreaterThanOrEqual(1);
        expect(v.surah).toBeLessThanOrEqual(114);
        expect(v.from).toBeGreaterThanOrEqual(1);
        expect(v.to).toBeGreaterThanOrEqual(v.from);
        expect(v.to).toBeLessThanOrEqual(SURAHS[v.surah - 1].ayahs);
      }
      const quranSegs = d.segs.filter(s => s.quran);
      for (const s of quranSegs) {
        const { surah, ayah } = s.quran!;
        expect(
          verses.some(v => v.surah === surah && ayah >= v.from && ayah <= v.to),
        ).toBe(true);
      }
      for (const v of verses) {
        for (let a = v.from; a <= v.to; a++)
          expect(
            quranSegs.some(s => s.quran!.surah === v.surah && s.quran!.ayah === a),
          ).toBe(true);
      }
      // Hadith words need a hadith behind them.
      if (d.segs.some(s => !s.quran && !s.bismillah))
        expect(d.sources.some(s => 'book' in s)).toBe(true);
    }
  });

  it('puts the bismillah only before the start of a surah', () => {
    for (const d of DUAS) {
      d.segs.forEach((s, i) => {
        if (!s.bismillah) return;
        // Tanzil puts the shadda before the vowel; the same text once normalized.
        expect(s.ar.normalize('NFC')).toBe(BISMILLAH.normalize('NFC'));
        expect(d.segs[i + 1]?.quran?.ayah).toBe(1);
      });
    }
  });

  it('heads the page with "Call upon Me; I will respond to you" (40:60)', () => {
    expect(DUA_BANNER).toEqual({
      ar: 'ٱدْعُونِىٓ أَسْتَجِبْ لَكُمْ',
      surah: 40,
      ayah: 60,
    });
  });
});

describe('finding a dua', () => {
  it('finds Arabic typed without its marks, and titles in any language', () => {
    expect(foldForSearch('أَصْبَحْنَا')).toBe('اصبحنا');
    const ids = (q: string, l: Lang) => searchDuas(q, l).map(d => d.id);
    expect(ids('اللهم بك اصبحنا', 'en')).toContain('bika-asbahna');
    expect(ids('Sayyid', 'en')).toContain('sayyid-istighfar');
    expect(ids('sayyid', 'ar')).toContain('sayyid-istighfar');
    expect(ids('सय्यिदुल', 'hi')).toContain('sayyid-istighfar');
    expect(ids('سید الاستغفار', 'ur')).toContain('sayyid-istighfar');
  });

  it('searches the meaning in the chosen language only, and nothing for blank', () => {
    const ids = (q: string, l: Lang) => searchDuas(q, l).map(d => d.id);
    expect(ids('covenant', 'en')).toContain('sayyid-istighfar');
    expect(ids('covenant', 'hi')).not.toContain('sayyid-istighfar');
    expect(searchDuas('   ', 'en')).toEqual([]);
    expect(searchDuas('zzqqxx', 'en')).toEqual([]);
  });
});

describe('a dua card', () => {
  it('says how many times, in Arabic with the right word', () => {
    expect(timesLabel(3, 'en', t('en'))).toBe('3 times');
    expect(timesLabel(33, 'hi', t('hi'))).toBe('33 बार');
    expect(timesLabel(3, 'ar', t('ar'))).toBe('٣ مرات');
    expect(timesLabel(10, 'ar', t('ar'))).toBe('١٠ مرات');
    expect(timesLabel(33, 'ar', t('ar'))).toBe('٣٣ مرة');
    expect(timesLabel(100, 'ar', t('ar'))).toBe('١٠٠ مرة');
  });

  it('names a source by its book and known number, with the grade', () => {
    expect(
      sourceLabel({ book: 'muslim', n: 6908, no: 2723, section: 48 }, 'en', t('en')),
    ).toBe('Sahih Muslim 2723');
    expect(
      sourceLabel(
        { book: 'abudawud', n: 5088, no: 5088, section: 43, grade: 'sahih' },
        'en',
        t('en'),
      ),
    ).toMatch(/5088 · Al-Albani: Sahih$/);
    expect(sourceLabel({ surah: 2, from: 255, to: 255 }, 'en', t('en'))).toBe(
      `${SURAHS[1].en} 255`,
    );
    expect(sourceLabel({ surah: 2, from: 285, to: 286 }, 'ar', t('ar'))).toBe(
      `${SURAHS[1].ar} ٢٨٥–٢٨٦`,
    );
  });

  it('shares the dua with its meaning and its source', () => {
    const d = DUAS.find(x => x.id === 'sayyid-istighfar')!;
    const text = duaText(d, 'en', t('en'));
    expect(text).toContain(d.title.en);
    expect(text).toContain(d.segs[0].ar);
    expect(text).toContain(d.segs[0].tr!.en);
    expect(text).toContain('Sahih al-Bukhari 6306');
    const ar = duaText(d, 'ar', t('ar'));
    expect(ar).not.toContain(d.segs[0].tr!.en);
    expect(ar).toContain('صحيح البخاري ٦٣٠٦');
  });
});

describe('pictures of the stories', () => {
  it('gives every story of the Quran a picture of its own', () => {
    const { QISAS } = require('../src/islamic/qisas');
    const { hasQissaArt } = require('../src/islamic/components/QissaArt');
    for (const q of QISAS) expect([q.id, hasQissaArt(q.id)]).toEqual([q.id, true]);
  });
});
