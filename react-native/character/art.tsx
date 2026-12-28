// The character's drawings, one component per moving layer.
// Every layer uses the same 512 x 720 canvas, so the layers line up when stacked.
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { MIC_POSE } from './motion';
import type { Shape } from './speech';

export const VIEW_W = 512;
export const VIEW_H = 720;

// Skin colours a hand drawing needs, so another character can reuse the hands in its own skin tone.
export type Skin = { skin: string; skinDark: string; skinShade: string; skinLight: string; nail: string; neck: string };
// c = skin colours, dx/dy = where the wrist sits relative to this character's.
export type HandProps = { c?: Skin; dx?: number; dy?: number };

const C = {
  skin: '#b8632e', skinDark: '#8a431c', skinShade: '#9a4d22', skinLight: '#c06c34', nail: '#d98a52', neck: '#a4552a', neckShade: '#8f4720',
  hair: '#2b2224', fade: '#43383a', jacket: '#f09c1c', jacketShade: '#d97f0c', jacketLine: '#c8730a',
  jeans: '#155b68', jeansDark: '#0f4753', shoe: '#f4f6f9', shoeLine: '#d3dde8', sole: '#a9b9cb',
  mouth: '#6e2618', tongue: '#d0604e', eyeLine: '#3a1d12', iris: '#8a4a26', pupil: '#2a120a',
};

// x, y, width, height of a layer's drawing, in canvas units
export type Box = [x: number, y: number, w: number, h: number];
const pct = (v: number, of: number) => `${(v / of) * 100}%` as const;

// One drawing. The view is cropped to the drawing's own box (so the phone isn't compositing dozens of
// full-screen transparent layers) and cached as a bitmap, since a drawing never changes; animations only
// move, rotate, scale or fade the views around it. Without a box it covers the whole canvas.
export const makeLayer = (viewW: number, viewH: number) => ({ children, box = [0, 0, viewW, viewH] }: { children: React.ReactNode; box?: Box }) => (
  <View
    renderToHardwareTextureAndroid
    shouldRasterizeIOS
    style={{ position: 'absolute', left: pct(box[0], viewW), top: pct(box[1], viewH), width: pct(box[2], viewW), height: pct(box[3], viewH) }}
  >
    <Svg viewBox={box.join(' ')} width="100%" height="100%">{children}</Svg>
  </View>
);
export const Layer = makeLayer(VIEW_W, VIEW_H);

export const Shadow = () => (
  <Layer box={[143, 675, 228, 22]}><Ellipse cx={257} cy={686} rx={112} ry={9} fill="#000" opacity={0.08} /></Layer>
);

// Each leg turns and shortens from the hip, with the shoe behind it turning at the ankle; Hips is drawn over both so no gap opens between them.
export const ShoeL = () => (
  <Layer box={[153, 632, 100, 56]}>
    <Path d="M250 646 L250 674 L160 674 Q155 662 168 653 Q192 640 216 636 L250 640Z" fill={C.shoe} stroke={C.shoeLine} strokeWidth={1.5} />
    <Path d="M176 650 Q186 660 184 674" stroke="#dfe6ee" strokeWidth={3} fill="none" />
    <Path d="M200 643 l8 8 M211 640 l8 8" stroke="#c9d5e2" strokeWidth={3} strokeLinecap="round" />
    <Rect x={156} y={670} width={94} height={14} rx={7} fill={C.sole} />
  </Layer>
);
export const LegL = () => (
  <Layer box={[186, 442, 74, 210]}>
    <Path d="M193 446 L257 446 L257 482 L251 640 L189 640Z" fill={C.jeans} />
    <Path d="M187 620 H253 L252 646 Q220 650 187 646Z" fill={C.jeansDark} />
    <Path d="M188 627 H252" stroke={C.jeans} strokeWidth={2} />
  </Layer>
);
export const ShoeR = () => (
  <Layer box={[261, 632, 101, 56]}>
    <Path d="M264 646 L264 674 L354 674 Q359 662 346 653 Q322 640 298 636 L264 640Z" fill={C.shoe} stroke={C.shoeLine} strokeWidth={1.5} />
    <Path d="M338 650 Q328 660 330 674" stroke="#dfe6ee" strokeWidth={3} fill="none" />
    <Path d="M314 643 l-8 8 M303 640 l-8 8" stroke="#c9d5e2" strokeWidth={3} strokeLinecap="round" />
    <Rect x={264} y={670} width={94} height={14} rx={7} fill={C.sole} />
  </Layer>
);
export const LegR = () => (
  <Layer box={[252, 442, 83, 210]}>
    <Path d="M255 446 L319 446 L329 640 L267 640 L257 482Z" fill={C.jeans} />
    <Path d="M265 620 H331 L332 646 Q298 650 265 646Z" fill={C.jeansDark} />
    <Path d="M266 627 H331" stroke={C.jeans} strokeWidth={2} />
  </Layer>
);
export const Hips = () => (
  <Layer box={[189, 434, 136, 55]}>
    <Path d="M194 437 H318 L319.3 456 Q300 480 257 482 Q213 480 192.7 456Z" fill={C.jeans} />

    <Path d="M257 448 V481 M206 462 Q222 470 240 464 M274 464 Q292 470 308 462" stroke={C.jeansDark} strokeWidth={2.5} fill="none" strokeLinecap="round" />
  </Layer>
);

