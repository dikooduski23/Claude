// The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
// look and a night look (StarterDay and StarterNight run this same file). A TEMPLATE to start a new film from: the machinery is the worked example's
// (films/mill/film.ts) cut to the minimum; the place, the actor and the shots are placeholders.
// Change for your story (marked YOURS): W (your words), the cast in the constructor, the shot list, and the light
// in looks.ts and the sets in world.ts.
// Keep: the Shot fields, the camera helpers, join(), frame()'s motion blur and dissolves, the ink pass and the grade.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, H, MOON_SKY, MUSEUM, road, shipOnRoad, SULTAN_SPOT, WALL_SPOT, World } from './world';
import { DAY, EnvKind, Look, Mode, ROOM, skyLight, TRIM } from './looks';
import words from './words.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30; // a dissolve's length: 9 frames (mill round 94: the reference's are 5 to 9)
/** fov is vertical, in degrees. A 9x16 frame is 0.56 as wide as it is tall: line things up in depth, not side by side. */
export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }

// ---------------------------------------------------------------- shots
export interface Shot {
  id: string; // a name you'll recognise in the logs
  a: number; // start and end, seconds: always from W
  b: number;
  dissolve?: boolean; // comes in on a dissolve of D (else a cut): keep them for changes of place
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void; // place the cast (f.put) and move anything that moves
  blur?: number; // motion-blur subframes at quality 1 (default 2, raised on fast moves)
  shutter?: number; // in frames; unset = adaptive (blur only on fast moves)
  shutterMax?: number; // a ceiling on the adaptive shutter: a face stays readable through a fast move
  grade?: (t: number) => Partial<Grade>; // on top of the look's grade
  aperture?: number; // depth of field (0, the default, is off); the focus is where the camera aims
  hand?: number; // the handheld wobble's strength (1 = default, 0 = locked off)
  focus?: (t: number) => number; // a focus distance override, metres
  part?: (t: number) => Shot; // set by join(): the part on screen at t, for its look, action, lens and handheld
  mix?: (t: number) => { A: Shot; B: Shot; k: number } | null; // set by join(): inside the move, both parts and how far along
}

// ---------------------------------------------------------------- joins: two shots as one camera move
// The reference's cut rate is usually far under one cut per line (the worked example's reference 5.5 to 21 a minute;
// a starter film that cuts on every line measured 36). A join turns a cut into a camera move: shot A until `at`, then
// a move of `blend` seconds into shot B, the cast switching to B's places at `at`, inside the move's motion blur.
// What reverse-video's cut detector still counts as a cut (all found by measuring, none visible on stills):
// - a move under about 0.7 s (a 0.3 s whip measured as a hard cut): keep `blend` at 0.7 to 1.4 s;
// - the light switching in one frame inside a smooth move: here the whole look blends inside the move (every light,
//   the cast's tint, the fog, bloom, depth of field and the grade), so give each shot its own look freely;
// - someone vanishing in front of the lens when the cast switch: put the same people in both shots, or keep the
//   path clear of them (`lift` cranes the camera over heads on the way);
// - a camera that turns 100 degrees or more: a slid aim point passes under the lens and the move looks at the floor;
//   `turn` turns the camera on the short arc instead. Only where the aims are far apart: turning every join made
//   more hard cuts, not fewer.
// Check a join on the measured render (scripts/cutspots.py on its work folder, or the detector's cut list), never on
// stills: three rounds of a test film "passed" on stills a few frames apart and the detector still counted the cut.
/** Two shots as one camera move into B, centred on `at` (seconds, from W). */
function join(A: Shot, B: Shot, at: number, blend = 0.9, lift = 0, turn = false): Shot {
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeInOutCubic(remap(t, at - blend / 2, at + blend / 2));
    const ca = A.cam(t);
    const cb = B.cam(t);
    const pos = ca.pos.clone().lerp(cb.pos, k);
    pos.y += lift * Math.sin(Math.PI * k); // a crane over heads on the way
    const da = ca.tgt.clone().sub(ca.pos);
    const db = cb.tgt.clone().sub(cb.pos);
    let tgt = ca.tgt.clone().lerp(cb.tgt, k);
    if (turn && da.angleTo(db) > 1.75) {
      // yaw on the short arc, pitch and aim distance, from the moving camera
      const la = da.length();
      const lb = db.length();
      const ya = Math.atan2(da.x, da.z);
      let dy = Math.atan2(db.x, db.z) - ya;
      while (dy > Math.PI) dy -= 2 * Math.PI;
      while (dy < -Math.PI) dy += 2 * Math.PI;
      const yaw = ya + dy * k;
      const pitch = lerp(Math.asin(da.y / la), Math.asin(db.y / lb), k);
      tgt = pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(lerp(la, lb, k)));
    }
    return { pos, tgt, fov: lerp(ca.fov ?? 50, cb.fov ?? 50, k), roll: lerp(ca.roll ?? 0, cb.roll ?? 0, k) };
  };
  const mix = (t: number): { A: Shot; B: Shot; k: number } | null => {
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeInOutCubic(remap(t, at - blend / 2, at + blend / 2)) };
    const x = t < at ? A : B;
    return x.mix ? x.mix(t) : null;
  };
  // a joined shot can join again: part and mix look inside
  const part = (t: number): Shot => {
    const x = t < at ? A : B;
    return x.part ? x.part(t) : x;
  };
  return { ...A, id: `${A.id} + ${B.id}`, b: B.b, dissolve: A.dissolve, cam, part, mix, blur: Math.max(A.blur ?? 2, B.blur ?? 2, 3) };
}
/** Join the shot whose id starts with `id` to the one after it, in place. */
function joinAt(L: Shot[], id: string, at: number, blend = 0.9, lift = 0, turn = false) {
  const i = L.findIndex((x) => x.id.startsWith(id));
  if (i < 0 || i + 1 >= L.length) throw new Error(`starter: no shot "${id}" with a shot after it to join`);
  L.splice(i, 2, join(L[i], L[i + 1], at, blend, lift, turn));
}

