import {
  CardText,
  duaById,
  duaOnCard,
  LOOKS,
  MIN_FIT,
  nextFit,
  seeThrough,
  SHAPES,
  textLength,
  versesCard,
  versesTitle,
} from '../src/islamic/card';
import { StringKey, translate } from '../src/islamic/i18n';
import { LIBRARY } from '../src/islamic/library';
import {
  hasMark,
  Mark,
  markKey,
  markKind,
  markView,
  NewMark,
  startOf,
  toggleMark,
} from '../src/islamic/marks';
import type { Lang } from '../src/islamic/types';
import { hasWaqiaArt } from '../src/islamic/components/WaqiaArt';
import {
  countRound,
  EMPTY_UMRAH,
  fromSafa,
  ROUNDS,
  toggleStep,
  UMRAH,
} from '../src/islamic/umrah';
import surahsJson from '../src/islamic/data/surahs.json';

const LANGS: Lang[] = ['en', 'hi', 'ur', 'ar'];
const tr =
  (lang: Lang) => (k: StringKey, v?: Record<string, string | number>) =>
    translate(lang, k, v);

afterEach(() => jest.restoreAllMocks());

describe('cards', () => {
  it('come in the sizes the apps show whole', () => {
    expect(SHAPES.post).toEqual({ w: 1080, h: 1080 });
    expect(SHAPES.story.h / SHAPES.story.w).toBeCloseTo(16 / 9, 5);
    expect(SHAPES.thumb.w / SHAPES.thumb.h).toBeCloseTo(16 / 9, 5);
    expect(new Set(LOOKS.map(l => l.id)).size).toBe(LOOKS.length);
    expect(seeThrough('#0B3D2E', 0.5)).toBe('rgba(11,61,46,0.5)');
  });

  it('find a size that fits in a few steps, and stop at the smallest', () => {
    const tallAt = (full: number) => (fit: number) => full * fit * fit;
    for (const full of [500, 1000, 1700, 3000, 9000]) {
      const height = tallAt(full);
      let fit = 1;
      let steps = 0;
      for (;;) {
        const next = nextFit(fit, height(fit), 1000);
        if (next === fit) break;
        fit = next;
        steps += 1;
      }
      expect(steps).toBeLessThan(6);
      if (full <= 1000) expect(fit).toBe(1);
      else if (full <= 3900) expect(height(fit)).toBeLessThanOrEqual(1001);
      else expect(fit).toBe(MIN_FIT);
    }
  });

  it('have the verses with their numbers, and the credit of the meaning', async () => {
    const ayah = (n: number, text: string) => ({
      number: n,
      numberInSurah: n,
      text,
      surah: { number: 112, name: '', englishName: '' },
      sajda: false,
    });
    jest.spyOn(globalThis, 'fetch').mockImplementation(async url => {
      const u = String(url);
      const n = Number(/112:(\d)/.exec(u)?.[1] ?? 0);
      const data = u.includes('/surah/112/ur.kanzuliman')
        ? { ayahs: [1, 2, 3, 4].map(i => ayah(i, `معنی ${i}`)) }
        : [ayah(n, `آية ${n}`)];
      return {
        ok: true,
        status: 200,
        json: async () => ({ data }),
      } as Response;
    });
    const c = await versesCard(112, 2, 3, 'none', 'ur', tr('ur'));
    expect(c.blocks[0].ar).toContain('آية 2');
    expect(c.blocks[0].ar).toContain('\u06dd٣');
    expect(c.blocks[0].text).toMatch(/معنی 2.*معنی 3/);
    expect(c.credit).toContain('کنز الایمان');
    expect(c.noMeaning).toBe(false);
    expect(c.source).toBe(versesTitle(112, 2, 3, 'ur'));
  });

  it('of a dua have all its parts, offline too', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.reject(new Error('offline')));
    const iftar = duaById('iftar')!;
    const c: CardText = await duaOnCard(
      iftar,
      'hi',
      tr('hi'),
      'x',
      n => `${n}`,
    );
    expect(c.blocks).toHaveLength(iftar.segs.length);
    expect(c.blocks[0].ar).toBe(iftar.segs[0].ar);
    expect(c.blocks[0].text).toBe(iftar.segs[0].tr!.hi);
    expect(textLength(c)).toBeGreaterThan(20);
    // A dua of the Quran: its meaning is not there offline, and the card knows it.
    const quran = duaById('rabbana-atina')!;
    const q = await duaOnCard(quran, 'hi', tr('hi'), 'x', String);
    expect(q.noMeaning).toBe(true);
    expect(q.credit).toBeNull();
    const ar = await duaOnCard(iftar, 'ar', tr('ar'), 'x', String);
    expect(ar.blocks[0].text).toBeUndefined();
  });
});

