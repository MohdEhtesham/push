import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAyah, getSurah } from '../src/islamic/api';
import {
  ENC_TOPICS,
  getEncHadith,
  getEncTopic,
  plainText,
} from '../src/islamic/encHadith';
import {
  chapterCount,
  chapterName,
  chapterNames,
  unusedChapterNames,
} from '../src/islamic/hadithNames';
import { NAMES, nameLines } from '../src/islamic/names';
import {
  forgetIndex,
  keep,
  kept,
  peek,
  pinned,
  toDrop,
  utf8Bytes,
} from '../src/islamic/offline';
import {
  findSurahs,
  HADITH_BOOKS,
  SURAHS,
  surahTitle,
} from '../src/islamic/quranText';
import { SURAH_HI } from '../src/islamic/surahNames';

const DAY = 24 * 60 * 60 * 1000;
const noInternet = () => Promise.reject(new Error('no internet'));
/** Lets writes that nobody waits for finish. */
const settle = () => keep('settle', 1);

beforeEach(async () => {
  await settle();
  await AsyncStorage.clear();
  forgetIndex();
});
afterEach(() => jest.restoreAllMocks());

describe('kept on the phone', () => {
  it('fetches once, then opens without internet, also after a restart', async () => {
    const load = jest.fn(() => Promise.resolve({ a: 1 }));
    expect(await kept('x', load)).toEqual({ a: 1 });
    await settle();
    forgetIndex();
    expect(await kept('x', noInternet)).toEqual({ a: 1 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('fetches an old one again, and serves the old one without internet', async () => {
    await keep('x', 'old');
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 61 * DAY);
    expect(await kept('x', noInternet)).toBe('old');
    expect(await kept('x', () => Promise.resolve('new'))).toBe('new');
    await settle();
    expect(await peek('x')).toBe('new');
  });

  it('says so when there is neither internet nor a kept one, and keeps nothing incomplete', async () => {
    await expect(kept('x', noInternet)).rejects.toThrow('no internet');
    await kept('x', () => Promise.resolve([1]), { whole: v => v.length > 1 });
    await settle();
    expect(await peek('x')).toBeNull();
  });

  it('drops what was opened longest ago, never what was saved by hand', () => {
    const all = {
      a: { bytes: 10, used: 3 },
      b: { bytes: 10, used: 1 },
      c: { bytes: 10, used: 0, pin: true },
      d: { bytes: 10, used: 2 },
    };
    expect(toDrop(all, 40)).toEqual([]);
    expect(toDrop(all, 25)).toEqual(['b', 'd']);
    expect(toDrop(all, 0)).toEqual(['b', 'd', 'a']);
  });

  it('gives its room back when the phone has none left, except the saved Quran', async () => {
    await keep('old', 'x');
    await keep('saved', 'y', true);
    // Already a mock (jest.setup.js), so only its next call changes.
    (AsyncStorage.setItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('database or disk is full')),
    );
    expect(await keep('new', 'z')).toBe(false);
    expect(await peek('new')).toBeNull();
    expect(await peek('old')).toBeNull();
    expect(await peek('saved')).toBe('y');
    expect(await pinned(['old', 'saved', 'new'])).toEqual(['saved']);
  });

  it('refuses what Android could not read back, and measures texts in UTF-8', async () => {
    expect(await keep('big', 'अ'.repeat(600000))).toBe(false);
    ['abc', 'नमाज़', 'بِسْمِ', '🌙 a'].forEach(s =>
      expect(utf8Bytes(s)).toBe(
        encodeURIComponent(s).replace(/%../g, '.').length,
      ),
    );
  });
});

describe('Quran and hadith without internet', () => {
  const answer = (data: unknown) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(data),
    } as Response);

  it('opens a surah read before, and takes the verse of the day from it', async () => {
    const edition = (texts: string[]) => ({
      ayahs: texts.map((text, i) => ({
        number: 6222 + i,
        numberInSurah: i + 1,
        juz: 30,
        page: 604,
        text,
      })),
    });
    const net = jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      answer({
        code: 200,
        data: [
          edition(['ا', 'ب', 'ت', 'ث']),
          edition(['एक', 'दो', 'तीन', 'चार']),
        ],
      }),
    );
    const first = await getSurah(112, 'hi.hindi');
    await settle();
    net.mockImplementation(noInternet);
    expect(await getSurah(112, 'hi.hindi')).toEqual(first);
    expect((await getAyah('112:2', 'hi.hindi')).translation).toBe('दो');
  });

  it('opens hadiths read before, without the ones left out', async () => {
    const net = jest.spyOn(globalThis, 'fetch').mockImplementation(url =>
      String(url).includes('/list/')
        ? answer({
            data: [
              { id: '65065', title: 'x' },
              { id: '5', title: 'नीयत' },
            ],
          })
        : answer({
            hadeeth: 'आमाल का दारोमदार',
            hadeeth_ar: 'إنما الأعمال',
            grade: 'सह़ीह़',
            attribution: null,
            explanation: 'a<br>b &amp; c',
            hints: ['एक', ''],
          }),
    );
    const list = await getEncTopic('134', 'hi');
    const one = await getEncHadith('5', 'hi');
    expect(list).toEqual([{ id: '5', title: 'नीयत' }]);
    expect(one).toMatchObject({
      meaning: 'a\nb & c',
      lessons: ['एक'],
      source: '',
    });
    await settle();
    net.mockImplementation(noInternet);
    expect(await getEncTopic('134', 'hi')).toEqual(list);
    expect(await getEncHadith('5', 'hi')).toEqual(one);
  });
});

