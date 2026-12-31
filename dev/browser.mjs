// Checks that need the characters drawn and moving. Uses the Edge or Chrome that is already on the computer.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const references = path.join(import.meta.dirname, 'snapshots'), changed = path.join(import.meta.dirname, 'changed');
const SHEETS = ['mouths', 'correct', 'headShake', 'facepalm', 'wave', 'highFive', 'clap', 'impatient', 'micDrop', 'dance', 'tickle', 'tickleBig'];
const FOX = ['hello', 'wave', 'tickle', 'tickleBig', 'moment0', 'moment2', 'moment3', 'moment4'];

export async function run({ url, update, chromium }) {
  let browser;
  for (const channel of ['msedge', 'chrome']) browser ??= await chromium.launch({ channel }).catch(() => undefined);
  if (!browser) return ['No Edge or Chrome found to draw the characters in'];
  const open = async query => {
    const page = await browser.newPage({ viewport: { width: 1300, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${url}/?${query}`, { waitUntil: 'load', timeout: 40000 });
    await page.waitForFunction(() => document.querySelectorAll('svg').length > 18, null, { timeout: 20000 })
      .catch(() => { throw new Error(`/?${query} did not draw the characters. ${errors.join('\n')}`); });
    await page.waitForTimeout(400);
    return { page, errors };
  };
  try {
    (await open('pose')).page.close(); // the first page prepares the libraries; the others can then load together
    const found = await Promise.all([layers(open, 'pose'), layers(open, 'fox=rest&reduced'), behaviour(open), foxBehaviour(open), taps(open), snapshots(open, update)]);
    return found.flat();
  } finally { await browser.close(); }
}

// Every drawing must be cropped to its own box (speed), and nothing may stick out of that box (cut-off edges).
async function layers(open, query) {
  const { page, errors } = await open(query);
  const found = await page.evaluate(async () => {
    const problems = new Set();
    const margin = 12, scale = 2;
    await Promise.all([...document.querySelectorAll('svg')].map(async svg => {
      const [x, y, w, h] = svg.getAttribute('viewBox').split(/[ ,]+/).map(Number);
      if (w === 512 || w === 1263) { problems.add(`a drawing has no box: ${svg.innerHTML.slice(0, 90)}`); return; }
      const copy = svg.cloneNode(true);
      const W = Math.ceil((w + 2 * margin) * scale), H = Math.ceil((h + 2 * margin) * scale);
      for (const [k, v] of Object.entries({ xmlns: 'http://www.w3.org/2000/svg', viewBox: `${x - margin} ${y - margin} ${W / scale} ${H / scale}`, width: W, height: H })) copy.setAttribute(k, v);
      const image = new Image();
      image.src = `data:image/svg+xml;utf8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
      await image.decode();
      const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      g.drawImage(image, 0, 0);
      const { data } = g.getImageData(0, 0, W, H);
      let out = 0;
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
        const inside = px >= margin * scale - 1 && px <= (margin + w) * scale && py >= margin * scale - 1 && py <= (margin + h) * scale;
        if (!inside && data[(py * W + px) * 4 + 3] > 40) out++;
      }
      if (out) problems.add(`a drawing is cut off by its box [${x}, ${y}, ${w}, ${h}] (${out} pixels outside)`);
    }));
    return [...problems];
  });
  return [...found, ...errors];
}

// Plays everything for real and looks at what is left behind.
async function behaviour(open) {
  const { page, errors } = await open('sheet=all&size=90&plain');
  const found = await page.evaluate(async () => {
    const problems = [], wait = ms => new Promise(r => setTimeout(r, ms));
    const expect = (ok, message) => { if (!ok) problems.push(message); };
    const moved = c => Object.keys(REST).filter(k => c.parts[k].value !== REST[k]);
    const by = label => stage.find(s => s.label === label).character;
    stage.forEach(s => s.character.stop());
    await wait(60);
    // every motion, on its own character, all at once
    await Promise.all(stage.map(async ({ variant, label, character }) => {
      const start = performance.now(), { duration, tracks } = MOTIONS[variant][label], seen = new Set();
      const watch = setInterval(() => moved(character).forEach(k => seen.add(k)), 20);
      const finished = await character.play(label);
      const took = performance.now() - start;
      clearInterval(watch);
      await wait(60);
      expect(finished === true, `${variant} ${label}: did not report that it finished`);
      expect(Math.abs(took - duration) < 250, `${variant} ${label}: took ${Math.round(took)} ms instead of ${duration}`);
      expect(!moved(character).length, `${variant} ${label}: left ${moved(character)} out of place`);
      const still = Object.keys(tracks).filter(k => !seen.has(k) && new Set(tracks[k].map(r => r[1])).size > 1);
      expect(!still.length, `${variant} ${label}: ${still} never moved`);
    }));
    // interrupting, stopping, taking turns
    const a = by('correct'), b = by('dance'), c = by('wave'), d = by('clap');
    await Promise.all([
      (async () => {
        const first = a.play('dance');
        await wait(700);
        const second = a.play('wave');
        expect(await first === false, 'an interrupted reaction must resolve with false');
        expect(await second === true, 'the reaction that interrupts must finish');
      })(),
      (async () => {
        const dance = b.play('dance'), talk = b.say('good morning my friend', { duration: 3000 });
        await wait(600);
        b.stop();
        expect(await dance === false && await talk === false, 'stop() must end the reaction and the speech');
        await wait(200);
        expect(!moved(b).length, `stop() left ${moved(b)} out of place`);
      })(),
      (async () => {
        const used = [];
        for (let i = 0; i < 3; i++) {
          const turn = c.play('wrong');
          await wait(1000);
          used.push(c.parts.hand.value === HAND.face ? 'facepalm' : 'headShake');
          c.stop();
          await turn;
        }
        expect(used.join() === 'headShake,facepalm,headShake', `wrong should take turns, but played ${used}`);
      })(),
      (async () => {
        const start = performance.now();
        expect(await d.say('mama', { duration: 700 }) === true, 'say() must report that it finished');
        expect(Math.abs(performance.now() - start - 700) < 200, 'say() must last as long as the clip');
      })(),
    ]);
    return problems;
  });
  return [...found, ...errors];
}