// ---------------------------------------------------------------- camera helpers. mill also has bez (a curved move),
// keyPath (one camera through many keyframes) and shake (impacts): copy them from films/mill/film.ts as you need them
/** A straight move from p0 to p1 between times a and b. */
function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic) {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}
/** A slow gimbal drift: a little life in a camera that would otherwise sit still. */
function drift(p: THREE.Vector3, t: number, k = 1) {
  return p.clone().add(V(noise1(t * 0.6, 11) * 0.03 * k, noise1(t * 0.5, 12) * 0.02 * k, noise1(t * 0.55, 13) * 0.03 * k));
}
/** Handheld: a small aim and roll wobble at 2 to 6 Hz, the same angle near or far. renderShot applies it to every
 *  shot at the shot's `hand` (mill: the reference's frame-to-frame jitter is 0.5 to 2.5% of the frame's width). */
function handheld(c: Cam, t: number, k = 1) {
  const d = c.pos.distanceTo(c.tgt);
  const a = 0.006 * k;
  const yaw = (noise1(t * 2.4, 21) + 0.6 * noise1(t * 5.5, 22)) * a;
  const pitch = (noise1(t * 2.2, 23) + 0.6 * noise1(t * 4.7, 24)) * a * 0.8;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, yaw * d).addScaledVector(u, pitch * d);
  c.roll = (c.roll ?? 0) + noise1(t * 1.2, 25) * 0.005 * k;
  return c;
}

// ---------------------------------------------------------------- the word times we cut on (Patrick's take, tightened)
const WORDS = words as Word[];
/** When the nth saying of a word starts, in words.json. It throws if the word isn't there: after a new take, every
 *  shot follows (each shot's a, b and action times come from W, never raw seconds). */