describe('names in every language', () => {
  it('has the 99 names, each said and explained in Hindi and Urdu', () => {
    expect(NAMES).toHaveLength(99);
    expect(new Set(NAMES.map(n => n.arabic)).size).toBe(99);
    NAMES.forEach(n => {
      expect(n.arabic).toMatch(/^[\u0600-\u06FF ]+$/);
      expect(nameLines(n, 'hi').say).toMatch(/[\u0900-\u097F]/);
      expect(nameLines(n, 'hi').meaning).toMatch(/[\u0900-\u097F]/);
      expect(nameLines(n, 'ur').meaning).toMatch(/[\u0600-\u06FF]/);
      expect(nameLines(n, 'en').meaning).toBeTruthy();
    });
  });

  it('has the 114 surah names in Hindi, and finds surahs by them', () => {
    expect(SURAH_HI).toHaveLength(114);
    SURAH_HI.forEach(n => expect(n).toMatch(/^[\u0900-\u097F -]+$/));
    expect(surahTitle(SURAHS[0], 'hi')).toBe(SURAH_HI[0]);
    const first = (q: string) => findSurahs(q).map(s => s.n);
    expect(first('यासीन')).toContain(36);
    expect(first('रहमान')).toContain(55);
    expect(first('बकरा')).toContain(2);
    expect(first('लहब')).toContain(111);
    expect(first('इखलास')).toContain(112);
    expect(first('कमर')).toContain(54);
  });

  it('names every chapter of every hadith book', () => {
    expect(unusedChapterNames()).toEqual([]);
    HADITH_BOOKS.forEach(b => {
      const real = b.sections.filter(s => s.id > 0);
      expect([b.key, chapterCount(b.key)]).toEqual([
        b.key,
        Math.max(...real.map(s => s.id)),
      ]);
      real.forEach(s => {
        const names = chapterNames(b.key, s.id);
        expect([b.key, s.id, !!(names?.hi && names.ur && names.ar)]).toEqual([
          b.key,
          s.id,
          true,
        ]);
        expect(chapterName(b.key, s, 'en')).toBe(s.name);
      });
    });
  });

  it('has a picture and a title in every language for each subject of hadiths', () => {
    const { hasWaqiaArt } = require('../src/islamic/components/WaqiaArt');
    const { DUA_CATS } = require('../src/islamic/duas');
    const cats = DUA_CATS.map((c: { id: string }) => c.id);
    expect(new Set(ENC_TOPICS.map(x => x.id)).size).toBe(ENC_TOPICS.length);
    ENC_TOPICS.forEach(x => {
      const ok =
        'dua' in x.art ? cats.includes(x.art.dua) : hasWaqiaArt(x.art.waqia);
      expect([x.id, ok]).toEqual([x.id, true]);
      Object.values(x.title).forEach(v => expect(v).toBeTruthy());
    });
  });

  it('leaves the words alone when taking HTML marks away', () => {
    expect(plainText('<p>वह &quot;नमाज़&quot;<br/>है</p>')).toBe(
      'वह "नमाज़"\nहै',
    );
    expect(plainText(null)).toBe('');
  });
});
