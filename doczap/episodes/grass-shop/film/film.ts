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
import { buildWorld, CUT, LOT, TUNNEL_Y, VAULT, World, MOON_SKY } from './world';
import { DAY, EnvKind, Look, Mode, NIGHT, ROOM, skyLight, TRIM } from './looks';
import words from './words.json';
import sync from './sync.json';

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
function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease: (x: number) => number = easeCam) {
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
const SYNC = sync as { film_seconds: number };
/** When the nth saying of a word starts, in words.json. It throws if the word isn't there. */
export function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`grass: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
export const W = {
  // the 134-word script (Dec 6 2026) on the UNTOUCHED narration (Audio Engine v1.0): 51.04 s of voice
  open: 0,
  bank: at('bank'),
  but: at('But'),
  brazil: at('Brazil'),
  sign: at('sign'),
  synthetic: at('Synthetic'),
  every: at('Every'),
  sacks: at('sacks'),
  neighbors: at('The', 1),
  who: at('Who'),
  because: at('Because'),
  avenue: at('avenue'),
  their: at('their'),
  central: at('Central'),
  three: at('Three', 0),
  then: at('Then', 0),
  wall: at('wall'),
  meter: at('meter'),
  concrete: at('concrete'),
  and: at('And'),
  weekend: at('weekend'),
  monday: at('Monday'),
  over: at('Over'),
  gone: at('gone'),
  yousee: at('You'),
  dirt: at('dirt'),
  so: at('So'),
  business: at('business'),
  three2: at('Three', 1),
  then2: at('Then', 1),
  eleven: at('eleven'),
  incash: at('In'),
  notbad: at('Not'),
  end: SYNC.film_seconds, // Audio Engine v1.0: the whole untouched narration + tail (sync.json), never shorter than the voice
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

// ---------------------------------------------------------------- looks (STYLE.md: Rick's round 4: warm vs cool, saturated,
// lifted blacks, darker corners, contrast ~0.26, ink 1.7)
const STREET: Look = {
  ...DAY,
  hemiSky: '#d8ecff', hemiGround: '#b89a78', hemi: 1.0, envKind: 'day', env: 0.8,
  key: 3.4, keyColor: '#ffefd0',
  fog: '#c0d4e4', fogDensity: 0.004, clear: '#8ab8e8', tint: [1.04, 1.0, 0.95],
  ink: 1.0, inkWidth: 1.7, bloom: 0.15, bloomThreshold: 1.2,
  grade: { exposure: 1.08, lift: 0.07, gain: 1.0, sat: 1.55, contrast: 1.18, gamma: 0.96, warm: 0.06, liftTint: [0.95, 0.88, 1.06], vignette: 0.85 },
  shadow: [0, 6, 18],
  sky: { top: '#0a48c0', horizon: '#64acec', bottom: '#c0d4e4', clouds: 0.55, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
  ao: 0.9, aoRadius: 0.7,
};
const SHOPFRONT: Look = { ...STREET, shadow: [0, 2, 8] };
const SHOP_IN: Look = {
  ...STREET,
  envKind: 'warm', env: 0.6, hemiSky: '#ffe8c8', hemiGround: '#8a6a4a', hemi: 0.95, key: 2.2,
  tint: [1.06, 0.98, 0.9], fogDensity: 0.002,
  grade: { ...STREET.grade, warm: 0.09, exposure: 1.22, sat: 1.35 },
  shadow: [0, -4, 7], lamp: 0.6,
};
const CUT_LOOK: Look = {
  ...STREET, shadow: [CUT.x - 3, CUT.z + 9, 22], fogDensity: 0.002,
  grade: { ...STREET.grade, exposure: 1.3, sat: 1.45 },
};
/** the tunnel close-ups: the bulbs' warm pools in the dark earth (Rick's lantern-lit night language) */
const TUNNEL: Look = {
  ...CUT_LOOK,
  hemi: 0.45, hemiSky: '#ffd8a8', hemiGround: '#5a3a20', key: 1.2, keyColor: '#ffe0b8', env: 0.35, envKind: 'warm',
  tint: [1.08, 0.92, 0.78],
  grade: { ...STREET.grade, exposure: 1.45, warm: 0.1, sat: 1.35, lift: 0.1, liftTint: [0.9, 0.85, 1.1] },
  lamp: 1.5,
};
const VAULT_LOOK: Look = {
  ...STREET,
  envKind: 'warm', env: 0.8, hemiSky: '#fff0dc', hemiGround: '#6a5a50', hemi: 1.1, key: 1.8, keyColor: '#ffe8c8',
  keyDir: V(0.2, 0.9, 0.35).normalize(), tint: [1.04, 1.0, 0.95], fogDensity: 0.001, clear: '#2a3440',
  grade: { ...STREET.grade, warm: 0.07, sat: 1.7, exposure: 1.5, liftTint: [0.88, 0.95, 1.12] },
  shadow: [VAULT.x, VAULT.z, 7], lamp: 0,
};
const DAWN: Look = {
  ...STREET,
  key: 2.6, keyColor: '#ffb070', hemiSky: '#ffc8a0', hemi: 0.95, keyDir: V(0.7, 0.28, 0.65).normalize(),
  grade: { ...STREET.grade, warm: 0.12, exposure: 0.95, sat: 1.9 },
  sky: { top: '#2a58b0', horizon: '#ffb07a', bottom: '#d8a088', clouds: 0.55, cloudCol: '#ffd0b0', stars: 0, moon: 0, bands: 0 },
  fog: '#d8a088', fogDensity: 0.006,
};
const LOT_LOOK: Look = { ...STREET, shadow: [LOT.x - 2, LOT.z - 6, 14], grade: { ...STREET.grade, exposure: 1.2, sat: 1.7 } };

// ---------------------------------------------------------------- spots
const HEAD = (p: THREE.Vector3, h = 1.5) => p.clone().add(V(0, 0.82 * h, 0));
const cutP = (x: number, y: number, z: number) => CUT.clone().add(V(x, y, z));
const vaultP = (x: number, y: number, z: number) => VAULT.clone().add(V(x, y, z));
const lotP = (x: number, y: number, z: number) => LOT.clone().add(V(x, y, z));
const SIDEWALK = 0.18; // the sidewalk's top
const DOOR = V(0, SIDEWALK, 0.4); // just outside the shop's open front
const HOOK_CAM: Cam = { pos: V(2.7, 1.2, 4.6), tgt: V(0.2, 1.0, 0.7), fov: 46 }; // frame 1 (and the loop's last)

function shots(): Shot[] {
  const w = () => FILM!.world;
  /** the hook's action: g1 on his knees pushing the turf roll across the sidewalk, grinning; k = how far it's unrolled */
  const unroll = (f: Film, t: number, k: number) => {
    const r = w().roll;
    r.position.set(0.4, SIDEWALK + 0.01, 0.3);
    (r.children[0] as THREE.Mesh).scale.z = Math.max(0.02, k * 2.2);
    (r.children[0] as THREE.Mesh).position.z = k * 1.1;
    r.children[1].position.z = 0.25 + k * 2.2;
    f.put('g1', V(0.4, SIDEWALK, 0.3 + k * 2.2 - 0.35), { face: 'smirk', arms: 'grope', lean: 0.55, look: 0.6, bob: 3 * Math.sin(t * 7) });
  };
  /** the traffic drives along the avenue: near lane to +x, far lane to -x, wrapping round */
  const drive = (t: number) => {
    w().traffic.forEach((c, i) => {
      const dir = c.rotation.y === 0 ? 1 : -1;
      const speed = i === 7 ? 6 : 8 + (i % 3) * 2;
      const base = -40 + i * 13;
      c.position.x = ((base + dir * speed * t + 60) % 120 + 120) % 120 - 60;
    });
  };
  const cutDrive = (t: number) => w().cutTraffic.forEach((c, i) => { c.position.z = ((-4 + i * 7 + t * 7) % 24 + 24) % 24 - 6 + 0.0; });
  const S: Shot[] = [
    {
      // frame 1: low on the sidewalk, g1 unrolling a strip of fake turf, grinning, the shop's green front behind him
      id: 'hook: the grass shop',
      a: W.open, b: W.bank - 0.15, look: SHOPFRONT, aperture: 1.0, shutterMax: 0.4,
      cam: (t) => ({ pos: move(t, 0, W.bank, HOOK_CAM.pos, V(3.1, 1.5, 5.5), easeCam), tgt: move(t, 0, W.bank, HOOK_CAM.tgt, V(-0.2, 1.4, 0.5), easeCam), fov: 46 }),
      act: (t, f) => {
        unroll(f, t, 0.15 + 0.35 * easeOutCubic(remap(t, 0, W.bank)));
        f.put('g2', DOOR.clone().add(V(-1.4, 0, -0.2)), { face: 'smug', arms: 'cross', look: 0.5 });
        drive(t);
      },
    },
    {
      // "...by a bank.": the whip round: across the avenue, the Banco Central, traffic between
      id: 'by a bank',
      a: W.bank - 0.15, b: W.but, look: STREET, aperture: 0.3,
      cam: (t) => ({ pos: move(t, W.bank - 0.15, W.but, V(1.2, 1.5, 2.2), V(1.0, 1.6, 2.9), easeCamSettle), tgt: V(-1, 7.5, 26), fov: 50 }),
      act: (t, f) => {
        unroll(f, t, 0.5);
        drive(t);
      },
    },
    {
      // "But they weren't selling grass.": inside the shop: the boss with his feet up, a silent phone, turf rolls, the
      // turf curtain at the back. The camera pushes in through the open front
      id: 'not selling grass',
      a: W.but, b: W.brazil, look: SHOP_IN, aperture: 0.9,
      cam: (t) => ({ pos: move(t, W.but, W.brazil, V(0.6, 1.5, 0.8), V(0.3, 1.4, -1.2), easeCam), tgt: V(0.2, 1.1, -6.5), fov: 48 }),
      act: (t, f) => {
        f.put('g2', V(0.7, 0.05, -3.5), { face: 'smug', arms: 'cross', lean: -0.12, look: 0.4 });
        f.put('g1', V(1.3, 0.05, -5.6), { face: 'smirk', arms: 'hips', look: -0.6, emote: 'bulb', emoteK: smoothstep(W.but + 0.5, W.but + 0.8, t) });
      },
    },
    {
      // "Brazil, two thousand five.": the street from above the avenue: palms, cables, traffic, the shops, the bank
      id: 'brazil 2005: the street',
      a: W.brazil, b: W.sign, look: STREET, aperture: 0.2, hand: 0.3,
      cam: (t) => ({ pos: move(t, W.brazil, W.sign, V(-16, 6.2, 12.5), V(-10, 5.2, 10.5), easeCam), tgt: V(1, 2.4, 3), fov: 52 }),
      act: (t, f) => {
        w().van.visible = false; // QC v2: the parked van filled the foreground of this wide
        drive(t + 3);
        unroll(f, t, 0.5);
        f.put('n1', V(-7, SIDEWALK, 0.5), { face: 'neutral', arms: 'cross', look: 0.3 });
        f.put('n2', V(6.5, SIDEWALK, 0.7), { face: 'neutral', arms: 'down', walk: t * 1.5, look: -0.3 }, true);
      },
    },
    {
      // "The sign says Synthetic Grass.": the sign over the green front, pushed in on; g3 on the sidewalk below with a roll
      id: 'the sign',
      a: W.sign, b: W.every, look: SHOPFRONT, aperture: 0.7,
      cam: (t) => ({ pos: move(t, W.sign, W.every, V(-1.4, 1.5, 5.0), V(-0.9, 1.9, 4.0), easeCamSettle), tgt: V(0, 2.6, 0), fov: 50 }), // clear of the van and the traffic lane
      act: (t, f) => {
        drive(t);
        f.put('g3', DOOR.clone().add(V(0.9, 0, 0.6)), { face: 'smirk', arms: 'point', look: 0.3 });
        f.put('g2', DOOR.clone().add(V(-1.3, 0, 0.1)), { face: 'smug', arms: 'cross', look: 0.5 });
      },
    },
    {
      // "Every few days, sacks of sand leave the house.": g1 carries a sack out to the van; g3 heaves one in
      id: 'sacks leave the house',
      a: W.every, b: W.neighbors, look: SHOPFRONT, aperture: 0.9, shutterMax: 0.5,
      cam: (t) => ({ pos: move(t, W.every, W.neighbors, V(3.2, 1.0, 4.4), V(2.4, 1.3, 5.2), easeCam), tgt: move(t, W.every, W.neighbors, V(-0.6, 1.0, 1.4), V(-2.4, 1.1, 3.0), easeCam), fov: 46 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.every, W.neighbors - 0.2));
        const p = DOOR.clone().lerp(V(-2.5, 0, 3.3), k);
        f.put('g1', p, { face: 'determined', arms: 'raise', walk: k < 0.99 ? t * 2.2 : undefined, lean: -0.08, look: -0.4 }, true);
        w().carried.position.copy(p).add(V(0.0, 1.32, 0.12));
        f.put('g3', V(-3.4, 0, 3.4), { face: 'neutral', arms: 'up', look: 0.4 });
        drive(t);
      },
    },
    {
      // "The neighbors frown.": the bookseller in his doorway and the lady at the bakery, both frowning at the van
      id: 'the neighbors frown',
      a: W.neighbors, b: W.who, look: STREET, aperture: 1.0,
      cam: (t) => ({ pos: move(t, W.neighbors, W.who, V(-6.0, 1.45, 5.6), V(-6.4, 1.45, 4.8), easeCamSettle), tgt: V(-6.7, 1.15, 0.9), fov: 46 }),
      act: (t, f) => {
        f.put('n1', V(-7.2, SIDEWALK, 0.6), { face: 'angry', arms: 'cross', look: 0.7, emote: '?', emoteK: smoothstep(W.neighbors + 0.3, W.neighbors + 0.6, t) });
        f.put('n2', V(-6.2, SIDEWALK, 1.2), { face: 'worried', arms: 'hips', look: 0.6 }, true);
      },
    },
    {
      // '"Who buys fake grass downtown?"': the bookseller says it to her, shrugging at the shop
      id: 'who buys fake grass',
      a: W.who, b: W.because, look: STREET, aperture: 1.3,
      cam: (t) => ({ pos: move(t, W.who, W.because, V(-6.2, 1.5, 4.4), V(-6.5, 1.45, 3.8), easeCam), tgt: V(-6.75, 1.3, 0.9), fov: 44 }),
      act: (t, f) => {
        f.put('n1', V(-7.2, SIDEWALK, 0.6), { face: 'angry', arms: 'shrug', look: 0.8, talk: t < W.because - 0.1 ? mouth(t) : 0 });
        f.put('n2', V(-6.2, SIDEWALK, 1.2), { face: 'worried', arms: 'hips', look: -0.6 }, true);
      },
    },
    {
      // "Because four meters under a busy avenue,": the cutaway: the camera sinks through the avenue past its traffic,
      // down the cut face, to the lit tunnel
      id: 'four meters under the avenue',
      a: W.because, b: W.their, look: CUT_LOOK, aperture: 0.4, shutterMax: 0.5,
      cam: (t) => {
        const k = easeCam(remap(t, W.because, W.their));
        return { pos: cutP(lerp(13, 6.5, k), lerp(2.2, -2.6, k), lerp(9.5, 7.6, k)), tgt: cutP(0, lerp(0.0, -3.4, k), lerp(8.5, 7.0, k)), fov: 48 };
      },
      act: (t, f) => {
        cutDrive(t);
        f.put('g3', cutP(0.45, TUNNEL_Y + 0.02, 6 + (t - W.because) * 0.4), { face: 'determined', arms: 'grope', lean: 1.32, look: 0.4 }, true);
      },
    },
    {
      // "their tunnel is crawling toward the Central Bank's vault.": along the tunnel, the digger crawling toward the bank
      id: 'crawling toward the vault',
      a: W.their, b: W.three, look: TUNNEL, aperture: 0.8,
      cam: (t) => {
        const z = 7 + (t - W.their) * 1.8; // follows the digger
        const k = easeCam(remap(t, W.their, W.three));
        return { pos: cutP(lerp(4.0, 3.3, k), TUNNEL_Y + 0.85, z + 0.4), tgt: cutP(0, TUNNEL_Y + 0.35, z + 0.2), fov: 48 }; // v2: back far enough for the whole digger
      },
      act: (t, f) => {
        const z = 7 + (t - W.their) * 1.8;
        f.put('g3', cutP(0.45, TUNNEL_Y + 0.02, z), { face: 'determined', arms: 'grope', lean: 1.32, look: 0.4, bob: 4 * Math.sin(t * 9) }, true);
        const s = w().shovel; s.position.copy(cutP(0.5, TUNNEL_Y + 0.35, z + 0.9)); s.rotation.set(Math.PI / 2 + 0.2, 0, 0);
      },
    },
    {
      // "Three months of digging.": the back room filling with sacks; g1 drops another on the pile
      id: 'three months of digging',
      a: W.three, b: W.then, look: SHOP_IN, aperture: 0.8,
      cam: (t) => ({ pos: move(t, W.three, W.then, V(2.6, 1.8, -2.6), V(2.1, 1.5, -3.6), easeCamSettle), tgt: V(-0.8, 0.6, -7.6), fov: 48 }),
      act: (t, f) => {
        w().roomSacks.scale.y = 0.4 + 0.6 * easeOutCubic(remap(t, W.three, W.then));
        f.put('g1', V(0.6, 0.05, -6.6), { face: 'determined', arms: 'raise', look: -0.5 }, true);
        w().carried.position.set(0.6, 1.32, -6.5);
      },
    },
    {
      // "Then it hits a wall: a meter of steel and concrete.": the shovel clangs on the slab; the digger's shock; push up
      // to the concrete, rebar on the cut
      id: 'it hits a wall',
      a: W.then, b: W.and, look: TUNNEL, aperture: 1.1, shutterMax: 0.5,
      cam: (t) => {
        const k = easeCamSettle(remap(t, W.wall - 0.1, W.concrete));
        return { pos: cutP(lerp(2.6, 3.4, k), lerp(TUNNEL_Y + 0.7, TUNNEL_Y + 1.1, k), 24.3), tgt: cutP(0, lerp(TUNNEL_Y + 0.4, TUNNEL_Y + 0.7, k), 24.9), fov: 46 };
      },
      act: (t, f) => {
        const hit = t > W.wall - 0.05;
        const swing = hit ? 0 : Math.sin((t - W.then) * 9);
        f.put('g3', cutP(0.45, TUNNEL_Y + 0.02, 24.4), { face: hit ? 'shock' : 'determined', arms: 'hammer', phase: hit ? 0.9 : 0.5 + 0.5 * swing, lean: hit ? 1.1 : 1.25, look: 0.6, emote: hit ? '!' : undefined, emoteK: smoothstep(W.wall - 0.05, W.wall + 0.2, t), shake: hit && t < W.wall + 0.4 ? 6 * Math.sin(t * 60) : 0 }, true);
        const s = w().shovel; s.position.copy(cutP(0.5, TUNNEL_Y + 0.4, 25.3)); s.rotation.set(Math.PI / 2 - 0.4 + 0.3 * swing, 0, 0);
        const sp = w().spark;
        const sk = remap(t, W.wall - 0.05, W.wall + 0.25);
        sp.position.copy(sk > 0 && sk < 1 ? cutP(0.5, TUNNEL_Y + 0.45, 25.55) : V(0, -100, 0));
        sp.scale.setScalar(0.5 + 2.5 * sk);
        (sp.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - sk);
      },
    },
    {
      // "And the vault is only closed for one weekend.": inside the vault: the guard swings the round door shut on Friday
      id: 'closed one weekend',
      a: W.and, b: W.monday, look: VAULT_LOOK, aperture: 0.6,
      cam: (t) => ({ pos: move(t, W.and, W.monday, vaultP(-2.9, 1.7, -3.8), vaultP(-2.5, 1.55, -2.7), easeCam), tgt: vaultP(0.2, 1.4, 4.6), fov: 50 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.and + 0.2, W.weekend + 0.3));
        w().vaultDoor.rotation.y = lerp(-1.6, 0, k);
        f.put('gd', vaultP(-0.6, 0, 6.0 - 0.4 * k), { face: 'sleepy', arms: k < 0.95 ? 'knock' : 'down', look: 0.2 });
      },
    },
    {
      // "Monday, it opens.": from outside, the door swinging open, the guard and the manager in front of it
      id: 'monday it opens',
      a: W.monday, b: W.over, look: VAULT_LOOK, aperture: 0.7,
      cam: (t) => ({ pos: move(t, W.monday, W.over, vaultP(1.6, 1.7, 10.4), vaultP(1.0, 1.6, 9.2), easeCam), tgt: vaultP(-0.2, 1.3, 5), fov: 48 }),
      act: (t, f) => {
        const k = easeOutCubic(remap(t, W.monday + 0.1, W.over));
        w().vaultDoor.rotation.y = lerp(0, -1.7, k);
        f.put('gd', vaultP(-1.4, 0, 6.5), { face: k > 0.6 ? 'shock' : 'neutral', arms: 'knock', look: -0.3 });
        f.put('mg', vaultP(0.9, 0, 6.8), { face: k > 0.6 ? 'shock' : 'smug', arms: k > 0.6 ? 'flail' : 'cross', look: -0.4 }, true);
      },
    },
    {
      // "Over seventy million dollars in cash: gone.": the empty cages, the hole in the floor, the two of them aghast
      id: 'seventy million: gone',
      a: W.over, b: W.yousee, look: VAULT_LOOK, aperture: 0.6,
      cam: (t) => ({ pos: move(t, W.over, W.yousee, vaultP(2.8, 2.4, 3.6), vaultP(1.8, 1.4, 2.4), easeCamSettle), tgt: vaultP(0.3, 0.3, -0.4), fov: 48 }),
      act: (t, f) => {
        w().vaultDoor.rotation.y = -1.7;
        w().cash.count = 0;
        w().floorHole.visible = true;
        f.put('gd', vaultP(-1.8, 0, 1.9), { face: 'shock', arms: 'flail', look: 0.3, emote: '!', emoteK: smoothstep(W.over, W.over + 0.3, t) });
        f.put('mg', vaultP(1.6, 0, 1.4), { face: 'shock', arms: 'up', look: -0.6 }, true);
      },
    },
    {
      // "You see, a garden shop is supposed to move dirt.": the whole cross-section: the sacks travel up the shaft, through
      // the back room, out to the van at the kerb
      id: 'you see: dirt is the business',
      a: W.yousee, b: W.so, look: CUT_LOOK, aperture: 0.2,
      cam: (t) => ({ pos: move(t, W.yousee, W.so, cutP(17, 2.2, 3.0), cutP(14.5, 1.4, 1.2), easeCam), tgt: cutP(0, -1.6, -1.5), fov: 50 }),
      act: (t, f) => {
        cutDrive(t);
        w().cutSacks.forEach((g, i) => {
          const p = (((t - W.yousee) * 0.45 + i / 5) % 1 + 1) % 1;
          // tunnel (z -6 → -7.5), up the shaft, across the room, out to the van
          const pts = [V(0.35, TUNNEL_Y + 0.05, -2), V(0.35, TUNNEL_Y + 0.05, -7.5), V(0.35, 0.2, -7.5), V(0.35, 0.2, -1), V(0.35, 0.9, 3.0)];
          const seg = Math.min(3, Math.floor(p * 4)), u = p * 4 - seg;
          g.position.copy(pts[seg].clone().lerp(pts[seg + 1], u));
        });
        f.put('g1', cutP(0.5, 0.18, -2.6), { face: 'smirk', arms: 'raise', look: 0.5 }, true);
        f.put('g3', cutP(0.5, TUNNEL_Y + 0.02, -5.5), { face: 'determined', arms: 'grope', lean: 1.25, look: 0.3 }, true);
      },
    },
    {
      // "So every sack from the tunnel looked like business.": the street: g1 swings a sack into the van; the bookseller,
      // frowning before, now nods along
      id: 'looked like business',
      a: W.so, b: W.three2, look: SHOPFRONT, aperture: 0.8,
      cam: (t) => ({ pos: move(t, W.so, W.three2, V(-8.6, 1.5, 4.4), V(-7.8, 1.4, 4.0), easeCam), tgt: V(-2.8, 1.1, 2.9), fov: 46 }), // QC v2: off the power pole's line
      act: (t, f) => {
        const k = remap(t, W.so, W.so + 1.2);
        f.put('g1', V(-2.4, 0, 3.6), { face: 'smirk', arms: k < 1 ? 'raise' : 'down', look: -0.3 }, true);
        w().carried.position.copy(V(-2.4, 1.32, 3.7)).lerp(V(-2.8, 0.9, 4.3), easeInOutSine(k));
        f.put('n1', V(-7.2, SIDEWALK, 0.6), { face: 'neutral', arms: 'down', look: 0.6, bob: 4 * Math.abs(Math.sin(t * 4)) });
        f.put('g3', V(-4.2, SIDEWALK, 2.2), { face: 'smirk', arms: 'hips', look: 0.2 });
      },
    },
    {
      // "Three months of perfect hiding.": Saturday dawn: the same sacks out of the same door, one gaping with cash
      id: 'perfect hiding (dawn)',
      a: W.three2, b: W.then2, look: DAWN, aperture: 0.8,
      cam: (t) => ({ pos: move(t, W.three2, W.then2, V(3.0, 1.4, 5.0), V(2.4, 1.4, 4.4), easeCamSettle), tgt: V(-1.6, 1.0, 2.2), fov: 48 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.three2, W.then2));
        const p = DOOR.clone().lerp(V(-2.5, 0, 3.3), k);
        f.put('g2', p, { face: 'smug', arms: 'raise', walk: t * 2, look: -0.4 }, true);
        w().carried.position.copy(p).add(V(0, 1.32, 0.12));
        f.put('g1', V(-2.8, 0, 3.4), { face: 'smirk', arms: 'up', look: 0.3 });
      },
    },
    {
      // "Then, that same day, they buy eleven cars.": the dealership: eleven pickups under bunting, the boss pointing
      // down the row, the dealer beaming
      id: 'eleven cars',
      a: W.then2, b: W.incash, look: LOT_LOOK, aperture: 0.3,
      cam: (t) => ({ pos: move(t, W.then2, W.incash, lotP(7.6, 1.8, 2.2), lotP(5.6, 1.6, 1.2), easeCam), tgt: lotP(1.0, 1.0, -5), fov: 50 }),
      act: (t, f) => {
        f.put('g2', lotP(3.2, 0, -2.6), { face: 'smug', arms: 'point', look: -0.6 }, true);
        f.put('dl', lotP(5.0, 0, -2.4), { face: 'laugh', arms: 'coin', look: -0.3, coinMark: 'R$' });
        f.put('g1', lotP(1.6, 0, -3.4), { face: 'smirk', arms: 'hips', look: -0.4 }, true);
      },
    },
    {
      // "In cash.": the boss slaps brick after brick of R$50s on the desk; the dealer's eyes pop
      id: 'in cash',
      a: W.incash, b: W.notbad, look: LOT_LOOK, aperture: 1.2, shutterMax: 0.5,
      cam: (t) => ({ pos: move(t, W.incash, W.notbad, lotP(4.9, 1.45, 0.6), lotP(4.6, 1.35, 0.1), easeCamSettle), tgt: lotP(4.0, 1.0, -1.5), fov: 44 }),
      act: (t, f) => {
        const n = Math.min(9, Math.floor(remap(t, W.incash, W.notbad - 0.2) * 9) + 1);
        w().deskCash.children.forEach((c, i) => { c.visible = i < n; });
        f.put('g2', lotP(3.0, 0, -1.2), { face: 'smug', arms: 'hammer', phase: (t * 4) % 1, look: 0.4 });
        f.put('dl', lotP(5.1, 0, -1.9), { face: 'shock', arms: 'up', look: -0.5, shake: 3 * Math.sin(t * 50), emote: '!', emoteK: smoothstep(W.incash + 0.1, W.incash + 0.35, t) }, true);
      },
    },
    {
      // "Not bad for a grass shop that wasn't selling grass.": back to frame 1 exactly (the loop)
      id: 'loop: not selling grass',
      a: W.notbad, b: W.end, look: SHOPFRONT, aperture: 1.0,
      cam: (t) => {
        const k = easeCam(remap(t, W.notbad, W.end));
        return { pos: V(3.0, 1.3, 4.4).lerp(HOOK_CAM.pos, k), tgt: V(0.0, 1.2, 0.5).lerp(HOOK_CAM.tgt, k), fov: 46 };
      },
      act: (t, f) => {
        unroll(f, t, 0.15 * smoothstep(W.end - 0.6, W.end, t) + 0.5 * (1 - smoothstep(W.end - 0.6, W.end, t)));
        f.put('g2', DOOR.clone().add(V(-1.4, 0, -0.2)), { face: 'smug', arms: 'cross', look: 0.5 });
        drive(t);
      },
    },
  ];
  // every shot starts from the same resting world, then moves what it needs
  for (const s of S) {
    const act = s.act;
    s.act = (t, f) => {
      const ww = f.world;
      ww.carried.position.set(0, -100, 0);
      ww.roll.position.set(0, -100, 0);
      ww.shovel.position.set(0, -100, 0);
      ww.spark.position.set(0, -100, 0);
      ww.vaultDoor.rotation.y = 0;
      ww.van.visible = true;
      ww.cash.count = 700;
      ww.floorHole.visible = false;
      ww.cutCash.visible = false;
      ww.roomSacks.scale.y = 1;
      ww.deskCash.children.forEach((c) => { c.visible = true; });
      act?.(t, f);
    };
  }
  joinAt(S, 'hook', W.bank - 0.15, 0.7, 0, true); // the whip round to the bank, turning on the short arc (a slid aim passed under the lens: black and white frames)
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
type Who = 'g1' | 'g2' | 'g3' | 'n1' | 'n2' | 'gd' | 'mg' | 'dl';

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
      // Doc Zap's cast for this story: the gang in the fake company's green polos, the bookseller and the lady from the
      // bakery, the bank's guard and manager, the car dealer in a loud shirt
      g1: new Actor({ body: '#2f9a3a', shirt: '#f4f2ec', hat: 'cap', hatColor: '#1f7a2a', hatStripes: '#f4f2ec', hair: '#3a2416', mustache: true, height: 1.52, seed: 41 }),
      g2: new Actor({ body: '#2f9a3a', shirt: '#f4f2ec', hat: 'none', hatColor: '#000000', hair: '#1a1210', mustache: true, belly: 0.3, height: 1.55, seed: 42 }),
      g3: new Actor({ body: '#d8c8a0', shirt: '#e8dcc0', hat: 'beanie', hatColor: '#c8302a', hair: '#2a1a12', blush: true, height: 1.48, seed: 43 }),
      n1: new Actor({ body: '#8a6a4a', shirt: '#e8e0d0', hat: 'flatcap', hatColor: '#5a4a3a', hair: '#9a9a9a', mustache: true, waistcoat: true, height: 1.5, seed: 44 }),
      n2: new Actor({ body: '#e86aa0', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#2a1a12', dress: '#f0a0c0', apron: '#ffffff', blush: true, height: 1.45, seed: 45 }),
      gd: new Actor({ body: '#2a3a5a', shirt: '#e8ecf0', hat: 'cap', hatColor: '#1a2a4a', hair: '#2a1a12', height: 1.52, seed: 46 }),
      mg: new Actor({ body: '#3a3a42', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#8a8a8a', belly: 0.35, height: 1.5, seed: 47 }),
      dl: new Actor({ body: '#f0b020', shirt: '#f4f2ec', hat: 'none', hatColor: '#000000', hair: '#1a1a1a', mustache: true, belly: 0.4, height: 1.52, seed: 48 }),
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
    // v2 (1v1 vs Rick's): a warm pool of light on whatever the camera looks at, so the subject glows and the edges fall
    // off (his corners/centre brightness 0.23-0.39 against our 0.6-1.0)
    const toCam = cam.pos.clone().sub(cam.tgt).normalize();
    w.lampLight.position.copy(cam.tgt).addScaledVector(toCam, 1.6).add(V(0.4, 1.6, 0));
    w.lampLight.distance = 9; w.lampLight.decay = 1.6;
    w.lampLight.color.set(look.lamp > 1.2 ? '#ffb060' : '#ffd8a0');
    w.lampLight.intensity = look.lamp > 1.2 ? 14 : 7;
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
