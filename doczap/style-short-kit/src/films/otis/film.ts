// Doc Zap: the elevator film (Dec 2026), built on the style-short kit's starter. The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
// look and a night look (StarterDay and StarterNight run this same file). A TEMPLATE to start a new film from: the machinery is the worked example's
// (films/mill/film.ts) cut to the minimum; the place, the actor and the shots are placeholders.
// Change for your story (marked YOURS): W (your words), the cast in the constructor, the shot list, and the light
// in looks.ts and the sets in world.ts.
// Keep: the Shot fields, the camera helpers, join(), frame()'s motion blur and dissolves, the ink pass and the grade.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, DROP, LIFT, MOON_SKY, OLD_HOIST, PAWL_DY, setLift, PLAT_HIGH, RAIL_TOP, RAIL_X, setHoist, setRope, SHAFT, SPRING_UP, WINCH, World } from './world';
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
  if (!hit) throw new Error(`otis: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
export const W = {
  // take 3 of the 121-word script (Dec 2 2026), long pauses trimmed: 45.2 s, 161 wpm
  open: 0,
  order1: at('ordered', 0),
  year: at("It's"),
  snaps: at('If'),
  snapWord: at('snaps'),
  nobody: at('So'),
  inventor: at('But'),
  crazy: at("He's"),
  woman: at("Don't"),
  order: at('He', 1),
  cut: at('The', 0),
  cutWord: at('cut', 1),
  drops: at('The', 1),
  dropWord: at('drops'),
  stops: at('And'),
  few: at('just'),
  yousee: at('You'),
  pull: at('The', 2),
  cutR: at('Cut'),
  ropeR: at('rope', 3),
  openWord: at('open'),
  jam: at('jamming'),
  teeth: at('teeth'),
  notched: at('notched'),
  modern: at('Almost'),
  brakes: at('brakes'),
  grab: at('grab'),
  loop: at('because'),
  end: WORDS[WORDS.length - 1].e + 0.45,
};
export const DURATION = W.end;

/** Lip sync on the words, for a character who speaks a line: a new mouth shape every 2 frames. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

// ---------------------------------------------------------------- looks (Rick's study round 2: warm pools in a bright
// hall, a light change at the twist, saturation 0.50-0.60)
const HALL: Look = {
  ...DAY,
  hemiSky: '#ffe6c4', hemiGround: '#7a4a2a', hemi: 0.75, envKind: 'warm', env: 0.55,
  key: 3.2, keyColor: '#fff0d4',
  fog: '#e8c8a0', fogDensity: 0.012, clear: '#f0dcc0', tint: [1.04, 0.99, 0.93],
  ink: 0.55, bloom: 0.35, bloomThreshold: 1.0,
  grade: { exposure: 1.08, lift: 0.04, gain: 1.0, sat: 1.34, contrast: 1.06, gamma: 0.92, warm: 0.03, liftTint: [0.95, 0.86, 1.08] },
  shadow: [0, 0, 22],
  sky: { top: '#2a78d0', horizon: '#b0dcf4', bottom: '#e8c8a0', clouds: 0.5, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 1,
  ao: 0.85, aoRadius: 0.7,
};
const HALL_CLOSE: Look = { ...HALL, shadow: [0, 0, 8] };
/** the twist: the hall drops into shadow, the gas lamps carry it, cooler and harder (Storm Oil's light flip) */
const DRAMA: Look = {
  ...HALL,
  hemiSky: '#6a5a8a', hemiGround: '#2a1a24', hemi: 0.35, env: 0.3,
  key: 1.4, keyColor: '#c8d4ff',
  fog: '#3a2a3a', fogDensity: 0.02, clear: '#2a2030', tint: [0.92, 0.9, 1.0],
  grade: { exposure: 0.98, lift: 0.06, gain: 1.0, sat: 1.3, contrast: 1.16, warm: -0.01, liftTint: [0.9, 0.82, 1.15] },
  shadow: [0, 0, 8],
  lamp: 1.6,
};
/** the payoff: brighter and warmer than before */
const CHEER: Look = { ...HALL, key: 3.8, hemi: 0.9, grade: { ...HALL.grade, exposure: 1.14, sat: 1.4, warm: 0.045 } };
const MECH: Look = { ...HALL_CLOSE, fog: '#7a5a40', fogDensity: 0.035, clear: '#5a4030', hemi: 0.8, grade: { ...HALL.grade, contrast: 1.1 } };
const SHAFT_LOOK: Look = {
  ...ROOM,
  hemiSky: '#c8d8ff', hemiGround: '#2a2a3a', hemi: 0.7, envKind: 'day', env: 0.5,
  key: 1.2, keyColor: '#e8f0ff', keyDir: V(0.2, 0.9, 0.4).normalize(),
  fog: '#1e2433', fogDensity: 0.03, clear: '#151a26', tint: [0.94, 0.98, 1.06],
  grade: { exposure: 1.05, lift: 0.06, gain: 1.0, sat: 1.25, contrast: 1.1, warm: -0.02, liftTint: [0.86, 0.9, 1.12] },
  shadow: [400, 0, 8],
  lamp: 0,
  ao: 0.8, aoRadius: 0.5,
};

const LIFT_LOOK: Look = {
  ...SHAFT_LOOK,
  hemiSky: '#fff0dc', hemiGround: '#3a3632', hemi: 0.7, envKind: 'warm', env: 0.6,
  fog: '#d8c8b0', fogDensity: 0.004, clear: '#d8c8b0', tint: [1.03, 1.0, 0.95],
  grade: { exposure: 1.02, lift: 0.04, gain: 1.0, sat: 1.25, contrast: 1.08, warm: 0.02, liftTint: [0.95, 0.88, 1.06] },
  shadow: [400, 60, 6],
  ao: 0.85, aoRadius: 0.5,
};

// ---------------------------------------------------------------- spots
const HEAD = (p: THREE.Vector3, h = 1.5) => p.clone().add(V(0, 0.82 * h, 0));
const OTIS_ON = (y: number) => V(0.25, y, 0.35); // standing on the platform, in front of the crates
const CUTTER = V(WINCH.x + 0.25, 0, WINCH.z + 0.9);
const CUTTER_ROPE = V(WINCH.x - 0.58, 0, WINCH.z + 0.75); // beside the rope, the axe hand towards it
const WOMAN = V(1.6, 0, 6.6);
const WHISPER = V(-1.1, 0, 7.0);
const FRIEND = V(-0.15, 0, 6.4);
const C1 = V(2.6, 0, 5.4);
const C2 = V(-2.4, 0, 5.2);
const C3 = V(0.6, 0, 8.2);
const OLD_WORKER = OLD_HOIST.clone().add(V(-1.9, 0, 1.6));

/** The platform's height over the film: high in the hook, at the floor in the flashback, riding up, the few-inch drop. */
function platY(t: number) {
  if (t < W.year) return PLAT_HIGH;
  if (t < W.inventor) return 0.25;
  if (t < W.crazy) return lerp(0.25, PLAT_HIGH, easeInOutSine(remap(t, W.inventor, W.crazy - 0.2)));
  if (t < W.dropWord) return PLAT_HIGH;
  if (t < W.yousee) return PLAT_HIGH - DROP * easeInCubic(remap(t, W.dropWord, W.dropWord + 0.12)); // one tooth (a few inches), then caught
  if (t >= W.jam && t < W.modern) return PLAT_HIGH - DROP * easeInCubic(remap(t, W.teeth - 0.06, W.teeth + 0.06)); // the replay's drop, on "teeth"
  return PLAT_HIGH; // the mechanism shots and the loop
}
/** the hoist's state over the film: [rope cut 0..1, spring open 0..1, pawls out 0..1] */
function hoistState(t: number): [number, number, number] {
  if (t >= W.cutWord && t < W.yousee) {
    const k = smoothstep(W.dropWord, W.dropWord + 0.12, t); // the pawls go out as it falls, landing on a tooth's top
    return [smoothstep(W.cutWord - 0.05, W.cutWord + 0.35, t), k, k];
  }
  if (t >= W.yousee && t < W.cutR) return [0, 0, 0];
  // the mechanism, front on: the rope is cut, the spring snaps open; the pawls go out in the close-up that follows
  if (t >= W.cutR && t < W.jam) return [smoothstep(W.ropeR, W.ropeR + 0.35, t), smoothstep(W.openWord - 0.3, W.openWord + 0.05, t), 0];
  // the close-up: the pawl slides out over the teeth on "jamming", the platform drops one tooth on "teeth" and it lands
  if (t >= W.jam && t < W.modern) return [1, 1, Math.min(smoothstep(W.jam, W.jam + 0.5, t), 0.35 + 0.65 * smoothstep(W.teeth - 0.06, W.teeth + 0.06, t))];
  return [0, 0, 0];
}

function shots(): Shot[] {
  const w = () => FILM!.world;
  const otisPose = (t: number, extra: Partial<Pose> = {}): Pose => ({ face: 'smug', arms: 'hips', ...extra });
  const crowd = (f: Film, t: number, face: Pose['face'] = 'worried', arms: Pose['arms'] = 'down') => {
    f.put('c1', C1, { face, arms, look: -0.3 });
    f.put('c2', C2, { face, arms: arms === 'down' ? 'cross' : arms, look: 0.3 });
    f.put('c3', C3, { face, arms, look: 0 });
  };
  const S: Shot[] = [
    {
      // frame 1: he is already up there, calm, hands on hips; a low push up the rails from the crowd
      id: 'hook: the man on the platform',
      a: W.open, b: W.order1, look: HALL, aperture: 1.6, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.open, W.order1 + 0.6, V(1.6, PLAT_HIGH - 0.4, 5.6), V(1.0, PLAT_HIGH + 0.3, 3.6), easeInOutSine), tgt: HEAD(OTIS_ON(PLAT_HIGH)).add(V(0, 0.2, 0)), fov: 40 }),
      act: (t, f) => {
        f.put('otis', OTIS_ON(platY(t)), otisPose(t));
        crowd(f, t, 'worried');
      },
    },
    {
      // "ordered them to cut the rope holding him up": the man at the winch beside the taut rope. He winds the axe up,
      // lays the blade on the rope on "rope", and holds it high on "up", trembling: the cut we are waiting for
      id: 'the axe at the rope',
      a: W.order1, b: W.year, look: { ...HALL_CLOSE, lamp: 1.4 }, aperture: 1.2,
      cam: (t) => ({ pos: move(t, W.order1, W.year, WINCH.clone().add(V(-0.75, 1.6, 3.5)), WINCH.clone().add(V(-0.7, 1.58, 3.0))), tgt: WINCH.clone().add(V(-0.6, 1.55, 0.75)), fov: 46 }),
      act: (t, f) => {
        w().lampLight.position.copy(WINCH).add(V(-1.2, 2.6, 2.2));
        const rope = at('rope', 0);
        let ph = lerp(0.75, 0.25, easeInOutSine(remap(t, W.order1, W.order1 + 0.6))); // the wind-up
        ph = lerp(ph, 0.62, smoothstep(rope - 0.2, rope, t) * (1 - smoothstep(rope + 0.15, rope + 0.45, t))); // the blade laid on the rope
        const held = t > rope + 0.45;
        f.put('cutter', CUTTER_ROPE, { face: held ? 'worried' : 'determined', arms: 'hammer', phase: ph + (held ? 0.015 * Math.sin(t * 40) : 0), look: 0.5, turn: 0.35, tilt: held ? -0.08 : 0 });
        f.put('otis', V(2.0, 0, 1.4), { face: 'smug', arms: 'hips' }); // where the wide finds him: no one pops in during the crane
      },
    },
    {
      // "It's 1854": the hall from under the dome, the hoist small in the middle, a crowd around it
      id: 'the hall in 1854',
      a: W.year, b: W.snaps, look: HALL, hand: 0.4,
      cam: (t) => ({ pos: move(t, W.year, W.snaps, V(6.5, 6.5, 11.5), V(5.2, 5.0, 9.6), easeOutCubic), tgt: V(0, 3.0, 0), fov: 54 }),
      act: (t, f) => {
        f.put('otis', V(2.0, 0, 1.4), { face: 'smug', arms: 'hips' });
        f.put('cutter', CUTTER_ROPE, { face: 'worried', arms: 'hammer', phase: 0.22, look: 0.5, turn: 0.35 }); // still at the rope as the camera cranes away
        crowd(f, t, 'neutral');
        f.put('woman', WOMAN, { face: 'neutral', arms: 'down' });
        f.put('whisper', WHISPER, { face: 'neutral', arms: 'down' });
        f.put('friend', FRIEND, { face: 'neutral', arms: 'cross' });
      },
    },
    {
      // "if an elevator's rope snaps, the platform can fall": the old freight hoist in the corner
      id: 'the old hoist falls',
      a: W.snaps, b: W.nobody, look: { ...HALL, key: 2.4, grade: { ...HALL.grade, sat: 1.2 } }, aperture: 1.2,
      cam: (t) => {
        const fall = smoothstep(W.snapWord + 0.05, W.snapWord + 0.55, t);
        return { pos: OLD_HOIST.clone().add(V(2.6, lerp(3.6, 2.0, fall), 5.2)), tgt: OLD_HOIST.clone().add(V(0, lerp(5.0, 0.9, fall), 0)), fov: 50 };
      },
      act: (t, f) => {
        const k = remap(t, W.snapWord + 0.05, W.snapWord + 0.55);
        const y = t < W.snapWord + 0.05 ? 5.5 : Math.max(0.07, 5.5 - 22 * k * k);
        w().oldPlat.position.y = y;
        const top = OLD_HOIST.clone().add(V(0, 9.0, 0));
        const end = t < W.snapWord ? OLD_HOIST.clone().add(V(0, y + 0.1, 0)) : top.clone().add(V(0.2, -1.6 * Math.min(1, (t - W.snapWord) * 3), 0));
        setRope(w().oldRope, top.sub(OLD_HOIST), end.sub(OLD_HOIST));
        const landed = t > W.snapWord + 0.55;
        f.put('worker', OLD_WORKER, { face: landed ? 'shock' : 'neutral', arms: landed ? 'up' : 'down', lean: landed ? 0.15 : 0, emanata: landed ? 1 : 0 });
      },
    },
    {
      // "so almost nobody trusts them": doubting faces, arms crossed, the hoist behind them
      id: 'nobody trusts them',
      a: W.nobody, b: W.inventor, look: HALL_CLOSE, aperture: 2.4,
      cam: (t) => ({ pos: move(t, W.nobody, W.inventor, V(-0.9, 1.75, 9.6), V(0.3, 1.7, 9.2)), tgt: V(-0.5, 1.6, 6.2), fov: 40 }),
      act: (t, f) => {
        f.put('whisper', WHISPER, { face: 'smirk', arms: 'cross', look: 0.3, emote: '?', emoteK: smoothstep(W.nobody + 0.3, W.nobody + 0.55, t) });
        f.put('friend', FRIEND, { face: 'worried', arms: 'shrug', look: -0.3, emote: '?', emoteK: smoothstep(W.nobody + 0.7, W.nobody + 0.95, t) });
        f.put('c2', C2, { face: 'smirk', arms: 'cross' });
        f.put('otis', OTIS_ON(platY(t)), otisPose(t));
      },
    },
    {
      // "but one inventor says he's fixed it": he rides the platform up; the camera rises with him
      id: 'he rides it up',
      a: W.inventor, b: W.crazy, look: HALL, aperture: 1.8, shutterMax: 0.25,
      cam: (t) => {
        const y = platY(t);
        return { pos: V(2.6, y + 1.5, 3.3), tgt: HEAD(OTIS_ON(y)).add(V(-0.2, 0, 0)), fov: 44 };
      },
      act: (t, f) => {
        f.put('otis', OTIS_ON(platY(t)), { face: 'determined', arms: t > W.inventor + 1.2 ? 'raise' : 'hips', turn: 0.2, emote: 'bulb', emoteK: smoothstep(W.inventor + 0.9, W.inventor + 1.15, t) });
      },
    },
    {
      // "he's crazy," someone whispers: two men close, looking up at him far overhead
      id: "he's crazy",
      a: W.crazy, b: W.woman, look: HALL_CLOSE, aperture: 2.0,
      cam: (t) => ({ pos: move(t, W.crazy, W.woman, V(-0.3, 1.2, 9.2), V(-0.5, 1.25, 8.8)), tgt: V(-0.5, 2.7, 5.5), fov: 60 }),
      act: (t, f) => {
        f.put('whisper', WHISPER, { face: 'worried', arms: 'down', look: 0.4, tilt: 0.12, talk: t < W.woman - 0.6 ? mouth(t) : 0 });
        f.put('friend', FRIEND, { face: 'shock', arms: 'down', look: -0.2, emote: '!', emoteK: smoothstep(W.crazy + 0.5, W.crazy + 0.75, t) });
        f.put('otis', OTIS_ON(platY(t)), otisPose(t));
      },
    },
    {
      // "Don't do it!" a woman shouts
      id: 'the woman shouts',
      a: W.woman, b: W.order, look: HALL_CLOSE, aperture: 2.4,
      cam: (t) => ({ pos: move(t, W.woman, W.order, HEAD(WOMAN).add(V(0.5, 0.05, 2.0)), HEAD(WOMAN).add(V(0.35, 0.0, 1.55))), tgt: HEAD(WOMAN).add(V(0, -0.15, 0)), fov: 42 }),
      act: (t, f) => {
        f.put('woman', WOMAN, { face: 'shock', arms: 'up', emanata: 1, shake: t < W.woman + 0.8 ? 4 * Math.sin(t * 70) : 0 });
        f.put('c1', C1, { face: 'worried', arms: 'down' });
      },
    },
    {
      // "he gives the order": low, from the platform's edge, he points down at the winch
      id: 'he gives the order',
      a: W.order, b: W.cut, look: HALL_CLOSE, aperture: 1.6,
      cam: (t) => ({ pos: move(t, W.order, W.cut, V(1.4, PLAT_HIGH + 0.5, 2.5), V(1.1, PLAT_HIGH + 0.45, 2.1)), tgt: HEAD(OTIS_ON(PLAT_HIGH)).add(V(0, -0.1, 0)), fov: 40 }),
      act: (t, f) => {
        f.put('otis', OTIS_ON(platY(t)), { face: 'determined', arms: 'point', turn: 0.35 });
      },
    },
    {
      // "the rope is cut": the light flips; the axe comes down through the rope at the winch
      id: 'the rope is cut',
      a: W.cut, b: W.drops, look: DRAMA, aperture: 1.8, shutter: 0.35,
      cam: (t) => ({ pos: move(t, W.cut, W.drops, CUTTER.clone().add(V(0.9, 1.25, 2.6)), CUTTER.clone().add(V(0.7, 1.2, 2.15))), tgt: CUTTER.clone().add(V(-0.25, 1.35, -0.4)), fov: 46 }),
      act: (t, f) => {
        w().lampLight.position.copy(CUTTER).add(V(0.6, 2.4, 1.6));
        // the swing: raised (phase 0.25) until just before the word, the blow (0.75) on "cut"
        const k = smoothstep(W.cutWord - 0.3, W.cutWord + 0.02, t);
        f.put('cutter', CUTTER, { face: k > 0.5 ? 'angry' : 'determined', arms: 'hammer', phase: 0.25 + 0.5 * k, lean: 0.12 * k, look: -0.5 });
      },
    },
    {
      // "the platform drops": with him, a hard jolt; he grabs his hat
      id: 'the platform drops',
      a: W.drops, b: W.stops, look: DRAMA, aperture: 1.4, shutter: 0.4, hand: 2.2,
      cam: (t) => {
        const y = platY(t);
        const jolt = t > W.dropWord ? Math.exp(-(t - W.dropWord) * 7) * Math.sin((t - W.dropWord) * 60) * 0.08 : 0;
        return { pos: V(1.5, y + 1.55 + jolt, 2.4), tgt: HEAD(OTIS_ON(y)).add(V(0, jolt * 0.5, 0)), fov: 42 };
      },
      act: (t, f) => {
        const hit = t > W.dropWord;
        f.put('otis', OTIS_ON(platY(t)), { face: hit ? 'shock' : 'determined', arms: hit ? 'up' : 'hips', emanata: hit ? 1 : 0, squash: hit ? 1 - 0.06 * Math.exp(-(t - W.dropWord) * 10) : 1 });
      },
    },
    {
      // "and stops": the iron tooth bites into the notched rail, a puff of dust
      id: 'and stops: the tooth bites',
      a: W.stops, b: W.few, look: DRAMA, aperture: 2.0,
      cam: (t) => {
        const y = platY(t) + SPRING_UP;
        return { pos: move(t, W.stops, W.few, V(0.35, y + 0.25, 2.9), V(0.45, y + 0.2, 2.5)), tgt: V(RAIL_X - 0.25, y - 0.05, 0), fov: 34 };
      },
      act: () => w().lampLight.position.set(RAIL_X - 0.5, PLAT_HIGH + SPRING_UP + 0.6, 1.4),
    },
    {
      // "just a few inches down": the crowd erupts, he lifts his hat; the light comes back brighter
      id: 'the crowd goes wild',
      a: W.few, b: W.yousee, look: CHEER, aperture: 1.2, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.few, W.yousee, V(2.4, 2.4, 11.8), V(2.0, 2.6, 11.0), easeOutCubic), tgt: V(0, 3.4, 3), fov: 62 }),
      act: (t, f) => {
        f.put('otis', OTIS_ON(platY(t)), { face: 'laugh', arms: 'raise' });
        const ph = t * 2;
        f.put('c1', C1, { face: 'laugh', arms: 'up', bob: 10 * Math.abs(Math.sin(ph * 3)) });
        f.put('c2', C2, { face: 'laugh', arms: 'flail', phase: ph });
        f.put('c3', C3, { face: 'laugh', arms: 'up', bob: 10 * Math.abs(Math.sin(ph * 3 + 1)) });
        f.put('woman', WOMAN, { face: 'laugh', arms: 'up' });
        f.put('whisper', WHISPER, { face: 'shock', arms: 'up', emanata: 1, emote: '!', emoteK: smoothstep(W.few, W.few + 0.25, t) });
        f.put('friend', FRIEND, { face: 'laugh', arms: 'flail', phase: ph + 0.3 });
      },
    },
    {
      // "you see, a steel spring sits above him": up from his face to the spring
      id: 'you see: the spring above him',
      a: W.yousee, b: W.pull, look: HALL_CLOSE, aperture: 1.6,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.yousee, W.pull + 0.3));
        return { pos: V(lerp(1.5, 0.6, k), PLAT_HIGH + lerp(1.6, SPRING_UP + 0.2, k), lerp(2.6, 2.4, k)), tgt: V(0, PLAT_HIGH + lerp(1.3, SPRING_UP, k), lerp(0.35, 0, k)), fov: 42 };
      },
      act: (t, f) => f.put('otis', OTIS_ON(PLAT_HIGH), { face: 'smug', arms: 'hips', look: 0.2 }),
    },
    {
      // the mechanism, front on: the rope pulls the spring flat; cut it and the spring bows, the teeth go out
      id: 'mechanism: flat, cut, open',
      a: W.pull, b: W.jam, look: { ...MECH, lamp: 1.4 }, aperture: 0,
      act: () => w().lampLight.position.set(0.8, PLAT_HIGH + SPRING_UP + 0.8, 1.8),
      cam: (t) => ({ pos: move(t, W.pull, W.jam, V(0.85, PLAT_HIGH + SPRING_UP + 0.1, 3.8), V(0.85, PLAT_HIGH + SPRING_UP + 0.05, 3.4)), tgt: V(0.85, PLAT_HIGH + SPRING_UP, 0), fov: 40 }),
    },
    {
      // "jamming iron teeth into notched rails": macro on the right tooth in the teeth
      id: 'mechanism: teeth in the rail',
      a: W.jam, b: W.modern, look: { ...HALL_CLOSE, lamp: 1.4, fogDensity: 0.004, bloom: 0.08, grade: { ...HALL_CLOSE.grade, exposure: 0.96 } }, aperture: 0.6, shutterMax: 0.6,
      cam: (t) => {
        const y0 = PLAT_HIGH + SPRING_UP + PAWL_DY - 0.1; // the pawl's bottom before the drop
        const jolt = t > W.teeth + 0.06 ? Math.exp(-(t - W.teeth - 0.06) * 9) * Math.sin((t - W.teeth) * 70) * 0.012 : 0;
        const p = move(t, W.jam, W.modern - 0.3, V(RAIL_X - 0.13, y0 + 0.36, 1.05), V(RAIL_X - 0.12, y0 + 0.3, 0.92)).add(V(0, jolt, 0)); // front on and a little above: the dog's and the teeth's profiles, the floor behind
        const whip = 2.2 * easeInOutCubic(remap(t, W.modern - 0.3, W.modern)); // leaves on a whip to the right, into the lift
        return { pos: p, tgt: V(RAIL_X - 0.1 + whip, y0 - 0.06 + jolt, 0), fov: 32 };
      },
      act: () => w().lampLight.position.set(RAIL_X - 0.7, PLAT_HIGH + SPRING_UP + 0.5, 1.1),
    },
    {
      // "almost every elevator you ride": a whip from 1854 into a lift today. The display over the doors rolls the year
      // from 1854 to 2026 (the time jump in one image), the passenger presses a floor, the doors slide shut
      id: 'a modern elevator',
      a: W.modern, b: W.brakes, look: LIFT_LOOK, aperture: 0.9, shutterMax: 0.6,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.modern, W.brakes));
        const whip = 1 - easeOutCubic(remap(t, W.modern, W.modern + 0.35)); // arrives on a whip from the left
        return { pos: LIFT.clone().add(V(lerp(0.3, 0.2, k), lerp(1.5, 1.45, k), lerp(-1.98, -1.78, k))), tgt: LIFT.clone().add(V(0.15 - 2.4 * whip, 1.02, 1.2)), fov: 58 };
      },
      act: (t, f) => {
        const yr = Math.round(lerp(1854, 2026, easeInOutCubic(remap(t, W.modern + 0.15, W.modern + 1.1))));
        const press = t > W.modern + 0.55;
        setLift(f.world, 1 - easeInOutSine(remap(t, W.modern + 0.8, W.modern + 2.0)), String(yr), press);
        const pointing = t > W.modern + 0.25 && t < W.modern + 1.05;
        f.put('rider', LIFT.clone().add(V(0.42, 0.06, 0.45)), { face: pointing ? 'neutral' : 'smug', arms: pointing ? 'point' : 'cross', turn: pointing ? 0.5 : 0.1, look: pointing ? 0.6 : 0, bob: 2 * Math.sin(t * 2.2) }, true); // mirrored: he points at the panel on screen left
      },
    },
    {
      // "still has brakes that grab its rails": the brake block grips the steel rail and glows
      id: 'the brakes grab',
      a: W.brakes, b: W.loop, look: SHAFT_LOOK, aperture: 1.6,
      cam: (t) => {
        const cy = lerp(2, 5, remap(t, W.modern, W.loop));
        return { pos: SHAFT.clone().add(V(0.9, cy - 0.15, 2.6)), tgt: SHAFT.clone().add(V(1.6, cy - 0.35, 0)), fov: 40 };
      },
      act: (t) => {
        w().car.position.y = lerp(2, 5, remap(t, W.modern, W.loop));
        w().brakeGlow.emissiveIntensity = 2.2 * smoothstep(W.grab - 0.1, W.grab + 0.15, t);
      },
    },
    {
      // the loop: back to him on the platform, the camera ending on frame 1's framing
      id: 'loop: the man on the platform',
      a: W.loop, b: W.end, look: HALL, aperture: 1.6, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.loop, W.end, V(0.6, PLAT_HIGH + 0.7, 3.0), V(1.6, PLAT_HIGH - 0.4, 5.6), easeInOutSine), tgt: HEAD(OTIS_ON(PLAT_HIGH)).add(V(0, 0.2, 0)), fov: 40 }),
      act: (t, f) => {
        f.put('otis', OTIS_ON(PLAT_HIGH), otisPose(t));
        crowd(f, t, 'worried');
      },
    },
  ];
  // every shot resets the moving parts, then sets the hoist to the story's state at t
  for (const s of S) {
    const act = s.act;
    s.act = (t, f) => {
      const ww = f.world;
      ww.axe.visible = false;
      ww.brakeGlow.emissiveIntensity = 0;
      ww.oldPlat.position.y = 5.5;
      setRope(ww.oldRope, V(0, 9.0, 0), V(0, 5.6, 0));
      const [cut, open, push] = hoistState(t);
      setHoist(ww, platY(t), open, cut, push);
      act?.(t, f);
    };
  }
  joinAt(S, 'hook', W.order1, 1.0);
  joinAt(S, 'hook', W.year, 1.3, 2.5); // (hook + axe, now one shot) into the hall: // Diyar's QC: no hard cut to the wide; a crane back and up into the hall
  // QC (Dec 2): the join from the winch up to the platform flew the camera through the rail beam: a hard cut on "The platform drops" instead
  joinAt(S, 'you see', W.pull, 1.0);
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
type Who = 'otis' | 'cutter' | 'woman' | 'whisper' | 'friend' | 'c1' | 'c2' | 'c3' | 'worker' | 'rider';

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
    this.key.shadow.camera.far = 140; // the sun comes in through the dome: the ribs cast stripes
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
      // Doc Zap's own cast for this story: the inventor in a black frock coat, top hat and a short brown beard; the
      // man at the winch with an axe; a woman in a blue dress and bonnet; the crowd in 1850s browns, greens and greys
      otis: new Actor({ body: '#26262e', shirt: '#f4efe4', hat: 'tophat', hatColor: '#1e1e24', hair: '#5a3a24', beard: '#6a4228', waistcoat: true, height: 1.55, seed: 4 }),
      cutter: new Actor({ body: '#7a5a3a', shirt: '#e8dcc0', hat: 'cap', hatColor: '#5a4a3a', hair: '#2a1a12', apron: '#d8c8a8', axe: true, mustache: true, height: 1.5, seed: 5 }),
      woman: new Actor({ body: '#2c5a8e', shirt: '#f4ecdc', hat: 'bonnet', hatColor: '#f2e6cc', hatStripes: '#c84a5a', hair: '#7a4a2a', dress: '#2c5a8e', blush: true, height: 1.42, seed: 6 }),
      whisper: new Actor({ body: '#6a4a2e', shirt: '#e8dcc0', hat: 'flatcap', hatColor: '#4a3a2a', hair: '#3a2416', height: 1.5, seed: 7 }),
      friend: new Actor({ body: '#3a5a3e', shirt: '#f0e8d8', hat: 'tophat', hatColor: '#5a5a62', hair: '#c9844a', mustache: true, height: 1.55, seed: 8 }),
      c1: new Actor({ body: '#8e2a26', shirt: '#f0e8d8', hat: 'flatcap', hatColor: '#3a3a42', hair: '#2a1a12', height: 1.48, belly: 0.3, seed: 9 }),
      c2: new Actor({ body: '#5a5a6a', shirt: '#f0e8d8', hat: 'tophat', hatColor: '#2a2a30', hair: '#6a4a30', beard: '#8a8a8a', height: 1.55, seed: 10 }),
      c3: new Actor({ body: '#8a6a2e', shirt: '#f4ecdc', hat: 'bonnet', hatColor: '#e8d8b8', hatStripes: '#3a6a4a', hair: '#2a1a12', dress: '#6a2a4a', blush: true, height: 1.4, seed: 13 }),
      rider: new Actor({ body: '#3a6a9a', shirt: '#f4f4f4', hat: 'none', hatColor: '#000000', hair: '#2a1a12', scarf: '#e8b830', height: 1.5, blush: true, seed: 15 }),
      worker: new Actor({ body: '#6e5236', shirt: '#e8dcc0', hat: 'beanie', hatColor: '#a8584a', hair: '#1e1410', apron: '#c8b898', height: 1.5, seed: 14 }),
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
    // the hall's practicals: the gas lamps (their globes and light); the windows always show the bright day outside
    const w = this.world;
    w.lampGlass.emissiveIntensity = 2.4 * look.lamp;
    for (const L of w.gasLights) L.intensity = 6 * look.lamp;
    w.lampLight.intensity = look.lamp > 1.2 ? 9 : 0; // a hand-placed light for the dark close-ups (cut, stop, mechanism)
    w.windowGlass.emissiveIntensity = look === undefined ? 1.1 : 1.1 * Math.min(1, look.key / 3);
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
