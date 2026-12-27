// Turns text into mouth shapes for Character.say(): text -> sounds -> shapes -> a timeline that fits the audio.
// Pure functions, no React, so they are easy to test.
import { MOUTH, Motion, Row, sample } from './motion';
import { SOUNDS_LIKE } from './words';

// The mouth shapes used for speech (often called visemes), each shared by sounds that look the same on the lips.
export type Shape =
  | 'closed'   // m b p, and the pause between words
  | 'teethLip' // f v
  | 'tongue'   // l t d n th
  | 'teeth'    // s z sh ch j
  | 'uh'       // k g h, and the "uh" in "cup"
  | 'ah' | 'ee' | 'oh' | 'oo';

// Words are first spelled out as sounds, one character each. Upper-case vowels are full length; e and u are the
// short second half of a double vowel ("my" = Ae, "go" = Ou). weight = length relative to a full vowel.
const SOUND: Record<string, { shape: Shape; weight: number; vowel?: true }> = {
  A: { shape: 'ah', weight: 1, vowel: true }, E: { shape: 'ee', weight: 1, vowel: true },
  O: { shape: 'oh', weight: 1, vowel: true }, U: { shape: 'oo', weight: 1, vowel: true },
  h: { shape: 'uh', weight: 0.8, vowel: true }, e: { shape: 'ee', weight: 0.55 }, u: { shape: 'oo', weight: 0.55 },
  M: { shape: 'closed', weight: 0.6 }, F: { shape: 'teethLip', weight: 0.6 }, S: { shape: 'teeth', weight: 0.55 },
  L: { shape: 'tongue', weight: 0.5 }, K: { shape: 'uh', weight: 0.5 }, R: { shape: 'oo', weight: 0.5 },
};

// ---------- English ----------
// Spelling rules, tried in order at each position; the first match wins. [spelling, sounds]
const LONG = '(?=[^aeiouwxy](?:e[sdr]?|0l|ing)s?$)'; // a vowel made long by the ending: make, liked, table, making
const ENGLISH = ([
  // beginnings and endings
  ['^kn', 'L'], ['^gn', 'L'], ['^wr', 'R'], ['^ps', 'S'], ['^wh(?=o)', 'K'], ['^gh', 'K'], ['^y', 'e'],
  ['mb$', 'M'], ['tion', 'ShL'], ['[sc]ion', 'ShL'], ['ture$', 'Sh'], ['ild$|ind$', 'AeL'], ['dge', 'S'], ['nge', 'LS'], ['0', 'h'],
  // consonant pairs
  ['sch', 'SK'], ['tch', 'S'], ['[cs]h', 'S'], ['ph', 'F'], ['th', 'L'], ['wh', 'R'], ['ck', 'K'], ['qu', 'KR'], ['ng', 'K'],
  // vowel groups
  ['eigh', 'Ee'], ['igh', 'Ae'], ['[ao]ugh', 'O'], ['eau', 'Ou'], ['oor', 'O'], ['ee|ea', 'E'], ['a[iy]|e[iy]', 'Ee'],
  ['oo', 'U'], ['our|oar|ore?', 'O'], ['oa|oe', 'Ou'], ['ou|ow(?=[nde])', 'Au'], ['ow', 'Ou'], ['o[iy]', 'Oe'],
  ['au|aw|a(?=l[kl])', 'O'], ['ie$|ie(?=[sd]$)', 'Ae'], ['ie', 'E'], ['ew|ui|ue', 'U'],
  ['are$', 'Eh'], ['ar', 'A'], ['ere$|ear', 'Eh'], ['[eiu]re?(?![aeiou])', 'h'],
  // single vowels
  ['a' + LONG, 'Ee'], ['[iy]' + LONG, 'Ae'], ['o' + LONG + '|o$', 'Ou'], ['u(?=[^aeiou][aeiou])|u$', 'U'],
  ['a', 'A'], ['e|i|y', 'E'], ['o', 'O'], ['u', 'h'],
  // single consonants
  ['[mbp]', 'M'], ['[fv]', 'F'], ['[cg](?=[eiy])|[szj]', 'S'], ['[ltdn]', 'L'], ['x', 'KS'], ['[wr]', 'R'], ['gh', ''], ['[ckgqh]', 'K'],
] as [string, string][]).map(([spelling, sounds]) => [new RegExp(spelling, 'y'), sounds] as const);

