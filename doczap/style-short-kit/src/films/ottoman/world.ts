// The Ottoman ships film's sets (Doc Zap, Dec 2026): the Galata hill with a greased log road over it, the Golden Horn's
// water, the great chain on floats across its mouth, the city's sea walls on the far shore, the Ottoman camp, the fleet,
// and a small museum room for the last line. Units are metres, y is up. The road runs along z: from the Bosporus side
// (z = +34) over the hill's top (z = 14) down to the Golden Horn shore (z = -2). The city is across the water at z = -58.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';
import { dressHill } from './dress';

const R = rng(1453);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Towards the sun: low and warm from the west (screen left, slightly behind the hill), late afternoon. */
export const SUN_DIR = V(-0.62, 0.42, -0.66).normalize();
/** Towards the moon (night looks): behind the city. */
export const MOON_DIR = V(0.3, 0.55, -0.78).normalize();
export const MOON_SKY = V(0.25, 0.3, -0.92).normalize();

/** The ground's height: a long hill along z (the road's line is x = 0), the shore dropping under the water at z < 0. */
export function H(x: number, z: number) {
  const hill = 9 * Math.exp(-((z - 14) ** 2) / 120 - (x * x) / 700);
  const shore = z < 2 ? -1.6 * Math.min(1, (2 - z) / 6) : 0;
  return 0.25 + hill + shore;
}
/** A point on the log road at z (on top of the logs). */
export function road(z: number) {
  return V(0, H(0, z) + 0.22, z);
}
/** The road's slope angle at z (radians, positive = climbing towards -z). */
export function roadPitch(z: number) {
  const d = 0.4;
  return Math.atan2(H(0, z - d) - H(0, z + d), 2 * d);
}

// spots the shots aim at
export const SULTAN_SPOT = V(-7.5, 0, 3.2); // on the shore by the camp, the hill to his right
export const WALL_SPOT = V(-1, 10.6, -55.2); // between two towers (x -10 and 6) // on top of the sea wall, the defenders' walk
export const CHAIN_MID = V(36, 0, -30);
export const MUSEUM = V(300, 0, 0); // the museum room is far away from everything
export const CITY_VIEW = V(0, 4, -56);

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, R);
  return mesh(g, m, parent, x, y, z);
}

// ---------------------------------------------------------------- a galley
const hullWood = paint('wood', { base: '#6b3f24', seed: 31, grime: 0.1 });
const deckWood = paint('wood', { base: '#a07448', seed: 32, grime: 0 });
const sailRed = new THREE.MeshStandardMaterial({ color: '#b8322a', roughness: 0.85, side: THREE.DoubleSide });
const sailCream = new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.9, side: THREE.DoubleSide });
const darkWood = new THREE.MeshStandardMaterial({ color: '#3a2416', roughness: 0.8 });
const gold = new THREE.MeshStandardMaterial({ color: '#d4a640', roughness: 0.35, metalness: 0.6 });

/** A long, low Ottoman galley, about 14 m: a hull with a raised stern, a deck, oars, one mast with a lateen sail.
 *  It points along -z (bow at -z). Origin at the keel's middle. */
