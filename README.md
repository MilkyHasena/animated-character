# Animated characters

Duolingo-style animated mascots for a language-learning app, as React Native components: a **fox** that welcomes people on the first screen, and a **man** and a **woman** for the lessons. The man and woman lip sync to English and Amharic and react to the learner with ten animations.

This page tells you everything you need to add them to the app. The [developer guide](react-native/character/README.md) has the full reference.

## The welcome screen: the fox

```tsx
import { Fox } from './components/character/Fox';

<Fox size={320} />
```

The fox pops up, waves hello, then keeps breathing, swaying its tail and looking around. Tap it and it giggles. Leave about 18% of its size free above it for the jump. Setup is the same as below; [the guide](react-native/character/README.md#the-fox-welcome-screen) shows how to replay the wave.

## What you get in lessons: the man and woman

- **Idle:** gentle breathing, swaying, blinking and glancing, all the time, with no code.
- **Lip sync:** `say(text, { duration })` moves the mouth through the shapes of the sounds in the text, fitted to your audio clip. English and Amharic / Ge'ez.
- **Reactions:** `play(name)` plays a one-off animation and returns to rest.

| Call | What it looks like | Use it for |
|---|---|---|
| `play('correct')` | Thumbs-up and a hop | A correct answer |
| `play('wrong')` | Takes turns between a sad head shake and a facepalm | A wrong answer |
| `play('headShake')`, `play('facepalm')` | One of the two above, always the same one | If you want to choose yourself |
| `play('wave')` | A friendly wave | Lesson start, greetings, empty screens |
| `play('highFive')` | Jumps and slaps a high five toward the user | A streak of correct answers |
| `play('clap')` | Four claps with a happy face | Finishing a lesson |
| `play('impatient')` | Hand on hip, one eyebrow up | The learner is taking too long (your app decides when) |
| `play('micDrop')` | Holds out a mic, pauses, drops it | Big wins: a perfect lesson, a level finished |
| Tap the character | Giggles; five quick taps give a big laugh and a hop | Works by itself. Turn off with `touchable={false}` |
| `play('dance')` | Steps side to side, star jump, arms up with sparkles | Achievements: badges, level ups |

## Setup (about 10 minutes)

**1. Install the two libraries** the characters are drawn and animated with.

Expo:
```bash
npx expo install react-native-svg react-native-reanimated
```

Bare React Native: `npm install react-native-svg react-native-reanimated`, then `cd ios && pod install`, then add `'react-native-reanimated/plugin'` as the **last** Babel plugin. (Reanimated 4: install `react-native-worklets` and use `'react-native-worklets/plugin'` instead.) Restart Metro with `--reset-cache`.

**2. Download this repository** (green **Code** button → **Download ZIP**, or `git clone https://github.com/MilkyHasena/animated-character.git`) and copy the whole [`react-native/character`](react-native/character) folder into your app, for example to `src/components/character/`. Keep all its files together.

**3. Try it.** Render `ExampleScreen` from that folder once: it has a button for every animation and a small quiz. Delete it when you're done.

```tsx
import ExampleScreen from './src/components/character/ExampleScreen';
```

## Using it in a lesson

This shows every feature in one screen: speaking a word with its audio, reacting to answers, the impatient timer and an achievement. It uses `expo-av` for sound; any audio library works as long as you can get the clip's length.

```tsx
import { useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import { Character, CharacterHandle } from './components/character/Character';

export function LessonScreen({ question, onNext }) {
  const character = useRef<CharacterHandle>(null);

  // 1. Speaking: start the lip sync at the moment the sound starts, with the sound's length
  const playing = useRef<Audio.Sound | null>(null);
  async function speak(text: string, clip: number) {
    await playing.current?.unloadAsync();
    const { sound, status } = await Audio.Sound.createAsync(clip);
    playing.current = sound;
    await sound.playAsync();
    character.current?.say(text, { duration: status.isLoaded ? status.durationMillis : undefined });
  }
  useEffect(() => () => { playing.current?.unloadAsync(); }, []); // leaving the screen stops the sound

  // 2. Answers: wait for the reaction, then move on
  const impatient = useRef<ReturnType<typeof setTimeout>>();
  async function answer(isCorrect: boolean) {
    clearTimeout(impatient.current);
    const finished = await character.current?.play(isCorrect ? 'correct' : 'wrong');
    if (finished) onNext(); // false if a second tap started another reaction, so you never skip a question
  }

  // 3. Impatient: only plays if no answer comes within 15 s (answer() cancels it)
  useEffect(() => {
    speak(question.word, question.audio);
    impatient.current = setTimeout(() => character.current?.play('impatient'), 15000);
    return () => clearTimeout(impatient.current); // so does the next question, or leaving the screen
  }, [question.id]);

  // 4. Achievements: call it when your app awards one
  // character.current?.play('dance');

  return <Character ref={character} variant="woman" size={200} />;
}
```

Things to know:
- **Pick a character** with `variant="man"` or `variant="woman"`. Both have exactly the same calls; she moves a little bouncier.
- **Size** is the width in points; the height is 1.4 times the width. Leave about 10% of the size free above it, because the hair rises out of the box in the jumps.
- **Always `await play()`** instead of waiting a fixed time. The reactions take 1.9 to 4.4 seconds, and `wrong` changes length because it takes turns.
- **Starting a new reaction or `say()` cancels the current one**, so it's safe to call them quickly in a row. `stop()` ends any reaction and speech at once.
- **A word's mouth looks wrong?** Add it to [`words.ts`](react-native/character/words.ts), spelled the way it sounds, e.g. `colonel: 'kernel'`.
- **Don't use the old `talking` prop.** It only flaps the mouth at random; `say()` does the lip sync.

## Before you ship

- **Test speed in a release build on a real phone.** Development builds and emulators are much slower and can make the character look choppy when it isn't. Commands are in the [Performance section](react-native/character/README.md#performance) of the guide.
- **Try your real audio clips** and watch the mouth. If it runs ahead or behind, check the clip for silence at the start and trim it.
- **Have an Amharic speaker look at a few words.**

## Updating to a new version

Download the repository again and replace the whole `character` folder in your app. If you added words to `words.ts`, copy your lines into the new one first. New versions keep the existing calls working, so nothing else is needed unless the [change log](CHANGELOG.md) says so. It lists what changed in each version.

## What's in this repository

| Folder | What it is |
|---|---|
| [`react-native/character`](react-native/character) | **The component the app uses**, with both characters, and its [developer guide](react-native/character/README.md): every call, prop, animation value, performance and troubleshooting. |
| [`web`](web) | An early browser demo of the man (plain SVG + JavaScript). Not used by the app. To view it: `npx serve web`, then open the address it prints. |
| [`design`](design) | The early version of the man as layered SVG, including a Figma-friendly sheet of his poses. Not used by the app. |
| [`dev`](dev) | Preview and automatic checks for people who change the character itself. Not used by the app. |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed in each version. |
| [`CONTEXT.md`](CONTEXT.md) | The words we use for this project (reaction, mouth shape, lip sync…). |

The web demo and design files show an earlier version of the man without the newer animations or the woman. Only the React Native component is kept up to date.
