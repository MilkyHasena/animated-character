# Change log

To update, replace the whole `character` folder in your app. Keep your own lines in `words.ts`.

## 31 December 2026

- New: all characters react to touch. A tap makes them giggle; five quick taps give a big laugh with a hop (the fox does a somersault). It works by itself and never interrupts another reaction. Turn it off with `touchable={false}`.
- Do you wrap a character in your own `Pressable`? It keeps working, and the character giggles too. If you don't want both, add `touchable={false}`.
- The fox's fur is now #f15824.

## 28 December 2026

- New: a fox for the welcome screen. `<Fox size={320} />` from `Fox.tsx` pops up, waves hello and then stays lively by itself.
- Four new files: `Fox.tsx`, `art-fox.tsx`, `fox-motions.ts` and `player.tsx`. Copy the whole folder. The man and woman work and look as before.

## 27 December 2026

**Do you need to change anything? No.** Copy the whole folder, because it has two new files, `motion.ts` and `reactions.ts`.

- **Faster.** Playing a reaction takes several times less work, and a screen that updates often (typing, countdowns) no longer makes the character rebuild itself each time.
- **Steadier.** Hands, face and mouth now follow one clock on the UI thread, so they stay in step while the app is busy.
- `play()` and `say()` now give `true` when they finished and `false` when something cut them short. Use it to avoid skipping a question on a double tap: `if (await character.current?.play('correct')) next();`
- `stop()` now also stops speech. Before, the mouth kept moving.
- Fixed a small memory leak while a character stayed on screen.
- Lip sync: about 25 common words that showed the wrong shapes are right now (yes, soup, child, work, watch, sugar...).
- The mouth eases from one shape to the next while speaking, instead of switching at once.
- Slightly more awake eyes, and cleaner drawings: no gaps in the woman's hair, no stray lines above the eyes, smoother elbows, and the man's jacket patch is no longer crossed by his sleeve.

## 19 December 2026

- Lip sync: `say(text, { duration })` follows the sounds of English and Amharic text. If you still use the `talking` prop, switch to `say()`.
- New reactions: `facepalm`, `dance`, `micDrop`. `wrong` takes turns between `headShake` and `facepalm`, so `await play()` instead of waiting a fixed time.
