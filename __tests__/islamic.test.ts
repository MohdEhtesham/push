import * as nasheeds from '../src/islamic/nasheeds';
import * as qisas from '../src/islamic/qisas';
import {
  countdown,
  dateKey,
  groupedNumber,
  hijriLabel,
  isForeignTimezone,
  nextPrayer,
  to12h,
} from '../src/islamic/format';
import {
  BOOK_NAMES,
  digits,
  LANGS,
  STRINGS,
  translate,
} from '../src/islamic/i18n';
import {
  AYAH_END,
  juzStart,
  layoutFor,
  mushafPage,
  mushafText,
  mushafVerse,
  pageEm,
  pageOfVerse,
  savedPage,
  toStandard,
  wordGap,
} from '../src/islamic/mushaf';
import { distanceToKaaba, qiblaBearing, turnAngle } from '../src/islamic/qibla';
import {
  autoDelay,
  nextCount,
  PACE_MS,
  ROUND_REST_MS,
} from '../src/islamic/tasbih';
import {
  KANZ_UL_IMAN,
  liveQuranTr,
  onScreenTrCredit,
  quranTrRtl,
  streamTrRtl,
  stripFootnoteMarks,
} from '../src/islamic/api';
import {
  followingVerse,
  nextSurah,
  onVerseStarted,
  parseItemId,
  RECITATION_LICENCE_URL,
  appScreenCredits,
  streamCredits,
  surahAfter,
  surahQueue,
  verseUrl,
} from '../src/islamic/recitation';
import {
  GREEN_BACK,
  hexToRgb,
  luminance,
  randomStageBack,
  StageBack,
} from '../src/islamic/stageColors';
import { colors } from '../src/islamic/theme';
import {
  BISMILLAH,
  cleanAyahText,
  dailyAyahRef,
  findSurahs,
  HADITH_BOOKS,
  splitBismillah,
  SURAHS,
} from '../src/islamic/quranText';
import {
  FACEBOOK_INGEST,
  facebookUrl,
  gbPerHour,
  LIVE_BITRATES,
  liveDestProblem,
  liveKeyProblem,
  liveTargets,
  liveUrl,
  looksLikeFacebookKey,
  refusedMessage,
  shapeFor,
  streamCount,
  streamSize,
  uploadMbps,
  VERTICAL,
  windowTargets,
  YOUTUBE_INGEST,
} from '../src/islamic/liveStream';

describe('i18n', () => {
  it('has every string in all four languages', () => {
    const keys = Object.keys(STRINGS.en).sort();
    for (const l of LANGS) {
      expect(Object.keys(STRINGS[l.id]).sort()).toEqual(keys);
      for (const k of keys)
        expect(
          STRINGS[l.id][k as keyof typeof STRINGS.en].length,
        ).toBeGreaterThan(0);
    }
  });

  it('names every hadith book in all four languages', () => {
    for (const b of HADITH_BOOKS) {
      for (const l of LANGS) expect(BOOK_NAMES[b.key][l.id]).toBeTruthy();
    }
  });

  it('fills placeholders and uses Arabic-Indic digits for Arabic', () => {
    expect(translate('en', 'versesCount', { n: 286 })).toBe('286 verses');
    expect(translate('ar', 'versesCount', { n: 286 })).toBe('آياتها: ٢٨٦');
    expect(digits(114, 'ur')).toBe('114');
  });
});

describe('Quran text', () => {
  it('lists all 114 surahs', () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((n, s) => n + s.ayahs, 0)).toBe(6236);
  });

  it('moves the Bismillah out of verse 1 except in Al-Fatiha and At-Tawbah', () => {
    expect(cleanAyahText(`${BISMILLAH} الٓمٓ`, 2, 1)).toBe('الٓمٓ');
    expect(cleanAyahText(`\uFEFF${BISMILLAH}`, 1, 1)).toBe(BISMILLAH);
    expect(cleanAyahText('بَرَآءَةٌ', 9, 1)).toBe('بَرَآءَةٌ');
  });

  it('splits the Bismillah exactly as the API writes it (shadda before fatha)', () => {
    // Code points copied from api.alquran.cloud surah 2, verse 1.
    const api = String.fromCharCode(
      0x628,
      0x650,
      0x633,
      0x652,
      0x645,
      0x650,
      0x20,
      0x671,
      0x644,
      0x644,
      0x651,
      0x64e,
      0x647,
      0x650,
      0x20,
      0x671,
      0x644,
      0x631,
      0x651,
      0x64e,
      0x62d,
      0x652,
      0x645,
      0x64e,
      0x670,
      0x646,
      0x650,
      0x20,
      0x671,
      0x644,
      0x631,
      0x651,
      0x64e,
      0x62d,
      0x650,
      0x64a,
      0x645,
      0x650,
    );
    expect(api.startsWith(BISMILLAH)).toBe(false);
    expect(cleanAyahText(`${api} الٓمٓ`, 2, 1)).toBe('الٓمٓ');
    expect(splitBismillah(`${api} الٓمٓ`, 2, 1).bismillah).toBe(api);
    expect(splitBismillah(`${api} الٓمٓ`, 9, 1).bismillah).toBeNull();
  });

  it('finds surahs by number, English and Arabic name', () => {
    expect(findSurahs('36')[0].n).toBe(36);
    expect(findSurahs('baqara')[0].n).toBe(2);
    expect(findSurahs('البقرة').map(s => s.n)).toContain(2);
  });

  it('picks a valid verse of the day', () => {
    expect(dailyAyahRef(new Date(2026, 11, 9))).toMatch(/^\d+:\d+$/);
  });
});

describe('prayer helpers', () => {
  const timings = {
    Fajr: '05:38',
    Sunrise: '07:02',
    Dhuhr: '12:13',
    Asr: '15:48',
    Maghrib: '17:25',
    Isha: '18:49',
  };

  it('finds the next prayer, and tomorrow’s Fajr after Isha', () => {
    expect(nextPrayer(timings, new Date(2026, 11, 9, 13, 0))?.key).toBe('Asr');
    const late = nextPrayer(timings, new Date(2026, 11, 9, 22, 0));
    expect(late?.key).toBe('Fajr');
    expect(late?.at.getDate()).toBe(10);
  });

  it('formats times and dates', () => {
    expect(to12h('15:48', 'en')).toBe('3:48 PM');
    expect(to12h('00:13', 'en')).toBe('12:13 AM');
    expect(to12h('05:38', 'ar')).toBe('٥:٣٨ ص');
    expect(countdown(3723000, 'en')).toBe('01:02:03');
    expect(dateKey(new Date(2026, 0, 5))).toBe('05-01-2026');
    expect(hijriLabel({ day: 29, month: 6, year: 1448 }, 'en')).toBe(
      '29 Jumada al-Akhirah 1448 AH',
    );
  });

  it('treats timezone aliases as the same zone', () => {
    expect(isForeignTimezone(undefined)).toBe(false);
  });
});