export const Torso = () => (
  <Layer box={[166, 253, 178, 205]}>
    <Path d="M228 290 H282 L284 452 H226Z" fill="#fff" />
    <Path d="M233 258 H277 V298 Q255 316 233 298Z" fill={C.neck} />
    <Path d="M233 262 H277 V282 Q255 292 233 282Z" fill={C.neckShade} />
    <Path d="M231 297 Q255 319 279 297" stroke="#dfe3e8" strokeWidth={5} fill="none" />
    <Path d="M233 286 Q200 289 178 304 Q168 330 172 362 L184 452 H233Z" fill={C.jacket} />
    <Path d="M277 286 Q310 289 332 304 Q342 330 338 362 L326 452 H277Z" fill={C.jacket} />
    <Path d="M183 438 H233 V453 H185Z M277 438 H327 L325 453 H277Z" fill={C.jacketShade} />
    <Path d="M224 326 V438 M286 326 V438" stroke={C.jacketLine} strokeWidth={2} />
    <Path d="M239 276 Q212 280 205 297 L224 324 L239 300Z M271 276 Q298 280 305 297 L286 324 L271 300Z" fill={C.jacketShade} />
    <Path d="M278 352 V368 Q278 374 284 374 H294 Q300 374 300 368 V352" stroke={C.jacketLine} strokeWidth={2} fill="none" />
    <Rect x={276} y={338} width={26} height={14} rx={3} fill={C.hair} />
    <Rect x={278} y={340.5} width={22} height={3.5} fill="#2f9e44" />
    <Rect x={278} y={344} width={22} height={5.5} fill="#f5c518" />
    <Path d="M278 349.5 L280.75 344 L283.5 349.5Z M283.5 349.5 L286.25 344 L289 349.5Z M289 349.5 L291.75 344 L294.5 349.5Z M294.5 349.5 L297.25 344 L300 349.5Z" fill="#d92c20" />
  </Layer>
);