export function galley(seed = 0, red = true) {
  const g = new THREE.Group();
  const L = 14;
  const prof = new THREE.Shape();
  prof.moveTo(-L / 2, 0.9); // bow tip (at -z after rotation), raised
  prof.quadraticCurveTo(-L / 2 + 1.2, 0.0, -L / 2 + 3, 0.0);
  prof.lineTo(L / 2 - 2.5, 0.0);
  prof.quadraticCurveTo(L / 2, 0.1, L / 2 + 0.3, 1.9); // the stern sweeps up
  prof.lineTo(L / 2 - 0.4, 2.0);
  prof.lineTo(L / 2 - 1.2, 1.3);
  prof.lineTo(-L / 2 + 1.0, 1.3);
  prof.closePath();
  const hg = new THREE.ExtrudeGeometry(prof, { depth: 2.6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 10 });
  hg.translate(0, 0, -1.3);
  hg.rotateY(-Math.PI / 2); // shape x -> world +z: the bow (shape x = -L/2) ends at -z
  // shape it like a boat, not a box: narrow towards bow and stern, and in towards the keel
  {
    const pa = hg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const z = pa.getZ(i), y = pa.getY(i);
      const end = Math.min(1, Math.abs(z) / (L / 2 + 0.3));
      const keel = 0.45 + 0.55 * Math.min(1, Math.max(0, y) / 1.3);
      pa.setX(i, pa.getX(i) * (1 - 0.8 * end ** 2.2) * keel);
    }
    hg.computeVertexNormals();
  }
  const hull = mesh(hg, hullWood, g);
  hull.scale.set(1, 1, 1);
  // the deck
  box(2.4, 0.12, L - 3, deckWood, g, 0, 1.32, 0.3);
  // a gold rail stripe along each side
  for (const s of [-1, 1]) box(0.08, 0.14, L - 2.5, gold, g, s * 1.62, 1.18, 0.3);
  // oars: a row each side, angled down into the water
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const o = box(0.08, 0.08, 4.2, darkWood, g, s * 2.6, 0.75, -4.5 + i * 1.1);
      o.rotation.y = (s * Math.PI) / 2;
      o.rotation.z = s * 0.45;
    }
  // the stern cabin
  box(2.0, 1.0, 2.0, darkWood, g, 0, 1.9, L / 2 - 2.2);
  box(2.2, 0.12, 2.2, gold, g, 0, 2.45, L / 2 - 2.2);
  // the mast and a lateen sail (a tilted triangle on a long yard)
  mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 10), darkWood, g, 0, 5.3, -1.5);
  const yard = mesh(new THREE.CylinderGeometry(0.07, 0.07, 10, 8), darkWood, g, 0, 8.2, -1.2);
  yard.rotation.x = 1.05;
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0, 9.2);
  tri.lineTo(-5.2, 0.6);
  tri.closePath();
  const sail = mesh(new THREE.ShapeGeometry(tri), red ? sailRed : sailCream, g, 0.05, 3.6, -5.2);
  sail.rotation.y = Math.PI / 2;
  sail.rotation.x = -0.52;
  // a pennant at the masthead
  const pen = mesh(new THREE.PlaneGeometry(1.4, 0.45), sailRed, g, 0, 9.6, -0.8, false);
  pen.rotation.y = Math.PI / 2;
  g.userData.seed = seed;
  return g;
}

function tent(parent: THREE.Object3D, x: number, z: number, s: number, col: string, stripe: string) {
  const g = new THREE.Group();
  g.position.set(x, H(x, z), z);
  parent.add(g);
  const tex = canvasTexture(256, 128, (c) => {
    c.fillStyle = col;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = stripe;
    for (let i = 0; i < 256; i += 32) c.fillRect(i, 0, 14, 128);
    c.fillRect(0, 108, 256, 20);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  mesh(new THREE.CylinderGeometry(s, s, s * 0.9, 18, 1, true), m, g, 0, s * 0.45, 0);
  mesh(new THREE.ConeGeometry(s * 1.08, s * 0.95, 18), m, g, 0, s * 0.9 + s * 0.47, 0);
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), darkWood, g, 0, s * 1.9 + 0.3, 0);
  const flag = mesh(new THREE.PlaneGeometry(0.7, 0.4), sailRed, g, 0.35, s * 1.9 + 0.55, 0, false);
  flag.rotation.y = 0.3;
}

export interface World {
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  /** three galleys the shots move along the road (shipOnRoad) */
  roadShips: THREE.Group[];
  /** the Ottoman ships inside the harbour, behind the chain: hidden until the morning of April 22 */
  insideFleet: THREE.Group;
  /** ships lined up along the road for the "about seventy" wide */
  roadLine: THREE.Group;
  water: THREE.Mesh;
  greaseMat: THREE.MeshStandardMaterial;
}

/** Put a road ship at road z (its keel on the logs, pitched with the slope). */
export function shipOnRoad(s: THREE.Group, z: number) {
  const p = road(z);
  s.position.set(p.x, p.y - 0.05, z);
  s.rotation.set(roadPitch(z), 0, 0); // bow (-z) up the slope (was negated: bow buried, stern in the air)
  s.visible = true;
}

