# Working on the character

For people who change the character itself. App developers don't need this folder.

You need [Node](https://nodejs.org) 22 or newer, and Edge or Chrome. The first run installs the tools (a few minutes) into `~/.cache/animated-character-dev`, outside the project.

```bash
cd dev
npm run preview     # live preview on http://localhost:5199, updates as you save
npm run check       # every check, about 20 seconds
npm run snapshots   # accept the current look as the new reference
```

**Preview pages**

| Address | Shows |
|---|---|
| `/` | The example screen |
| `/?sheet=dance` | A filmstrip of one reaction, both characters. Add `&frames=16`, `&size=200`, or `&from=2900&to=3500` to look closer |
| `/?fox` | The fox greeting. `/?fox=wave&frames=10&size=230&reduced` is a filmstrip (also `hello`, `moment0` to `moment4`); `/?fox=wave&ms=900` freezes one moment |
| `/?sheet=mouths` | Every mouth shape |
| `/?sheet=all` | One moment of every reaction |
| `/?pose&size=900` | Both characters, still. In the console: `pose('facepalm', 900)` freezes them at 900 ms |

**What `check` looks at**

- **types:** TypeScript.
- **logic:** every reaction starts and ends at rest with keyframes in order; the sounds of sample English and Amharic words; speech timing.
- **look:** nothing is cut off or uncropped; every reaction plays, finishes and resets; interrupting and stopping work; and every filmstrip matches its picture in `snapshots/`. When one differs, the new picture is saved in `changed/` so you can compare.

**Making a change:** edit `reactions.ts` (movement), `art.tsx` / `art-woman.tsx` (drawings) or `speech.ts` / `words.ts` (lip sync), watch it in the preview, run `check`, look at the pictures in `changed/`, then run `snapshots` and add a line to `CHANGELOG.md`.

To compare with another version of the component, point the tools at its folder: `CHARACTER_DIR=/path/to/character npm run check`.
