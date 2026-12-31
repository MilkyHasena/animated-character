# Animated character (React Native)

Two animated mascots, a man and a woman, built from SVG and sharing one component. Each has a subtle idle loop that runs on its own (breathing, sway, blinks, glances), lip sync in English and Amharic, and ten reactions: **correct**, **wrong** (which takes turns between **head shake** and **facepalm**), **wave**, **high five**, **clap**, **impatient**, **mic drop** and **dance**. At rest both arms hang relaxed; the hand only goes on the hip in **impatient**.

It's plain React Native code with no WebView and no image files. All motion runs on the UI thread through Reanimated.

New here? The [front page](../../README.md) walks through setup and a complete lesson screen. This guide is the full reference.

## 1. Install the two dependencies

**Expo** (managed or dev client):
```bash
npx expo install react-native-svg react-native-reanimated
```
Expo's Babel preset already configures Reanimated, so there's nothing else to set up.

**Bare React Native:**
```bash
npm install react-native-svg react-native-reanimated
cd ios && pod install
```
Then add the Babel plugin as the **last** entry in `babel.config.js`:
- Reanimated 3.x: `plugins: ['react-native-reanimated/plugin']`
- Reanimated 4.x: also run `npm install react-native-worklets`, then use `plugins: ['react-native-worklets/plugin']`

Restart Metro with a clean cache afterwards: `npx react-native start --reset-cache` (or `npx expo start -c`).

Supported versions: react-native-svg 13+ and react-native-reanimated 3.5+ (including 4.x).

## 2. Copy the folder

Copy this whole `character/` folder into the app, for example to `src/components/character/`. It has twelve files:

| File | What it is |
|---|---|
| `Character.tsx` | The component. This is the only file you import from. |
| `art.tsx` | The man's drawings, plus the pieces both characters share. You shouldn't need to edit it. |
| `art-woman.tsx` | The woman's drawings. |
| `reactions.ts` | Every reaction as plain keyframes. Edit it to change or add a reaction. |
| `motion.ts` | The parts, their resting values, and how keyframes are read. You shouldn't need to edit it. |
| `player.tsx` | What all characters share: joints, and the clock that plays a motion. You shouldn't need to edit it. |
| `Fox.tsx` | The fox for the welcome screen. Import it from here. |
| `art-fox.tsx`, `fox-motions.ts` | The fox's drawings and movements. |
| `speech.ts` | Lip sync: turns text into mouth shapes for `say()`. You shouldn't need to edit it. |
| `words.ts` | A list of words that don't sound the way they're spelled. Add your own names and words here. |
| `ExampleScreen.tsx` | A demo screen with buttons and a quiz. Optional; delete it once you've seen it work. |

## 3. Use it

```tsx
import { useRef } from 'react';
import { Character, CharacterHandle } from './components/character/Character';

function LessonScreen() {
  const character = useRef<CharacterHandle>(null);

  // call this at the moment the word's sound starts playing
  function speak(word: string, clipLengthMs: number) {
    return character.current?.say(word, { duration: clipLengthMs }); // lip sync: the mouth follows the sounds of the word
  }

  async function onAnswer(isCorrect: boolean) {
    const finished = await character.current?.play(isCorrect ? 'correct' : 'wrong');
    if (finished) goToNextQuestion(); // false if another reaction or stop() cut it short
  }

  return <Character ref={character} variant="woman" size={200} />;
}
```

## The fox (welcome screen)

```tsx
import { Fox, FoxHandle } from './components/character/Fox';

<Fox size={320} />
```

That's all it needs. When it appears, the fox pops up, lands and waves (4.3 s). Then it stands with its hands on its hips: breathing, swaying its tail, blinking, and every few seconds looking around, flicking an ear, tilting its head or wagging its tail.

| Prop | Default | |
|---|---|---|
| `size` | `320` | Width in points. The height is about the same (0.99 times). |
| `greet` | `true` | Pop up and wave on appearing. With `false` the fox is simply standing there. |
| `touchable` | `true` | Giggle when tapped; five quick taps make it do a somersault. |
| `style` | | For positioning. |

To play it again, use a ref: `fox.current?.play('hello')` (pops up and waves) or `play('wave')` (only waves, 3.1 s). Both give `true` when finished and `false` when cut short. `stop()` returns to the default animation.