// ---- arm (drawn as the viewer's left arm; the right arm is the same drawing mirrored) ----
export const ArmLUpper = () => (
  <Layer box={[148, 298, 81, 112]}>
    <Line x1={190} y1={320} x2={170} y2={386} stroke={C.jacket} strokeWidth={40} strokeLinecap="round" />
    <Path d="M204 346 L195.5 372" stroke={C.jacketLine} strokeWidth={2} strokeLinecap="round" />
  </Layer>
);
export const ForearmL = () => (
  <Layer box={[147, 365, 44, 84]}><Line x1={170} y1={386} x2={168} y2={424} stroke={C.jacket} strokeWidth={40} strokeLinecap="round" /></Layer>
);
export const CuffL = () => (
  <Layer box={[144, 389, 48, 60]}>
    <Rect x={147} y={424} width={42} height={22} rx={6} fill={C.jacketShade} />
    <Path d="M188.5 404 L187.5 424" stroke={C.jacketLine} strokeWidth={2} strokeLinecap="round" />
  </Layer>
);
// Hand hanging at his side: palm toward his leg, thumb in front, fingers loosely curled.
export const HandRelaxed = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[146 + dx, 440 + dy, 46, 62]}>
    <G x={dx} y={dy}>
      <Path d="M155 444 Q148 462 151 480 Q154 496 166 498 Q178 498 181 486 Q184 466 181 444Z" fill={c.skin} />
      <Path d="M156 456 Q151 470 155 484" stroke={c.skinShade} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.45} />
      <Path d="M157 480 Q165 485 175 482 M157 488 Q165 493 174 490" stroke={c.skinDark} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
      <Ellipse cx={179} cy={467} rx={6.5} ry={14} rotation={-10} origin="179, 467" fill={c.skinLight} />
      <Ellipse cx={180.5} cy={476} rx={3.5} ry={3} fill={c.nail} />
    </G>
  </Layer>
);
// Thumbs-up and open hands are drawn upright (thumb toward his body), then pre-rotated so they sit
// upright once the arm is raised.
export const HandThumb = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[130 + dx, 434 + dy, 65, 77]}>
    <G x={dx} y={dy}>
      <G rotation={190} origin="168, 446">
        <Rect x={148} y={410} width={36} height={40} rx={13} fill={c.skin} />
        <Circle cx={151} cy={417} r={5} fill={c.neck} />
        <Circle cx={150} cy={428} r={5} fill={c.neck} />
        <Circle cx={150} cy={438} r={5} fill={c.neck} />
        <Rect x={160} y={409} width={30} height={11} rx={5.5} fill={c.skinLight} />
        <Rect x={160} y={419} width={30} height={11} rx={5.5} fill={c.skin} />
        <Rect x={160} y={429} width={29} height={10.5} rx={5.25} fill={c.skin} />
        <Rect x={160} y={438.5} width={26} height={10} rx={5} fill={c.skin} />
        <Path d="M163 419.5 H188 M163 429.5 H187 M163 439 H184" stroke={c.skinDark} strokeWidth={1.8} strokeLinecap="round" />
        <G rotation={5} origin="178, 414">
          <Rect x={170} y={388} width={17} height={28} rx={8.5} fill={c.skinLight} />
          {/* thumb pad (palm side) faces the viewer, so no nail */}
          <Ellipse cx={178} cy={396.5} rx={5} ry={5.5} fill={c.skin} opacity={0.55} />
          <Path d="M183.5 393 Q186 399 183.5 406" stroke={c.skinShade} strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.5} />
          <Path d="M172.5 404 Q178 406.5 184.5 404" stroke={c.skinDark} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </G>
      </G>
    </G>
  </Layer>
);
// Back of the hand, for covering the face: fingers together, thumb on the outer side. It lies on skin of the
// same colour, so a darker edge is drawn underneath to keep it readable.
export const HandFace = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => {
  const tips = [385, 379, 382, 391];
  return (
    <Layer box={[136 + dx, 435 + dy, 73, 86]}>
      <G x={dx} y={dy}>
        <G rotation={185} origin="168, 446">
          {[c.skinDark, c.skin].map((fill, pass) => {
            const e = pass ? 0 : 2; // first pass is the edge, 2 units bigger all round
            return (
              <G key={pass}>
                <Line x1={153} y1={434} x2={137} y2={414} stroke={fill} strokeWidth={11 + 2 * e} strokeLinecap="round" />
                {tips.map((y, i) => <Rect key={y} x={148.5 + i * 9.4 - e} y={y - e} width={9.6 + 2 * e} height={46 + 2 * e} rx={4.8 + e} fill={fill} />)}
                <Rect x={148.5 - e} y={410 - e} width={38 + 2 * e} height={38 + 2 * e} rx={12} fill={fill} />
              </G>
            );
          })}
          <Path d="M158 393 V416 M167.4 390 V416 M176.8 395 V416" stroke={c.skinDark} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
          {tips.map((y, i) => <Rect key={y} x={150.8 + i * 9.4} y={y + 2.5} width={5} height={6.5} rx={2.4} fill={c.nail} />)}
          <Path d="M151 417 q2.5 -2.5 5 0 M160.4 416 q2.5 -2.5 5 0 M169.8 416 q2.5 -2.5 5 0 M179.2 418 q2.5 -2.5 5 0" stroke={c.skinDark} strokeWidth={1.5} fill="none" strokeLinecap="round" opacity={0.6} />
        </G>
      </G>
    </Layer>
  );
};
// Fist, palm side to the viewer, thumb folded across. Follows the line of the forearm.
export const HandFist = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[137 + dx, 437 + dy, 54, 58]}>
    <G x={dx} y={dy}>
      <G rotation={189} origin="168, 446">
        <Rect x={149} y={410} width={37} height={38} rx={12} fill={c.skin} />
        {[0, 1, 2, 3].map(i => (
          <Rect key={i} x={148.5 + i * 9.4} y={i === 0 ? 406 : 403} width={9.4} height={25} rx={4.7} fill={i % 2 ? c.skin : c.skinLight} />
        ))}
        <Path d="M157.9 409 V425 M167.3 407 V425 M176.7 407 V425" stroke={c.skinDark} strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
        <Rect x={159} y={425} width={30} height={11} rx={5.5} rotation={-8} origin="186, 432" fill={c.skinLight} />
        <Path d="M162 438 Q173 438.5 184 435" stroke={c.skinDark} strokeWidth={1.5} fill="none" strokeLinecap="round" opacity={0.6} />
      </G>
    </G>
  </Layer>
);
export const HandOpen = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[117 + dx, 431 + dy, 84, 95]}>
    <G x={dx} y={dy}>
      <G rotation={189} origin="168, 446">
        <Rect x={148} y={390} width={9} height={34} rx={4.5} rotation={-9} origin="152, 422" fill={c.skin} />
        <Rect x={157.5} y={380} width={9.5} height={42} rx={4.75} rotation={-3} origin="162, 422" fill={c.skin} />
        <Rect x={167.5} y={377} width={9.5} height={45} rx={4.75} rotation={2} origin="172, 422" fill={c.skin} />
        <Rect x={177} y={382} width={9.5} height={40} rx={4.75} rotation={7} origin="181, 422" fill={c.skin} />
        <Path d="M152 398 h5 M161 392 h5 M171 390 h5 M181 395 h5" stroke={c.skinDark} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
        <Line x1={184} y1={436} x2={201} y2={417} stroke={c.skin} strokeWidth={10.5} strokeLinecap="round" />
        <Rect x={148} y={410} width={40} height={38} rx={12} fill={c.skin} />
        <Path d="M155 421 Q168 426 181 419 M157 432 Q166 437 178 433" stroke={c.skinDark} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
        <Path d="M178 440 Q186 436 187 428" stroke={c.skinShade} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.5} />
      </G>
    </G>
  </Layer>
);

