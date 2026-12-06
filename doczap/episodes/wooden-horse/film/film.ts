// Doc Zap: the wooden horse film (Dec 2026), built on the style-short kit (the elevator film's machinery). The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
// look and a night look (StarterDay and StarterNight run this same file). A TEMPLATE to start a new film from: the machinery is the worked example's
// (films/mill/film.ts) cut to the minimum; the place, the actor and the shots are placeholders.
// Change for your story (marked YOURS): W (your words), the cast in the constructor, the shot list, and the light
// in looks.ts and the sets in world.ts.
// Keep: the Shot fields, the camera helpers, join(), frame()'s motion blur and dissolves, the ink pass and the grade.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Arms, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeCam, easeCamSettle, easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeWhip, lerp, noise1, remap, smoothstep, whipBlend } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, CANTEEN, CUT, EXIT, HORSE, TOWER1, TOWER2, World, MOON_SKY } from './world';
import { DAY, EnvKind, Look, Mode, NIGHT, ROOM, skyLight, TRIM } from './looks';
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
  // reanimate pass (Dec 6 2026): the length comes from how far the aim swings, so the whip peaks near Rick's (~290% of
  // the frame width a second; ours ~400%, a little fast); `blend` is now the minimum
  {
    const ca = A.cam(at), cb = B.cam(at);
    const sweep = THREE.MathUtils.radToDeg(ca.tgt.clone().sub(ca.pos).angleTo(cb.tgt.clone().sub(cb.pos)));
    const vf = THREE.MathUtils.degToRad(((ca.fov ?? 50) + (cb.fov ?? 50)) / 2);
    const hf = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(vf / 2) * 9 / 16));
    blend = Math.min(1.6, whipBlend(sweep, hf, blend));
  }
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeWhip(remap(t, at - blend / 2, at + blend / 2));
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
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeWhip(remap(t, at - blend / 2, at + blend / 2)) };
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
  if (!hit) throw new Error(`horse: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
export const W = {
  // the 125-word script (Dec 4 2026), pauses trimmed: 43.9 s, 171 wpm
  open: 0,
  guards: at('guards', 0),
  every: at('Every', 0),
  year: at("It's"),
  think: at('think'),
  buried: at("They've"),
  digging: at('digging'),
  same: at('Same', 0),
  same2: at('Same', 1),
  getting: at('Getting'),
  laughs: at('laughs'),
  but: at('But'),
  hollow: at('hollow'),
  inside: at('Inside'),
  bowl: at('bowl'),
  landing: at('Every', 1),
  drowns: at('drowns'),
  sand: at('The', 1),
  yellow: at('yellow'),
  one: at('One'),
  over: at('over'),
  so: at('So'),
  bags: at('bags'),
  months: at('For'),
  stops: at('stops'),
  oct: at('On'),
  three: at('three', 0),
  crawl: at('crawl'),
  all: at('All'),
  britain: at('Britain'),
  yousee: at('You'),
  nobody: at('nobody'),
  watching: at('watching'),
  loop: at("That's"),
  prisoners2: at('prisoners', 1),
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

// ---------------------------------------------------------------- looks (STYLE.md, Rick's round 3: lifted blacks, soft
// contrast, deep saturated sky, darker corners from the film's vignette, ink 1.7)
const YARD: Look = {
  ...DAY,
  hemiSky: '#d8e8ff', hemiGround: '#a89a78', hemi: 1.0, envKind: 'day', env: 0.75,
  key: 3.3, keyColor: '#ffeccc',
  fog: '#b8c8d8', fogDensity: 0.006, clear: '#8ab8e8', tint: [1.04, 1.0, 0.94],
  ink: 1.0, inkWidth: 1.7, bloom: 0.15, bloomThreshold: 1.2,
  grade: { exposure: 0.95, lift: 0.085, gain: 1.0, sat: 2.15, contrast: 1.02, gamma: 0.98, warm: 0.05, liftTint: [0.95, 0.88, 1.06] },
  shadow: [0, 6, 20],
  sky: { top: '#0e4cc0', horizon: '#6cb0ec', bottom: '#b8c8d8', clouds: 0.5, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
  ao: 0.85, aoRadius: 0.7,
};
const YARD_CLOSE: Look = { ...YARD, shadow: [HORSE.x, HORSE.z, 7] };
const TOWER_LOOK: Look = { ...YARD, shadow: [TOWER1.x, TOWER1.z, 6] };
const CUT_LOOK: Look = { ...YARD, shadow: [CUT.x + 4, CUT.z, 12], fogDensity: 0.004 };
/** the danger close-up: a cloud over the sun, cooler, harder */
const TENSE: Look = {
  ...YARD_CLOSE,
  key: 2.2, keyColor: '#e8ecff', hemi: 0.85,
  grade: { ...YARD.grade, exposure: 0.9, contrast: 1.08, warm: -0.01, sat: 1.7 },
};
const DUSK: Look = {
  ...YARD,
  key: 2.6, keyColor: '#ffb070', hemiSky: '#ffc8a0', hemi: 0.9,
  grade: { ...YARD.grade, warm: 0.09, exposure: 0.95 },
  sky: { top: '#3a5aa8', horizon: '#ffb07a', bottom: '#c89a80', clouds: 0.5, cloudCol: '#ffd8b8', stars: 0, moon: 0, bands: 0 },
  fog: '#c89a80',
};
const NIGHT_YARD: Look = {
  ...NIGHT,
  ink: 1.0, inkWidth: 1.7,
  grade: { exposure: 0.95, lift: 0.1, gain: 0.95, sat: 1.45, contrast: 1.0, liftTint: [0.85, 0.85, 1.15] },
  shadow: [EXIT.x, EXIT.z - 2, 10],
  fogDensity: 0.01,
  lamp: 1,
};
const DAWN: Look = {
  ...YARD,
  key: 2.8, keyColor: '#ffc080', hemiSky: '#ffd8b0', hemi: 1.0,
  keyDir: V(0.2, 0.25, 0.95).normalize(),
  grade: { ...YARD.grade, warm: 0.08, exposure: 1.0 },
  sky: { top: '#2a6ad0', horizon: '#ffc890', bottom: '#d8b090', clouds: 0.55, cloudCol: '#ffe8d0', stars: 0, moon: 0, bands: 0 },
  fog: '#d8b090', fogDensity: 0.008,
  shadow: [0, 93, 10],
};

// ---------------------------------------------------------------- the vaulting
const VAULT_T = 2.1; // seconds per vault: run-up, jump, land, walk back round
/** where a vaulter is, phase p in [0,1): run along -x to the horse, spring over it, land and jog out to +x */
function vault(p: number, base: THREE.Vector3, z = 0) {
  const X0 = -4.2, XH = -0.85, X1 = 0.85, X2 = 3.2;
  let x: number, y = 0, arms: Arms = 'down', lean = 0, squash = 1, walk: number | undefined;
  if (p < 0.45) { x = lerp(X0, XH, p / 0.45); walk = p * 6; arms = 'down'; lean = -0.15; }
  else if (p < 0.7) { const k = (p - 0.45) / 0.25; x = lerp(XH, X1, k); y = 1.15 * Math.sin(k * Math.PI) + 0.2 * k; arms = k < 0.25 ? 'up' : k < 0.75 ? 'down' : 'raise'; lean = 0.45 * Math.sin(k * Math.PI) - 0.15; } // hands on the top at the peak
  else if (p < 0.78) { const k = (p - 0.7) / 0.08; x = lerp(X1, X1 + 0.6, k); y = 0.25 * (1 - k); squash = 1 - 0.18 * Math.sin(k * Math.PI); arms = 'up'; }
  else { const k = (p - 0.78) / 0.22; x = lerp(X1 + 0.6, X2, k); walk = k * 3; arms = 'down'; }
  return { pos: base.clone().add(V(x, y, z)), arms, lean, squash, walk, air: p >= 0.45 && p < 0.7 };
}

// ---------------------------------------------------------------- spots
const HEAD = (p: THREE.Vector3, h = 1.5) => p.clone().add(V(0, 0.82 * h, 0));
const cutP = (x: number, y: number, z: number) => CUT.clone().add(V(x, y, z));
const T1CAB = TOWER1.clone().add(V(0, 5.3, 0)); // where the tower guard stands (cabin floor)

function shots(): Shot[] {
  const w = () => FILM!.world;
  /** the vaulters: v1 and v2 take turns over the horse at `base`, the rest stand round and watch */
  const vaulters = (f: Film, t: number, base: THREE.Vector3, slow = 1) => {
    for (const [who, off] of [['v1', 0], ['v2', 0.5]] as [Who, number][]) {
      const p = (((t * slow) / VAULT_T + off) % 1 + 1) % 1;
      const v = vault(p, base);
      f.put(who, v.pos, { face: v.air ? 'laugh' : 'determined', arms: v.arms, lean: v.lean, squash: v.squash, walk: v.walk, look: 0.2 });
    }
  };
  const watchers = (f: Film, t: number) => {
    f.put('pow1', HORSE.clone().add(V(-2.6, 0, 2.2)), { face: 'smirk', arms: 'cross', look: 0.4, bob: 2 * Math.sin(t * 3) });
    f.put('pow2', HORSE.clone().add(V(2.8, 0, 2.6)), { face: 'laugh', arms: 'hips', look: -0.4 }, true);

  };
  /** the crowd further back, for the wide shots only (every actor drawn costs a 2D-canvas redraw and upload a frame) */
  const crowd = (f: Film, t: number) => {
    f.put('pow3', V(-6, 0.0, 0.4), { face: 'smirk', arms: 'cross', look: 0.5 });
    const lap = (t * 0.05) % 1;
    f.put('pow4', V(-9 + 18 * lap, 0, -2.5), { face: 'neutral', arms: 'down', walk: t * 1.6, look: 0.2 });
  };
  const towerGuard = (f: Film, t: number, laughing = false, talk = 0) =>
    f.put('g1', T1CAB, { face: laughing ? 'laugh' : 'smug', arms: laughing ? 'belly' : 'cross', look: 0.3, talk, bob: laughing ? 6 * Math.abs(Math.sin(t * 9)) : 0 });
  const S: Shot[] = [
    {
      // frame 1: low beside the horse, a vaulter already in the air over it; the camera swings up to the guard watching
      id: 'hook: gymnastics in front of the guards',
      a: W.open, b: W.every, look: YARD_CLOSE, aperture: 1.6, shutterMax: 0.35,
      cam: (t) => {
        const k = easeInOutCubic(remap(t, W.guards - 0.7, W.guards + 0.4));
        const pos = HORSE.clone().add(V(lerp(1.6, 3.0, k), lerp(0.8, 1.0, k), lerp(4.6, 5.4, k)));
        const tgt = HORSE.clone().add(V(lerp(-0.3, -6.0, k), lerp(1.1, 4.8, k), lerp(0, 16, k)));
        return { pos, tgt, fov: lerp(46, 42, k) };
      },
      act: (t, f) => {
        // the hook freezes the first jump in slow motion, then the vaulting runs at speed
        const tt = t < 1.2 ? 0.98 + t * 0.12 : 1.124 + (t - 1.2);
        vaulters(f, tt, HORSE);
        watchers(f, t);
        towerGuard(f, t);
      },
    },
    {
      // "Every day": the guard in his tower, bored, watching them
      id: 'every day: the guard watches',
      a: W.every, b: W.year, look: TOWER_LOOK, aperture: 0.6,
      cam: (t) => ({ pos: move(t, W.every, W.year, TOWER1.clone().add(V(0.7, 6.5, -4.6)), TOWER1.clone().add(V(0.4, 6.75, -3.1)), easeCamSettle), tgt: HEAD(T1CAB), fov: 40 }), // reanimate pass: 2x the travel, front-loaded // from the yard side, over the cabin wall
      act: (t, f) => {
        towerGuard(f, t);
      },
    },
    {
      // "It's 1943. The Germans think this camp is escape-proof.": the compound from above, huts, wire, towers, forest
      id: '1943: the escape-proof camp',
      a: W.year, b: W.buried, look: YARD, aperture: 0.3, hand: 0.25,
      cam: (t) => ({ pos: move(t, W.year, W.buried, V(12.5, 9.5, -9), V(7.5, 6.5, -1.5), easeCam), tgt: V(-2.0, 2.2, 12), fov: 52 }),
      act: (t, f) => {
        vaulters(f, t, HORSE);
        watchers(f, t);
        crowd(f, t);
        towerGuard(f, t);
      },
    },
    {
      // "They've buried microphones to hear any digging.": the cutaway: a microphone in the sand under the wire
      id: 'buried microphones',
      a: W.buried, b: W.same, look: CUT_LOOK, aperture: 0.8,
      cam: (t) => ({ pos: move(t, W.buried, W.same, cutP(10.4, 0.6, 9.4), cutP(9.8, 0.1, 8.0)), tgt: cutP(8.8, -1.2, 3), fov: 44 }),
      act: (t, f) => {
        f.put('g2', cutP(11.4, 0, 1.2), { face: 'determined', arms: 'grope', look: -0.5 }, true);
        const sr = w().soundRings;
        sr.visible = true;
        sr.position.set(8.6, -2.2 - 1.6, 0.15);
        sr.children.forEach((r, i) => {
          const k = ((t * 0.8 + i * 0.25) % 1);
          r.scale.setScalar(0.15 + k * 0.7);
          ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
        });
      },
    },
    {
      // "Same horse. Same spot.": two men carry the horse out on its poles and set it on the two dents
      id: 'same horse, same spot',
      a: W.same, b: W.getting, look: YARD_CLOSE, aperture: 1.2,
      cam: (t) => ({ pos: move(t, W.same, W.getting, HORSE.clone().add(V(4.2, 1.3, 4.2)), HORSE.clone().add(V(3.2, 1.0, 3.4))), tgt: HORSE.clone().add(V(-0.6, 0.7, -0.6)), fov: 44 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.same - 0.3, W.same2 + 0.35));
        const hp = HORSE.clone().add(V(-3.2 * (1 - k), 0.12 * (1 - k) + 0.04 * Math.abs(Math.sin(t * 9)) * (1 - k), -2.0 * (1 - k)));
        const h = w().horse;
        h.position.copy(hp);
        w().poles.visible = k < 0.98;
        const walking = k < 0.98 ? t * 2 : undefined;
        f.put('pow1', hp.clone().add(V(0, 0, -1.25)), { face: 'determined', arms: 'raise', walk: walking, look: 0.5 });
        f.put('pow2', hp.clone().add(V(0, 0, 1.25)), { face: 'smirk', arms: 'raise', walk: walking, look: -0.3 }, true);
        f.put('v1', HORSE.clone().add(V(2.2, 0, -1.6)), { face: 'smirk', arms: 'hips', look: -0.6 });
      },
    },
    {
      // "'Getting fit for the war?' a guard laughs.": the tower guard calls down and cracks up
      id: 'the guard laughs',
      a: W.getting, b: W.but, look: TOWER_LOOK, aperture: 1.8,
      cam: (t) => ({ pos: move(t, W.getting, W.but, TOWER1.clone().add(V(-0.7, 6.5, -3.8)), TOWER1.clone().add(V(-0.5, 6.4, -3.1))), tgt: HEAD(T1CAB).add(V(0.3, 0, 0)), fov: 38 }),
      act: (t, f) => {
        const laughing = t > W.laughs - 0.15;
        towerGuard(f, t, laughing, t < W.laughs ? mouth(t) : 0);
        f.put('g2', T1CAB.clone().add(V(0.9, 0, 0.6)), { face: laughing ? 'laugh' : 'smirk', arms: 'hips', look: -0.4 }, true);
      },
    },
    {
      // "But the horse is hollow.": the camera pushes in on the horse's side panel, straight into it
      id: 'but the horse is hollow',
      a: W.but, b: W.inside, look: YARD_CLOSE, aperture: 1.4, shutterMax: 0.6,
      cam: (t) => {
        const k = easeInCubic(remap(t, W.but, W.inside));
        return { pos: HORSE.clone().add(V(0.2, lerp(1.0, 0.8, k), lerp(4.2, 0.55, k))), tgt: HORSE.clone().add(V(0, lerp(0.95, 0.7, k), 0)), fov: lerp(42, 50, k) };
      },
      act: (t, f) => {
        vaulters(f, t, HORSE);
      },
    },
    {
      // "Inside, a man digs with a bowl.": the cutaway: out of the horse's side, down to the man in the shaft below it
      id: 'inside: digging with a bowl',
      a: W.inside, b: W.landing, look: CUT_LOOK, aperture: 0.8,
      cam: (t) => {
        const k = easeOutCubic(remap(t, W.inside, W.landing));
        return { pos: cutP(lerp(0.15, 1.0, k), lerp(0.5, -0.4, k), lerp(3.5, 7.4, k)), tgt: cutP(0.15, lerp(0.45, -1.0, k), 3.0), fov: 46 };
      },
      act: (t, f) => {
        const dig = Math.abs(Math.sin(t * 4.5));
        f.put('dig', w().cutDigger.position, { face: 'determined', arms: 'grope', lean: 0.15 * dig, look: 0.3 });
        const bs = w().bowlSand;
        bs.position.copy(w().cutDigger.position).add(V(0.35, 0.95 + 0.15 * dig, 0.15));
        bs.scale.setScalar(1.0);
      },
    },
    {
      // "Every landing drowns out his scraping.": the whole cutaway: a vaulter lands on top, the ripples cover the digging
      id: 'every landing drowns it out',
      a: W.landing, b: W.sand, look: CUT_LOOK, aperture: 0.4,
      cam: (t) => ({ pos: move(t, W.landing, W.sand, cutP(1.0, 0.5, 8.4), cutP(1.3, 0.6, 9.0)), tgt: cutP(0.5, 0.0, 3.0), fov: 52 }),
      act: (t, f) => {
        const p = (((t - W.landing) / 1.2 + 0.4) % 1 + 1) % 1;
        const v = vault(p, cutP(0, 0, 2.55));
        f.put('v1', v.pos, { face: v.air ? 'laugh' : 'determined', arms: v.arms, lean: v.lean, squash: v.squash, walk: v.walk });
        const dig = Math.abs(Math.sin(t * 4.5));
        f.put('dig', w().cutDigger.position, { face: 'worried', arms: 'grope', lean: 0.15 * dig, look: 0.3 });
        const bs = w().bowlSand;
        bs.position.copy(w().cutDigger.position).add(V(0.35, 0.95 + 0.15 * dig, 0.15));
        const sr = w().soundRings;
        sr.visible = true;
        sr.position.set(0.9, -0.55, 0.15); // ripples from the landing, on top
        sr.children.forEach((r, i) => {
          const k = ((t * 1.1 + i * 0.25) % 1);
          r.scale.setScalar(0.15 + k * 0.6);
          ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
        });
      },
    },
    {
      // "The sand is bright yellow. One spill on grey ground, and it's over.": at ground level, yellow grains on grey dust,
      // a guard's boots walking up; a prisoner shuffles dust over it just in time
      id: 'yellow sand: one spill',
      a: W.sand, b: W.so, look: TENSE, aperture: 1.6,
      cam: (t) => ({ pos: move(t, W.sand, W.so, HORSE.clone().add(V(2.4, 0.75, 2.9)), HORSE.clone().add(V(2.0, 0.6, 2.3))), tgt: w().spill.position.clone().add(V(-0.1, 0.1, 0)), fov: 42 }),
      act: (t, f) => {
        const come = easeInOutSine(remap(t, W.one - 0.4, W.over + 0.2));
        f.put('g2', HORSE.clone().add(V(-0.6 + 2.0 * come, 0, 3.6 - 1.4 * come)), { face: 'determined', arms: 'cross', walk: come < 0.99 ? t * 1.6 : undefined, look: 0.5 });
        const cover = smoothstep(W.over - 0.3, W.over + 0.1, t);
        f.put('pow1', w().spill.position.clone().add(V(-0.9, 0, -0.5)), { face: cover > 0.5 ? 'smirk' : 'worried', arms: 'hips', walk: cover > 0 && cover < 1 ? t * 3 : undefined, look: 0.4, emote: cover < 0.5 ? '!' : undefined, emoteK: smoothstep(W.one, W.one + 0.25, t) });
        w().spill.scale.setScalar(1 - 0.9 * cover);
        w().spill.visible = true;
      },
    },
    {
      // "So it rides back inside the horse, in bags.": the cutaway horse carried off, the bags and the digger inside it
      id: 'back inside the horse, in bags',
      a: W.so, b: W.months, look: CUT_LOOK, aperture: 0.9,
      cam: (t) => ({ pos: move(t, W.so, W.months, cutP(-0.6, 1.1, 7.4), cutP(-2.2, 1.0, 6.8)), tgt: cutP(-1.2, 0.6, 2.6), fov: 44 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.so, W.months));
        const h = w().cutHorse;
        h.position.set(-2.4 * k, 0.18, 2.55);
        w().sandBags.visible = true;
        const walking = t * 2;
        f.put('pow1', cutP(-2.4 * k - 0.95, 0, 2.3), { face: 'determined', arms: 'raise', walk: walking });
        f.put('pow2', cutP(-2.4 * k + 0.95, 0, 2.3), { face: 'determined', arms: 'raise', walk: walking + 0.5 }, true);
        f.put('dig', cutP(-2.4 * k, 0.2, 2.62), { face: 'smirk', arms: 'hips', look: 0.4 });
      },
    },
    {
      // "For months, the jumping never stops.": round and round the horse while the light runs from noon to evening
      id: 'for months',
      a: W.months, b: W.oct, look: YARD, aperture: 1.0,
      cam: (t) => {
        const k = remap(t, W.months, W.oct);
        const a = lerp(-0.9, 0.9, k);
        return { pos: HORSE.clone().add(V(Math.sin(a) * 8.5, 2.4, Math.cos(a) * 8.5)), tgt: HORSE.clone().add(V(0, 1.0, 0)), fov: 42 };
      },
      act: (t, f) => {
        vaulters(f, t * 1.3, HORSE);
        watchers(f, t);
      },
    },
    {
      // "On October twenty-ninth, three men crawl out beyond the wire.": night, outside the fence: the hole opens, three
      // heads come up and crawl for the trees while the searchlight sweeps
      id: 'october 29th: out beyond the wire',
      a: W.oct, b: W.all, look: NIGHT_YARD, aperture: 1.0,
      cam: (t) => ({ pos: move(t, W.oct, W.all, EXIT.clone().add(V(4.6, 1.4, 6.6)), EXIT.clone().add(V(4.0, 1.3, 5.8))), tgt: EXIT.clone().add(V(-1.0, 0.6, 0.2)), fov: 44 }),
      act: (t, f) => {
        w().hole.visible = true;
        const who: Who[] = ['dig', 'v1', 'v2'];
        who.forEach((wh, i) => {
          const t0 = W.three + i * 0.45;
          const up = easeOutCubic(remap(t, t0, t0 + 0.5));
          const run = remap(t, t0 + 0.5, t0 + 2.4);
          const p = EXIT.clone().add(V(-2.6 * run + (i - 1) * 0.9 * run, -1.3 * (1 - up), 2.4 * run + i * 0.25)); // they fan out for the trees
          if (t > t0 - 0.05) f.put(wh, p, { face: up < 1 ? 'worried' : 'determined', arms: run > 0 ? 'down' : 'up', lean: run > 0 ? 0.35 : 0, walk: run > 0 ? t * 3 : undefined, look: -0.4 }, i === 1);
        });
        const sb = w().searchBeams[0];
        sb.visible = true;
        sb.rotation.set(0.9 + 0.12 * Math.sin(t * 0.7), 0.6 * Math.sin(t * 0.5) - 0.2, 0);
      },
    },
    {
      // "All three make it back to Britain.": dawn at the forest's edge far from the camp; three men, arms up
      id: 'all three make it',
      a: W.all, b: W.yousee, look: DAWN, aperture: 1.6,
      cam: (t) => ({ pos: move(t, W.all, W.yousee, V(1.0, 1.0, 98.5), V(0.8, 1.2, 97.0), easeOutCubic), tgt: V(0, 1.4, 92.5), fov: 44 }), // beyond the forest's far edge: the woods behind them
      act: (t, f) => {
        const cheer = smoothstep(W.all + 0.25, W.all + 0.55, t);
        f.put('dig', V(-0.9, 0, 92.4), { face: 'laugh', arms: cheer > 0.5 ? 'up' : 'down', bob: 6 * cheer * Math.abs(Math.sin(t * 7)) });
        f.put('v1', V(0, 0, 92.8), { face: 'laugh', arms: cheer > 0.5 ? 'raise' : 'down', bob: 6 * cheer * Math.abs(Math.sin(t * 7 + 1)) });
        f.put('v2', V(0.9, 0, 92.3), { face: 'laugh', arms: cheer > 0.5 ? 'up' : 'down', bob: 6 * cheer * Math.abs(Math.sin(t * 7 + 2)) }, true);
      },
    },
    {
      // "You see, nobody searches the one spot everybody's watching.": back over the camp by day: both towers and every
      // prisoner staring at the horse, the label on the ground beneath it
      id: 'you see: the spot everybody watches',
      a: W.yousee, b: W.loop, look: YARD, aperture: 0.5,
      cam: (t) => ({ pos: move(t, W.yousee, W.loop, HORSE.clone().add(V(1.5, 2.0, 5.0)), HORSE.clone().add(V(3.0, 6.5, 11.5)), easeInOutSine), tgt: HORSE.clone().add(V(0, 0.4, 0)), fov: 50 }), // stays below ~7 m (a white veil appeared higher up in the draft)
      act: (t, f) => {
        vaulters(f, t, HORSE);
        watchers(f, t);
        crowd(f, t);
        towerGuard(f, t);
        f.put('g2', TOWER2.clone().add(V(0, 5.3, 0)), { face: 'smug', arms: 'cross', look: -0.6 }, true);
      },
    },
    {
      // "That's why these prisoners do gymnastics right in front of the guards.": frame 1 again, so the loop lands
      id: 'loop: gymnastics in front of the guards',
      a: W.loop, b: W.end, look: YARD_CLOSE, aperture: 1.6, shutterMax: 0.35,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.loop, W.end));
        return { pos: HORSE.clone().add(V(lerp(2.0, 1.2, k), lerp(0.9, 0.75, k), lerp(4.4, 3.4, k))), tgt: HORSE.clone().add(V(-0.1, 1.4, 0)), fov: 46 };
      },
      act: (t, f) => {
        // land on the hook's frozen jump at the very end
        vaulters(f, 0.98 - (W.end - t), HORSE); // reaches the hook's first-frame jump exactly at the end
        watchers(f, t);
      },
    },
  ];
  for (const s of S) {
    const act = s.act;
    s.act = (t, f) => {
      const ww = f.world;
      ww.horse.position.copy(HORSE);
      ww.poles.visible = false;
      ww.cutHorse.position.set(0, 0, 0.4);
      ww.sandBags.visible = false;
      ww.bowlSand.position.set(0, -100, 0);
      ww.spill.visible = false;
      ww.spill.scale.setScalar(1);
      ww.hole.visible = false;
      ww.soundRings.visible = false;
      for (const b of ww.searchBeams) b.visible = false;
      act?.(t, f);
    };
  }
  joinAt(S, 'hook', W.every, 0.8); // the hook's swing up flies on into the tower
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
type Who = 'v1' | 'v2' | 'dig' | 'pow1' | 'pow2' | 'pow3' | 'pow4' | 'g1' | 'g2';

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
    this.key.shadow.mapSize.set(2048, 2048); // 2048 for render time on this CPU (Dec 4: 8.6 s/frame at 4096)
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
      // Doc Zap's own cast for this story (Dec 2026): two vaulters in white PT vests, the digger in sandy long johns,
      // prisoners in RAF blue-grey with forage caps, guards in field grey with field caps.
      v1: new Actor({ body: '#f4f2ec', shirt: '#f4f2ec', hat: 'none', hatColor: '#000000', hair: '#4a2e1a', height: 1.5, seed: 31 }),
      v2: new Actor({ body: '#f4f2ec', shirt: '#f4f2ec', hat: 'beanie', hatColor: '#3a4a6a', hair: '#c9844a', mustache: true, height: 1.52, seed: 32 }),
      dig: new Actor({ body: '#d8c8a0', shirt: '#e8dcc0', hat: 'none', hatColor: '#000000', hair: '#2a1a12', blush: true, height: 1.48, seed: 33 }),
      pow1: new Actor({ body: '#6a7a96', shirt: '#e8e4dc', hat: 'cap', hatColor: '#4a5a78', hair: '#3a2416', height: 1.5, seed: 34 }),
      pow2: new Actor({ body: '#6a7a96', shirt: '#e8e4dc', hat: 'cap', hatColor: '#4a5a78', hair: '#8a5a30', mustache: true, belly: 0.2, height: 1.52, seed: 35 }),
      pow3: new Actor({ body: '#7a8aa6', shirt: '#e8e4dc', hat: 'beanie', hatColor: '#8a3a2a', hair: '#2a1a12', height: 1.48, seed: 38 }),
      pow4: new Actor({ body: '#5a6a86', shirt: '#e8e4dc', hat: 'none', hatColor: '#000000', hair: '#c8a060', blush: true, height: 1.5, seed: 39 }),
      g1: new Actor({ body: '#6a7058', shirt: '#d8d4c4', hat: 'cap', hatColor: '#55594a', hair: '#5a4030', mustache: true, belly: 0.3, height: 1.55, seed: 36 }),
      g2: new Actor({ body: '#646a54', shirt: '#d8d4c4', hat: 'cap', hatColor: '#55594a', hair: '#2a1a12', height: 1.5, seed: 37 }),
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
    w.lampLight.intensity = look.lamp > 1.2 ? 9 : 0; // a hand-placed light for the dark close-ups (cut, stop, mechanism)
    w.windowGlass.emissiveIntensity = 1.4 * look.lamp; // hut windows glow at night only
    for (const m of w.towerLights) m.emissiveIntensity = look.lamp ? 3 : 0.4;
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