- **Leave room above:** about 18% of `size`, for the jump.
- Show it once the welcome screen is really visible (for example after hiding the splash screen), or people miss the entrance.
- With the phone's Reduce Motion setting on, the fox doesn't jump or sway; it waves once and stands still.
- The fox doesn't lip sync yet and has no other reactions besides being tickled.

## The two characters

Pick one with the `variant` prop: `<Character variant="man" />` or `<Character variant="woman" />`. Everything else is identical: the same props, the same `play()` calls and the same `parts`. The woman plays the same reactions with her own timing (a double hop and a bouncy hair puff on **correct**, a quicker wave), so her reactions run about 0.1 s longer. Always `await play()` instead of hard-coding the lengths.

## Speaking (lip sync)

Call `say()` with the text being spoken, at the moment its sound starts playing, and pass the sound's length in milliseconds:

```tsx
character.current?.say('Hello', { duration: 700 });        // fitted to a 0.7 s clip
character.current?.say('ሰላም', { duration: 800 });
character.current?.say('Hello');                           // no clip: natural speed
await character.current?.say('Good morning', { duration }); // resolves when the mouth has finished
```

That's all you need. You don't choose mouth shapes: `say()` works out the sounds in the text and shows the matching shape for each one. The character also gives a tiny nod on each word and lifts the eyebrows now and then.

**Getting the length.** expo-av: `status.durationMillis`; expo-audio: `player.duration * 1000`; react-native-sound: `sound.getDuration() * 1000`. If a clip has a long silence at the start or end, trim the audio file.

**Languages.** English and Amharic / Ge'ez. Amharic letters show their sounds, so they're read directly. English is worked out with spelling rules, which are a best guess. Text in other scripts just opens and closes the mouth.

**If a word looks wrong,** add it to `words.ts`, written the way it sounds:

```ts
colonel: 'kernel',
siobhan: 'shivawn',
```

**Tighter timing (optional).** If your voice service tells you when each word starts, pass those times too, in milliseconds, one per word. Long sentences then stay exactly in step:

```tsx
say('Good morning Sara', { duration: 2000, wordTimes: [0, 420, 1150] });
```

Digits are read one by one, so write larger numbers as words when you use `wordTimes` (`forty two`, not `42`).

**The mouth shapes:**

| `MOUTH.` | Sounds |
|---|---|
| `closed` | M, B, P, and the pause between words |
| `teethLip` | F, V |
| `tongue` | L, T, D, N, TH |
| `teeth` | S, Z, SH, CH, J |
| `uh` | K, G, H, and the "u" in *cup* |
| `ah`, `ee`, `oh`, `oo` | The vowels in *father*, *see*, *go*, *too* (`oo` also for W and R) |

To drive the mouth yourself, for example from a voice service that sends its own lip-sync events, set a shape directly: `character.current.parts.mouth.value = MOUTH.ah`.

Good to know:
- If there's too little time for every sound, the less visible ones are skipped so the mouth doesn't flicker.
- A new `say()` cancels the previous one; `say('')` or `stop()` just stops. The promise gives `true` when the speech finished, `false` when it was cut short. While a reaction plays, the reaction controls the face.
- Use `say()` **instead of** `talking`, which only flaps the mouth at random.

## Animation states