// ---- mic drop ----
// The hands and the held mic below are drawn the way they look in MIC_POSE, then turned back by
// the pose's total angle so they come out right once the arm is in it.
const MIC_TURN = -(MIC_POSE.arm + MIC_POSE.fore);
const MIC = { head: '#cfd6dd', mesh: '#97a3af', shine: '#ffffff', band: '#3b4048', handle: '#2b2f36', handleShine: '#4d5560' };

// Handheld mic, head up, centred on (x, y): head top at y-36, handle end at y+35.
const MicShape = ({ x, y }: { x: number; y: number }) => (
  <>
    <Path d={`M${x - 6.5} ${y - 10} L${x - 4} ${y + 31} Q${x} ${y + 36} ${x + 4} ${y + 31} L${x + 6.5} ${y - 10}Z`} fill={MIC.handle} />
    <Path d={`M${x - 2.5} ${y - 6} L${x - 1.5} ${y + 28}`} stroke={MIC.handleShine} strokeWidth={2} strokeLinecap="round" />
    <Circle cx={x} cy={y - 24} r={12} fill={MIC.head} />
    <Path d={`M${x - 11} ${y - 28} Q${x} ${y - 25} ${x + 11} ${y - 28} M${x - 11} ${y - 20} Q${x} ${y - 17} ${x + 11} ${y - 20} M${x - 5} ${y - 35} Q${x - 7} ${y - 24} ${x - 5} ${y - 13} M${x + 5} ${y - 35} Q${x + 7} ${y - 24} ${x + 5} ${y - 13}`}
      stroke={MIC.mesh} strokeWidth={1.4} fill="none" />
    <Circle cx={x - 4.5} cy={y - 29} r={3} fill={MIC.shine} opacity={0.7} />
    <Rect x={x - 8} y={y - 14} width={16} height={7} rx={2} fill={MIC.band} />
  </>
);
// The mic on its own (falling), centred on (x, y) in canvas units.
export const Mic = ({ x, y }: { x: number; y: number }) => (
  <Layer box={[x - 14, y - 38, 28, 76]}><MicShape x={x} y={y} /></Layer>
);
// The mic in the hand, sitting in the fist of HandGrip.
export const MicHeld = ({ dx = 0, dy = 0 }: { dx?: number; dy?: number } = {}) => (
  <Layer box={[121 + dx, 445 + dy, 78, 36]}>
    <G x={dx} y={dy}>
      <G rotation={MIC_TURN} origin="168, 446"><MicShape x={151} y={438} /></G>
    </G>
  </Layer>
);
// Fist around the mic handle, seen from the front: four curled fingers stacked across the handle,
// thumb over the top. Drawn as it looks in MIC_POSE (forearm pointing left, wrist at (168, 446)).
export const HandGrip = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[144 + dx, 439 + dy, 44, 44]}>
    <G x={dx} y={dy}>
      <G rotation={MIC_TURN} origin="168, 446">
        <Rect x={140} y={431} width={30} height={30} rx={11} fill={c.skin} />
        {[0, 1, 2, 3].map(i => (
          <Rect key={i} x={135} y={431.5 + i * 7.25} width={25} height={7.5} rx={3.75} fill={i % 2 ? c.skin : c.skinLight} />
        ))}
        <Path d="M138 438.8 H157 M138 446 H157 M138 453.3 H157" stroke={c.skinDark} strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
        <Rect x={139} y={426} width={25} height={8.5} rx={4.25} fill={c.skinLight} />
        <Path d="M161 428 Q163 430 161 433" stroke={c.skinDark} strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.6} />
      </G>
    </G>
  </Layer>
);
// The fist opening: the hand stays exactly where the fist was (the same 30 x 30 block at the cuff) and
// only the fingers and thumb uncurl from its outer edge. Each finger is [base x, base y, angle, length];
// the angle is clockwise from pointing straight down, so bigger angles point further out to the side.
type Finger = [x: number, y: number, deg: number, len: number];
const finger = ([x, y, deg, len]: Finger, w: number, fill: string) => (
  <Rect key={`${x},${y}`} x={x - w / 2} y={y} width={w} height={len} rx={w / 2} rotation={deg} origin={`${x}, ${y}`} fill={fill} />
);
const LetGo = ({ c, dx, dy, fingers, thumb }: Required<HandProps> & { fingers: Finger[]; thumb: Finger }) => (
  <G x={dx} y={dy}>
    <G rotation={MIC_TURN} origin="168, 446">
      {fingers.map((f, i) => finger(f, 8.5, i % 2 ? c.skin : c.skinLight))}
      <Rect x={140} y={431} width={30} height={30} rx={11} fill={c.skin} />
      {finger(thumb, 9.5, c.skinLight)}
      <Path d="M147 441 Q156 446 164 442 M148 451 Q156 455 164 451" stroke={c.skinDark} strokeWidth={1.5} fill="none" strokeLinecap="round" opacity={0.6} />
    </G>
  </G>
);
// Half open, for a moment as the mic slips out: short fingers hanging down, thumb lifting.
export const HandOpening = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[137 + dx, 438 + dy, 60, 43]}>
    <LetGo c={c} dx={dx} dy={dy} thumb={[150, 434, 160, 15]}
      fingers={[[146, 438, 12, 15], [145, 445, 6, 16], [146, 452, 0, 15], [149, 457, -6, 12]]} />
  </Layer>
);
// Fully open after letting go: fingers spread down and out, thumb pointing up and out.
export const HandDrop = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[136 + dx, 438 + dy, 71, 59]}>
    <LetGo c={c} dx={dx} dy={dy} thumb={[150, 434, 140, 18]}
      fingers={[[146, 438, 56, 25], [145, 445, 44, 27], [146, 452, 32, 25], [149, 457, 20, 20]]} />
  </Layer>
);