export function buildWorld(scene: THREE.Scene, camPts: THREE.Vector3[] = []): World {
  const root = new THREE.Group();
  scene.add(root);

  // ---------------- the ground: a heightfield with the hill, grass on top, sand at the shore
  const N = 160;
  const tg = new THREE.PlaneGeometry(200, 160, N, N);
  tg.rotateX(-Math.PI / 2);
  tg.translate(-10, 0, 62); // spans z from -18 to 142
  const pos = tg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + (R() - 0.5) * 0.08);
  tg.computeVertexNormals();
  planeUVs(tg, 200, 160);
  mesh(tg, paint('grass', { seed: 3, grime: 0, tint: '#f0f4b0' }), root, 0, 0, 0, false);
  // far shore under the city
  const fs = new THREE.PlaneGeometry(260, 60);
  fs.rotateX(-Math.PI / 2);
  planeUVs(fs, 260, 60);
  mesh(fs, paint('slabs', { base: '#b8a684', seed: 4, grime: 0.2 }), root, 0, 0.6, -86, false);

  // ---------------- the water: the Golden Horn and the Bosporus beyond the chain
  const wg = new THREE.PlaneGeometry(600, 400, 1, 1);
  wg.rotateX(-Math.PI / 2);
  const waterTex = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#2b6f96';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(10,40,70,0.18)';
      const x = R() * 512;
      const y = R() * 512;
      c.fillRect(x, y, 10 + R() * 30, 2);
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(40, 26);
  const water = mesh(wg, new THREE.MeshStandardMaterial({ map: waterTex, color: '#7fb8d8', roughness: 0.12, metalness: 0.1 }), root, 0, 0, -60, false);

  // ---------------- the greased log road over the hill
  const logM = paint('wood', { base: '#7a5236', seed: 41, grime: 0 });
  const greaseMat = new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.12, metalness: 0.15 }); // the grease shine
  const logG = new THREE.CylinderGeometry(0.16, 0.16, 4.2, 10);
  logG.rotateZ(Math.PI / 2);
  for (let z = -1; z <= 34; z += 0.62) {
    const p = road(z);
    const l = mesh(logG, R() < 0.35 || (z > 16.5 && z < 20.5) ? greaseMat : logM, root, (R() - 0.5) * 0.15, p.y - 0.2, z);
    l.rotation.y = (R() - 0.5) * 0.06;
    l.rotation.x = -roadPitch(z);
  }
  // grease buckets and a pile of spare logs beside the road
  for (const [x, z] of [[2.8, 6], [3.1, 9.5], [-2.9, 4.5]]) {
    const p = H(x, z);
    mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), darkWood, root, x, p + 0.25, z);
    mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), greaseMat, root, x, p + 0.5, z);
  }
  for (let i = 0; i < 9; i++) {
    const l = mesh(logG, logM, root, -4.2, H(-4.2, 7) + 0.18 + Math.floor(i / 4) * 0.3, 7 + (i % 4) * 0.34 - 0.5);
    l.rotation.y = Math.PI / 2;
  }

  // ---------------- the camp: striped tents on the near shore, left of the road
  for (const [x, z, s, c, st] of [
    [-14, 6, 1.5, '#f2e8d4', '#b8322a'],
    [-19, 9, 1.9, '#b8322a', '#f2e8d4'],
    [-11, 11, 1.3, '#2e6b4f', '#f2e8d4'],
    [-24, 4, 1.6, '#f2e8d4', '#2e6b4f'],
    [-17, 14, 1.4, '#f2e8d4', '#b8322a'],
    [-27, 12, 2.0, '#b8322a', '#d4a640'],
  ] as [number, number, number, string, string][])
    tent(root, x, z, s, c, st);

  // ---------------- round 4: dress the hill like the reference sets (tufts, flowers, stones, bushes, trees, props)
  const TENTS = [[-14, 6, 2.6], [-19, 9, 3], [-11, 11, 2.4], [-24, 4, 2.7], [-17, 14, 2.5], [-27, 12, 3.1]];
  dressHill(root, H, {
    roadHalf: 2.9,
    avoid: (x, z) =>
      camPts.some((c) => c.y - H(c.x, c.z) < 5 && Math.hypot(x - c.x, z - c.z) < 3.2) ||
      Math.hypot(x - SULTAN_SPOT.x + 1.2, z - SULTAN_SPOT.z) < 4.2 || TENTS.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r) || z < 1.5,
  });

  // ---------------- the city across the water: sea walls with towers, roofs and a great dome behind
  const city = new THREE.Group();
  root.add(city);
  const stone = paint('stone', { base: '#c9b48e', seed: 51, grime: 0.35 });
  const brick = paint('brick', { base: '#a8604a', seed: 52, grime: 0.15 });
  const tiles = paint('tiles', { base: '#9a4a34', seed: 53, grime: 0, rotate: true });
  const wallZ = -56;
  box(200, 10, 3, stone, city, 0, 5, wallZ);
  for (let x = -96; x <= 96; x += 2.2) box(1.1, 1.0, 0.45, stone, city, x, 10.5, wallZ + 1.3); // crenellations on the outer face only: the walk stays clear
  for (let x = -90; x <= 90; x += 16) {
    box(5.5, 15, 5.5, stone, city, x, 7.5, wallZ + 0.4);
    for (const dx of [-2, 0, 2]) box(1.1, 1.0, 5.6, stone, city, x + dx, 15.5, wallZ + 0.4);
    box(5.6, 0.5, 5.6, brick, city, x, 12, wallZ + 0.4); // a brick band
  }
  // round 4: detail like the reference castles. Arrow slits on every tower, banners on the sea wall, timber hoardings,
  // windows and chimneys on the houses, cypresses in the gardens, and the wall walk dressed (barrels, spears, torches)
  const slitM = new THREE.MeshStandardMaterial({ color: '#2a2024', roughness: 1 });
  const banner = (col: string, trim: string) =>
    new THREE.MeshStandardMaterial({ map: canvasTexture(128, 384, (c) => {
      c.fillStyle = col; c.fillRect(0, 0, 128, 384);
      c.fillStyle = trim; c.fillRect(0, 0, 128, 22); c.fillRect(10, 22, 10, 362); c.fillRect(108, 22, 10, 362);
      c.beginPath(); c.moveTo(0, 384); c.lineTo(64, 330); c.lineTo(128, 384); c.closePath(); c.fillStyle = 'rgba(0,0,0,1)';
      c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = trim; c.beginPath(); c.arc(64, 150, 26, 0, 6.3); c.fill();
    }), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const banners = [banner('#7a2a6a', '#e8c050'), banner('#b8322a', '#e8c050')];
  for (let x = -90; x <= 90; x += 16) {
    for (const y of [5, 9, 13]) for (const dx of [-1.2, 1.2]) box(0.35, 1.0, 0.1, slitM, city, x + dx, y, wallZ + 3.2);
    const b = mesh(new THREE.PlaneGeometry(2.0, 5.6), banners[Math.round(Math.abs(x + 90) / 16) % 2], city, x + 8, 7.0, wallZ + 1.56, false);
    b.rotation.y = 0;
  }
  const timber = paint('wood', { base: '#7a5236', seed: 54, grime: 0.1 });
  for (let x = -88; x <= 88; x += 16) {
    // a timber hoarding (a roofed wooden gallery) on every other stretch
    if (Math.round(Math.abs(x + 88) / 16) % 2 === 0) continue;
    if (Math.abs(x + 8 - WALL_SPOT.x) < 20) continue; // keep the defenders' stretch open (cameras stand there)
    box(7, 1.6, 1.2, timber, city, x + 8, 11.4, wallZ + 2.0);
    const rf = box(7.4, 0.15, 1.8, tiles, city, x + 8, 12.35, wallZ + 2.0);
    rf.rotation.x = 0.35;
  }
  // house windows (dark panes in light frames) and chimneys
  const winM = new THREE.MeshStandardMaterial({ color: '#3a2a30', roughness: 0.4 });
  const frameM = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.8 });
  const housePal = ['#e8d2a8', '#d8a878', '#f0e0c0', '#c88a64', '#e0c090', '#d4b8a0'];
  for (let i = 0; i < 70; i++) {
    const x = -95 + R() * 190;
    const z = wallZ - 7 - R() * 34;
    const h = 5 + R() * 6;
    const w = 4 + R() * 4;
    box(w, h, 4, new THREE.MeshStandardMaterial({ color: housePal[i % housePal.length], roughness: 0.9 }), city, x, h / 2 + 0.6, z);
    const roof = mesh(new THREE.ConeGeometry(w * 0.78, 2.4, 4), tiles, city, x, h + 1.8, z);
    roof.rotation.y = Math.PI / 4;
    for (let r = 0; r < Math.floor(h / 2.6); r++)
      for (let k = 0; k < Math.floor(w / 1.6); k++) {
        const wx = x - w / 2 + 0.9 + k * 1.6;
        box(0.75, 1.0, 0.06, frameM, city, wx, 2.0 + r * 2.6, z + 2.02);
        box(0.55, 0.8, 0.08, winM, city, wx, 2.0 + r * 2.6, z + 2.04);
      }
    if (R() < 0.5) box(0.5, 1.6, 0.5, brick, city, x + w * 0.25, h + 2.4, z);
  }
  // garden cypresses between the houses
  const cypM = new THREE.MeshStandardMaterial({ color: '#3a6a3a', roughness: 0.9 });
  for (let i = 0; i < 30; i++) {
    const x = -90 + R() * 180;
    const z = wallZ - 6 - R() * 36;
    const c = mesh(new THREE.ConeGeometry(0.9, 7, 12), cypM, city, x, 4.2, z);
    c.scale.setScalar(0.8 + R() * 0.5);
  }
  // the defenders' wall walk: barrels, a crate stack, a spear rack, torches on posts (clear of x -3.5..1.5, where they stand)
  const walkY = 10;
  const wz = wallZ - 1.0;
  const barrelM = paint('wood', { base: '#8a5a34', seed: 55, grime: 0.1 });
  const ironB = new THREE.MeshStandardMaterial({ color: '#3a3a40', roughness: 0.5 });
  for (const bx of [-8.5, -7.7, 4.2, 9.5]) {
    const b = mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.9, 14), barrelM, city, bx, walkY + 0.45, wz - 0.1);
    for (const hy of [-0.28, 0.28]) {
      const ring = mesh(new THREE.TorusGeometry(0.335, 0.025, 6, 20), ironB, city, bx, walkY + 0.45 + hy, wz - 0.1);
      ring.rotation.x = Math.PI / 2;
    }
    b.rotation.y = bx;
  }
  box(0.8, 0.7, 0.8, barrelM, city, 6.0, walkY + 0.35, wz - 0.2);
  box(0.7, 0.6, 0.7, barrelM, city, 6.1, walkY + 1.0, wz - 0.2);
  for (let k = 0; k < 6; k++) {
    const sp = mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), timber, city, -5.6 + k * 0.18, walkY + 1.2, wz - 0.3);
    sp.rotation.z = 0.08;
    mesh(new THREE.ConeGeometry(0.06, 0.25, 6), ironB, city, -5.6 + k * 0.18 + 0.1, walkY + 2.5, wz - 0.3);
  }
  box(1.4, 0.1, 0.2, timber, city, -5.15, walkY + 1.4, wz - 0.3);
  const flameM = new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff9020', emissiveIntensity: 3 });
  for (const tx of [-11, 3, 12]) {
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 6), timber, city, tx, walkY + 0.8, wz - 0.4);
    mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.25, 8), ironB, city, tx, walkY + 1.7, wz - 0.4);
    mesh(new THREE.ConeGeometry(0.12, 0.35, 8), flameM, city, tx, walkY + 1.98, wz - 0.4, false);
  }

  // the great dome on its drum
  const domeM = new THREE.MeshStandardMaterial({ color: '#b9a98a', roughness: 0.6 });
  box(34, 18, 30, stone, city, 8, 9.6, wallZ - 32);
  mesh(new THREE.CylinderGeometry(13, 13, 5, 40), stone, city, 8, 21, wallZ - 32);
  mesh(new THREE.SphereGeometry(13, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), domeM, city, 8, 23.5, wallZ - 32);
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(7, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeM, city, 8 + sx * 15, 18.6, wallZ - 32);

  // ---------------- the great chain on wooden floats across the harbour's mouth (along z at x = 36)
  const ironM = new THREE.MeshStandardMaterial({ color: '#2a2628', roughness: 0.45, metalness: 0.7 });
  const floatM = paint('wood', { base: '#8a5a34', seed: 61, grime: 0 });
  const linkG = new THREE.TorusGeometry(0.32, 0.09, 8, 16);
  for (let z = -54; z <= -3; z += 2.4) {
    const f = mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 14), floatM, root, 36, 0.15, z);
    f.rotation.z = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const l = mesh(linkG, ironM, root, 36, 0.55 - Math.sin((k / 4) * Math.PI) * 0.35, z + 0.6 + k * 0.45);
      l.rotation.y = k % 2 ? Math.PI / 2 : 0;
    }
  }
  // the chain's towers at both ends
  box(5, 12, 5, stone, root, 36, 6, -58);
  box(4, 7, 4, stone, root, 36, 3.5, -1);

  // ---------------- the fleet outside the chain (the Bosporus side, x > 40), and the ships that end up inside
  for (let i = 0; i < 8; i++) {
    const s = galley(i, i % 3 !== 0);
    s.position.set(48 + (i % 4) * 9 + R() * 2, -0.25, -12 - Math.floor(i / 4) * 18 - R() * 4);
    s.rotation.y = -0.3 + R() * 0.6;
    root.add(s);
  }
  const insideFleet = new THREE.Group();
  root.add(insideFleet);
  for (let i = 0; i < 10; i++) {
    const s = galley(20 + i, i % 2 === 0);
    s.position.set(-30 + (i % 5) * 11 + R() * 2, -0.25, -14 - Math.floor(i / 5) * 12 - R() * 3);
    s.rotation.y = 0.4 + R() * 0.4;
    insideFleet.add(s);
  }
  insideFleet.visible = false;

  // ---------------- three ships for the shots to move along the road, and a line of them for the wide
  const roadShips = [0, 1, 2].map((i) => {
    const s = galley(40 + i, i !== 1);
    s.visible = false;
    root.add(s);
    return s;
  });
  const roadLine = new THREE.Group();
  root.add(roadLine);
  for (let i = 0; i < 4; i++) {
    const s = galley(50 + i, i % 2 === 0);
    shipOnRoad(s, 34 - i * 14); // a hull is 14 m long: one hull length apart, never overlapping
    roadLine.add(s);
  }
  roadLine.visible = false;

  // ---------------- the museum room (for the last line): dark walls, a plinth, the chain's links on it, a spotlight
  const room = new THREE.Group();
  room.position.copy(MUSEUM);
  root.add(room);
  const wallM = paint('plaster', { base: '#9a3a34', seed: 71, grime: 0.05 }); // round 4: a warm red gallery, lit, not a dark box
  box(12, 6, 0.3, wallM, room, 0, 3, -4);
  box(0.3, 6, 10, wallM, room, -6, 3, 0);
  box(0.3, 6, 10, wallM, room, 6, 3, 0);
  box(12, 0.2, 10, paint('tiles', { base: '#5a4a3e', seed: 72, grime: 0 }), room, 0, 0, 0);
  box(4.2, 0.9, 1.6, new THREE.MeshStandardMaterial({ color: '#1e1a20', roughness: 0.5 }), room, 0, 0.45, -1.5);
  for (let k = 0; k < 9; k++) {
    const l = mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), ironM, room, -1.6 + k * 0.4, 0.98, -1.5);
    l.rotation.x = k % 2 ? Math.PI / 2 : 0;
  }
  const plaque = canvasTexture(512, 160, (c) => {
    c.fillStyle = '#d8c69a';
    c.fillRect(0, 0, 512, 160);
    c.fillStyle = '#2a2018';
    c.font = 'bold 40px Inter';
    c.textAlign = 'center';
    c.fillText('GOLDEN HORN CHAIN', 256, 75);
    c.font = '34px Inter';
    c.fillText('1453', 256, 128);
  });
  mesh(new THREE.PlaneGeometry(1.2, 0.38), new THREE.MeshStandardMaterial({ map: plaque, roughness: 0.6 }), room, 0, 0.55, -0.69, false);
  // gallery dressing: gold picture frames with painted ships, a rope barrier on brass posts, a wainscot, ceiling lamps
  const goldM = new THREE.MeshStandardMaterial({ color: '#d4a640', roughness: 0.35, metalness: 0.6 });
  box(12, 1.1, 0.12, paint('wood', { base: '#5a3424', seed: 73, grime: 0 }), room, 0, 0.55, -3.8);
  for (const [fx, fy, fw, fh, sea] of [[-3.6, 3.1, 2.2, 1.6, '#3a7ab0'], [3.6, 3.1, 2.2, 1.6, '#c87a40'], [0, 3.9, 1.6, 1.1, '#5a9ac8']] as [number, number, number, number, string][]) {
    box(fw + 0.24, fh + 0.24, 0.08, goldM, room, fx, fy, -3.8);
    const art = canvasTexture(256, 180, (c) => {
      const gd = c.createLinearGradient(0, 0, 0, 180); gd.addColorStop(0, '#f0d8a8'); gd.addColorStop(0.55, sea); gd.addColorStop(1, '#203a5a');
      c.fillStyle = gd; c.fillRect(0, 0, 256, 180);
      c.fillStyle = '#4a2a1a'; c.beginPath(); c.moveTo(60, 120); c.lineTo(200, 120); c.lineTo(180, 140); c.lineTo(80, 140); c.fill();
      c.fillStyle = '#f4ecd8'; c.beginPath(); c.moveTo(130, 40); c.lineTo(130, 118); c.lineTo(80, 112); c.fill();
    });
    mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ map: art, roughness: 0.7 }), room, fx, fy, -3.74, false);
  }
  const brass = new THREE.MeshStandardMaterial({ color: '#c8a050', roughness: 0.3, metalness: 0.7 });
  const ropeM = new THREE.MeshStandardMaterial({ color: '#8a1e24', roughness: 0.7 });
  for (const px of [-2.6, 2.6]) {
    mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.0, 10), brass, room, px, 0.6, 0.4);
    mesh(new THREE.SphereGeometry(0.08, 10, 8), brass, room, px, 1.12, 0.4);
  }
  for (const lx of [-3.5, 3.5]) {
    const lamp = new THREE.PointLight('#ffcf90', 9, 9, 2);
    lamp.position.copy(MUSEUM).add(V(lx, 4.6, -2.6));
    scene.add(lamp);
    mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffd090', emissiveIntensity: 2 }), room, lx, 4.6, -3.4, false);
  }
  const spot = new THREE.SpotLight('#ffd9a0', 60, 14, 0.5, 0.5, 2);
  spot.position.copy(MUSEUM).add(V(0, 5.5, 1));
  spot.target.position.copy(MUSEUM).add(V(0, 1, -1.5));
  scene.add(spot, spot.target);

  // practical lights (kept for the starter's setLook): a campfire glow by the tents
  const lampLight = new THREE.PointLight('#ffb366', 0, 0, 2);
  lampLight.position.set(-15, 1.2, 8);
  scene.add(lampLight);
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#f2e6cc', emissive: '#ffb860', emissiveIntensity: 0 });
  const windowGlass = new THREE.MeshStandardMaterial({ color: '#6a7480', emissive: '#ffffff', emissiveIntensity: 0 });
  return { lampLight, lampGlass, windowGlass, roadShips, insideFleet, roadLine, water, greaseMat };
}