describe('bookmarks', () => {
  const all: NewMark[] = [
    { k: 'q', surah: 2, ayah: 255, text: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ' },
    { k: 'd', id: 'iftar' },
    { k: 'w', book: LIBRARY[0].id, id: LIBRARY[0].waqiat[0].id },
    {
      k: 'h',
      book: 'muslim',
      section: 3,
      n: 761,
      no: 335,
      text: 'A woman asked',
    },
    { k: 'e', topic: '134', id: '3088', text: 'आइशा' },
  ];

  it('go in at the top, and out again', () => {
    let list: Mark[] = [];
    all.forEach((m, i) => (list = toggleMark(list, m, i)));
    expect(list.map(markKey)).toEqual(all.map(markKey).reverse());
    expect(new Set(list.map(markKey)).size).toBe(all.length);
    list = toggleMark(list, all[1], 9);
    expect(hasMark(list, all[1])).toBe(false);
    expect(list).toHaveLength(all.length - 1);
  });

  it('open what they are about, in every language', () => {
    const list = all.reduce<Mark[]>((l, m) => toggleMark(l, m, 1), []);
    for (const lang of LANGS)
      for (const m of list) {
        const v = markView(m, lang, tr(lang))!;
        expect(v.title.length).toBeGreaterThan(2);
        expect(v.text.length).toBeGreaterThan(2);
        expect(v.open.params).toBeTruthy();
      }
    expect(list.map(markKind).sort()).toEqual([
      'duas',
      'hadith',
      'hadith',
      'quran',
      'stories',
    ]);
    const h = markView(list.find(m => m.k === 'h')!, 'en', tr('en'))!;
    // Opened by hadith-api's number, named by the one it is known by.
    expect(h.title).toContain('335');
    expect(h.open.params).toMatchObject({ only: 761, no: 335, section: 3 });
    expect(markView({ k: 'd', id: 'gone', at: 1 }, 'en', tr('en'))).toBeNull();
  });

  it('keep only the start of a long text', () => {
    const s = startOf('word '.repeat(100));
    expect(s.length).toBeLessThan(150);
    expect(s.endsWith('word …')).toBe(true);
    expect(startOf(' short  text ')).toBe('short text');
  });
});

describe('Umrah guide', () => {
  const surahs = surahsJson as { n: number; ayahs: number }[];

  it('has every step in every language, with a picture and its sources', () => {
    expect(new Set(UMRAH.map(s => s.id)).size).toBe(UMRAH.length);
    for (const s of UMRAH) {
      expect(hasWaqiaArt(s.art)).toBe(true);
      expect(s.refs.length).toBeGreaterThan(0);
      for (const l of LANGS) {
        expect(s.title[l]).toBeTruthy();
        for (const p of s.points) expect(p[l].length).toBeGreaterThan(8);
        for (const x of s.say ?? []) expect(x.when[l]).toBeTruthy();
      }
      for (const p of s.points) {
        // Hindi in Hindi letters only.
        expect(p.hi.replace(/ﷺ/g, '')).not.toMatch(/[A-Za-z\u0600-\u06ff]/);
        expect(p.ur).not.toMatch(/[A-Za-z\u0900-\u097f]/);
        expect(p.ar).not.toMatch(/[A-Za-z\u0900-\u097f]/);
      }
    }
  });

  it('names verses and hadiths the app can open, others than Bukhari and Muslim with a grade', () => {
    for (const s of UMRAH)
      for (const r of s.refs) {
        if ('surah' in r) {
          expect(r.to).toBeGreaterThanOrEqual(r.from);
          expect(r.to).toBeLessThanOrEqual(surahs[r.surah - 1].ayahs);
        } else if ('book' in r) {
          expect(r.section).toBeGreaterThan(0);
          if (r.book !== 'bukhari' && r.book !== 'muslim')
            expect(['sahih', 'hasan']).toContain(r.grade);
        }
      }
  });

  it('has the Arabic to say, spelled right', () => {
    const say = UMRAH.flatMap(s => s.say ?? []);
    expect(say).toHaveLength(8);
    for (const x of say) expect(x.ar).toMatch(/^[\u0600-\u06ff\s،]+$/);
    // Marks of one letter may be written in any order.
    const has = (word: string) =>
      say.some(x => x.ar.normalize('NFC').includes(word.normalize('NFC')));
    expect(has('كُلِّ شَىْءٍ')).toBe(true);
    expect(has('كَلِّ')).toBe(false);
  });

  it('counts seven rounds, no more, and ends the sa’i on Marwa', () => {
    let s = EMPTY_UMRAH;
    for (let i = 0; i < 9; i++) s = countRound(s, 'tawaf', 1);
    expect(s).toEqual({ done: [], tawaf: ROUNDS, sai: 0 });
    s = countRound(s, 'sai', -1);
    expect(s.sai).toBe(0);
    // The seventh goes out from Safa, so it ends on Marwa.
    expect(fromSafa(1)).toBe(true);
    expect(fromSafa(2)).toBe(false);
    expect(fromSafa(ROUNDS)).toBe(true);
    s = toggleStep(toggleStep(s, 'ihram'), 'tawaf');
    expect(toggleStep(s, 'ihram').done).toEqual(['tawaf']);
  });
});