// Clapping hand, fingers up: flat palm edge on the inside (x 177, toward his body's centre) so the two
// hands meet along one line, thumb on the outside. Drawn upright and pre-rotated to sit upright
// when the forearm is folded across the chest.
export const HandClap = ({ c = C, dx = 0, dy = 0 }: HandProps = {}) => (
  <Layer box={[162 + dx, 424 + dy, 67, 39]}>
    <G x={dx} y={dy}>
      <G rotation={95} origin="168, 446">
        <Path d="M157 448 Q153 425 156 404 Q158 389 167 388 Q177 389 177 402 L177 448Z" fill={c.skin} />
        {/* finger gaps near the tips, knuckle shading on the outer side, the flat palm edge on the inner side */}
        <Path d="M162 393 V403 M167 390 V402 M172 391 V403" stroke={c.skinDark} strokeWidth={1.4} strokeLinecap="round" opacity={0.45} />
        <Path d="M159 405 Q157.5 418 159.5 430" stroke={c.skinShade} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.5} />
        <Path d="M176.2 398 V446" stroke={c.skinDark} strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
        <Path d="M160 436 Q149 429 147 416 Q146 409 152 410 Q156 420 162 427Z" fill={c.skinLight} />
        <Path d="M152 413 Q153 421 158 426" stroke={c.skinShade} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.5} />
      </G>
    </G>
  </Layer>
);

