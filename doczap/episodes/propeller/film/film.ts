// Doc Zap: the propeller film (Dec 2026), built on the style-short kit (the elevator film's machinery). The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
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
import { buildWorld, CAM, CRASH, Plane, setKills, SKY, TEST, WORKSHOP, World, MOON_SKY } from './world';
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
/** When the nth saying of a word starts, in words.json. It throws if the word isn't there. */
export function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`prop: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
export const W = {
  // the 127-word script (Dec 3 2026), long pauses trimmed: 48.1 s, 158 wpm
  open: 0,
  fired: at('fired', 0),
  purpose: at('On', 0),
  year: at("It's"),
  bad: at('One'),
  bullet: at('bullet'),
  shatter: at('shatters'),
  but: at('But'),
  wedges: at('wedges'),
  laugh: at("He'll"),
  laughWord: at('laugh'),
  april: at('On', 1),
  aims: at('aims'),
  fires: at('fires'),
  bounce: at('The', 0),
  bounceWord: at('bounce'),
  enemy: at('An'),
  goes: at('goes'),
  two: at('Then', 0),
  more: at('more'),
  forced: at('Then', 1),
  forcedWord: at('forced'),
  behind: at('behind'),
  germans: at('The', 1),
  fokker: at("Fokker's"),
  build: at('they'),
  better: at('better'),
  yousee: at('You'),
  cam: at('cam'),
  blocks: at('blocks'),
  trigger: at('trigger'),
  blade: at('blade'),
  months: at('For'),
  own: at('own', 1),
  loop: at('And'),
  pilot2: at('pilot', 1),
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

// ---------------------------------------------------------------- looks (Rick's round 2: saturation 0.50-0.60, warm
// key, a light change at the low point, brighter at the payoff)
const SKYLOOK: Look = {
  ...DAY,
  hemiSky: '#cfe4ff', hemiGround: '#a08a5a', hemi: 1.0, envKind: 'day', env: 0.8,
  key: 3.2, keyColor: '#fff0d6',
  // 1 vs 1 (Dec 3): ours measured brightness 0.68 / saturation 0.33 to Rick's 0.39 / 0.50, the skies milky: a deep
  // blue sky, less haze, less exposure, more saturation and contrast, stronger ink
  fog: '#8ab8e8', fogDensity: 0.0007, clear: '#5a9ae0', tint: [1.03, 1.0, 0.96],
  ink: 1.0, inkWidth: 1.7, bloom: 0.12, bloomThreshold: 1.25,
  grade: { exposure: 0.86, lift: 0.085, gain: 1.0, sat: 1.78, contrast: 1.0, gamma: 1.02, warm: 0.03, liftTint: [0.94, 0.9, 1.08] },
  shadow: [SKY.x, SKY.z, 9],
  sky: { top: '#1248a8', horizon: '#64a8e6', bottom: '#8ab8e8', clouds: 0.55, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
  ao: 0.7, aoRadius: 0.6,
};
const FIELD: Look = {
  ...SKYLOOK,
  hemiSky: '#ffe8c8', hemiGround: '#6a7a3a', hemi: 0.85, envKind: 'warm', env: 0.6,
  key: 3.3, keyColor: '#ffe6c0',
  fog: '#b8c8d8', fogDensity: 0.0035, clear: '#c8c0a8', tint: [1.04, 0.99, 0.92],
  grade: { exposure: 0.97, lift: 0.085, gain: 1.0, sat: 2.0, contrast: 1.0, gamma: 0.98, warm: 0.035, liftTint: [0.95, 0.86, 1.06] },
  shadow: [0, 0, 18],
  sky: { top: '#0e4cc0', horizon: '#6cb0ec', bottom: '#c8c0a8', clouds: 0.5, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 }, // Rick's skies: deep, saturated blue
  ao: 0.85, aoRadius: 0.7,
};
const FIELD_CLOSE: Look = { ...FIELD, shadow: [0, 2, 6] };
const TEST_LOOK: Look = { ...FIELD, shadow: [TEST.x, TEST.z, 5] };
/** the low point: overcast, cold and hard */
const CRASH_LOOK: Look = {
  ...FIELD,
  hemiSky: '#a8b0d8', hemiGround: '#5a7a2a', hemi: 1.0, envKind: 'day', env: 0.6,
  key: 2.6, keyColor: '#e4e4ff',
  fog: '#8a90b0', fogDensity: 0.012, clear: '#6a6e80', tint: [0.96, 0.96, 1.0],
  grade: { exposure: 1.1, lift: 0.1, gain: 1.0, sat: 2.2, contrast: 1.0, gamma: 0.95, warm: 0.0, liftTint: [0.9, 0.86, 1.12] },
  shadow: [CRASH.x, CRASH.z, 10],
  sky: { top: '#1e56c0', horizon: '#8cc0f0', bottom: '#7a8cac', clouds: 0.5, cloudCol: '#f4f2fa', stars: 0, moon: 0, bands: 0 },
};
const SHOP: Look = {
  ...ROOM,
  hemiSky: '#ffe0bc', hemiGround: '#5a3a28', hemi: 1.1, envKind: 'warm', env: 0.7,
  key: 2.6, keyColor: '#fff2dc', keyDir: V(0.1, 0.75, 0.65).normalize(),
  fog: '#6a4a38', fogDensity: 0.022, clear: '#4a3428', tint: [1.04, 0.97, 0.9],
  grade: { exposure: 1.4, lift: 0.07, gain: 1.0, sat: 1.3, contrast: 1.0, gamma: 0.9, warm: 0.04, liftTint: [0.98, 0.86, 1.04] },
  shadow: [WORKSHOP.x, WORKSHOP.z, 13],
  ink: 1.0,
  inkWidth: 1.7,
  lamp: 1,
  ao: 0.85, aoRadius: 0.7,
};
const CAM_LOOK: Look = {
  ...SHOP,
  hemiSky: '#c8d8ff', hemiGround: '#2a2a3a', hemi: 0.7, envKind: 'warm', env: 0.7,
  key: 2.4, keyColor: '#fff0dc', keyDir: V(0.35, 0.6, 0.72).normalize(),
  fog: '#2a3a4a', fogDensity: 0.01, clear: '#2a3a4a', tint: [1.0, 1.0, 1.0],
  grade: { exposure: 1.18, lift: 0.05, gain: 1.0, sat: 1.4, contrast: 1.1, warm: 0.01, liftTint: [0.9, 0.9, 1.1] },
  shadow: [CAM.x, CAM.z, 6],
  lamp: 0,
};
/** "German fighters own the sky": the same sky, a low sun and a darker top */
const DARK_SKY: Look = {
  ...SKYLOOK,
  key: 2.6, keyColor: '#ffc890', hemi: 0.75,
  grade: { ...SKYLOOK.grade, exposure: 1.0, contrast: 1.14, warm: 0.04 },
  sky: { top: '#24345e', horizon: '#e8a878', bottom: '#b88a70', clouds: 0.6, cloudCol: '#ffd8b8', stars: 0, moon: 0, bands: 0 },
  fog: '#c89a80',
};

// ---------------------------------------------------------------- the planes in flight
/** Prop speed in revolutions a second: slow-motion in the hook and the deflection macro (the blades must read), a
 *  blur disc elsewhere. */
const LINEUP = false; // a character sheet in the 1915 shot, for review stills only: keep false in the film
const SPIN_SLOW = 0.55;
const SPIN_FAST = 6;
/** the clouds and the land stream backwards: the planes hold station and the world flies past */
const AIRSPEED = 14;
const sky = (x: number, y: number, z: number) => SKY.clone().add(V(x, y, z));

// ---------------------------------------------------------------- spots
const HEAD = (p: THREE.Vector3, h = 1.5) => p.clone().add(V(0, 0.82 * h, 0));
const PARKED = V(2, 0, 2); // his Morane on the airfield
const P_BY_PLANE = V(0.4, 0, 3.6); // the pilot beside the propeller
const P2 = V(-6.2, 0, 6.2);
const P3 = V(-5.2, 0, 7.4);
const CRASH_PILOT = CRASH.clone().add(V(1.6, 0, 2.2));
const G1 = CRASH.clone().add(V(-1.25, 0, 3.45));
const G2 = CRASH.clone().add(V(-2.2, 0, 2.7));
const ENG1 = WORKSHOP.clone().add(V(-0.6, 0, 0.6));
const ENG2 = WORKSHOP.clone().add(V(2.8, 0, 3.2));

function shots(): Shot[] {
  const w = () => FILM!.world;
  /** the pilot in his cockpit, wherever the plane is */
  const seated = (f: Film, p: Plane, pose: Pose) => {
    p.group.updateMatrixWorld(true);
    f.put('pilot', p.group.localToWorld(p.seat.clone()), { wind: FILM!.time, ...pose });
  };
  /** firing: tracers leave the muzzle every 0.07 s at `speed` m/s and live `life` s; every third glances off a wedge at
   *  the propeller (sparks there), the rest fly through the gaps */
  const fire = (t: number, from: number, p: Plane, speed: number, life = 0.5, deflect = true) => {
    const ww = w();
    if (!p.muzzle || t < from) return;
    p.group.updateMatrixWorld(true);
    const m = p.muzzle.getWorldPosition(V(0, 0, 0));
    const fwd = V(0, 0, 1).transformDirection(p.group.matrixWorld);
    const hubZ = p.prop.position.z - p.muzzle.position.z - 0.15; // muzzle to the blades' plane, along the gun
    let sparkAt: THREE.Vector3 | null = null;
    let sparkAge = 9;
    for (let i = 0; i < ww.tracers.length; i++) {
      const tr = ww.tracers[i];
      const n = Math.floor((t - from) / 0.07) - i; // the newest shots first
      const born = from + n * 0.07;
      const age = t - born;
      if (n < 0 || age > life) continue;
      const d = speed * age;
      const hit = deflect && n % 3 === 1 && d > hubZ;
      const pos = m.clone().addScaledVector(fwd, Math.min(d, hit ? hubZ : d));
      let dir = fwd.clone();
      if (hit) {
        // the glance: off to the side and up, at the same speed
        const side = n % 2 ? 1 : -1;
        dir = fwd.clone().multiplyScalar(0.3).add(V(side * 0.85, 0.5, 0).transformDirection(p.group.matrixWorld)).normalize();
        pos.addScaledVector(dir, d - hubZ);
        const ha = (d - hubZ) / speed;
        if (ha < sparkAge) {
          sparkAge = ha;
          sparkAt = m.clone().addScaledVector(fwd, hubZ);
        }
      }
      tr.position.copy(pos);
      tr.lookAt(pos.clone().add(dir));
      tr.rotateX(Math.PI / 2);
      tr.scale.set(1, Math.min(1.6, 0.4 + speed / 40), 1);
    }
    if (p.flash) {
      p.flash.visible = (t - from) % 0.07 < 0.03;
      p.flash.scale.setScalar(0.8 + 0.4 * (((t - from) * 97) % 1));
    }
    if (sparkAt && sparkAge < 0.12) {
      ww.sparks.visible = true;
      ww.sparks.position.copy(sparkAt);
      for (const s of ww.sparks.children) {
        const dir = (s.userData.dir as THREE.Vector3).clone().transformDirection(p.group.matrixWorld);
        s.position.copy(dir.clone().multiplyScalar(0.15 + sparkAge * 9));
        s.lookAt(sparkAt.clone().add(s.position).add(dir));
        s.rotateX(Math.PI / 2);
        s.scale.setScalar(1 - sparkAge / 0.12);
      }
    }
  };
  const field = (f: Film, laughing = false) => {
    f.put('p2', P2, { face: laughing ? 'laugh' : 'smirk', arms: laughing ? 'belly' : 'cross', look: 0.3 });
    f.put('p3', P3, { face: laughing ? 'laugh' : 'neutral', arms: laughing ? 'point' : 'down', look: 0.4 }, true);
  };
  const hero = () => w().hero;
  const groundPlane = () => {
    const g = w().heroGround.group;
    g.updateMatrixWorld(true);
    return g;
  };
  const S: Shot[] = [
    {
      // frame 1: in front of the plane, the slow blades between us and him; he is already firing through them
      id: 'hook: firing through the blades',
      a: W.open, b: W.purpose, look: SKYLOOK, aperture: 1.0, shutterMax: 0.3,
      cam: (t) => ({ pos: move(t, W.open, W.purpose, sky(0.4, 1.0, 3.3), sky(0.22, 0.95, 2.65), easeInOutSine), tgt: sky(0, 0.8, -0.55), fov: 29 }), // a long lens: his face big, like Rick's hooks // a long lens: his face big, like Rick's hooks
      act: (t, f) => {
        seated(f, hero(), { face: 'determined', arms: 'down', look: 0.1 });
        fire(t, W.fired, hero(), 22, 0.07, false); // short-lived, no glancing: the tracers vanish past the blades, never into the lens
      },
    },
    {
      // "On purpose.": beside the cockpit, his face; the scarf streams back; a little smile
      id: 'on purpose: his face',
      a: W.purpose, b: W.year, look: SKYLOOK, aperture: 1.8,
      cam: (t) => {
        const whip = easeInOutCubic(remap(t, W.year - 0.3, W.year)); // leaves on a whip down to the field
        return { pos: move(t, W.purpose, W.year, sky(1.15, 0.98, -1.75), sky(0.95, 0.95, -1.95)), tgt: sky(0, 0.78 - 6 * whip, -0.7), fov: 40 };
      },
      act: (t, f) => seated(f, hero(), { face: 'smug', arms: 'down', turn: 0.35, look: 0.5 }),
    },
    {
      // "It's 1915": the aerodrome, his plane parked, the tricolour, the canvas hangars
      id: 'the airfield in 1915',
      a: W.year, b: W.bad, look: FIELD, hand: LINEUP ? 0 : 0.4,
      cam: (t) => {
        if (LINEUP) return { pos: V(-10, 1.2, 12.4), tgt: V(-10, 1.08, 8), fov: 40 };
        const whip = 1 - easeOutCubic(remap(t, W.year, W.year + 0.35));
        return { pos: move(t, W.year, W.bad, V(6.2, 1.8, 11.2), V(5.3, 1.6, 9.6), easeOutCubic), tgt: V(1.8, 1.4 + 5 * whip, 2.5), fov: 50 };
      },
      act: (t, f) => {
        if (LINEUP) {
          // a character sheet for Diyar (not in the film): the cast two at a time, in front of the hangars
          const g = Math.min(3, Math.floor((t - W.year) / 0.38));
          const sets: [Who, Pose][][] = [
            [['pilot', { face: 'smug', arms: 'hips', wind: t, turn: 0.2 }]],
            [['p2', { face: 'laugh', arms: 'belly' }], ['p3', { face: 'smirk', arms: 'cross', wind: t }]],
            [['g1', { face: 'angry', arms: 'point', look: 0.4 }], ['g2', { face: 'determined', arms: 'down' }]],
            [['eng1', { face: 'determined', arms: 'point', emote: 'bulb' }], ['eng2', { face: 'smug', arms: 'hips' }]],
          ];
          const L = sets[g];
          L.forEach(([who, pose], i) => f.put(who, V(-10 + (L.length === 1 ? 0 : i ? 0.46 : -0.46), 0, 8), pose, i === 1));
          return;
        }
        f.put('pilot', V(3.6, 0, 6.0), { face: 'smug', arms: 'hips', wind: t, turn: 0.3 });
        field(f);
      },
    },
    {
      // "One bad bullet, and his propeller shatters in mid-air": a propeller on a test stand, a bullet, splinters
      id: 'one bad bullet: the propeller shatters',
      a: W.bad, b: W.but, look: TEST_LOOK, aperture: 1.4, shutterMax: 0.4,
      cam: (t) => ({ pos: move(t, W.bad, W.but, TEST.clone().add(V(1.6, 2.5, 4.2)), TEST.clone().add(V(1.1, 2.4, 3.2))), tgt: TEST.clone().add(V(0, 2.3, 0.3)), fov: 42 }),
      act: (t) => {
        const ww = w();
        const tp = ww.testProp;
        const k = t - W.shatter;
        tp.group.rotation.z = -t * Math.PI * 2 * 0.7;
        tp.disc.visible = false;
        // the bullet: a tracer from the left, hitting the blade on "shatters"
        const tr = ww.tracers[0];
        if (k < 0 && k > -0.5) {
          tr.position.copy(TEST).add(V(-14 * (-k) / 0.5, 2.3 + 0.55, 0.32));
          tr.rotation.set(0, 0, Math.PI / 2);
          tr.scale.set(1, 1.4, 1);
        }
        const broken = k > 0;
        tp.blades.forEach((b, i) => (b.visible = !broken || i === 1));
        if (broken) tp.group.rotation.z = -W.shatter * Math.PI * 2 * 0.7 - k * 2.2 * Math.exp(-k);
        ww.splinters.visible = broken;
        if (broken) {
          for (const s of ww.splinters.children) {
            const d = s.userData.dir as THREE.Vector3;
            const sp = s.userData.spin as THREE.Vector3;
            s.position.copy(d).multiplyScalar(3.2 * k).add(V(0, -3.5 * k * k, 0)).add(V(0, 0.6, 0));
            s.rotation.set(sp.x * k, sp.y * k, sp.z * k);
          }
        }
      },
    },
    {
      // "But he's fitted steel wedges to the blades": macro on the blade, he taps the wedge on with a hammer
      id: 'steel wedges on the blades',
      a: W.but, b: W.laugh, look: { ...FIELD_CLOSE, lamp: 0 }, aperture: 1.4,
      cam: (t) => {
        const g = groundPlane();
        const k = easeInOutSine(remap(t, W.but, W.laugh));
        return { pos: g.localToWorld(V(lerp(1.45, 1.2, k), lerp(1.45, 1.35, k), lerp(0.4, 0.65, k))), tgt: g.localToWorld(V(0, 0.68, 1.6)), fov: 36 };
      },
      act: (t, f) => {
        const hp = w().heroGround;
        hp.prop.rotation.z = 0.12; // a blade standing up, its wedge facing us
        hp.disc.visible = false;
        f.put('pilot', groundPlane().localToWorld(V(-0.8, 0, 2.6)).setY(0.7), { face: 'determined', arms: 'hammer', phase: 0.3 + 0.35 * Math.abs(Math.sin(t * 5.2)), look: -0.5, turn: -0.35, wind: t }, true); // on a crate, at the blade
      },
    },
    {
      // "'He'll shoot himself down,' the other pilots laugh": two pilots, one says it, both crack up
      id: 'the other pilots laugh',
      a: W.laugh, b: W.april, look: FIELD_CLOSE, aperture: 3.6, // a soft background, the faces pop (Rick's close shots)
      cam: (t) => ({ pos: move(t, W.laugh, W.april, V(-4.4, 1.55, 11.4), V(-4.7, 1.5, 10.6)), tgt: V(-5.6, 1.3, 6.7), fov: 46 }),
      act: (t, f) => {
        const talking = t < W.laugh + 1.2;
        const laughing = t > W.laughWord - 0.1;
        f.put('p2', P2, { face: laughing ? 'laugh' : 'smirk', arms: laughing ? 'belly' : 'point', look: 0.3, talk: talking ? mouth(t) : 0, bob: laughing ? 8 * Math.abs(Math.sin(t * 9)) : 0 });
        f.put('p3', P3, { face: laughing ? 'laugh' : 'smirk', arms: laughing ? 'flail' : 'cross', phase: t * 2, look: -0.4 }, true);
        f.put('pilot', P_BY_PLANE, { face: 'smug', arms: 'hips', wind: t });
      },
    },
    {
      // "On April first, he aims straight through his blades": his eyes, over the gun, the blur disc, the enemy ahead
      id: 'april first: the aim',
      a: W.april, b: W.fires, look: SKYLOOK, aperture: 0.6, shutterMax: 0.4,
      cam: (t) => {
        const arrive = 1 - easeOutCubic(remap(t, W.april, W.april + 0.4)); // in on a whip up from the field
        const k = easeInOutSine(remap(t, W.april, W.fires));
        return { pos: sky(0.0, 1.05 + 0.04 * Math.sin(t * 3), lerp(-0.85, -0.6, k)), tgt: sky(lerp(1.2, 0.35, k), lerp(1.6, 1.25, k) - 7 * arrive, 30), fov: lerp(46, 38, k) };
      },
      act: (t) => {
        // the Albatros ahead and above, drifting into the sights
        const k = easeInOutSine(remap(t, W.april, W.fires + 0.6));
        w().enemy.group.position.set(lerp(4, 0.3, k), lerp(4.5, 2.2, k), 26);
      },
    },
    {
      // "and fires": his face behind the gun, the muzzle flashing, the blades turning in front
      id: 'and fires',
      a: W.fires, b: W.bounce, look: SKYLOOK, aperture: 1.0, shutter: 0.3,
      cam: (t) => ({ pos: move(t, W.fires, W.bounce, sky(-0.5, 0.95, 3.3), sky(-0.4, 0.92, 3.0)), tgt: sky(0, 0.75, 0), fov: 42 }),
      act: (t, f) => {
        seated(f, hero(), { face: 'angry', arms: 'down', look: 0, shake: 1.5 * Math.sin(t * 90) });
        fire(t, W.fires, hero(), 24, 0.35);
      },
    },
    {
      // "The bullets that hit the wedges bounce off": the macro, slow motion: a bullet glances off the steel, sparks
      id: 'bounce off the wedge',
      a: W.bounce, b: W.enemy, look: { ...SKYLOOK, bloom: 0.4 }, aperture: 0.9, shutterMax: 0.5,
      cam: (t) => ({ pos: move(t, W.bounce, W.enemy, sky(0.95, 0.72, 0.45), sky(0.8, 0.7, 0.7)), tgt: sky(0, 0.66, 1.62), fov: 38 }),
      act: (t) => {
        hero().prop.rotation.z = lerp(0.8, -0.8, remap(t, W.bounce, W.enemy)); // the blade sweeps through the line of fire
        fire(t, W.bounce - 0.4, hero(), 9, 0.7);
      },
    },
    {
      // "An enemy plane goes down": the Albatros rolls over and falls away trailing smoke
      id: 'an enemy plane goes down',
      a: W.enemy, b: W.two, look: SKYLOOK, aperture: 0.8, hand: 1.4,
      cam: (t) => {
        const fall = easeInCubic(remap(t, W.goes - 0.2, W.two));
        return { pos: sky(6, 3.5 - 1.5 * fall, 14), tgt: sky(0.3, 2.2 - 6 * fall, 26), fov: 40 }; // the camera lags: we see it drop away
      },
      act: (t) => {
        const e = w().enemy;
        const fall = easeInCubic(remap(t, W.goes - 0.2, W.two));
        e.group.position.set(0.3 + 2 * fall, 2.2 - 16 * fall, 26 + 6 * fall);
        e.group.rotation.set(0.5 * fall, 0, 2.4 * fall);
        e.smoke!.visible = true;
        e.prop.rotation.z = t * 6;
      },
    },
    {
      // "Then two more": the kill marks on his fuselage, painted on one by one, his smile
      id: 'then two more',
      a: W.two, b: W.forced, look: SKYLOOK, aperture: 1.2,
      cam: (t) => ({ pos: move(t, W.two, W.forced, sky(2.1, 0.7, -1.9), sky(1.85, 0.7, -2.2)), tgt: sky(0.3, 0.45, -0.5), fov: 42 }),
      act: (t, f) => {
        setKills(hero(), 1 + (t > W.two + 0.35 ? 1 : 0) + (t > W.more ? 1 : 0));
        seated(f, hero(), { face: 'smug', arms: 'down', turn: 0.4, look: 0.5 });
      },
    },
    {
      // "Then he's forced down behind enemy lines": the low point. His plane nose-down in a field, smoke; he climbs out;
      // two soldiers come over the fence
      id: 'forced down behind enemy lines',
      a: W.forced, b: W.behind, look: CRASH_LOOK, aperture: 1.0, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.forced, W.behind, CRASH.clone().add(V(3.6, 1.3, 7.2)), CRASH.clone().add(V(3.1, 1.2, 6.2)), easeOutCubic), tgt: CRASH.clone().add(V(0.6, 1.2, 2.0)), fov: 48 }),
      act: (t, f) => {
        f.put('pilot', CRASH_PILOT, { face: 'worried', arms: 'down', wind: t, look: -0.5 });
      },
    },
    {
      // "...behind enemy lines": two soldiers come at him across the field; he puts his hands up
      id: 'the soldiers arrive',
      a: W.behind, b: W.germans, look: CRASH_LOOK, aperture: 1.4, hand: 1.0,
      cam: (t) => ({ pos: move(t, W.behind, W.germans, CRASH.clone().add(V(2.6, 1.35, 4.8)), CRASH.clone().add(V(2.3, 1.3, 4.6))), tgt: CRASH.clone().add(V(-1.4, 1.15, 3.6)), fov: 46 }),
      act: (t, f) => {
        const come = easeOutCubic(remap(t, W.behind - 0.2, W.germans - 0.15));
        f.put('pilot', CRASH.clone().add(V(-0.31, 0, 4.26)), { face: 'shock', arms: 'up', wind: t, emote: '!', emoteK: smoothstep(W.behind + 0.15, W.behind + 0.4, t), look: -0.6, turn: -0.4 }, true);
        f.put('g1', G1.clone().add(V(-2.4 * (1 - come), 0, 0.6 * (1 - come))), { face: 'angry', arms: 'point', walk: come < 0.98 ? t * 1.7 : undefined, look: 0.6, turn: 0.3 });
        f.put('g2', G2.clone().add(V(-2.4 * (1 - come), 0, 0.6 * (1 - come))), { face: 'determined', arms: 'down', walk: come < 0.98 ? t * 1.7 + 0.5 : undefined, look: 0.6, turn: 0.3 });
      },
    },
    {
      // "The Germans hand his plane to Fokker's engineers": the workshop, the captured Morane, an engineer studies it
      id: "fokker's engineers",
      a: W.germans, b: W.build, look: SHOP, aperture: 1.2,
      cam: (t) => ({ pos: move(t, W.germans, W.build, WORKSHOP.clone().add(V(1.4, 1.7, 5.0)), WORKSHOP.clone().add(V(0.8, 1.55, 3.9))), tgt: WORKSHOP.clone().add(V(-1.0, 1.3, -0.8)), fov: 46 }),
      act: (t, f) => {
        // they study the captured plane: a puzzled look on "Fokker's", then pointing at its propeller, talking it over
        const pt = t > W.fokker + 0.35;
        f.put('eng1', ENG1, { face: pt ? 'determined' : 'worried', arms: pt ? 'point' : 'cross', armsFrom: 'cross', armsK: smoothstep(W.fokker + 0.2, W.fokker + 0.5, t), look: -0.6, turn: -0.4, emote: '?', emoteK: smoothstep(W.fokker - 0.2, W.fokker + 0.05, t) * (1 - smoothstep(W.build - 0.4, W.build - 0.2, t)) });
        f.put('eng2', WORKSHOP.clone().add(V(-2.3, 0, 0.1)), { face: t > W.fokker + 0.8 ? 'smirk' : 'neutral', arms: t > W.fokker + 0.8 ? 'shrug' : 'hips', look: 0.5, turn: 0.3, bob: 3 * Math.sin(t * 7) }, true);
        f.put('g1', WORKSHOP.clone().add(V(-5.5, 0, 2.4)), { face: 'neutral', arms: 'down', look: 0.4 });
      },
    },
    {
      // "and they build something better": the idea (a light bulb), then the new Eindecker, its gun behind the blades
      id: 'they build something better',
      a: W.build, b: W.yousee, look: { ...SHOP, key: 2.9, grade: { ...SHOP.grade, exposure: 1.5 } }, aperture: 1.2,
      cam: (t) => ({ pos: move(t, W.build, W.yousee, WORKSHOP.clone().add(V(4.4, 2.1, 10.8)), WORKSHOP.clone().add(V(4.8, 1.85, 10.1)), easeInOutSine), tgt: WORKSHOP.clone().add(V(5.9, 1.45, 6.8)), fov: 50 }),
      act: (t, f) => {
        f.put('eng1', WORKSHOP.clone().add(V(5.35, 0, 7.85)), { face: t > W.better ? 'laugh' : 'determined', arms: t > W.better ? 'raise' : 'point', turn: 0.4, emote: 'bulb', emoteK: smoothstep(W.build + 0.1, W.build + 0.35, t) });
        f.put('eng2', ENG2, { face: 'smug', arms: 'hips', look: 0.4 });
      },
    },
    {
      // "You see, a cam on the engine blocks the trigger whenever a blade is in front of the gun": the cutaway
      id: 'you see: the cam',
      a: W.yousee, b: W.months, look: CAM_LOOK, aperture: 0, shutterMax: 0.4,
      cam: (t) => ({ pos: move(t, W.yousee, W.months, CAM.clone().add(V(4.9, 3.6, 5.9)), CAM.clone().add(V(4.4, 3.5, 5.3))), tgt: CAM.clone().add(V(0.8, 3.45, 0.2)), fov: 48 }), // three-quarter: closer, with depth
      act: (t) => {
        const c = w().cam;
        const th = (t - W.yousee) * Math.PI * 2 * 0.42;
        c.blade.rotation.z = -th;
        c.disc.rotation.z = -th + Math.PI / 2;
        const d = Math.min(th % Math.PI, Math.PI - (th % Math.PI));
        const lift = 0.2 * Math.exp(-(d * d) / 0.06);
        c.follower.position.y = 2.4 + 0.42 + lift + 0.1;
        c.rod.position.y = c.follower.position.y + 0.58;
        c.trigger.position.y = -0.26 + lift * 0.6;
        const blocked = lift > 0.04;
        (c.trigger.material as THREE.MeshStandardMaterial).emissive.set(blocked ? '#ff2a1a' : '#000000');
        (c.trigger.material as THREE.MeshStandardMaterial).emissiveIntensity = blocked ? 1.5 : 0;
        c.gunFlash.visible = !blocked && t > W.trigger && (t % 0.12) < 0.05;
        // bullets through the gaps: a stream along the barrel only while the gun is free
        const ww = w();
        ww.tracers.forEach((tr, i) => {
          const born = Math.floor((t - W.yousee) / 0.12) * 0.12 - i * 0.12 + W.yousee;
          const age = t - born;
          const thb = (born - W.yousee) * Math.PI * 2 * 0.42;
          const db = Math.min(thb % Math.PI, Math.PI - (thb % Math.PI));
          if (born < W.trigger - 0.6 || age > 0.5 || Math.exp(-(db * db) / 0.06) * 0.2 > 0.04) return;
          tr.position.copy(CAM).add(V(1.0 + age * 9, 4.32, 0));
          tr.rotation.set(0, 0, Math.PI / 2);
          tr.scale.set(1.4, 1.4, 1.4);
        });
      },
    },
    {
      // "For months, German fighters own the sky": Eindeckers in formation, low sun
      id: 'german fighters own the sky',
      a: W.months, b: W.loop, look: DARK_SKY, aperture: 0.6, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.months, W.loop, sky(-14, 2.8, 9), sky(-12, 2.4, 6.5), easeOutCubic), tgt: sky(0, 0.9, -3), fov: 40 }),
      act: (t) => {
        w().hero.group.position.set(0, -300, 0);
        w().fokkers.forEach((p, i) => {
          const r = Math.floor((i + 1) / 2) * (i % 2 ? 1 : -1);
          p.group.position.set(r * 4.2, Math.abs(r) * 1.1 + Math.sin(t * 1.3 + i) * 0.25, -Math.abs(r) * 5.5);
          p.group.rotation.z = Math.sin(t * 1.1 + i) * 0.06;
          p.prop.rotation.z = t * SPIN_FAST * 2 * Math.PI;
        });
      },
    },
    {
      // "And it started with one pilot...": back up to him alone, the camera swinging round to frame 1
      id: 'loop: one pilot',
      a: W.loop, b: W.pilot2, look: SKYLOOK, aperture: 1.0,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.loop, W.pilot2 + 0.4));
        const ang = lerp(-1.1, 0.12, k);
        return { pos: sky(Math.sin(ang) * 5.5, 1.6 - 0.4 * k, Math.cos(ang) * 5.5), tgt: sky(0, 0.7, 0.3), fov: 46 };
      },
      act: (t, f) => seated(f, hero(), { face: 'determined', arms: 'down', look: 0 }),
    },
    {
      // "...who fired straight into his own propeller": frame 1's framing, firing, so the loop lands on the hook
      id: 'loop: firing through the blades',
      a: W.pilot2, b: W.end, look: SKYLOOK, aperture: 1.0, shutterMax: 0.3,
      cam: (t) => ({ pos: move(t, W.pilot2, W.end, sky(0.6, 1.08, 4.0), sky(0.4, 1.0, 3.3), easeInOutSine), tgt: sky(0, 0.8, -0.55), fov: lerp(36, 29, easeInOutSine(remap(t, W.pilot2, W.end))) }),
      act: (t, f) => {
        seated(f, hero(), { face: 'determined', arms: 'down', look: 0.1 });
        fire(t, at('fired', 1), hero(), 22, 0.07, false);
      },
    },
  ];
  // every shot resets the moving parts, then spins the propellers and streams the world past
  for (const s of S) {
    const act = s.act;
    const slow = /hook|bounce|loop/.test(s.id);
    s.act = (t, f) => {
      const ww = f.world;
      for (const tr of ww.tracers) tr.position.set(0, -500, 0);
      ww.sparks.visible = false;
      ww.splinters.visible = false;
      ww.cam.gunFlash.visible = false;
      ww.enemy.smoke!.visible = false;
      ww.enemy.group.position.set(0.3, 2.2, 26);
      ww.enemy.group.rotation.set(0, 0, 0);
      for (const p of [ww.hero, ...ww.fokkers]) if (p.flash) p.flash.visible = false;
      ww.fokkers.forEach((p, i) => p.group.position.set(i * 40 - 80, -200, 0)); // parked out of sight unless a shot flies them
      ww.hero.group.position.set(0, 0, 0);
      ww.hero.group.rotation.set(0, 0, 0.03 * Math.sin(t * 0.9));
      const spin = slow ? SPIN_SLOW : SPIN_FAST;
      ww.hero.prop.rotation.z = -t * spin * 2 * Math.PI;
      ww.hero.disc.visible = !slow;
      ww.enemy.prop.rotation.z = -t * SPIN_FAST * 2 * Math.PI;
      setKills(ww.hero, t < W.enemy ? 0 : 3);
      ww.clouds.position.set(SKY.x, SKY.y, SKY.z - AIRSPEED * t);
      ww.land.position.set(SKY.x, -2, SKY.z - AIRSPEED * t);
      act?.(t, f);
    };
  }
  joinAt(S, 'hook', W.purpose, 0.9); // the hook flies round to his face
  joinAt(S, 'fokker', W.build, 1.2); // across the workshop to the new plane
  joinAt(S, 'loop: one', W.pilot2, 1.0); // the loop: one move into frame 1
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
type Who = 'pilot' | 'p2' | 'p3' | 'g1' | 'g2' | 'eng1' | 'eng2';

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
  get time() {
    return this.curT;
  }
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
    void camPts;
    this.world = buildWorld(s);
    // YOURS: the cast. Design your own (engine.md, "The cast"): colours, hat, hair, height, extras and a seed
    this.cast = {
      // Doc Zap's own cast for this story (Dec 2026). The pilot: a 1910s leather flying helmet with goggles, a brown
      // leather coat, a long white scarf that streams in the wind, a trim moustache. Two French pilots in horizon blue;
      // two German soldiers in field grey with spiked helmets; Fokker's engineers in work aprons.
      pilot: new Actor({ body: '#6a4228', shirt: '#f4f0e6', hat: 'aviator', hatColor: '#5a3a22', hair: '#2a1a12', scarf: '#f6f2ea', mustache: true, height: 1.52, seed: 21 }),
      p2: new Actor({ body: '#6a84aa', shirt: '#f0e8d8', hat: 'cap', hatColor: '#3a4a6a', hair: '#3a2416', mustache: true, belly: 0.25, height: 1.5, seed: 22 }),
      p3: new Actor({ body: '#7a5a3a', shirt: '#f0e8d8', hat: 'aviator', hatColor: '#3a2a1e', hair: '#c9844a', scarf: '#c84a3a', scarfDots: '#f4ecdc', height: 1.5, blush: true, seed: 23 }),
      g1: new Actor({ body: '#6a7058', shirt: '#d8d4c4', hat: 'pickelhaube', hatColor: '#2a2a2e', hair: '#5a4030', mustache: true, height: 1.55, seed: 24 }),
      g2: new Actor({ body: '#646a54', shirt: '#d8d4c4', hat: 'pickelhaube', hatColor: '#2a2a2e', hair: '#2a1a12', height: 1.5, seed: 25 }),
      eng1: new Actor({ body: '#3a4a5a', shirt: '#f4efe4', hat: 'flatcap', hatColor: '#4a4a52', hair: '#3a2a1e', apron: '#c8b898', height: 1.5, seed: 26 }),
      eng2: new Actor({ body: '#5a3a2a', shirt: '#f4efe4', hat: 'none', hatColor: '#000000', hair: '#8a8a8a', beard: '#9a9a9a', apron: '#b8a888', waistcoat: true, height: 1.55, seed: 27 }),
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
    w.windowGlass.emissiveIntensity = 0.7;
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
      inkWidth: p.look.inkWidth ?? 1,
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
      g.vignette = g.vignette ?? 0.4; // 1 vs 1: Rick's corners sit at ~0.73 of the centre, ours were brighter than it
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