| State | How to trigger | Length | When to use |
|---|---|---|---|
| **Idle** | Always on (turn it off with `idle={false}`) | loops | Default. Subtle breathing, sway, random blinks and glances. |
| **Speaking** | `ref.current.say(text, { duration })` | the clip's length | Whenever the character says something. See Speaking above. |
| **Talking** | `talking={true}` / `talking={false}` | while true | Older, continuous mouth flapping. Prefer `say()`. |
| **Correct** | `ref.current.play('correct')` | 2.0 s | The user answered correctly. |
| **Wrong** | `ref.current.play('wrong')` | 1.9–2.7 s | The user answered incorrectly. Takes turns between the two animations below, so it doesn't get repetitive. |
| **Head shake** | `ref.current.play('headShake')` | 1.9 s | The first wrong-answer animation on its own: head shake and a sad face. |
| **Facepalm** | `ref.current.play('facepalm')` | 2.7 s | The second one on its own: mouth shut, a hand over the face, then a shy smile. |
| **Wave** | `ref.current.play('wave')` | 2.1 s | A greeting, e.g. lesson start or an empty state. |
| **High five** | `ref.current.play('highFive')` | 2.1 s | A reward, e.g. after a streak of correct answers. Crouches, jumps and slaps an open palm toward the user at the top of the jump, then lands. |
| **Clap** | `ref.current.play('clap')` | 2.3 s | Celebration, e.g. finishing a lesson. Four claps in front of the chest; the palms meet on the centre line with a small burst each time. |
| **Impatient** | `ref.current.play('impatient')` | 2.8 s | The user is taking a long time to answer. Hand on hip, one eyebrow up, flat mouth. Your app decides when; see below. |
| **Mic drop** | `ref.current.play('micDrop')` | 4.0 s | Big wins: a perfect lesson, finishing a level, a long streak. Holds a mic out to the side with a smug look, pauses, drops it (it bounces on the floor and fades), then nods. Too long for after every answer. |
| **Dance** | `ref.current.play('dance')` | 4.4 s | An achievement: a badge, a level up, a finished course. Six beats of side-to-side steps with the arms pumping, then a star jump and a landing with both arms up and sparkles. |
| **Tickle** | `ref.current.play('tickle')` | 1.3 s | Plays by itself when the character is tapped: a soft squash, then giggling with both hands on the belly. |
| **Big laugh** | `ref.current.play('tickleBig')` | 2.7 s | Plays by itself after five quick taps: a giggle, a hop with both arms up, and sparkles. |
| **Blink** | `ref.current.blink()` | 0.16 s | Rarely needed; idle already blinks. |
| **Stop** | `ref.current.stop()` | instant | Cancels a running reaction and any speech, and returns to rest. |

Rules:
- `play()` returns a Promise, so you can `await` it before moving on. It gives `true` when the reaction finished and `false` when something else cut it short (another `play()` or `stop()`), so check it before going to the next question. If the character's screen closes first, it never resolves.
- Starting a new reaction cancels the current one, so calling `play` quickly in a row is safe.
- While a reaction plays it controls the face; talking resumes automatically afterwards if `talking` is still true.
- **Impatient** never plays by itself. Start a timer when a question appears and call it if there's no answer, for example:
  ```tsx
  useEffect(() => {
    if (answered) return;
    const t = setTimeout(() => character.current?.play('impatient'), 15000); // 15 s without an answer
    return () => clearTimeout(t); // a new question cancels it, and so does an answer
  }, [questionId, answered]);
  ```
- If the phone's **Reduce Motion** setting is on, the idle loop is switched off but reactions still play, because they're answer feedback.

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `variant` | `'man'` or `'woman'` | `'man'` | Which character to show. |
| `size` | number | `220` | Width in points. Height is `size × 1.406`. |
| `talking` | boolean | `false` | Mouth flaps continuously while true. Prefer `say()`. |
| `idle` | boolean | `true` | The looping idle motion. |
| `touchable` | boolean | `true` | Giggle when tapped. |
| `style` | ViewStyle | | For positioning (margins etc.). |

**Leave some room above.** In the high five and the dance the hair rises above the character's box by up to 10% of `size` (20 points at `size={200}`). If a parent has `overflow: 'hidden'`, give the character a top margin of that much.

**Touch.** A tap makes the character giggle (1.3 s). Five quick taps give a big laugh with a hop (2.7 s). Taps are ignored while another reaction plays, and a finger that scrolls doesn't count. The character only listens: if you wrap it in your own `Pressable`, that still gets the press too. Use `touchable={false}` where you don't want the giggle.

## Custom animations

`ref.current.parts` exposes the animation values for each body part as Reanimated shared values, so you can animate them yourself. Angles are in degrees. Distances are in drawing units (the drawing is 512 units wide), so they scale with `size`.

```tsx
import { withSequence, withTiming } from 'react-native-reanimated';

// raise the right arm outward and put it back
const { armR } = character.current!.parts;
armR.value = withSequence(withTiming(30, { duration: 400 }), withTiming(0, { duration: 400 }));
```