// ---- head ----
export const HeadBase = () => (
  <Layer box={[147, 108, 216, 174]}>
    <Circle cx={172} cy={206} r={21} fill={C.skin} />
    <Path d="M166 198 Q176 201 174 214" stroke={C.skinDark} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Circle cx={338} cy={206} r={21} fill={C.skin} />
    <Path d="M344 198 Q334 201 336 214" stroke={C.skinDark} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Path d="M174 150 V200 Q174 272 255 274 Q336 272 336 200 V150 Q336 112 255 112 Q174 112 174 150Z" fill={C.skin} />
    <Path d="M174 128 H190 V178 H174Z M320 128 H336 V178 H320Z" fill={C.fade} />
    <Path d="M174 176 H190 Q192 210 212 226 Q234 217 255 220 Q276 217 298 226 Q318 210 320 176 H336 V200 Q336 274 255 278 Q174 274 174 200Z" fill={C.hair} />
    <Path d="M229 238 Q255 229 281 238 Q283 256 255 261 Q227 256 229 238Z" fill={C.skin} />
    <Ellipse cx={255} cy={262} rx={7} ry={4} fill={C.hair} />
    <Ellipse cx={255} cy={212} rx={11} ry={7} fill={C.skinShade} />
  </Layer>
);

export const MouthSmile = () => (
  <Layer box={[231, 236, 48, 21]}>
    <Path d="M233 238 Q255 244 277 238 Q275 255 255 255 Q235 255 233 238Z" fill={C.mouth} />
    <Path d="M236 239.5 Q255 245 274 239.5 Q272 247 255 248 Q238 247 236 239.5Z" fill="#fff" />
  </Layer>
);
export const MouthGrin = () => (
  <Layer box={[228, 234, 54, 27]}>
    <Path d="M230 236 Q255 243 280 236 Q279 259 255 259 Q231 259 230 236Z" fill={C.mouth} />
    <Path d="M233 237.5 Q255 244 277 237.5 Q276 247 255 248 Q234 247 233 237.5Z" fill="#fff" />
    <Ellipse cx={255} cy={255} rx={10} ry={3.5} fill={C.tongue} />
  </Layer>
);
export const MouthOpen = () => (
  <Layer box={[240, 233, 30, 26]}>
    <Ellipse cx={255} cy={246} rx={13} ry={11} fill={C.mouth} />
    <Path d="M244 238.5 Q255 242 266 238.5 L265 243 Q255 245 245 243Z" fill="#fff" />
    <Ellipse cx={255} cy={253} rx={8} ry={3.5} fill={C.tongue} />
  </Layer>
);
export const MouthMid = () => (
  <Layer box={[241, 236, 28, 16]}>
    <Ellipse cx={255} cy={244} rx={12} ry={6} fill={C.mouth} />
    <Path d="M245 240 Q255 243 265 240 L264 243.5 Q255 245.5 246 243.5Z" fill="#fff" />
  </Layer>
);
export const MouthFlat = () => (
  <Layer box={[238, 242, 34, 11]}><Path d="M243 247 Q255 249 267 247" stroke={C.mouth} strokeWidth={4.5} fill="none" strokeLinecap="round" /></Layer>
);
export const MouthSad = () => (
  <Layer box={[236, 241, 38, 15]}><Path d="M241 251 Q255 240 269 251" stroke="#5a2216" strokeWidth={4.5} fill="none" strokeLinecap="round" /></Layer>
);
// Mouth shapes for speech. Drawn around (0, 0), then placed and sized for each character's face.
type Talk = { x: number; y: number; s: number; c: { mouth: string; tongue: string; skinDark: string }; shape: Shape };
// The part of an ellipse above (or below) the height y: teeth at the top of a mouth, tongue at the bottom.
const slice = (rx: number, ry: number, y: number, top: boolean) => {
  const x = rx * Math.sqrt(1 - (y / ry) ** 2);
  return `M${-x} ${y} A${rx} ${ry} 0 0 ${top ? 1 : 0} ${x} ${y}Z`;
};
// rx, ry = size of the opening; teeth / lower / tongue = height where the upper teeth end, the lower teeth or
// the tongue begin; lips = thickness of the pushed-out lips
const OPENINGS: Partial<Record<Shape, { rx: number; ry: number; teeth?: number; lower?: number; tongue?: number; lips?: number }>> = {
  ah: { rx: 14, ry: 13, teeth: -7.5, tongue: 5 },
  ee: { rx: 17, ry: 7.5, teeth: -1.5, tongue: 4 },
  teeth: { rx: 13, ry: 6.5, teeth: -0.8, lower: 1.4 },
  tongue: { rx: 12, ry: 8, teeth: -4 },
  uh: { rx: 11, ry: 6, teeth: -2.5 },
  oh: { rx: 9, ry: 10.5, tongue: 5, lips: 3 },
  oo: { rx: 5, ry: 5.5, lips: 3.5 },
};
export const TalkMouth = ({ x, y, s, c, shape }: Talk) => {
  const o = OPENINGS[shape];
  return (
    <Layer box={[x - 20 * s, y - 16 * s, 40 * s, 32 * s]}>
      <G transform={`translate(${x} ${y}) scale(${s})`}>
        {o && (
          <>
            <Ellipse cx={0} cy={0} rx={o.rx} ry={o.ry} fill={c.mouth} stroke={c.skinDark} strokeWidth={o.lips ?? 0} />
            {o.tongue !== undefined && <Path d={slice(o.rx, o.ry, o.tongue, false)} fill={c.tongue} />}
            {o.teeth !== undefined && <Path d={slice(o.rx, o.ry, o.teeth, true)} fill="#fff" />}
            {o.lower !== undefined && <Path d={slice(o.rx, o.ry, o.lower, false)} fill="#fff" />}
            {!o.lips && <Ellipse cx={0} cy={0} rx={o.rx} ry={o.ry} fill="none" stroke={c.mouth} strokeWidth={2.5} />}
            {/* tip of the tongue up behind the teeth */}
            {shape === 'tongue' && <Ellipse cx={0} cy={1} rx={7} ry={5} fill={c.tongue} />}
          </>
        )}
        {shape === 'closed' && (
          <>
            <Path d="M-11 0 Q0 2 11 0" stroke={c.mouth} strokeWidth={4.5} fill="none" strokeLinecap="round" />
            <Path d="M-5 6.5 Q0 8 5 6.5" stroke={c.skinDark} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          </>
        )}
        {shape === 'teethLip' && (
          <>
            <Path d="M-12 -3 Q0 -6 12 -3 Q10 5 0 5 Q-10 5 -12 -3Z" fill={c.mouth} />
            <Path d="M-9 -3.5 Q0 -5.5 9 -3.5 V1.5 H-9Z" fill="#fff" />
            <Path d="M-9 4 Q0 6 9 4" stroke={c.skinDark} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          </>
        )}
      </G>
    </Layer>
  );
};
export const MouthTalk = ({ shape }: { shape: Shape }) => <TalkMouth x={255} y={246} s={1.15} c={C} shape={shape} />;
// One-sided smile for the mic drop: the corner on the viewer's right curls up, with a little dimple.
export const MouthSmirk = () => (
  <Layer box={[236, 232, 46, 23]}>
    <Path d="M241 248 Q254 251 266 247 Q271 245 274 239.5" stroke={C.mouth} strokeWidth={4.5} fill="none" strokeLinecap="round" />
    <Path d="M273 236 Q278.5 239 277.5 245.5" stroke={C.skinDark} strokeWidth={2.5} fill="none" strokeLinecap="round" />
  </Layer>
);