describe('qibla', () => {
  it('matches the Aladhan qibla API for New Delhi (266.6°)', () => {
    expect(qiblaBearing(28.6139, 77.209)).toBeCloseTo(266.6, 1);
    expect(Math.round(distanceToKaaba(28.6139, 77.209))).toBeGreaterThan(3800);
    expect(Math.round(distanceToKaaba(28.6139, 77.209))).toBeLessThan(3870);
  });

  it('turns the shortest way to the Qibla', () => {
    expect(turnAngle(0, 267)).toBe(-93); // facing North: turn left
    expect(turnAngle(250, 267)).toBe(17); // turn right
    expect(turnAngle(300, 267)).toBe(-33);
    expect(turnAngle(267, 267)).toBe(0);
    expect(turnAngle(350, 10)).toBe(20); // across North
    expect(turnAngle(10, 350)).toBe(-20);
  });
});

const wordsOf = (style: 'indopak' | 'madani', p: number) =>
  mushafPage(style, p).flatMap(r => (r.kind === 'text' ? r.words : []));

describe('Madani mushaf (New Madinah, 15 lines)', () => {
  const md = layoutFor('madani');

  it('has 604 pages and knows where verses, surahs and juz start', () => {
    expect(md.count).toBe(604);
    expect(md.pageOf(1, 7)).toBe(1);
    expect(md.pageOf(2, 1)).toBe(2);
    expect(md.pageOf(2, 5)).toBe(2);
    expect(md.pageOf(2, 6)).toBe(3);
    expect(md.pageOf(2, 255)).toBe(42); // Ayat al-Kursi
    expect(md.pageOf(18, 1)).toBe(293); // Al-Kahf
    expect(md.pageOf(36, 1)).toBe(440); // Ya-Sin
    expect(md.pageOf(114, 6)).toBe(604);
    expect(md.pageStart(604)).toEqual({ surah: 112, ayah: 1 });
    expect(md.surahStartPage(3)).toBe(50);
    expect(md.surahStartPage(9)).toBe(187);
    expect(md.juzStartPage(2)).toBe(22);
    expect(md.juzStartPage(30)).toBe(582);
    expect(md.juzOfPage(21)).toBe(1);
    expect(md.juzOfPage(22)).toBe(2);
    expect(md.juzOfPage(604)).toBe(30);
  });

  it('numbers the Bismillah of Al-Fatiha as its first verse', () => {
    const rows = mushafPage('madani', 1);
    expect(rows[0]).toMatchObject({ kind: 'title', surah: 1 });
    expect(rows.filter(r => r.kind === 'bismillah')).toEqual([]);
    expect(
      wordsOf('madani', 1)
        .filter(w => w.mark)
        .map(w => w.ayah),
    ).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(mushafPage('madani', 2)[1]).toMatchObject({
      kind: 'bismillah',
      surah: 2,
      ayah: null,
    });
  });

  it('sets the opening pages narrower, as printed', () => {
    for (const p of [1, 2]) {
      const widths = mushafPage('madani', p).flatMap(r =>
        r.kind === 'text' ? [r.width] : [],
      );
      expect(Math.max(...widths)).toBeLessThan(1);
    }
    expect(
      mushafPage('madani', 3).every(r => r.kind !== 'text' || r.width === 1),
    ).toBe(true);
  });
});

describe('Indo-Pak mushaf (15 lines)', () => {
  const ip = layoutFor('indopak');

  it('has 610 pages of 15 lines, 20 pages to a para', () => {
    expect(ip.count).toBe(610);
    expect(mushafPage('indopak', 3)).toHaveLength(15);
    expect(mushafPage('indopak', 300)).toHaveLength(15);
    expect(ip.juzStartPage(2)).toBe(22);
    expect(ip.juzStartPage(3)).toBe(42);
    expect(ip.juzStartPage(30)).toBe(586);
    expect(ip.juzOfPage(21)).toBe(1);
    expect(ip.juzOfPage(22)).toBe(2);
    expect(ip.juzOfPage(610)).toBe(30);
  });

  it('knows where surahs and verses begin', () => {
    expect(ip.surahStartPage(1)).toBe(1);
    expect(ip.surahStartPage(2)).toBe(2);
    expect(ip.surahStartPage(3)).toBe(50);
    expect(ip.surahStartPage(114)).toBe(610);
    expect(ip.pageOf(2, 5)).toBe(3);
    expect(ip.pageOf(2, 15)).toBe(3);
    expect(ip.pageOf(2, 16)).toBe(4);
    expect(ip.pageOf(114, 6)).toBe(610);
    expect(ip.pageStart(3)).toEqual({ surah: 2, ayah: 5 });
  });

  it('maps the Indo-Pak count of Al-Fatiha to the standard one', () => {
    expect(toStandard('indopak', 1, 1)).toBe(2);
    expect(toStandard('indopak', 1, 7)).toBe(7);
    expect(toStandard('madani', 1, 1)).toBe(1);
    const rows = mushafPage('indopak', 1);
    expect(rows[1]).toMatchObject({ kind: 'bismillah', surah: 1, ayah: 1 });
    const words = wordsOf('indopak', 1);
    expect(words[0].ayah).toBe(2); // "Al-hamdu lillahi" is verse 2 in the standard count
    expect(words.filter(w => w.mark).map(w => w.ayah)).toEqual([
      2, 3, 4, 5, 6, 7,
    ]); // the sixth mark is inside a word
    expect(words[words.length - 1].ayah).toBe(7);
  });
});