// The fox greets by itself, can be replayed or stopped, and always ends up in its default animation.
async function foxBehaviour(open) {
  const { page, errors } = await open('fox&size=300');
  const found = await page.evaluate(async () => {
    const problems = [], wait = ms => new Promise(r => setTimeout(r, ms));
    const expect = (ok, message) => { if (!ok) problems.push(message); };
    const moved = () => Object.keys(FOX_REST).filter(k => fox.parts[k].value !== FOX_REST[k]);
    let opened = false, jumped = false;
    const watch = setInterval(() => { opened ||= fox.parts.hand.value === 1; jumped ||= fox.parts.rigY.value < -5; }, 15);
    await wait(4100);
    expect(opened, 'fox: did not wave when it appeared');
    jumped = false;
    expect(await fox.play('hello') === true && jumped, 'fox: hello must pop up and finish');
    clearInterval(watch);
    const cut = fox.play('wave');
    await wait(900);
    fox.stop();
    expect(await cut === false, 'fox: stop() must report the wave as cut short');
    await wait(80);
    expect(!moved().length, `fox: stop() left ${moved()} out of place`);
    return problems;
  });
  return [...found, ...errors];
}

// Real clicks: a giggle, a big laugh after five quick ones, and never in the middle of a real animation.
async function taps(open) {
  const one = async (query, who, [x, y], beside, big) => {
    const { page, errors } = await open(query), problems = [];
    const value = part => page.evaluate(([w, p]) => (w === 'fox' ? window.fox : window[w].current).parts[p].value, [who, part]);
    const play = name => page.evaluate(([w, n]) => { (w === 'fox' ? window.fox : window[w].current).play(n); }, [who, name]);
    const expect = (ok, message) => { if (!ok) problems.push(`${who}: ${message}`); };
    const happy = 1;
    await page.mouse.click(...beside);
    await page.waitForTimeout(200);
    expect(await value('eyes') === 0, 'a click beside the character must do nothing');
    await page.mouse.click(x, y);
    await page.waitForTimeout(300);
    expect(await value('eyes') === happy, 'a click must make it giggle');
    await page.waitForTimeout(1500);
    expect(await value('eyes') === 0, 'the giggle must end');
    await play('wave');
    await page.waitForTimeout(700);
    const hand = await value('hand');
    await page.mouse.click(x, y);
    await page.waitForTimeout(120);
    expect(hand !== 0 && await value('hand') === hand, 'a click must not interrupt a wave');
    await page.waitForTimeout(2800);
    for (let i = 0; i < 5; i++) { await page.mouse.click(x, y); await page.waitForTimeout(170); }
    let seen = false;
    for (let i = 0; i < 40 && !seen; i++) { seen = await value('rigY') < -5; await page.waitForTimeout(40); }
    expect(seen, `five quick clicks must end in ${big}`);
    return [...problems, ...errors];
  };
  return (await Promise.all([
    one('pose&size=400', 'man', [610, 300], [430, 120], 'a hop'),
    one('pose&size=400', 'woman', [210, 300], [30, 120], 'a hop'),
    one('fox=rest&size=400&top=60', 'fox', [180, 280], [30, 100], 'a somersault'),
  ])).flat();
}

// Filmstrips of every motion, compared with the last accepted ones.
async function snapshots(open, update) {
  mkdirSync(references, { recursive: true });
  rmSync(changed, { recursive: true, force: true });
  const problems = [];
  const one = async name => {
    const fox = name.startsWith('fox-');
    const { page, errors } = await open(fox ? `fox=${name.slice(4)}&frames=10&size=230&top=26&reduced` : `sheet=${name}&frames=10&size=${name === 'mouths' ? 80 : 125}&plain`);
    const shot = await page.locator('#root > div > div').first().screenshot({ animations: 'disabled' });
    const file = path.join(references, `${name}.png`);
    if (update || !existsSync(file)) {
      writeFileSync(file, shot);
      if (!update) problems.push(`${name}: there was no reference picture yet, so this one was saved`);
    } else {
      const different = await page.evaluate(async pictures => {
        const [a, b] = await Promise.all(pictures.map(async p => {
          const image = new Image();
          image.src = `data:image/png;base64,${p}`;
          await image.decode();
          const g = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d');
          g.drawImage(image, 0, 0);
          return g.getImageData(0, 0, image.width, image.height);
        }));
        if (a.width !== b.width || a.height !== b.height) return -1;
        let n = 0;
        for (let i = 0; i < a.data.length; i += 4) if (Math.max(...[0, 1, 2].map(j => Math.abs(a.data[i + j] - b.data[i + j]))) > 40) n++;
        return n;
      }, [readFileSync(file).toString('base64'), shot.toString('base64')]);
      if (different) {
        mkdirSync(changed, { recursive: true });
        writeFileSync(path.join(changed, `${name}.png`), shot);
        problems.push(`${name}: looks different (${different < 0 ? 'other size' : `${different} pixels`}). Compare dev/changed/${name}.png with dev/snapshots/${name}.png; if it's intended, run "npm run snapshots"`);
      }
    }
    problems.push(...errors);
    await page.close();
  };
  const queue = [...SHEETS, ...FOX.map(n => `fox-${n}`)]; // a few at a time, so the computer stays responsive
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) await one(queue.shift()); }));
  return problems;
}
