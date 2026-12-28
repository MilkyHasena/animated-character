// Checks on the animation data and the lip sync that need no screen.
import { EYES, HAND, MOUTH, PartName, REST, sample } from '../../react-native/character/motion';
import { MOTIONS } from '../../react-native/character/reactions';
import { FOX_MOMENTS, FOX_MOTIONS, FOX_REST } from '../../react-native/character/fox-motions';
import { mouthCues, sounds, speechMotion } from '../../react-native/character/speech';

// word -> sounds (see SOUND in speech.ts). A changed spelling rule that breaks one of these shows up here.
const WORDS: Record<string, string> = {
  mama: 'MAMA', fifi: 'FEFE', hello: 'KELLOu', make: 'MEeK', table: 'LEeMhL', likes: 'LAeKS', wanted: 'RALLEL', boxes: 'MOKSES',
  my: 'MAe', knee: 'LE', phone: 'FOuL', shoe: 'SU', good: 'KUL', how: 'KAu', apple: 'AMMhL', banana: 'MALALA', water: 'ROLh', yes: 'eES', child: 'SAeL', find: 'FAeL', wind: 'RELLL', soup: 'SUM', work: 'RhK', watch: 'ROS', sugar: 'SUKh', village: 'FELLES', together: 'LUKELh', "don't": 'LOuLL',
  ሰላም: 'ShLAM', አመሰግናለሁ: 'AMhShKLALhKU', ልጅ: 'LhS', ቤት: 'MEL', እናት: 'hLAL', ቋንቋ: 'KRALKRA', ኢትዮጵያ: 'ELeOMeA', ፀሐይ: 'ShKAe',
};

export function run(): string[] {
  const problems: string[] = [];
  const expect = (ok: boolean, message: string) => { if (!ok) problems.push(message); };

  // ---- reactions ----
  const switched = { mouth: Object.values(MOUTH), eyes: Object.values(EYES), hand: Object.values(HAND), handR: Object.values(HAND) } as Record<string, number[]>;
  for (const [variant, motions] of Object.entries(MOTIONS)) for (const [name, { duration, tracks }] of Object.entries(motions)) {
    for (const [part, rows] of Object.entries(tracks)) {
      const at = `${variant} ${name} ${part}`, rest = REST[part as PartName];
      expect(rows[0][0] === 0, `${at}: must start with a keyframe at 0`);
      rows.forEach((r, i) => expect(r.every(v => typeof v === 'string' || v === undefined || Number.isFinite(v)) && (!i || r[0] >= rows[i - 1][0]), `${at}: keyframe ${i} is out of order or not a number`));
      expect(rows.at(-1)![0] <= duration + 1e-6, `${at}: runs past the end of the motion`);
      if (part in switched) {
        for (const [, v] of rows) expect(switched[part].includes(v), `${at}: ${v} is not a drawing`);
        continue; // drawings may still differ at the end: they switch back to rest with everything else
      }
      // no jump when it ends: back at rest, or an effect that is invisible by then
      const hidden = /^(spark\d|pop|thud|cheer)$/.test(part) ? [0, 1] : /^mic(Y|Rot)$/.test(part) && sample(tracks.micFade!, duration) === 0 ? [rows.at(-1)![1]] : [rest];
      expect(hidden.includes(sample(rows, duration)), `${at}: ends at ${sample(rows, duration)} instead of ${rest}`);
    }
  }
  for (const [name, { duration, tracks }] of [...Object.entries(FOX_MOTIONS), ...FOX_MOMENTS.map((m, i) => [`moment${i}`, m] as const)]) for (const [part, rows] of Object.entries(tracks)) {
    const at = `fox ${name} ${part}`, rest = FOX_REST[part as keyof typeof FOX_REST];
    expect(rows[0][0] === 0, `${at}: must start with a keyframe at 0`);
    rows.forEach((r, i) => expect(Number.isFinite(r[1]) && (!i || r[0] >= rows[i - 1][0]), `${at}: keyframe ${i} is out of order or not a number`));
    expect(rows.at(-1)![0] <= duration, `${at}: runs past the end of the motion`);
    expect(sample(rows, duration) === rest, `${at}: ends at ${sample(rows, duration)} instead of ${rest}`);
  }
  // the curve must match the one the motions were designed with
  for (const [x, y] of [[0, 0], [0.25, 0.1577], [0.5, 0.5], [0.75, 0.8423], [1, 1]]) {
    expect(Math.abs(sample([[0, 0], [1, 1]], x) - y) < 0.001, `easing at ${x} is ${sample([[0, 0], [1, 1]], x)}, expected ${y}`);
  }

  // ---- lip sync ----
  for (const [word, want] of Object.entries(WORDS)) expect(sounds(word) === want, `"${word}" sounds like ${sounds(word)}, expected ${want}`);
  const texts = ['Hi', 'mama', 'Good morning, how are you today?', 'ሰላም ነው።', 'I have 42 apples', 'Привет мир', 'hmm', "Don't worry, it's a beautiful day and we're going to the market together"];
  for (const text of texts) for (const duration of [undefined, 250, 600, 1200, 2500, 6000]) {
    const { cues, total } = mouthCues(text, { duration });
    const at = `"${text}" in ${duration ?? 'natural'} ms`;
    expect(!duration || Math.abs(total - duration) <= 2, `${at}: takes ${total}`);
    expect(cues[0].at === 0, `${at}: starts late`);
    cues.forEach((c, i) => expect((cues[i + 1]?.at ?? total) - c.at >= 40, `${at}: shape ${i} only flickers`));
    const { tracks } = speechMotion(text, { duration });
    for (const rows of Object.values(tracks)) rows.forEach((r, i) => expect(!i || r[0] >= rows[i - 1][0], `${at}: keyframes out of order`));
    for (const axis of [tracks.sayWide!, tracks.sayOpen!]) {
      expect(axis.every(r => r[1] >= 0.55 && r[1] <= 1.3) && sample(axis, total) === 1, `${at}: the mouth is stretched too far or left stretched`);
    }
    expect(Math.max(...tracks.sayNod!.map(r => r[1])) <= 2.5, `${at}: nods too far`);
  }
  expect(mouthCues('').total === 0 && mouthCues('?!').cues.length === 0, 'empty text must not move the mouth');
  const starts = mouthCues('good morning sara', { wordTimes: [100, 500, 1400], duration: 2000 }).cues.filter(c => c.wordStart).map(c => c.at);
  expect(starts.join() === '100,500,1400', `wordTimes: words start at ${starts}`);
  return problems;
}