export const EyeWhites = () => (
  <Layer box={[197, 167, 114, 46]}><Circle cx={220} cy={190} r={21} fill="#fff" /><Circle cx={288} cy={190} r={21} fill="#fff" /></Layer>
);
// Pupils are small enough to move up to ~5 units without leaving the eye, so they need no clipping.
export const Pupils = () => (
  <Layer box={[208, 178, 92, 28]}>
    {[[222, 218, 226], [286, 282, 290]].map(([x, hx, sx]) => (
      <G key={x}>
        <Circle cx={x} cy={192} r={11.5} fill={C.iris} />
        <Circle cx={x} cy={192} r={5.5} fill={C.pupil} />
        <Circle cx={hx} cy={187} r={4} fill="#fff" />
        <Circle cx={sx} cy={196} r={1.6} fill="#fff" />
      </G>
    ))}
  </Layer>
);
// Droopy upper lids for the "wrong" face: the top slice of each eye circle.
export const SadLids = () => (
  <Layer box={[195, 165, 118, 26]}>
    {[220, 288].map(cx => (
      <G key={cx}>
        <Path d={`M${cx - 20.1} 184 Q${cx} 190 ${cx + 20.1} 184 A21 21 0 0 0 ${cx - 20.1} 184Z`} fill={C.neck} />
        <Path d={`M${cx - 20.1} 184 Q${cx} 190 ${cx + 20.1} 184`} stroke={C.eyeLine} strokeWidth={4} fill="none" strokeLinecap="round" />
      </G>
    ))}
  </Layer>
);
// Half-closed "too cool" lids for the mic drop: each lid comes down to the middle of the eye.
export const CoolLids = () => (
  <Layer box={[195, 165, 118, 32]}>
    {[220, 288].map(cx => (
      <G key={cx}>
        <Path d={`M${cx - 21} 189 Q${cx} 192 ${cx + 21} 189 A21 21 0 0 0 ${cx - 21} 189Z`} fill={C.neck} />
        <Path d={`M${cx - 21} 189 Q${cx} 192 ${cx + 21} 189`} stroke={C.eyeLine} strokeWidth={4} fill="none" strokeLinecap="round" />
      </G>
    ))}
  </Layer>
);
export const EyeOutlines = () => (
  <Layer box={[194, 162, 120, 54]}>
    <Circle cx={220} cy={190} r={21} fill="none" stroke={C.eyeLine} strokeWidth={4.5} />
    <Circle cx={288} cy={190} r={21} fill="none" stroke={C.eyeLine} strokeWidth={4.5} />
    {/* resting upper lids */}
    {/* the fill is stroked too, so no trace of the outline shows above the lid */}
    {[220, 288].map(cx => (
      <G key={cx}>
        <Path d={`M${cx - 16.9} 174 Q${cx} 171.5 ${cx + 16.9} 174 A23.3 23.3 0 0 0 ${cx - 16.9} 174Z`} fill={C.skin} stroke={C.skin} strokeWidth={2.5} />
        <Path d={`M${cx - 15.2} 173.8 Q${cx} 171.5 ${cx + 15.2} 173.8`} stroke={C.eyeLine} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      </G>
    ))}
  </Layer>
);
// Squeezed shut: > <
export const EyesShut = () => (
  <Layer box={[198, 174, 112, 34]}><Path d="M206 179 L232 191 L206 203 M302 179 L276 191 L302 203" stroke={C.eyeLine} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Layer>
);
export const EyesHappy = () => (
  <Layer box={[197, 179, 114, 22]}><Path d="M202 196 Q220 172 238 196 M270 196 Q288 172 306 196" stroke={C.eyeLine} strokeWidth={6} fill="none" strokeLinecap="round" /></Layer>
);

