/** A video of a story (src/islamic/storyVideo.ts): what is spoken, shown and credited. */
import { LIBRARY } from '../src/islamic/library';
import { NASHEEDS } from '../src/islamic/nasheeds';
import {
  endCredits,
  videoDescription,
  videoLines,
  videoSeconds,
} from '../src/islamic/storyVideo';

const plan = (book: number, n: number) => {
  const b = LIBRARY[book];
  const w = b.waqiat[n];
  return {
    title: w.title,
    kicker: b.title.hi,
    paras: w.paras,
    lesson: w.lesson,
    lessonLabel: 'सबक़',
  };
};

test('every story has its title first, its lesson last, and a text for each line', () => {
  LIBRARY.forEach((b, i) =>
    b.waqiat.forEach((w, n) => {
      const { spoken, shown } = videoLines(plan(i, n));
      expect(shown.length).toBe(spoken.length);
      const kinds = shown.map(l => l.kind);
      expect(kinds.join(' ')).toMatch(/^(title )+(line )+(lesson ?)+$/);
      expect(shown[0]).toEqual({
        kind: 'title',
        label: b.title.hi,
        text: w.title,
      });
      expect(shown.every(l => l.text.trim() && l.text.length < 130)).toBe(true);
      expect(videoSeconds(spoken)).toBeGreaterThan(30);
    }),
  );
});

test('a text of the user without a title has neither title nor lesson', () => {
  const { shown } = videoLines({
    title: '',
    kicker: '',
    paras: ['पहला वाक्य।', '', 'दूसरा, और आख़िरी।'],
    lesson: '',
    lessonLabel: '',
  });
  expect(shown).toEqual([
    { kind: 'line', label: '', text: 'पहला वाक्य।' },
    { kind: 'line', label: '', text: 'दूसरा, और आख़िरी।' },
  ]);
  expect(videoSeconds([])).toBe(0);
});

test('the sound and the voice are credited in the video and in its description', () => {
  for (const n of NASHEEDS) {
    expect(endCredits(n)).toContain(n.artist);
    expect(endCredits(n)).toContain(n.licence);
    const text = videoDescription({
      title: 'उनवान',
      kicker: 'किताब',
      sources: 'नूह 1–28',
      sourcesLabel: 'हवाले',
      sound: n,
    });
    expect(text.indexOf(n.source)).toBeGreaterThan(0);
    expect(text.indexOf(n.source)).toBeLessThan(text.indexOf('हवाले'));
    expect(text).toContain('Pocket TTS Hindi');
  }
  expect(endCredits(null)).not.toContain('Nasheed');
});