function english(word: string): string {
  const w = word.replace(/([^aeiouyl])le(s?)$/, (_, before, s) => `${before}0l${s}`); // table -> tab0l: 0 is a short uh
  if (/^[^aeiou]+y$/.test(w)) return english(w.slice(0, -1) + 'ie'); // my, fly
  let out = '';
  for (let i = 0; i < w.length;) {
    // silent e at the end ("make", "likes", "named"), unless it is the word's only vowel ("me") or is
    // needed to say the ending ("boxes", "wanted")
    const ending = w.slice(i);
    const silent = (ending === 'e' || (ending === 'es' && !/[sxzcgh]/.test(w[i - 1])) || (ending === 'ed' && !/[td]/.test(w[i - 1])))
      && /[aeiou]|.y/.test(w.slice(0, i)); // a y at the very start is a consonant: "yes"
    if (silent) { i++; continue; }
    const rule = ENGLISH.find(([re]) => { re.lastIndex = i; return re.test(w); });
    out += rule ? rule[1] : '';
    i = rule ? rule[0].lastIndex : i + 1;
  }
  return out;
}

// ---------- Amharic / Ge'ez ----------
// The main Unicode block has one row of 8 letters per consonant, in a fixed vowel order, so the sounds can be
// read straight off the code point. One character per row, from U+1200; w marks the rows with a built-in "w".
const CONSONANTS = 'KLKMSRSSKwKwMFLSKwLLAKwKwRASSeLLSKwKLSMSSFM';
const VOWELS = ['h', 'U', 'E', 'A', 'E', '', 'O', 'RA'];
const ETHIOPIC = /[\u1200-\u139f\u2d80-\u2ddf\uab00-\uab2f]/;

function ethiopic(word: string): string {
  return [...word].map((ch, i) => {
    const cp = ch.charCodeAt(0) - 0x1200;
    const row = CONSONANTS[cp >> 3], order = cp & 7;
    if (cp < 0 || !ETHIOPIC.test(ch)) return '';
    if (!row) return 'KA'; // rare letters outside the main rows
    // letters that are only a vowel, or h + vowel, say "a" in their first form (አ, ሀ)
    const open = row === 'A' || [0, 2, 16].includes(cp >> 3);
    // the sixth form is usually a bare consonant, but needs a short vowel to start a word (ልጅ)
    const vowel = order === 0 && open ? 'A' : order === 5 && i === 0 ? 'h' : VOWELS[order];
    if (row === 'A') return vowel;
    return row === 'w' ? 'KR' + (order === 7 ? 'A' : vowel) : row + vowel;
  }).join('');
}