describe.each(['indopak', 'madani'] as const)('%s text', style => {
  const layout = layoutFor(style);

  it('tags every word with a real verse, and every verse has words', () => {
    const seen = new Set<string>();
    for (let p = 1; p <= layout.count; p++) {
      for (const row of mushafPage(style, p)) {
        if (row.kind === 'text')
          row.words.forEach(w => seen.add(`${row.surah}:${w.ayah}`));
        if (row.kind === 'bismillah' && row.ayah)
          seen.add(`${row.surah}:${row.ayah}`);
      }
    }
    const expected = new Set(
      SURAHS.flatMap(s =>
        Array.from({ length: s.ayahs }, (_, i) => `${s.n}:${i + 1}`),
      ),
    );
    expect(seen.size).toBe(6236);
    expect([...seen].filter(k => !expected.has(k))).toEqual([]);
  });

  it('ends every page where a verse ends, and starts it where the index says', () => {
    for (let p = 1; p <= layout.count; p++) {
      const words = wordsOf(style, p);
      expect(words[words.length - 1].mark).toBe(true);
      const first = mushafPage(style, p).find(
        r => r.kind === 'text' || (r.kind === 'bismillah' && r.ayah),
      );
      const start =
        first?.kind === 'text'
          ? { surah: first.surah, ayah: first.words[0].ayah }
          : { surah: 1, ayah: 1 };
      expect(layout.pageStart(p)).toEqual(start);
    }
  });

  it('gathers a whole verse', () => {
    const p = layout.pageOf(2, 282); // the longest verse, over many lines
    const verse = wordsOf(style, p).filter(w => w.ayah === 282);
    expect(verse.length).toBeGreaterThan(100);
    expect(mushafVerse(style, 2, 282).split(' ')).toEqual(
      verse.map(w => w.text),
    );
    expect(
      mushafVerse(style, 1, 1).startsWith(String.fromCharCode(0x0628)),
    ).toBe(true); // the Bismillah
    expect(mushafVerse(style, 1, 7).split(' ').length).toBeGreaterThan(6);
  });

  it('has a width for every word, and fits every line with room between its words', () => {
    const gap = wordGap(style);
    expect(gap).toBeGreaterThanOrEqual(0.2);
    const unmeasured: string[] = [];
    const tooWide: string[] = [];
    mushafText(style).pages.forEach((lines, i) =>
      lines.forEach((l, j) => {
        if ('t' in l && l.w.length !== l.t.split(' ').length)
          unmeasured.push(`${i + 1}:${j + 1}`);
      }),
    );
    for (let p = 1; p <= layout.count; p++) {
      const em = pageEm(style, p);
      mushafPage(style, p).forEach((row, j) => {
        if (row.kind === 'title') return;
        if (!row.words.every(w => w.w > 0)) unmeasured.push(`${p}:${j + 1}`);
        const inked = row.words.reduce((sum, w) => sum + w.w, 0);
        const need = inked + gap * (row.words.length - 1);
        if (need > em * (row.width ?? 1) + 1e-6) tooWide.push(`${p}:${j + 1}`);
      });
    }
    expect(unmeasured).toEqual([]);
    expect(tooWide).toEqual([]);
  });

  it('has a line width for every page, the same for most of them', () => {
    const ems = Array.from({ length: layout.count }, (_, i) =>
      pageEm(style, i + 1),
    );
    expect(ems.every(e => e > 10 && e < 25)).toBe(true);
    const common = ems.filter(e => e === Math.min(...ems)).length;
    expect(common / ems.length).toBeGreaterThan(0.35);
  });
});

describe('mushaf helpers', () => {
  it('knows where every juz starts', () => {
    expect(juzStart(2)).toEqual({ surah: 2, ayah: 142 });
    expect(juzStart(30)).toEqual({ surah: 78, ayah: 1 });
  });

  it('uses the Arabic end-of-verse sign', () => {
    expect(AYAH_END.charCodeAt(0)).toBe(0x06dd);
  });

  it('keeps a separate last page per style', () => {
    const s = { lastPage: 42, lastPageIndopak: 7 };
    expect(savedPage(s, 'madani')).toBe(42);
    expect(savedPage(s, 'indopak')).toBe(7);
  });
});

describe('live recitation queue', () => {
  test('files are named surah and verse, three digits each', () => {
    expect(verseUrl(1, 1)).toBe(
      'https://everyayah.com/data/Hudhaify_128kbps/001001.mp3',
    );
    expect(verseUrl(114, 6)).toBe(
      'https://everyayah.com/data/Hudhaify_128kbps/114006.mp3',
    );
  });

  test('a surah starts with the bismillah, except Al-Fatiha and At-Tawbah', () => {
    const fatiha = surahQueue(1);
    expect(fatiha.map(x => x.id)).toEqual([
      '1:1/0',
      '1:2/0',
      '1:3/0',
      '1:4/0',
      '1:5/0',
      '1:6/0',
      '1:7/0',
    ]);

    const tawbah = surahQueue(9);
    expect(tawbah[0].id).toBe('9:1/0');
    expect(tawbah).toHaveLength(129);

    const ikhlas = surahQueue(112, 1, 3);
    expect(ikhlas[0]).toEqual({ id: '112:0/3', url: verseUrl(1, 1) });
    expect(ikhlas.map(x => x.id)).toEqual([
      '112:0/3',
      '112:1/3',
      '112:2/3',
      '112:3/3',
      '112:4/3',
    ]);
  });

  test('starting mid-surah skips the bismillah', () => {
    const q = surahQueue(2, 255);
    expect(q[0].id).toBe('2:255/0');
    expect(q[q.length - 1].id).toBe('2:286/0');
  });

  test('every surah has every verse once', () => {
    let total = 0;
    for (let s = 1; s <= 114; s++) {
      total += surahQueue(s).filter(
        x => parseItemId(x.id)!.verse.ayah !== 0,
      ).length;
    }
    expect(total).toBe(6236);
  });

  test('after An-Nas comes Al-Fatiha', () => {
    expect(nextSurah(1)).toBe(2);
    expect(nextSurah(113)).toBe(114);
    expect(nextSurah(114)).toBe(1);
  });

  test('ids round-trip', () => {
    expect(parseItemId('67:0/0')).toEqual({
      verse: { surah: 67, ayah: 0 },
      pass: 0,
    });
    expect(parseItemId('2:286/12')).toEqual({
      verse: { surah: 2, ayah: 286 },
      pass: 12,
    });
    expect(parseItemId('2:286')).toBeNull();
    expect(parseItemId('loop')).toBeNull();
  });

  test('the queue stays one surah ahead, round and round', () => {
    // Started at 113: the queue holds 113 (pass 0) and 114 (pass 1).
    let last = { surah: nextSurah(113), pass: 1 };
    let step = onVerseStarted(0, last, false);
    expect(step.append).toBeNull();
    step = onVerseStarted(1, last, false);
    expect(step.last).toEqual({ surah: 1, pass: 2 });
    expect(step.append?.[0].id).toBe('1:1/2');
    last = step.last;
    // Later verses of the same pass, or the same verse told twice, add nothing more.
    expect(onVerseStarted(1, last, false).append).toBeNull();
    step = onVerseStarted(2, last, false);
    expect(step.last).toEqual({ surah: 2, pass: 3 });
    expect(step.append?.[0].id).toBe('2:0/3');
  });

  test('a repeated surah is queued again and again, one run ahead', () => {
    // Started at Ar-Rahman verse 40, repeating: the rest of it, then all of it again.
    let last = { surah: 55, pass: 1 };
    expect(onVerseStarted(0, last, true).append).toBeNull();
    let step = onVerseStarted(1, last, true);
    expect(step.last).toEqual({ surah: 55, pass: 2 });
    expect(step.append?.map(x => x.id).slice(0, 2)).toEqual([
      '55:0/2',
      '55:1/2',
    ]);
    expect(step.append).toHaveLength(79);
    last = step.last;
    // The same verses in an older pass add nothing.
    expect(onVerseStarted(1, last, true).append).toBeNull();
    step = onVerseStarted(2, last, true);
    expect(step.last).toEqual({ surah: 55, pass: 3 });
    // Al-Fatiha repeated has no separate bismillah.
    expect(onVerseStarted(4, { surah: 1, pass: 4 }, true).append?.[0].id).toBe(
      '1:1/5',
    );
  });

  test('the surah after: itself when repeating', () => {
    expect(surahAfter(55, true)).toBe(55);
    expect(surahAfter(55, false)).toBe(56);
    expect(surahAfter(114, false)).toBe(1);
  });
});