| Part | Rest value | Meaning |
|---|---|---|
| `armL`, `forearmL` | 0 | The arm on the viewer's left: shoulder and elbow rotation. `armL 40` + `forearmL 130` raises it. |
| `armLScale` | 1 | Size of that arm; above 1 it reaches toward the viewer (used by the high five). |
| `armR`, `forearmR` | 0 | The arm on the viewer's right. It mirrors the left arm, so positive angles also move it outward. `armR 20` + `forearmR -52` puts the hand on the hip. |
| `head`, `headY` | 0 | Head tilt (deg) and head bob (units). |
| `upperY` | 0 | Moves the whole upper body up and down. |
| `rigY`, `rigScaleX`, `rigScaleY`, `shadowScale` | 0, 1, 1, 1 | The whole character: jump, squash/stretch, and the ground shadow. |
| `hipX`, `hipY` | 0 | Shifts the hips sideways, or dips them (positive = down). The feet stay planted and the legs adjust by themselves. |
| `lean` | 0 | Tilts everything above the waist (deg). Keep it within about 4. |
| `legL`, `legR` | 0 | Swings that leg outward from the hip (deg). |
| `legLLift`, `legRLift` | 0 | How high that foot is off the floor. |
| `hairScaleY` | 1 | Hair bounce. |
| `browLY`, `browRY`, `browLRot`, `browRRot` | 0 | Eyebrow raise (negative = up) and tilt. |
| `pupilY` | 0 | Look down (positive) or up. |
| `mouth` | `MOUTH.smile` | Set it to `MOUTH.smile`, `grin`, `open`, `mid`, `sad`, `flat` or `smirk`, or one of the speech shapes listed under Speaking. |
| `hand` | `HAND.relaxed` | Left hand: `HAND.relaxed`, `thumb`, `open`, `clap`, `fist`, `grip`, `opening`, `drop` or `face`. `grip` (fist around the mic), `opening` (half open) and `drop` (open, just let go) only look right with the arm in the mic-drop pose, `MIC_POSE` in `art.tsx`. |
| `handR` | `HAND.relaxed` | Right hand: `HAND.relaxed`, `open`, `clap` or `fist`. |
| `eyes` | `EYES.open` | Set it to `EYES.open`, `happy`, `sad`, `cool` (half-closed) or `shut` (squeezed tight). |
| `mic` | 0 | Size of the mic in the left hand; 0 hides it, 1 is full size. |
| `micY`, `micRot`, `micFade` | 0 | The dropped mic: how far it has fallen, how far it has tipped over (deg), and its opacity (0 hides it). |
| `cheer` | 0 | Sparkles on both sides of the character (the end of the dance); play as it goes from 0 to 1. |
| `thud` | 0 | The burst where the mic hits the floor; plays as it goes from 0 to 1. |

`MOUTH`, `HAND` and `EYES` are exported from `Character.tsx`. Call `stop()` to put every part back to rest.

To add a new built-in reaction, open `reactions.ts`, copy one of the entries, change its keyframes and add its name to `MotionName`. `play()` then accepts it. Entries in `MAN` and `WOMAN` differ per character; those in `shared` are used by both, with each character's own arm angles.

## Performance

All motion runs on the UI thread through Reanimated. Each body part is drawn once, cropped to its own size and kept as a cached bitmap (`renderToHardwareTextureAndroid` / `shouldRasterizeIOS`), so animating only moves those bitmaps around. A reaction runs from a single clock on the UI thread, so it stays smooth and in step even while your JavaScript is busy, and re-rendering the screen around the character costs next to nothing.

**Judge speed only in a release build on a real phone.** Debug builds (anything served by Metro) run with development checks and no optimisation, and emulators often lack proper GPU acceleration, so a character can stutter there and still run smoothly for users.

| | Android | iOS |
|---|---|---|
| Expo | `npx expo run:android --variant release` | `npx expo run:ios --configuration Release` |
| React Native CLI | `npx react-native run-android --mode release` | `npx react-native run-ios --mode Release` |

To measure it, open the dev menu and turn on **Perf Monitor**. While the character animates, the UI and JS numbers should stay close to 60.

Tips:
- Show one character at a time.
- On screens where the character is small or not the focus, pass `idle={false}` so it only moves when you call `play()`.
- Unmount it when its screen isn't visible (for example inside a tab that's in the background), so its idle timers stop.

## Troubleshooting

- **Choppy only while developing:** see Performance above. Check a release build before changing anything.
- **The character draws but doesn't move:** the Reanimated Babel plugin is missing or Metro's cache is stale. Check step 1 and restart with `--reset-cache`.
- **"Reanimated failed to initialize" / native module errors:** rebuild the app (`npx expo run:ios`, `npx react-native run-android`, or a new dev-client build). Expo Go already includes both libraries.
- **The idle loop doesn't play on one device:** that device has Reduce Motion turned on. This is intended.