// ---------- timeline ----------
// Everything that separates words, including the Ethiopic wordspace and punctuation (U+1361-1368). Apostrophes stay.
const WORD_BREAK = /[\s\u1361-\u1368.,!?;:\u00a1\u00bf"()[\]\-\u2013\u2014\u201c\u201d]+/;

export function wordsIn(text: string): string[] {
  return text.toLowerCase().replace(/[\u2018\u2019]/g, "'")
    .replace(/\d/g, ' $& ') // numbers are read digit by digit
    .split(WORD_BREAK).map(w => w.replace(/^'+|'+$/g, '')).filter(Boolean);
}

export function sounds(word: string): string {
  const w = SOUNDS_LIKE[word] ?? word;
  if (ETHIOPIC.test(w)) return ethiopic(w) || 'h';
  const latin = w.normalize('NFD').replace(/[^a-z]/g, ''); // also drops accents
  return latin ? english(latin) || 'h' : 'KA'.repeat(Math.ceil(w.length / 2)); // other scripts: just open and close
}

export type Cue = { at: number; shape: Shape; wordStart?: boolean };
export type SayOptions = {
  /** Length of the audio in ms. The mouth movements are spread over it. */
  duration?: number;
  /** Exact start of every word in the audio, in ms, if you have them. One number per word. */
  wordTimes?: number[];
};

const NATURAL = 130; // ms for a full vowel when no audio length is given
const MIN = 60; // a shape shown for less than this just flickers
const PAUSE = 0.6; // closed mouth between words, relative to a full vowel
// What to leave out, step by step, when there is too little time for every sound. Lips closing always stays.
const DROP = [/^$/, /[KLReu]/g, /[KLReuSF]/g];

type Step = { shape: Shape; weight: number; vowel?: boolean; wordStart?: boolean };

function steps(word: string, drop: RegExp): Step[] {
  const all = sounds(word);
  const out: Step[] = [];
  for (const s of all.replace(drop, '') || all[0]) {
    const last = out[out.length - 1];
    if (last?.shape === SOUND[s].shape) last.weight = Math.max(last.weight, SOUND[s].weight); // "ss", "nt": one shape
    else out.push({ ...SOUND[s] });
  }
  out[0].wordStart = true;
  return out;
}

// Lays the words out from `from`, filling `length` ms.
function lay(words: string[], from: number, length?: number): { cues: Cue[]; end: number } {
  let line: Step[] = [], unit = 0;
  for (const drop of DROP) {
    line = words.flatMap((w, i) => [...(i ? [{ shape: 'closed', weight: PAUSE } as Step] : []), ...steps(w, drop)]);
    unit = length ? length / line.reduce((sum, s) => sum + s.weight, 0) : NATURAL;
    if (unit * Math.min(...line.map(s => s.weight)) >= MIN) break;
  }
  // still too fast (long text, very short clip): show only every nth shape
  const every = Math.ceil(MIN / (unit * 0.6));
  if (every > 1) {
    line = line.filter((_, i) => i % every === 0);
    unit = length! / line.reduce((sum, s) => sum + s.weight, 0);
  }
  // slow speech stretches the vowels, not the consonants
  const sum = (vowel: boolean) => line.reduce((n, s) => n + (!!s.vowel === vowel ? s.weight : 0), 0);
  const short = sum(true) ? Math.min(unit, 200) : unit;
  const long = sum(true) ? (unit * (sum(true) + sum(false)) - short * sum(false)) / sum(true) : unit;
  let t = from;
  const cues = line.map(({ shape, weight, vowel, wordStart }): Cue => {
    const at = Math.round(t);
    t += weight * (vowel ? long : short);
    return wordStart ? { at, shape, wordStart } : { at, shape };
  });
  return { cues, end: Math.round(t) };
}

// Which mouth shape to show when (ms from the start) while `text` is spoken.
export function mouthCues(text: string, { duration, wordTimes }: SayOptions = {}): { cues: Cue[]; total: number } {
  const words = wordsIn(text);
  if (!words.length) return { cues: [], total: 0 };
  if (wordTimes && wordTimes.length !== words.length) {
    console.warn(`say(): got ${wordTimes.length} wordTimes for ${words.length} words, so they were ignored`);
    wordTimes = undefined;
  }
  if (!wordTimes) {
    const { cues, end } = lay(words, 0, duration);
    return { cues, total: end };
  }
  const cues: Cue[] = [];
  let total = 0;
  words.forEach((word, i) => {
    const next = wordTimes![i + 1] ?? duration ?? Infinity;
    // a word lasts until the next one starts, but not much longer than it takes to say
    const length = Math.max(MIN, Math.min(next - wordTimes![i], lay([word], 0).end * 1.4));
    const part = lay([word], wordTimes![i], length);
    cues.push(...part.cues);
    if (part.end < next) cues.push({ at: part.end, shape: 'closed' });
    total = part.end;
  });
  return { cues, total };
}

// Rough size of each mouth shape, to ease from one to the next; "rest" is the smile before and after speaking.
const SIZE: Record<Shape | 'rest', [wide: number, open: number]> = {
  rest: [30, 14], closed: [26, 5], teethLip: [24, 9], tongue: [24, 16], teeth: [26, 13], uh: [22, 12], ah: [28, 26], ee: [34, 15], oh: [21, 22], oo: [15, 14],
};

// The same as something to play: the mouth, plus (unless `moves` is false) the easing between its shapes, a tiny nod
// on each word and a lift of the eyebrows on every third. sayMouth is -1 when not speaking.
export function speechMotion(text: string, options?: SayOptions, moves = true): Motion<'sayMouth' | 'sayWide' | 'sayOpen' | 'sayNod' | 'sayBrow'> {
  const { cues, total } = mouthCues(text, options);
  const sayMouth: Row[] = [[0, -1], ...cues.map((c): Row => [c.at, MOUTH[c.shape], 'step'])];
  if (!moves) return { duration: total, tracks: { sayMouth } };
  const starts = cues.filter(c => c.wordStart).map(c => c.at);
  // up to `peak` and back at each start; a new one takes over from wherever the last one had got to
  const bumps = (at: number[], peak: number, up: number, down: number): Row[] => at.reduce((rows: Row[], t) => {
    const from = sample(rows, t);
    return [...rows.filter(r => r[0] < t), [t, from], [t + up, peak], [t + up + down, 0]];
  }, [[0, 0]]);
  // A shape appears at about the size of the one before it, settles to its own, and leaves towards the next one, so
  // the mouth opens and closes instead of popping.
  const settle = (axis: 0 | 1, least: number, most: number): Row[] => [[0, 1], ...cues.flatMap((c, i): Row[] => {
    const next = cues[i + 1]?.at ?? total, length = next - c.at, own = SIZE[c.shape][axis];
    const like = (other?: Cue) => Math.min(most, Math.max(least, SIZE[other?.shape ?? 'rest'][axis] / own));
    return [[c.at, like(cues[i - 1]), 'step'], [c.at + Math.min(70, length * 0.45), 1, 'rise'], [next - Math.min(45, length * 0.3), 1], [next, like(cues[i + 1]), 'gravity']];
  }), [total, 1, 'step']];
  return { duration: total, tracks: {
    sayMouth, sayWide: settle(0, 0.8, 1.2), sayOpen: settle(1, 0.55, 1.3), sayNod: bumps(starts, 2.5, 90, 220), sayBrow: bumps(starts.filter((_, i) => i % 3 === 0), -4, 120, 350),
  } };
}