describe('QuranEnc translations', () => {
  test('footnote marks are left out', () => {
    expect(
      stripFootnoteMarks('In the name of Allāh,[2] the Entirely Merciful.[3]'),
    ).toBe('In the name of Allāh, the Entirely Merciful.');
    expect(stripFootnoteMarks('اللہ تعالیٰ بے نیاز ہے.[1]')).toBe(
      'اللہ تعالیٰ بے نیاز ہے.',
    );
  });
});

describe('screen-only mode', () => {
  test('goes verse by verse, then repeats the surah or moves on', () => {
    expect(followingVerse({ surah: 1, ayah: 3 }, true)).toEqual({
      surah: 1,
      ayah: 4,
    });
    // Al-Fatiha again: its bismillah is verse 1, so no separate slide.
    expect(followingVerse({ surah: 1, ayah: 7 }, true)).toEqual({
      surah: 1,
      ayah: 1,
    });
    // On to Al-Baqarah: its bismillah slide first.
    expect(followingVerse({ surah: 1, ayah: 7 }, false)).toEqual({
      surah: 2,
      ayah: 0,
    });
    expect(followingVerse({ surah: 2, ayah: 0 }, false)).toEqual({
      surah: 2,
      ayah: 1,
    });
    // At-Tawbah has no bismillah.
    expect(followingVerse({ surah: 8, ayah: 75 }, false)).toEqual({
      surah: 9,
      ayah: 1,
    });
    expect(followingVerse({ surah: 112, ayah: 4 }, true)).toEqual({
      surah: 112,
      ayah: 0,
    });
    expect(followingVerse({ surah: 114, ayah: 6 }, false)).toEqual({
      surah: 1,
      ayah: 1,
    });
  });
});

describe('live recitation on mushaf pages', () => {
  const STYLES = ['madani', 'indopak'] as const;
  // Every verse the recitation plays, bismillahs included, in order, from Al-Fatiha to An-Nas.
  const played = Array.from({ length: 114 }, (_, i) =>
    surahQueue(i + 1).map(x => parseItemId(x.id)!.verse),
  ).flat();

  test.each(STYLES)(
    '%s: every verse it plays is on its page, so it can be marked',
    style => {
      const missing = played.filter(v => {
        const rows = mushafPage(style, pageOfVerse(style, v.surah, v.ayah));
        return !rows.some(
          r =>
            r.kind !== 'title' &&
            r.surah === v.surah &&
            r.words.some(w => w.ayah === v.ayah),
        );
      });
      expect(missing).toEqual([]);
    },
  );

  test.each(STYLES)(
    '%s: the pages only go forward, from the first to the last',
    style => {
      const pages = played.map(v => pageOfVerse(style, v.surah, v.ayah));
      expect(pages.every((p, i) => i === 0 || p >= pages[i - 1])).toBe(true);
      expect(pages[0]).toBe(1);
      expect(pages[pages.length - 1]).toBe(layoutFor(style).count);
    },
  );

  test('a Bismillah is on the next page where the title closes the page before', () => {
    // Madinah mushaf: the title of An-Nisa ends page 76, its Bismillah opens page 77.
    expect(pageOfVerse('madani', 3, 200)).toBe(76);
    expect(pageOfVerse('madani', 4, 0)).toBe(77);
    expect(pageOfVerse('madani', 4, 1)).toBe(77);
    expect(pageOfVerse('indopak', 2, 0)).toBe(pageOfVerse('indopak', 2, 1));
  });
});

describe('stream credits', () => {
  test('name every source shown or heard, with its licence', () => {
    const text = streamCredits({
      recitation: true,
      pages: true,
      translation: {
        title: 'Urdu Translation - Muhammad Junagarhi',
        version: '1.1.3',
        source: 'QuranEnc.com',
        url: 'https://quranenc.com',
      },
    });
    expect(text).toContain('Al-Huthify');
    expect(text).toContain(RECITATION_LICENCE_URL);
    expect(text).toContain(
      'Urdu Translation - Muhammad Junagarhi, version 1.1.3, from QuranEnc.com: https://quranenc.com',
    );
    expect(text).toContain('DigitalKhatt');
    expect(text).not.toContain('Tanzil');
  });

  test('leave out what is not on the screen', () => {
    const text = streamCredits({
      recitation: false,
      pages: false,
      translation: null,
    });
    expect(text).not.toContain('Huthify');
    expect(text).not.toContain('QuranEnc');
    expect(text).toContain('Tanzil');
  });
});

describe('Kanz-ul-Iman', () => {
  test('is credited to its translator, as out of copyright, with its source', () => {
    const text = streamCredits({
      recitation: false,
      pages: true,
      translation: KANZ_UL_IMAN,
    });
    expect(text).toContain(
      'Translation: Kanz-ul-Iman (Urdu), by Imam Ahmad Raza Khan (1856–1921), public domain, from Tanzil.net: https://tanzil.net',
    );
    expect(text).not.toContain('version');
  });

  test('is set right to left, in the reader and on the live screen', () => {
    expect(quranTrRtl('ur.kanzuliman')).toBe(true);
    expect(quranTrRtl('en.sahih')).toBe(false);
    expect(streamTrRtl('urdu_kanzuliman')).toBe(true);
    expect(streamTrRtl('hindi_omari')).toBe(false);
  });
});