export function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`ottoman: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
export const W = {
  // take 3 (Dec 2 2026): the 135-word script read at Patrick's natural pace, long pauses trimmed (45.4 s, 180 wpm)
  open: 0,
  hook2: at('so', 0),
  year: at("It's"),
  sultan: at('A', 0),
  chain: at('But', 0),
  points: at('So', 0),
  ships: at('Ships'),
  laugh: at('defenders') - 0.12,
  road: at('But', 1),
  pull: at('Oxen'),
  one: at('pull'),
  another: at('about'),
  seventy: at('70'),
  yousee: at('You'),
  mech2: at('A', 1),
  april: at('On', 0),
  nobody: at("Nobody's"),
  weeks: at('Five'),
  pieces: at('pieces'),
  harbor2: at('because'),
  loop: at('so', 1),
  end: WORDS[WORDS.length - 1].e + 0.45, // the worked example ends 0.45 s after the last word, no hold
};
export const DURATION = W.end;

/** Lip sync on the words, for a character who speaks a line (the officers): a new mouth shape every 2 frames. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

// ---------------------------------------------------------------- looks for this film (spreads of the starter's)
// Round 4 (Diyar: "1 vs 1 with Rick's"): the reference's daylight, measured (saturation 0.47, contrast 0.22): a deep
// blue sky with white clouds, a strong warm-white sun with crisp shadows, little flat fill (so the sun side and the
// shade side differ), ambient occlusion in every crease, and a saturated grade. The pastel sunset read dull (sat 0.33).
const GOLD: Look = {
  ...DAY,
  hemiSky: '#bcd9f0', hemiGround: '#7a5a3c', hemi: 0.55, env: 0.45,
  key: 3.4, keyColor: '#fff0d8',
  fog: '#cfe4f0', fogDensity: 0.0032, clear: '#cfe4f0', tint: [1.03, 1.0, 0.96],
  ink: 0.5, bloom: 0.3, bloomThreshold: 1.0,
  grade: { exposure: 1.06, lift: 0.04, gain: 1.0, sat: 1.26, contrast: 1.06, gamma: 0.92, warm: 0.02, liftTint: [0.9, 0.86, 1.12] },
  shadow: [0, 6, 45],
  sky: { top: '#1f6fd0', horizon: '#a8d8f2', bottom: '#cfe4f0', clouds: 0.55, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  ao: 0.85, aoRadius: 0.8,
};
const GOLD_CLOSE: Look = { ...GOLD, shadow: [0, 14, 14] };
const MORNING: Look = {
  ...DAY,
  ao: 0.85, aoRadius: 0.8,
  key: 2.3, keyColor: '#fff0d6', hemiSky: '#d6e8f4',
  fog: '#c8dcea', fogDensity: 0.005, clear: '#c8dcea',
  grade: { exposure: 1.0, lift: 0.05, gain: 1.0, sat: 1.32, contrast: 1.1, liftTint: [0.92, 0.88, 1.1] },
  shadow: [-6, -50, 30],
};
const MUSE: Look = { ...ROOM, hemiSky: '#ffd8b0', hemi: 0.6, env: 0.45, key: 0.3, fogDensity: 0.006, shadow: [300, 0, 8], ao: 0.8, aoRadius: 0.5,
  grade: { exposure: 1.1, lift: 0.06, gain: 1.0, sat: 1.2, contrast: 1.05, liftTint: [1.02, 0.86, 1.04] } };

// ---------------------------------------------------------------- spots
const HEAD = (p: THREE.Vector3, h = 1.5) => p.clone().add(V(0, 0.82 * h, 0));
const onGround = (x: number, z: number) => V(x, H(x, z), z);
const SULTAN = onGround(SULTAN_SPOT.x, SULTAN_SPOT.z);
const OFF1 = onGround(SULTAN_SPOT.x - 1.4, SULTAN_SPOT.z - 1.0);
const OFF2 = onGround(SULTAN_SPOT.x - 2.3, SULTAN_SPOT.z - 0.3);
const DEF1 = V(WALL_SPOT.x, 10, -55.2);
const DEF2 = V(WALL_SPOT.x + 1.6, 10, -55.0);
const DEF3 = V(WALL_SPOT.x - 1.7, 10, -55.1);

function shots(): Shot[] {
  const w = () => FILM!.world;
  const hideRoad = () => w().roadShips.forEach((s) => (s.visible = false));
  const S: Shot[] = [
    {
      // the hook: frame 1 is the strange act. Low by the greased logs, the galley's bow climbing towards the lens
      id: 'hook: a warship climbs the log road',
      a: W.open, b: W.hook2, look: GOLD_CLOSE, hand: 0.6, aperture: 1.2,
      cam: (t) => {
        const zb = lerp(25, 21, easeInOutSine(remap(t, W.open, W.year + 0.5)));
        return { pos: V(6.5, H(6.5, zb - 10) + 1.8, zb - 10), tgt: V(0, road(zb - 5).y + 1.5, zb - 5), fov: 52 };
      },
      act: (t, f) => {
        hideRoad();
        shipOnRoad(w().roadShips[0], lerp(25, 21, easeInOutSine(remap(t, W.open, W.year + 0.5))));
        const zb = lerp(25, 21, easeInOutSine(remap(t, W.open, W.year + 0.5)));
        f.put('w1', onGround(1.6, zb - 11.5), { face: 'determined', arms: 'raise', lean: -0.25, walk: t * 1.2 });
        f.put('w2', onGround(-1.5, zb - 12.6), { face: 'angry', arms: 'raise', lean: -0.3, walk: t * 1.2 + 0.5 });
      },
    },
    {
      // "so he made them climb a hill": the whole galley from the side, high on the slope, men hauling
      id: 'hook2: the whole galley on the hill',
      a: W.hook2, b: W.year, look: GOLD, hand: 0.5,
      cam: (t) => {
        const zs = lerp(23, 21.5, remap(t, W.hook2, W.year));
        return { pos: road(zs - 2).add(V(24, 3.2, 3)), tgt: road(zs - 3).add(V(0, 1.6, 0)), fov: 46 };
      },
      act: (t, f) => {
        hideRoad();
        const zs = lerp(23, 21.5, remap(t, W.hook2, W.year));
        shipOnRoad(w().roadShips[0], zs);
        f.put('w1', onGround(1.6, zs - 9.5), { face: 'determined', arms: 'raise', lean: -0.25, walk: t * 1.2 });
        f.put('w2', onGround(-1.5, zs - 10.4), { face: 'angry', arms: 'raise', lean: -0.3, walk: t * 1.2 + 0.5 });
        f.put('w3', onGround(1.4, zs - 11.6), { face: 'determined', arms: 'raise', lean: -0.3, walk: t * 1.2 + 0.25 });
      },
    },
    {
      // the place: from the camp on the hill's shoulder, across the water to the walls and the dome
      id: 'wide: the camp, the harbour and the city',
      a: W.year, b: W.sultan, look: GOLD, hand: 0.4,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.year, W.sultan + 0.4));
        return { pos: drift(V(-13, 8.5, 12).lerp(V(-11, 7.4, 8), k), t), tgt: V(-2, 5, -40).lerp(V(0, 6, -52), k), fov: lerp(50, 44, k) };
      },
      act: (t, f) => {
        hideRoad();
        f.put('sultan', SULTAN, { face: 'smug', arms: 'hips', turn: 0.3 });
        f.put('off1', OFF1, { face: 'neutral', arms: 'down' });
        f.put('off2', OFF2, { face: 'neutral', arms: 'cross' });
      },
    },
    {
      // "a twenty-one-year-old sultan": a slow push in on him, the camp and the far walls behind
      id: 'the young sultan',
      a: W.sultan, b: W.chain, look: GOLD, aperture: 2.2, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.sultan, W.chain, HEAD(SULTAN).add(V(-1.3, 0.2, -3.8)), HEAD(SULTAN).add(V(-1.0, 0.1, -2.8)), easeInOutSine), tgt: HEAD(SULTAN).add(V(-0.45, -0.35, 0)), fov: 44 }),
      act: (t, f) => {
        hideRoad();
        f.put('sultan', SULTAN, { face: 'smug', arms: 'hips', turn: -0.2 });
        f.put('off1', OFF1, { face: 'neutral', arms: 'down' });
      },
    },
    {
      // the chain: low over the water along the floats, a galley outside it
      id: 'the chain on its floats',
      a: W.chain, b: W.points, look: GOLD, hand: 0.7,
      cam: (t) => ({ pos: move(t, W.chain, W.points, V(41, 1.4, -6), V(39.5, 1.1, -13)), tgt: move(t, W.chain, W.points, V(36, 0.4, -18), V(36, 0.6, -26)), fov: 46 }),
      act: () => hideRoad(),
    },
    {
      // he points at the hill (the hill is behind him, his right)
      id: 'the sultan points at the hill',
      a: W.points, b: W.ships, look: GOLD, aperture: 2.5, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.points, W.ships, HEAD(SULTAN).add(V(-3.4, 0.2, -2.8)), HEAD(SULTAN).add(V(-2.9, 0.1, -2.3)), easeInOutSine), tgt: HEAD(SULTAN).add(V(0.4, -0.2, 0.2)), fov: 40 }),
      act: (t, f) => {
        hideRoad();
        f.put('sultan', SULTAN, { face: 'smirk', arms: 'point', armsFrom: 'hips', armsK: smoothstep(W.points, W.points + 0.4, t), turn: 0.5 });
      },
    },
    {
      // the officers: "Ships... on land?"
      id: 'the officers whisper',
      a: W.ships, b: W.laugh, look: GOLD, aperture: 2.5, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.ships, W.laugh, HEAD(OFF1).add(V(-2.6, 0.1, -2.6)), HEAD(OFF1).add(V(-2.2, 0.0, -2.2)), easeInOutSine), tgt: HEAD(OFF1).lerp(HEAD(OFF2), 0.5).add(V(0, -0.15, 0)), fov: 40 }),
      act: (t, f) => {
        hideRoad();
        f.put('off1', OFF1, { face: t < W.ships + 0.9 ? 'shock' : 'worried', arms: 'shrug', talk: mouth(t), turn: -0.3 });
        f.put('off2', OFF2, { face: 'worried', arms: 'grope', turn: 0.4, emanata: 1 });
      },
    },
    {
      // the defenders laugh on the sea wall, the city's roofs behind them
      id: 'the defenders laugh on the wall',
      a: W.laugh, b: W.road, look: GOLD, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.laugh, W.road, V(WALL_SPOT.x + 3.0, 11.5, -56.9), V(WALL_SPOT.x + 2.5, 11.4, -56.7)), tgt: V(WALL_SPOT.x, 11.1, -55.2), fov: 46 }),
      act: (t, f) => {
        hideRoad();
        f.put('def1', DEF1, { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('def2', DEF2, { face: 'laugh', arms: 'point', turn: -0.3 });
        f.put('def3', DEF3, { face: 'smug', arms: 'cross' });
      },
    },
    {
      // the road being built: logs laid across, smeared with grease
      id: 'the log road is built',
      a: W.road, b: W.pull, look: GOLD_CLOSE, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.road, W.pull, V(5.5, H(5.5, 7) + 2.2, 7), V(4.6, H(4.6, 8.5) + 1.9, 8.5)), tgt: road(11.5).add(V(0, 0.4, 0)), fov: 48 }),
      act: (t, f) => {
        hideRoad();
        f.put('w1', onGround(1.4, 10.6), { face: 'determined', arms: 'hammer', phase: (t * 1.6) % 1 });
        f.put('w2', onGround(-1.5, 12.2), { face: 'smug', arms: 'raise' });
        f.put('w3', onGround(1.6, 13.4), { face: 'neutral', arms: 'hammer', phase: (t * 1.6 + 0.5) % 1 });
      },
    },
    {
      // the pulling: a galley eases up the road, men leaning on the ropes ahead of it
      id: 'the pulling starts',
      a: W.pull, b: W.one, look: GOLD_CLOSE, hand: 1.0,
      cam: (t) => ({ pos: move(t, W.pull, W.one, V(-13, H(-13, 15) + 3.2, 15), V(-11.5, H(-11.5, 14) + 2.8, 14)), tgt: road(25).add(V(0, 2.0, 0)), fov: 50 }),
      act: (t, f) => {
        hideRoad();
        const zb = lerp(29, 26, remap(t, W.pull, W.one));
        shipOnRoad(w().roadShips[1], zb);
        f.put('w1', onGround(1.2, zb - 9.2), { face: 'angry', arms: 'raise', lean: -0.3, walk: t * 1.1 });
        f.put('w2', onGround(-1.3, zb - 10.4), { face: 'determined', arms: 'raise', lean: -0.3, walk: t * 1.1 + 0.4 });
        f.put('w3', onGround(0.4, zb - 11.8), { face: 'angry', arms: 'raise', lean: -0.35, walk: t * 1.1 + 0.8, emanata: 1 });
      },
    },
    {
      // the wide: the whole line of ships climbing over the hill
      id: 'wide: about seventy ships over the hill',
      a: W.one, b: W.yousee, look: GOLD, hand: 0.4,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.one, W.yousee));
        return { pos: V(-40, 24, 34).lerp(V(-30, 18, 22), k), tgt: V(0, 6, 15).lerp(V(0, 5, 12), k), fov: 50 };
      },
      act: (t) => {
        hideRoad();
        const L = w().roadLine;
        L.visible = true;
        // the line appears ship by ship on "one", "another", "seventy"
        L.children.forEach((s, i) => (s.visible = i === 0 || (i === 1 && t > W.another) || (i > 1 && t > W.seventy)));
        shipOnRoad(w().roadShips[1], lerp(26, 22, remap(t, W.one, W.yousee)));
      },
    },
    {
      // "grease kills the friction": low and close over the greased logs, the shine sliding as the camera pushes in
      id: 'you see: the greased logs',
      a: W.yousee, b: W.mech2, look: GOLD_CLOSE, aperture: 2.5, hand: 0.4,
      cam: (t) => ({ pos: move(t, W.yousee, W.mech2, road(15.6).add(V(1.0, 1.5, 0)), road(16.2).add(V(0.8, 1.25, 0)), easeInOutSine), tgt: road(18.6), fov: 46 }),
      act: () => {
        hideRoad();
        w().roadLine.visible = false;
      },
    },
    {
      // the mechanism: down at the logs, the hull gliding over the greased wood
      id: 'you see: the hull glides on grease',
      a: W.mech2, b: W.april, look: GOLD_CLOSE, aperture: 3, hand: 0.5,
      // a low side view that travels with the bow: the hull's belly riding on the greased logs
      cam: (t) => {
        const zs = lerp(24, 21.5, remap(t, W.mech2, W.april));
        return { pos: road(zs - 3).add(V(20, 2.0, 0)), tgt: road(zs - 3).add(V(0, 1.0, 0)), fov: 42 };
      },
      act: (t) => {
        hideRoad();
        w().roadLine.visible = false;
        shipOnRoad(w().roadShips[2], lerp(24, 21.5, remap(t, W.mech2, W.april)));
      },
    },
    {
      // the morning: behind the defenders on the wall, enemy galleys inside the harbour
      id: 'april 22: ships inside the harbour',
      a: W.april, b: W.nobody, look: MORNING, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.april, W.nobody, V(WALL_SPOT.x - 1.5, 12.4, -58.5), V(WALL_SPOT.x - 1.0, 12.0, -58.0)), tgt: V(WALL_SPOT.x + 4, 2, -25), fov: 50 }),
      act: (t, f) => {
        hideRoad();
        w().insideFleet.visible = true;
        f.put('def1', DEF1, { face: 'shock', arms: 'up', emanata: 1 });
        f.put('def2', DEF2, { face: 'worried', arms: 'grope' });
      },
    },
    {
      // nobody's laughing now: the defender's face
      id: "nobody's laughing now",
      a: W.nobody, b: W.weeks, look: MORNING, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.nobody, W.weeks, HEAD(DEF1).add(V(0.3, 0.05, 2.4)), HEAD(DEF1).add(V(0.2, 0.0, 1.9)), easeInOutSine), tgt: HEAD(DEF1).add(V(0, -0.1, 0)), fov: 40 }),
      act: (t, f) => {
        hideRoad();
        f.put('def1', DEF1, { face: 'shock', arms: 'down', shake: 1.5 });
      },
    },

    {
      id: 'five weeks later: the city falls',
      a: W.weeks, b: W.pieces, look: GOLD, hand: 0.4,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.weeks, W.pieces));
        return { pos: HEAD(SULTAN).add(V(-1.8, 0.4, 2.6)).lerp(HEAD(SULTAN).add(V(-2.6, 2.8, 5.0)), k), tgt: HEAD(SULTAN).lerp(V(0, 6, -55), k * 0.8), fov: 46 };
      },
      act: (t, f) => {
        hideRoad();
        w().insideFleet.visible = true;
        f.put('sultan', SULTAN, { face: 'smug', arms: 'hips', turn: -0.2 });
      },
    },
    {
      // the museum: the chain's links on a plinth today
      id: 'the chain in a museum today',
      a: W.pieces, b: W.harbor2, look: MUSE, aperture: 2, hand: 0.3,
      cam: (t) => ({ pos: move(t, W.pieces, W.harbor2, MUSEUM.clone().add(V(0.3, 1.6, 4.4)), MUSEUM.clone().add(V(0, 1.3, 3.0)), easeInOutSine), tgt: MUSEUM.clone().add(V(0, 0.75, -1.2)), fov: 44 }),
      act: () => hideRoad(),
    },
    {
      // "because he couldn't sail his warships into the harbor": the chain again, higher, the fleet stuck outside it
      id: 'the chain again: the fleet stuck outside',
      a: W.harbor2, b: W.loop, look: GOLD, hand: 0.5,
      cam: (t) => ({ pos: move(t, W.harbor2, W.loop, V(30, 6.5, -2), V(31.5, 5.8, -8)), tgt: V(40, 0.5, -24), fov: 48 }),
      act: () => hideRoad(),
    },
    {
      // the loop: back to the hook's frame, the bow climbing, so the end runs into the start
      id: 'loop: back to the climbing bow',
      a: W.loop, b: W.end, look: GOLD_CLOSE, hand: 0.6, aperture: 1.2,
      cam: (t) => {
        const zb = lerp(27, 25, remap(t, W.loop, W.end));
        return { pos: V(6.5, H(6.5, zb - 10) + 1.8, zb - 10), tgt: V(0, road(zb - 5).y + 1.5, zb - 5), fov: 52 };
      },
      act: (t, f) => {
        hideRoad();
        w().insideFleet.visible = false;
        const zb = lerp(27, 25, remap(t, W.loop, W.end));
        shipOnRoad(w().roadShips[0], zb);
        f.put('w1', onGround(1.6, zb - 11.5), { face: 'determined', arms: 'raise', lean: -0.25, walk: t * 1.2 });
        f.put('w2', onGround(-1.5, zb - 12.6), { face: 'angry', arms: 'raise', lean: -0.3, walk: t * 1.2 + 0.5 });
      },
    },
  ];
  // every shot resets what earlier shots switched on (shots are drawn out of order by the renderer's workers)
  for (const s of S) {
    const act = s.act;
    s.act = (t, f) => {
      const ww = f.world;
      ww.roadLine.visible = false;
      if (!s.id.startsWith('april') && !s.id.startsWith("nobody") && !s.id.startsWith('soldiers') && !s.id.startsWith('five')) ww.insideFleet.visible = false;
      act?.(t, f);
    };
  }
  // cut less than once a line: join pairs into camera moves (the reference cuts 5.5 to 15.7 times a minute)
  joinAt(S, 'the sultan points', W.ships, 1.0);
  joinAt(S, 'the pulling starts', W.one, 1.2, 4);
  joinAt(S, 'april 22', W.nobody, 0.9, 2.5); // round 1: the move crossed the wall top: crane over it
  return S;
}
let FILM: Film | null = null;

/** Blend two looks (or grades) k of the way from a to b: numbers, number arrays, '#rrggbb' colours and Vector3s blend,
 *  plain objects (the sky) blend field by field, everything else (envKind, the shadow box) switches at halfway. */
function blendObj(a: object, b: object, k: number): object {
  const A = a as Record<string, unknown>;
  const B = b as Record<string, unknown>;
  const o: Record<string, unknown> = { ...(k < 0.5 ? A : B) };
  for (const key of Object.keys(B)) {
    const x = A[key];
    const y = B[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (Array.isArray(x) && Array.isArray(y) && key !== 'shadow') o[key] = y.map((v: number, i: number) => lerp(x[i] as number, v, k));
    else if (typeof x === 'string' && typeof y === 'string' && /^#[0-9a-f]{6}$/i.test(x) && /^#[0-9a-f]{6}$/i.test(y)) o[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3) o[key] = x.clone().lerp(y, k).normalize();
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !(x instanceof THREE.Vector3)) o[key] = blendObj(x, y, k);
  }
  return o;
}

// ---------------------------------------------------------------- the film
type Who = 'sultan' | 'off1' | 'off2' | 'def1' | 'def2' | 'def3' | 'w1' | 'w2' | 'w3';

export class Film {
  core: Core;
  scene = new THREE.Scene();
  world: World;
  sky = new Sky();
  cast: Record<Who, Actor>;
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  fog = new THREE.FogExp2('#000000', 0.01);
  env: Record<EnvKind, THREE.Texture>;
  readonly shots: Shot[];
  private trim: Partial<Grade>;
  private placed = new Set<Who>();
  private redraw = true;
  private curT = 0;
  private probeCams = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()];

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    return new Film(canvas, o, mode);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    this.core = new Core(canvas, o);
    FILM = this;
    this.shots = shots();
    this.trim = TRIM[mode];
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(4096, 4096);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.sky.mat.uniforms.uMoonDir.value.copy(MOON_SKY);
    // round 4: every camera's path, so the set dressing never grows in front of a lens
    const camPts: THREE.Vector3[] = [];
    for (const sh of this.shots)
      for (let t = sh.a; t <= sh.b; t += 0.08) {
        try {
          camPts.push(sh.cam(t).pos.clone());
        } catch {
          /* a camera that reads the world before it exists */
        }
      }
    this.world = buildWorld(s, camPts);
    // YOURS: the cast. Design your own (engine.md, "The cast"): colours, hat, hair, height, extras and a seed
    this.cast = {
      // Doc Zap's own cast for this story (not the reference's): a young sultan in a green kaftan and a cream wrap,
      // two officers in red, three defenders in steel blue, three workers in earth tones
      sultan: new Actor({ body: '#2e6b4f', shirt: '#f2e6c8', hat: 'turban', hatColor: '#f6eedc', hair: '#2a1a12', mustache: true, waistcoat: true, height: 1.55, seed: 3 }),
      off1: new Actor({ body: '#a8322c', shirt: '#f2e6c8', hat: 'turban', hatColor: '#efe4cc', hair: '#3a2416', mustache: true, height: 1.5, seed: 11 }),
      off2: new Actor({ body: '#8e2a26', shirt: '#e8d8b4', hat: 'turban', hatColor: '#e8dcc4', hair: '#1e1410', height: 1.45, belly: 0.4, seed: 12 }),
      def1: new Actor({ body: '#4a6a8e', shirt: '#d8d4cc', hat: 'cap', hatColor: '#8e9aa6', hair: '#6a4a30', height: 1.5, blush: true, seed: 21 }),
      def2: new Actor({ body: '#3e5a7a', shirt: '#d8d4cc', hat: 'cap', hatColor: '#9aa4ae', hair: '#c9844a', mustache: true, height: 1.55, seed: 22 }),
      def3: new Actor({ body: '#56708a', shirt: '#d8d4cc', hat: 'cap', hatColor: '#8e9aa6', hair: '#2a1a12', height: 1.45, seed: 23 }),
      w1: new Actor({ body: '#8a6a44', shirt: '#e8dcc0', hat: 'beanie', hatColor: '#c8a878', hair: '#2a1a12', height: 1.5, seed: 31 }),
      w2: new Actor({ body: '#6e5236', shirt: '#e8dcc0', hat: 'none', hatColor: '#000000', hair: '#3a2416', mustache: true, height: 1.55, seed: 32 }),
      w3: new Actor({ body: '#9a7a4e', shirt: '#e8dcc0', hat: 'beanie', hatColor: '#a8584a', hair: '#1e1410', height: 1.45, apron: '#d8c8a8', seed: 33 }),
    };

    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s); // last: every mesh built so far gets its normal material for the ink pass
  }

  /** Place a character with its feet at p, facing the camera, in a Pose (engine/cast.ts: face, arms, turn, walk, talk). */
  put(who: Who, p: THREE.Vector3, pose: Pose, flip = false) {
    const a = this.cast[who];
    a.place(p.x, p.y, p.z, this.core.camera, flip);
    if (this.redraw) a.draw(this.alive(who, pose)); // drawn once a frame, not per motion-blur subframe
    this.placed.add(who);
  }

  /** Nobody is ever still: a slow sway, breathing and a blink every 3.2 s, each actor on his own phase. */
  private alive(who: Who, pose: Pose): Pose {
    const T = this.curT;
    const ph = 1.7 * (Object.keys(this.cast).indexOf(who) + 1);
    const closed = pose.face === 'laugh' || pose.face === 'sleepy' || pose.face === 'blow';
    return {
      ...pose,
      tilt: (pose.tilt ?? 0) + 0.05 * Math.sin(T * 1.6 + ph) + 0.02 * Math.sin(T * 3.3 + 2 * ph),
      lean: (pose.lean ?? 0) + 0.02 * Math.sin(T * 1.05 + 3 * ph),
      bob: (pose.bob ?? 0) + 2.5 * Math.sin(T * 2.3 + ph),
      blink: pose.blink || (!closed && (T + ph * 0.61) % 3.2 < 0.09),
    };
  }

  /** The shots on screen at t and their weights (two during a dissolve). */
  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const S = this.shots;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const inD = s.dissolve ? D / 2 : 0;
      const outD = S[i + 1]?.dissolve ? D / 2 : 0;
      if (t < s.a - inD || t >= s.b + outD) continue;
      let w = 1;
      if (inD > 0 && t < s.a + inD) w = remap(t, s.a - inD, s.a + inD);
      if (outD > 0 && t > s.b - outD) w = Math.min(w, 1 - remap(t, s.b - outD, s.b + outD));
      if (w > 0.001) out.push([s, w]);
    }
    if (!out.length) out.push([S[S.length - 1], 1]);
    return out;
  }

  private setLook(look: Look, cam: Cam) {
    const s = this.scene;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    s.environment = this.env[look.envKind];
    s.environmentIntensity = look.env;
    this.key.color.set(look.keyColor);
    this.key.intensity = look.key;
    const [cx, cz, half] = look.shadow;
    this.key.target.position.set(cx, 0, cz);
    this.key.position.set(cx, 0, cz).addScaledVector(look.keyDir, 60);
    const sc = this.key.shadow.camera;
    if (sc.right !== half) {
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.updateProjectionMatrix();
    }
    this.fog.color.set(look.fog);
    this.fog.density = look.fogDensity;
    const u = this.sky.mat.uniforms;
    const k = look.sky;
    u.uTop.value.set(k.top);
    u.uHorizon.value.set(k.horizon);
    u.uBottom.value.set(k.bottom);
    u.uCloudCol.value.set(k.cloudCol);
    [u.uClouds.value, u.uStars.value, u.uMoon.value, u.uBands.value, u.uRanges.value] = [k.clouds, k.stars, k.moon, k.bands, 0];
    this.sky.mesh.position.copy(cam.pos); // the dome follows the camera: it's at infinity
    // the set's practicals (YOURS: whatever your set lights up)
    const w = this.world;
    w.lampLight.intensity = 10 * look.lamp; // decay 2 (world.ts): it pools on the wall and the cobbles, the rest stays blue
    w.lampGlass.emissiveIntensity = 3.2 * look.lamp;
    w.windowGlass.emissiveIntensity = 1.3 * look.lamp;
    w.windowGlass.color.set(look.lamp > 0 ? '#2a2420' : '#6a7480'); // at night the room glows; by day it's dim glass
    for (const a of Object.values(this.cast)) {
      (a.colorMat.uniforms.uTint.value as THREE.Color).setRGB(...look.tint);
      (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0); // a warm rim from a fire (mill's blast): off
    }
  }

  /** Point a camera along a Cam (the film's camera, or a probe for the shutter). */
  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    if (c.roll) q.rotateZ(c.roll);
    q.updateMatrixWorld();
  }

  /** How far the picture moves over the shutter, in output pixels: the most-moving of 27 probe points 2.5, 5 and 15 m
   *  out along the frame's rays (mill round 64). Drives the adaptive shutter and the number of subframes. */
  private shutterPx(shot: Shot, t0: number, t1: number) {
    const { W: w, H } = this.core;
    const [a, b] = this.probeCams;
    for (const [q, tt] of [[a, t0], [b, t1]] as [THREE.PerspectiveCamera, number][]) {
      q.aspect = w / H;
      this.aim(q, handheld(shot.cam(tt), tt, shot.hand ?? 1));
    }
    let px = 0;
    for (const nx of [-0.8, 0, 0.8])
      for (const ny of [-0.8, 0, 0.8])
        for (const d of [2.5, 5, 15]) {
          const v = V(nx, ny, 0.5).unproject(a).sub(a.position).normalize().multiplyScalar(d).add(a.position);
          const p0 = v.clone().project(a);
          const p1 = v.clone().project(b);
          if (Math.abs(p1.z) <= 1) px = Math.max(px, Math.hypot(((p1.x - p0.x) * w) / 2, ((p1.y - p0.y) * H) / 2));
        }
    return px;
  }

  private renderShot(shot: Shot, t: number, weight: number) {
    // a thumbnail can set its own fixed camera (Film.tsx's `thumbCam` prop); unset for the film
    const tc = (globalThis as { __thumbCam?: { pos: number[]; tgt: number[]; fov: number } | null }).__thumbCam;
    // a joined shot: the part on screen for the action, lens and handheld; inside the move, the two looks blended
    const bl = this.blendAt(shot, t);
    const p: Shot = { ...(shot.part ? shot.part(t) : shot), look: bl.look, aperture: bl.aperture };
    const cam = tc ? { pos: V(tc.pos[0], tc.pos[1], tc.pos[2]), tgt: V(tc.tgt[0], tc.tgt[1], tc.tgt[2]), fov: tc.fov } : handheld(shot.cam(t), t, p.hand ?? 1);
    this.aim(this.core.camera, cam); // before act: put() turns the cast to face this camera
    this.placed.clear();
    this.curT = t;
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t; // the clouds drift
    this.setLook(p.look, cam);
    this.scene.updateMatrixWorld();
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(p.look.clear),
      ink: p.look.ink,
      inkFar: 60,
      bloom: p.look.bloom,
      bloomThreshold: p.look.bloomThreshold,
      focus: p.focus ? p.focus(t) : cam.pos.distanceTo(cam.tgt),
      aperture: p.aperture ?? 0,
      ao: p.look.ao ?? 0,
      aoRadius: p.look.aoRadius,
    });
  }

  /** The look at t: a plain shot's own; inside a join's move, the two parts' looks blended (numbers, colours,
   *  directions and the sky), so the light never switches in one frame (the detector counts that as a cut). */
  private blendAt(s0: Shot, t: number): { look: Look; aperture: number } {
    const m = s0.mix ? s0.mix(t) : null;
    if (!m) {
      const x = s0.part ? s0.part(t) : s0;
      return { look: x.look, aperture: x.aperture ?? 0 };
    }
    const a = this.blendAt(m.A, t);
    const b = this.blendAt(m.B, t);
    return { look: blendObj(a.look, b.look, m.k) as Look, aperture: lerp(a.aperture, b.aperture, m.k) };
  }

  /** Draw the frame at t seconds. quality 0: one subframe (stills, previews); 1: each shot's motion blur. */
  frame(t: number, fps: number, quality: number) {
    const shots = this.shotsAt(t);
    // a dissolve's two shots go into two accumulators, are graded on their own and mixed on screen (mill round 79)
    const two = shots.length === 2;
    this.core.begin();
    shots.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      let n = quality > 0 ? shot.blur ?? 2 : 1;
      // the adaptive shutter (mill rounds 91 and 109): 0.15 of a frame on slow moves rising to 0.3 on fast ones (25 to
      // 70 px a frame), so drifts stay crisp and whips streak; enough subframes to sit at most 5 px apart (up to 24)
      const fast = shot.shutter === undefined && quality > 0 ? smoothstep(25, 70, this.shutterPx(shot, t - 0.5 / fps, t + 0.5 / fps)) : 0;
      const shutter = Math.min(shot.shutterMax ?? 1, shot.shutter ?? lerp(0.15, 0.3, fast)) / fps;
      if (n > 1) n = Math.max(n, Math.min(24, Math.ceil(this.shutterPx(shot, t - shutter / 2, t + shutter / 2) / 5)));
      for (let s = 0; s < n; s++) {
        this.redraw = s === 0;
        this.renderShot(shot, n > 1 ? t + ((s + 0.5) / n - 0.5) * shutter : t, (two ? 1 : w) / n);
      }
    });
    this.core.setLayer(0);
    const gradeOf = (s0: Shot): Grade => {
      const m = s0.mix ? s0.mix(t) : null;
      if (m) return blendObj(gradeOf(m.A), gradeOf(m.B), m.k) as Grade; // inside a join's move the grade travels too
      const s = s0.part ? s0.part(t) : s0;
      const g: Grade = { ...DEFAULT_GRADE, ...s.look.grade, ...(s.grade ? s.grade(t) : {}) };
      for (const k of ['exposure', 'gamma', 'lift', 'contrast', 'sat'] as const) g[k] = (g[k] ?? 1) * (this.trim[k] ?? 1);
      return g;
    };
    if (two) {
      const [[s0, w0], [s1, w1]] = shots;
      this.core.finish(gradeOf(s0), gradeOf(s1), w1 / Math.max(1e-6, w0 + w1));
    } else this.core.finish(gradeOf(shots[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
