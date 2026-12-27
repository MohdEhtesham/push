/**
 * Hindi text made ready for the voice (voice.ts). The model knows Devanagari words only: no
 * digits, no punctuation, no other script. So numbers become words, ﷺ is said in full, and the
 * text is cut into short lines at its punctuation, each followed by the silence it stands for.
 */

/**
 * One line for the voice: its words, the silence after it (ms), and its paragraph; `shown` is the
 * same line with its punctuation, to be read on a video.
 */
export type Line = { text: string; shown: string; pause: number; para: number };

const TO_99 =
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'.split(
    ' ',
  );

/** A whole number in Hindi words; past the crores it is read digit by digit. */
export function numberWords(n: number): string {
  if (n >= 1e9) return digitsRead(String(n));
  const out: string[] = [];
  let rest = n;
  for (const [size, name] of [
    [1e7, 'करोड़'],
    [1e5, 'लाख'],
    [1e3, 'हज़ार'],
    [100, 'सौ'],
  ] as const) {
    const k = Math.floor(rest / size);
    if (k) out.push(TO_99[k], name);
    rest %= size;
  }
  if (rest || !out.length) out.push(TO_99[rest]);
  return out.join(' ');
}

const digitsRead = (s: string) => [...s].map(d => TO_99[Number(d)]).join(' ');

const DARUD = ' सल्लल्लाहु अलैहि वसल्लम ';

/** Numbers, ﷺ and hyphens turned into words; the punctuation stays. */
export function spokenText(text: string): string {
  return (
    text
      .normalize('NFC')
      .replace(/ﷺ|\(\s*स\.?\s*अ\.?\s*व\.?\s*\)/g, DARUD)
      .replace(/ﷻ/g, ' जल्ला जलालुहू ')
      .replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966))
      // 1,00,000 is one number.
      .replace(/(\d),(?=\d{2,3}(?!\d)|\d{2},)/g, '$1')
      .replace(/(\d+)\s*%/g, '$1 फ़ीसद')
      .replace(/(\d+)\.(\d+)/g, (_, a, b) => `${a} दशमलव ${digitsRead(b)}`)
      .replace(
        /\d+/g,
        d => ` ${d.length > 15 ? digitsRead(d) : numberWords(Number(d))} `,
      )
      // नबी-ए-करीम is read as three words; a dash between spaces is a short stop.
      .replace(/\s[-–—]+\s/g, ', ')
      .replace(/[—–]/g, ', ')
      .replace(/-/g, ' ')
  );
}

/** Silences, in ms: after a sentence, a comma or the like, a long line cut anywhere, a paragraph. */
const PAUSE = { sentence: 420, clause: 190, cut: 40, para: 750 };
/** The model reads up to 50 tokens at once: about this many words. */
const MAX_WORDS = 15;

const SENTENCE_END = /[।॥.!?؟…\n]/;
const BREAK = /([।॥.!?؟…\n,،;؛:()[\]]+)/;

/** Devanagari words only: quotes and letters of other scripts are left out. */
const wordsOf = (s: string) =>
  s
    .replace(/[।॥॰]/g, ' ')
    .replace(/[^\u0900-\u097F\u200C\u200D\s]/g, ' ')
    .split(/\s+/)
    .filter(w => /[\u0904-\u0939\u0958-\u0961]/.test(w) || w === 'ॐ');

/** The lines of a text's paragraphs, in the order they are spoken. */
export function speechLines(paras: string[]): Line[] {
  const lines: Line[] = [];
  paras.forEach((p, para) => {
    const first = lines.length;
    let words: string[] = [];
    let marked: string[] = [];
    const flush = (pause: number) => {
      while (words.length > MAX_WORDS) {
        // Two parts of like length, so that none is left with a word or two.
        const parts = Math.ceil(words.length / MAX_WORDS);
        const n = Math.ceil(words.length / parts);
        lines.push({
          text: words.splice(0, n).join(' '),
          shown: marked.splice(0, n).join(' '),
          pause: PAUSE.cut,
          para,
        });
      }
      if (words.length)
        lines.push({
          text: words.join(' '),
          shown: marked.join(' '),
          pause,
          para,
        });
      words = [];
      marked = [];
    };
    const parts = spokenText(p).split(BREAK);
    for (let i = 0; i < parts.length; i += 2) {
      const next = wordsOf(parts[i]);
      // Clauses are read together while they fit; the model reads very short lines less well.
      if (words.length && words.length + next.length > MAX_WORDS)
        flush(PAUSE.clause);
      words.push(...next);
      // The marks after its last word; not an opening bracket, which belongs to what follows.
      const mark = /^[।॥.!?؟…,،;؛:]+/.exec(parts[i + 1] ?? '')?.[0] ?? '';
      if (next.length && mark) next.push(next.pop() + mark);
      marked.push(...next);
      if (SENTENCE_END.test(parts[i + 1] ?? '')) flush(PAUSE.sentence);
    }
    flush(PAUSE.sentence);
    if (lines.length > first) lines[lines.length - 1].pause = PAUSE.para;
  });
  return lines;
}

/** Whether a text has letters the voice cannot read (Latin, Urdu, Arabic…), which it leaves out. */
export const hasOtherScript = (text: string) =>
  /[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(text);