describe('credits on the live screen', () => {
  const saheeh = {
    title: 'English Translation - Noor International Center',
    version: '1.1.2',
    source: 'QuranEnc.com',
    url: 'https://quranenc.com',
  };

  test('show a QuranEnc translation with its publisher, source and version, as its terms ask', () => {
    expect(onScreenTrCredit('english_saheeh', saheeh)).toBe(
      'English Translation - Noor International Center · QuranEnc.com · v1.1.2',
    );
  });

  test('show nothing else: the description carries the credits', () => {
    expect(onScreenTrCredit('urdu_kanzuliman', KANZ_UL_IMAN)).toBeNull();
    expect(onScreenTrCredit('none', null)).toBeNull();
    // Until the translation's info has loaded.
    expect(onScreenTrCredit('hindi_omari', null)).toBeNull();
  });
});

describe('live on YouTube from the app', () => {
  test('a stream key goes to YouTube over TLS, without the spaces a paste may bring', () => {
    expect(YOUTUBE_INGEST).toBe('rtmps://a.rtmps.youtube.com:443/live2/');
    expect(liveUrl('  abcd-efgh-ijkl-mnop-qrst \n')).toBe(
      'rtmps://a.rtmps.youtube.com:443/live2/abcd-efgh-ijkl-mnop-qrst',
    );
    expect(liveUrl('abcd efgh')).toBe(
      'rtmps://a.rtmps.youtube.com:443/live2/abcdefgh',
    );
  });

  test('a whole rtmp or rtmps address is used as it is', () => {
    expect(liveUrl('rtmp://10.0.2.2:1935/live2/test')).toBe(
      'rtmp://10.0.2.2:1935/live2/test',
    );
    expect(liveUrl(' RTMPS://example.com/app/key ')).toBe(
      'RTMPS://example.com/app/key',
    );
  });

  test('nothing to stream to without a key', () => {
    expect(liveUrl('')).toBeNull();
    expect(liveUrl('   ')).toBeNull();
  });

  test('the stream keeps the screen proportions, 720 on the short side', () => {
    // A 20:9 phone held upright, and a 16:9 screen on its side.
    expect(streamSize(1080 / 2.625, 2400 / 2.625)).toEqual({
      long: 1600,
      short: 720,
      portrait: true,
    });
    expect(streamSize(1280, 720)).toEqual({
      long: 1280,
      short: 720,
      portrait: false,
    });
    // A very tall screen is held to 1920.
    expect(streamSize(100, 1000).long).toBe(1920);
    for (const [w, h] of [
      [393, 873],
      [412, 915],
      [360, 800],
      [800, 360],
      [411, 731],
    ]) {
      const s = streamSize(w, h);
      expect(s.long % 16).toBe(0);
      expect(s.long).toBeGreaterThanOrEqual(s.short);
    }
  });
});

describe('changing background on the live screen', () => {
  const contrast = (a: string, b: string) => {
    const [x, y] = [luminance(hexToRgb(a)), luminance(hexToRgb(b))].sort(
      (p, q) => q - p,
    );
    return (x + 0.05) / (y + 0.05);
  };
  // A fixed sequence, so the test is the same every run.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const backs: StageBack[] = [];
  let last = GREEN_BACK;
  for (let i = 0; i < 2000; i++)
    backs.push((last = randomStageBack(last.hue, random)));

  test('every colour is as dark as the app green, so the text reads on all of them', () => {
    const green = GREEN_BACK.colors.map(c => luminance(hexToRgb(c)));
    for (const b of backs) {
      const [edge, mid] = b.colors.map(c => luminance(hexToRgb(c)));
      expect(Math.abs(edge - green[0])).toBeLessThan(0.003);
      expect(Math.abs(mid - green[1])).toBeLessThan(0.003);
      expect(contrast(b.colors[1], colors.goldSoft)).toBeGreaterThan(7);
      expect(contrast(b.colors[1], colors.gold)).toBeGreaterThan(4);
    }
  });

  test('each new colour is well away from the last, round the wheel', () => {
    let hue = GREEN_BACK.hue;
    for (const b of backs) {
      const d = Math.abs(b.hue - hue) % 360;
      expect(Math.min(d, 360 - d)).toBeGreaterThanOrEqual(89.9);
      hue = b.hue;
    }
  });

  test('colours hardly ever come back', () => {
    expect(new Set(backs.map(b => b.colors[1])).size).toBeGreaterThan(1700);
  });
});

describe('live picture quality', () => {
  test('HD and data saver sit inside YouTube’s 720p range, and say what data they use', () => {
    for (const q of ['hd', 'saver'] as const) {
      expect(LIVE_BITRATES[q]).toBeGreaterThanOrEqual(1_500_000);
      expect(LIVE_BITRATES[q]).toBeLessThanOrEqual(4_000_000);
    }
    expect(gbPerHour('hd')).toBe(1.4);
    expect(gbPerHour('saver')).toBe(0.7);
  });

  test('a dual-format video live (vertical and horizontal) uses twice the data and upload', () => {
    expect(gbPerHour('hd', 2)).toBe(2.8);
    expect(gbPerHour('saver', 2)).toBe(1.5);
    expect(uploadMbps('hd')).toBe(3.9);
    expect(uploadMbps('hd', 2)).toBe(7.8);
    expect(uploadMbps('saver', 2)).toBe(4.1);
  });

  test('a video live is vertical 9:16, 720 × 1280, in sizes the encoder takes', () => {
    expect(VERTICAL.portrait).toBe(true);
    expect(VERTICAL.long / VERTICAL.short).toBeCloseTo(16 / 9, 5);
    expect(VERTICAL.short).toBe(720);
    expect(VERTICAL.long % 16).toBe(0);
    expect(VERTICAL.short % 16).toBe(0);
  });
});