export const BrowL = () => (
  <Layer box={[194, 144, 51, 23]}><Path d="M201 160 Q219 145 238 156" stroke={C.hair} strokeWidth={9} fill="none" strokeLinecap="round" /></Layer>
);
export const BrowR = () => (
  <Layer box={[263, 144, 51, 23]}><Path d="M270 156 Q289 145 307 160" stroke={C.hair} strokeWidth={9} fill="none" strokeLinecap="round" /></Layer>
);

const CURLS: [number, number, number][] = [
  [188, 76, 19], [218, 62, 21], [255, 57, 23], [292, 62, 21], [322, 76, 19],
  [168, 96, 17], [164, 116, 15], [170, 130, 10], [342, 96, 17], [346, 116, 15], [340, 130, 10],
  [192, 121, 11], [213, 120, 12], [234, 119, 12], [255, 119, 12], [276, 119, 12], [297, 120, 12], [318, 121, 11],
];
export const Hair = () => (
  <Layer box={[145, 30, 220, 114]}>
    <Ellipse cx={255} cy={92} rx={88} ry={38} fill={C.hair} />
    {CURLS.map(([cx, cy, r]) => <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={C.hair} />)}
    <Path d="M205 71 Q214 62 225 68 M244 64 Q256 55 268 64 M287 69 Q298 62 308 72 M179 101 Q186 92 195 96 M317 96 Q326 91 333 101 M228 96 Q238 88 250 94 M266 94 Q276 87 288 95"
      stroke={C.fade} strokeWidth={2.5} fill="none" strokeLinecap="round" />
  </Layer>
);

// Fan of short lines above the fingertips at (cx, cy), shown when the palms meet in a clap.
export const ClapPop = ({ cx, cy }: { cx: number; cy: number }) => {
  const rays = [20, 55, 90, 125, 160].map(deg => {
    const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    return `M${cx + c * 24} ${cy - s * 24} L${cx + c * 38} ${cy - s * 38}`;
  });
  return (
    <Layer box={[cx - 42, cy - 42, 84, 40]}>
      <Path d={rays.join(' ')} stroke="#ffc928" strokeWidth={5} strokeLinecap="round" />
    </Layer>
  );
};

// Sparkle star centred at (cx, cy) with radius r.
export const Sparkle = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => {
  const k = r * 0.15;
  return (
    <Layer box={[cx - r - 1, cy - r - 1, 2 * r + 2, 2 * r + 2]}>
      <Path fill="#ffc928" d={`M${cx} ${cy - r} Q${cx + k} ${cy - k} ${cx + r} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + r} Q${cx - k} ${cy + k} ${cx - r} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`} />
    </Layer>
  );
};
