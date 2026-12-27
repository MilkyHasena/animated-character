// Preview pages:
//   /              the example screen, as the app's developers see it
//   /?pose&size=N  both characters side by side, still, with `pose(...)` and refs `man` / `woman` on window
//   /?sheet=dance  a filmstrip of one motion, or ?sheet=all for one moment of each, ?sheet=mouths for the mouth shapes
import React, { createRef, useEffect, useReducer, useRef } from 'react';
import { AppRegistry, Text, View } from 'react-native';
import ExampleScreen from '@character/ExampleScreen';
import { Character, CharacterHandle, EYES, HAND, MOUTH, Variant } from '@character/Character';
import { PartName, REST, sample } from '../../react-native/character/motion';
import { MOTIONS, MotionName } from '../../react-native/character/reactions';

const query = new URLSearchParams(location.search);
const size = Number(query.get('size') || 380);
const names = Object.keys(MOTIONS.man) as MotionName[];

// Freezes a character at `ms` into a motion, exactly.
function freeze(character: CharacterHandle | null, variant: Variant, name: MotionName | 'rest', ms: number) {
  const tracks = name === 'rest' ? {} : MOTIONS[variant][name].tracks;
  for (const part of Object.keys(REST) as PartName[]) {
    const rows = tracks[part];
    character!.parts[part].value = rows ? sample(rows, ms) : REST[part];
  }
}

const man = createRef<CharacterHandle>(), woman = createRef<CharacterHandle>();
const Pose = () => {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  Object.assign(window, { rerender }); // like a lesson screen that updates while the character is on it
  return (
  <View style={{ padding: 10, flexDirection: 'row' }}>
    <Character ref={woman} variant="woman" size={size} idle={query.has('idle')} />
    <Character ref={man} variant="man" size={size} idle={query.has('idle')} />
  </View>
  );
};
Object.assign(window, {
  man, woman, HAND, EYES, MOUTH, MOTIONS, REST,
  pose: (name: MotionName | 'rest', ms = 0) => { freeze(man.current, 'man', name, ms); freeze(woman.current, 'woman', name, ms); },
});

const stage: { variant: Variant; label: string; character: CharacterHandle }[] = []; // everyone on a sheet, for the checks
Object.assign(window, { stage });

type Frame = { variant: Variant; label: string; set: (c: CharacterHandle) => void };
const Still = ({ frame, width }: { frame: Frame; width: number }) => {
  const ref = useRef<CharacterHandle>(null);
  useEffect(() => { frame.set(ref.current!); stage.push({ variant: frame.variant, label: frame.label, character: ref.current! }); }, []);
  return (
    <View style={{ width, alignItems: 'center' }}>
      <Character ref={ref} variant={frame.variant} size={width} idle={false} />
      {!query.has('plain') && <Text style={{ fontSize: 11 }}>{frame.label}</Text>}
    </View>
  );
};
const Sheet = () => {
  const what = query.get('sheet')!, count = Number(query.get('frames') || 8);
  const frames = (['woman', 'man'] as const).flatMap((variant): Frame[] => {
    if (what === 'mouths') return Object.entries(MOUTH).map(([label, v]) => ({ variant, label, set: c => { c.parts.mouth.value = v; } }));
    if (what === 'all') return names.map(n => ({ variant, label: n, set: c => freeze(c, variant, n, MOTIONS[variant][n].duration * 0.5) }));
    const { duration } = MOTIONS[variant][what as MotionName];
    const from = Number(query.get('from') || 0), to = Number(query.get('to') || duration);
    return Array.from({ length: count }, (_, i) => {
      const ms = Math.round(from + ((i + 0.5) / count) * (to - from));
      return { variant, label: `${ms} ms`, set: c => freeze(c, variant, what as MotionName, ms) };
    });
  });
  const width = Number(query.get('size') || 130);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: (frames.length / 2) * width }}>{frames.map((f, i) => <Still key={i} frame={f} width={width} />)}</View>;
};

const App = query.has('sheet') ? Sheet : query.has('pose') ? Pose : ExampleScreen;
AppRegistry.registerComponent('app', () => App);
AppRegistry.runApplication('app', { rootTag: document.getElementById('root') });