describe('nasheeds behind a live', () => {
  it('plays the chosen nasheed, the own file, or nothing', () => {
    expect(
      nasheeds.bgSoundUri({ bgSound: 'darood-un-par', screenSound: null }),
    ).toBe('asset:///nasheeds/darood-un-par.m4a');
    const own = { uri: 'content://x', name: 'x.mp3' };
    expect(
      nasheeds.bgSoundUri({ bgSound: nasheeds.BG_OWN, screenSound: own }),
    ).toBe('content://x');
    expect(
      nasheeds.bgSoundUri({ bgSound: nasheeds.BG_OWN, screenSound: null }),
    ).toBeNull();
    expect(
      nasheeds.bgSoundUri({ bgSound: nasheeds.BG_NONE, screenSound: own }),
    ).toBeNull();
    expect(
      nasheeds.bgSoundUri({ bgSound: 'gone', screenSound: own }),
    ).toBeNull();
  });
  it('credits every nasheed as its licence asks', () => {
    for (const x of nasheeds.NASHEEDS) {
      const c = nasheeds.nasheedCredit(x);
      expect(c).toContain(x.title);
      expect(c).toContain(x.artist);
      expect(c).toContain(x.source);
      expect(c).toContain(x.licenceUrl);
    }
  });
  it('ships every sound it lists, each once, with a licence that allows a stream', () => {
    const fs = require('fs');
    const path = require('path');
    const ids = nasheeds.NASHEEDS.map(x => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect([nasheeds.BG_OWN, nasheeds.BG_NONE]).not.toContain(id);
    }
    for (const x of nasheeds.NASHEEDS) {
      // jest runs from the project folder
      const file = path.resolve(
        'android/app/src/main/assets',
        x.uri.replace('asset:///', ''),
      );
      expect(fs.existsSync(file)).toBe(true);
      expect(['CC BY 3.0', 'CC BY 4.0', 'CC0 1.0']).toContain(x.licence);
      expect(x.source.startsWith('https://')).toBe(true);
      expect(x.secs).toBeGreaterThan(30);
    }
  });
  it('names nature sounds in every language and says they are public domain', () => {
    const nature = nasheeds.NASHEEDS.filter(x => x.kind === 'nature');
    expect(nature.length).toBeGreaterThanOrEqual(4);
    for (const x of nature) {
      for (const lang of ['en', 'hi', 'ur', 'ar'] as const) {
        expect(nasheeds.soundName(x, lang).trim()).not.toBe('');
      }
      expect(x.licence).toBe('CC0 1.0');
      expect(nasheeds.nasheedCredit(x)).toContain('Background sound');
      expect(nasheeds.nasheedCredit(x)).toContain('public domain');
    }
    const n = nasheeds.nasheedById('darood-un-par')!;
    expect(nasheeds.soundName(n, 'hi')).toBe(n.title);
  });
  it('says where each sound was kept and what was changed in it', () => {
    for (const x of nasheeds.NASHEEDS) {
      const c = nasheeds.nasheedCredit(x);
      if (x.kind === 'nature') {
        expect(x.archive).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      } else {
        // Without a copy on Commons, the source is the artist's own upload.
        if (!x.archive)
          expect(x.source).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
        expect(c).toContain(x.changes ?? 'converted to AAC');
        if (x.kind === 'nasheed') expect(x.language).toMatch(/^[A-Za-z]+$/);
      }
      expect(c).toContain('on repeat');
    }
    expect(
      nasheeds.NASHEEDS.filter(x => x.kind === 'nasheed').length,
    ).toBeGreaterThanOrEqual(6);
  });
  it('names humming in every language and credits it like a nasheed', () => {
    const humming = nasheeds.NASHEEDS.filter(x => x.kind === 'humming');
    expect(humming.length).toBeGreaterThanOrEqual(3);
    for (const x of humming) {
      for (const lang of ['en', 'hi', 'ur', 'ar'] as const) {
        expect(nasheeds.soundName(x, lang).trim()).not.toBe('');
      }
      expect(x.licence).toBe('CC BY 3.0');
      expect(
        nasheeds.nasheedCredit(x).startsWith(`Nasheed: "${x.title}"`),
      ).toBe(true);
    }
  });
  it('plays a sound the app still has, or the default', () => {
    expect(nasheeds.nasheedById(nasheeds.BG_DEFAULT)).not.toBeNull();
    // An id from before the nasheeds were changed
    expect(nasheeds.knownBgSound('alhamdulillah')).toBe(nasheeds.BG_DEFAULT);
    expect(nasheeds.knownBgSound(undefined)).toBe(nasheeds.BG_DEFAULT);
    expect(nasheeds.knownBgSound('rain')).toBe('rain');
    expect(nasheeds.knownBgSound(nasheeds.BG_OWN)).toBe(nasheeds.BG_OWN);
    expect(nasheeds.knownBgSound(nasheeds.BG_NONE)).toBe(nasheeds.BG_NONE);
  });
  it('plays the sound behind a live at one of four levels, half by default', () => {
    expect(nasheeds.BG_VOLUMES).toContain(nasheeds.BG_VOLUME_DEFAULT);
    expect(nasheeds.BG_VOLUME_DEFAULT).toBeLessThan(1);
    for (const v of nasheeds.BG_VOLUMES) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
  it('puts the sound first in the credits, where its artist asks for it', () => {
    const n = nasheeds.nasheedById('darood-un-par')!;
    for (const text of [
      appScreenCredits(n),
      streamCredits({
        recitation: false,
        pages: false,
        translation: null,
        nasheed: n,
      }),
    ]) {
      expect(
        text.startsWith(`Nasheed: "${n.title}" by ${n.artist}, ${n.source}`),
      ).toBe(true);
      expect(text).toContain('Tanzil');
    }
    expect(appScreenCredits(null).startsWith('Quran text:')).toBe(true);
    expect(appScreenCredits(null)).toContain('HadeethEnc.com');
  });
});

describe('stories from the Quran', () => {
  const surahs: {
    n: number;
    ayahs: number;
  }[] = require('../src/islamic/data/surahs.json');
  const sections: unknown = require('../src/islamic/data/hadithBooks.json');

  test('every passage lies inside its surah', () => {
    for (const q of qisas.QISAS) {
      expect(q.passages.length).toBeGreaterThan(0);
      for (const x of q.passages) {
        const s = surahs.find(v => v.n === x.surah);
        expect(s).toBeDefined();
        expect(x.from).toBeGreaterThanOrEqual(1);
        expect(x.from).toBeLessThanOrEqual(x.to);
        expect(x.to).toBeLessThanOrEqual(s!.ayahs);
      }
    }
  });

  test('no verse is told twice in a story', () => {
    for (const q of qisas.QISAS) {
      const seen = new Set<string>();
      for (const x of q.passages) {
        for (let v = x.from; v <= x.to; v++) {
          const key = `${x.surah}:${v}`;
          expect(seen.has(key)).toBe(false);
          seen.add(key);
        }
      }
    }
  });

  test('ids are unique, every story is in a group and titled in all four languages', () => {
    const ids = qisas.QISAS.map(q => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = qisas.QISSA_GROUPS.map(g => g.id);
    for (const q of qisas.QISAS) {
      expect(groups).toContain(q.group);
      for (const lang of ['en', 'hi', 'ur', 'ar'] as const) {
        expect(q.title[lang].trim()).not.toBe('');
      }
    }
  });

  test('a story counts its verses', () => {
    expect(qisas.qissaVerses(qisas.qissaById('yusuf')!)).toBe(111);
    expect(qisas.qissaVerses(qisas.qissaById('ibrahim')!)).toBe(
      10 + 20 + 1 + 1,
    );
    expect(qisas.qissaById('nothing')).toBeNull();
  });

  test('the hadith links open the right Bukhari books', () => {
    const books: { key: string; sections: { id: number; name: string }[] }[] =
      sections as never;
    const bukhari = books.find(b => b.key === 'bukhari')!;
    const name = (id: number) => bukhari.sections.find(x => x.id === id)?.name;
    expect(qisas.HADITH_STORIES.map(h => name(h.section))).toEqual([
      'Prophets',
      'Companions of the Prophet',
      'Military Expeditions led by the Prophet (pbuh) (Al-Maghaazi)',
    ]);
  });
});

describe('Quran translations on a live', () => {
  test('only Kanz-ul-Iman goes on a live; the others show Arabic only', () => {
    expect(liveQuranTr('ur.kanzuliman')).toBe('ur.kanzuliman');
    expect(liveQuranTr('none')).toBe('none');
    for (const tr of [
      'en.sahih',
      'ur.jalandhry',
      'hi.hindi',
      'ar.muyassar',
    ] as const) {
      expect(liveQuranTr(tr)).toBe('none');
    }
  });
});

describe('a sound that fails to play', () => {
  test('ends its preview, but marks a recitation offline', () => {
    const handlers: Record<string, (e: unknown) => void> = {};
    const player = {
      play: jest.fn(),
      playLoop: jest.fn(),
      pickAudio: jest.fn(),
      append: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      next: jest.fn(),
      stop: jest.fn(),
    };
    jest.isolateModules(() => {
      jest.doMock('react-native', () => ({
        NativeModules: { RecitationPlayer: player },
        NativeEventEmitter: class {
          addListener(name: string, fn: (e: unknown) => void) {
            handlers[name] = fn;
            return { remove: () => {} };
          }
        },
      }));
      const rec = require('../src/islamic/recitation');
      const uri = nasheeds.NASHEEDS[1].uri;
      rec.recitation.preview(uri);
      expect(player.playLoop).toHaveBeenCalledWith(uri);
      handlers.RecitationError({ message: 'ERROR_CODE_IO_FILE_NOT_FOUND' });
      expect(player.stop).toHaveBeenCalledTimes(1);
      expect(rec.recitation.current().offline).toBe(false);
      // The next tap on its button plays it again.
      rec.recitation.preview(uri);
      expect(player.playLoop).toHaveBeenCalledTimes(2);
      rec.recitation.stopPreview();

      rec.recitation.start({ surah: 1, ayah: 1 }, { repeat: false });
      handlers.RecitationError({ message: 'ERROR_CODE_IO_NETWORK' });
      expect(rec.recitation.current().offline).toBe(true);
      rec.recitation.stop();
      jest.dontMock('react-native');
    });
  });
});

describe('a live of the app in both shapes at once', () => {
  test('sends the page upright to the vertical key and a copy to the usual one', () => {
    expect(windowTargets('dual', 'hkey', 'vkey')).toEqual({
      url: YOUTUBE_INGEST + 'hkey',
      verticalUrl: YOUTUBE_INGEST + 'vkey',
    });
    // One shape: the usual key alone, whatever the vertical key holds.
    for (const shape of ['vertical', 'horizontal'] as const) {
      expect(windowTargets(shape, 'hkey', 'vkey')).toEqual({
        url: YOUTUBE_INGEST + 'hkey',
        verticalUrl: null,
      });
      expect(liveKeyProblem(shape, 'hkey', '')).toBeNull();
      expect(liveKeyProblem(shape, ' ', 'vkey')).toBe('liveNeedKey');
    }
  });

  test('does not start without both keys, or with one key twice', () => {
    for (const [h, v] of [
      ['hkey', ''],
      ['', 'vkey'],
      ['', ''],
    ]) {
      expect(windowTargets('dual', h, v)).toEqual({
        url: null,
        verticalUrl: null,
      });
      expect(liveKeyProblem('dual', h, v)).toBe('videoNeedKeys');
    }
    expect(liveKeyProblem('dual', 'same', ' same ')).toBe('liveKeysSame');
    expect(windowTargets('dual', 'same', 'same').url).toBeNull();
    expect(liveKeyProblem('dual', 'hkey', 'vkey')).toBeNull();
    // Each stream 720 × 1280 (the copy turned): YouTube's vertical and horizontal sizes.
    expect(VERTICAL).toEqual({ long: 1280, short: 720, portrait: true });
  });
});

describe('a live to Facebook, or to YouTube and Facebook', () => {
  const dest = (over: Partial<Parameters<typeof liveTargets>[0]>) => ({
    shape: 'horizontal' as const,
    key: 'ykey',
    verticalKey: 'vkey',
    to: 'youtube' as const,
    fbKey: 'FB-123-abc',
    ...over,
  });

  test("a Facebook key goes to Facebook's ingest, never YouTube's", () => {
    expect(facebookUrl(' FB-123-abc ')).toBe(FACEBOOK_INGEST + 'FB-123-abc');
    expect(facebookUrl('rtmps://example.com/x')).toBe('rtmps://example.com/x');
    expect(facebookUrl('  ')).toBeNull();
    expect(looksLikeFacebookKey(' fb-1')).toBe(true);
    expect(looksLikeFacebookKey('abcd-efgh')).toBe(false);
  });

  test('only to YouTube: as before, and no Facebook stream', () => {
    expect(liveTargets(dest({}))).toEqual({
      url: YOUTUBE_INGEST + 'ykey',
      verticalUrl: null,
      facebookUrl: null,
      shape: 'horizontal',
    });
    expect(streamCount({ shape: 'dual', to: 'youtube' })).toBe(2);
    expect(liveDestProblem(dest({ fbKey: '' }))).toBeNull();
  });

  test('only to Facebook: one stream with the Facebook key, upright instead of dual', () => {
    expect(
      liveTargets(dest({ to: 'facebook', shape: 'dual', key: '' })),
    ).toEqual({
      url: FACEBOOK_INGEST + 'FB-123-abc',
      verticalUrl: null,
      facebookUrl: null,
      shape: 'vertical',
    });
    expect(shapeFor('horizontal', 'facebook')).toBe('horizontal');
    expect(streamCount({ shape: 'dual', to: 'facebook' })).toBe(1);
    expect(liveDestProblem(dest({ to: 'facebook', key: '' }))).toBeNull();
    expect(liveDestProblem(dest({ to: 'facebook', fbKey: ' ' }))).toBe(
      'liveNeedFbKey',
    );
  });

  test('to both: one more stream for Facebook, only when YouTube can go too', () => {
    expect(liveTargets(dest({ to: 'both' }))).toEqual({
      url: YOUTUBE_INGEST + 'ykey',
      verticalUrl: null,
      facebookUrl: FACEBOOK_INGEST + 'FB-123-abc',
      shape: 'horizontal',
    });
    expect(liveTargets(dest({ to: 'both', shape: 'dual' }))).toMatchObject({
      verticalUrl: YOUTUBE_INGEST + 'vkey',
      facebookUrl: FACEBOOK_INGEST + 'FB-123-abc',
      shape: 'dual',
    });
    expect(liveTargets(dest({ to: 'both', key: '' })).facebookUrl).toBeNull();
    expect(streamCount({ shape: 'horizontal', to: 'both' })).toBe(2);
    expect(streamCount({ shape: 'dual', to: 'both' })).toBe(3);
    expect(liveDestProblem(dest({ to: 'both', fbKey: '' }))).toBe(
      'liveNeedFbKey',
    );
    expect(liveDestProblem(dest({ to: 'both', key: '' }))).toBe('liveNeedKey');
  });

  test("a Facebook key in YouTube's box is caught before going live", () => {
    expect(liveDestProblem(dest({ key: 'FB-123-abc' }))).toBe('liveKeyIsFb');
    expect(liveDestProblem(dest({ shape: 'dual', verticalKey: 'FB-9' }))).toBe(
      'liveKeyIsFb',
    );
    // The vertical box does not count when the live has one shape.
    expect(liveDestProblem(dest({ verticalKey: 'FB-9' }))).toBeNull();
  });

  test("Facebook's refusal gets its own message", () => {
    expect(refusedMessage('facebook', 'both', 'liveRefused')).toBe(
      'liveRefusedFb',
    );
    expect(refusedMessage(null, 'facebook', 'videoRefused')).toBe(
      'liveRefusedFb',
    );
    expect(refusedMessage('youtube', 'both', 'liveRefused')).toBe(
      'liveRefused',
    );
    expect(refusedMessage(null, 'youtube', 'videoRefused')).toBe(
      'videoRefused',
    );
  });
});

describe('going live from any page', () => {
  test('the quick setup opens only when not live, the controls only while live', () => {
    jest.doMock('@react-navigation/native', () => ({
      useIsFocused: () => true,
    }));
    jest.doMock('../src/islamic/AppContext', () => ({ useApp: () => ({}) }));
    const { appLive } = require('../src/islamic/appLive');
    appLive.stop();
    appLive.openControls();
    expect(appLive.current().sheet).toBe('none');
    appLive.openSetup();
    expect(appLive.current().sheet).toBe('setup');
    appLive.start();
    expect(appLive.current()).toMatchObject({
      on: true,
      state: 'connecting',
      sheet: 'none',
    });
    appLive.setState('live');
    expect(appLive.current().state).toBe('live');
    appLive.openSetup();
    expect(appLive.current().sheet).toBe('controls');
    appLive.closeSheet();
    expect(appLive.current().sheet).toBe('none');
    appLive.stop();
    expect(appLive.current()).toMatchObject({
      on: false,
      state: 'off',
      sheet: 'none',
    });
    appLive.setState('live');
    expect(appLive.current().state).toBe('off');
  });

  test("the YouTube app's live is on the air at once, and no stream state changes it", () => {
    jest.doMock('@react-navigation/native', () => ({
      useIsFocused: () => true,
    }));
    jest.doMock('../src/islamic/AppContext', () => ({ useApp: () => ({}) }));
    const { appLive } = require('../src/islamic/appLive');
    appLive.stop();
    expect(appLive.current().via).toBe('app');
    appLive.start('youtube');
    expect(appLive.current()).toMatchObject({
      on: true,
      state: 'live',
      via: 'youtube',
    });
    // Only the app's own stream reports states.
    appLive.setState('connecting');
    expect(appLive.current().state).toBe('live');
    appLive.openSetup();
    expect(appLive.current().sheet).toBe('controls');
    appLive.stop();
    expect(appLive.current()).toMatchObject({ on: false, via: 'app' });
    appLive.start();
    expect(appLive.current()).toMatchObject({
      state: 'connecting',
      via: 'app',
    });
    appLive.stop();
  });
});

describe('Tasbih', () => {
  const tb = { dhikr: 0, count: 0, round: 1, total: 0, target: 33 };

  test('a count past the target starts a new round at 1, and the total keeps going', () => {
    expect(nextCount({ ...tb, count: 32, total: 32 })).toMatchObject({
      count: 33,
      round: 1,
      total: 33,
    });
    expect(nextCount({ ...tb, count: 33, total: 33 })).toMatchObject({
      count: 1,
      round: 2,
      total: 34,
    });
    expect(
      nextCount({ ...tb, target: 0, count: 500, total: 900 }),
    ).toMatchObject({ count: 501, round: 1, total: 901 });
  });

  test('counting by itself keeps an uneven, hand-like gap, and rests after a round', () => {
    for (const pace of [0, 1, 2] as const) {
      const base = PACE_MS[pace];
      expect(autoDelay(pace, 0, false)).toBe(Math.round(base * 0.85));
      expect(autoDelay(pace, 0.999, false)).toBeLessThanOrEqual(
        Math.round(base * 1.15),
      );
      expect(autoDelay(pace, 0.5, true)).toBe(base + ROUND_REST_MS);
    }
    expect(PACE_MS[0]).toBeGreaterThan(PACE_MS[1]);
    expect(PACE_MS[1]).toBeGreaterThan(PACE_MS[2]);
  });

  test('the total is grouped the way each language writes big numbers', () => {
    expect(groupedNumber(0, 'en')).toBe('0');
    expect(groupedNumber(999, 'en')).toBe('999');
    expect(groupedNumber(1234567, 'en')).toBe('1,234,567');
    expect(groupedNumber(1234, 'hi')).toBe('1,234');
    expect(groupedNumber(123456, 'hi')).toBe('1,23,456');
    expect(groupedNumber(12345678, 'ur')).toBe('1,23,45,678');
    expect(groupedNumber(1234567, 'ar')).toBe('١٬٢٣٤٬٥٦٧');
  });
});
