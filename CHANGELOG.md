# Change log

To update, replace the whole `character` folder in your app. Keep your own lines in `words.ts`.

## 27 December 2026

**Do you need to change anything? No.** Copy the whole folder, because it has two new files, `motion.ts` and `reactions.ts`.

- **Faster.** Playing a reaction takes several times less work, and a screen that updates often (typing, countdowns) no longer makes the character rebuild itself each time.
- **Steadier.** Hands, face and mouth now follow one clock on the UI thread, so they stay in step while the app is busy.
- `play()` and `say()` now give `true` when they finished and `false` when something cut them short. Use it to avoid skipping a question on a double tap: `if (await character.current?.play('correct')) next();`
- `stop()` now also stops speech. Before, the mouth kept moving.
- Fixed a small memory leak while a character stayed on screen.
- Lip sync: about 25 common words that showed the wrong shapes are right now (yes, soup, child, work, watch, sugar...).
- Every movement and drawing looks the same as before.

## 19 December 2026

- Lip sync: `say(text, { duration })` follows the sounds of English and Amharic text. If you still use the `talking` prop, switch to `say()`.
- New reactions: `facepalm`, `dance`, `micDrop`. `wrong` takes turns between `headShake` and `facepalm`, so `await play()` instead of waiting a fixed time.
