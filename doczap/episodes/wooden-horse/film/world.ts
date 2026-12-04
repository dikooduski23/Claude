// The Wooden Horse film's sets (Doc Zap, Dec 2026). Units are metres, y is up.
// - CAMP (origin): the East Compound of a 1943 prison camp. Grey dust over yellow sand, wooden huts on stilts, the
//   canteen, the warning rail, a double barbed-wire fence (z = +20), guard towers outside it and the pine forest beyond.
//   The vaulting horse stands at HORSE, in plain view of the towers.
// - CUT (x = 500): the cutaway: a block of ground sliced open (grey crust over yellow sand), the horse above it with its
//   side off, the shaft and tunnel under it, a buried microphone under the fence with its cable to a listening post.
// Everything is built in code; the look follows the Rick's 1 vs 1 rules in STYLE.md (round 3).
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = rng(1943);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.5, 0.62, 0.6).normalize();
export const MOON_DIR = V(0.35, 0.5, -0.8).normalize();
export const MOON_SKY = V(0.3, 0.35, -0.9).normalize();

export const CAMP = V(0, 0, 0);
export const HORSE = V(0, 0, 6); // where the horse stands every day (two dents in the dust mark the spot)
export const FENCE_Z = 20;
export const EXIT = V(4.5, 0, 24.5); // the tunnel's mouth, beyond the wire
export const TOWER1 = V(-9, 0, 25);
export const TOWER2 = V(16, 0, 25);
export const CANTEEN = V(-13, 0, -6);
export const CUT = V(500, 0, 0);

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
const std = (color: string, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
function upNormals(g: THREE.BufferGeometry) {
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  n.needsUpdate = true;
}

const wood = paint('wood', { base: '#a8743e', seed: 81, grime: 0.05 });
const hutWood = paint('wood', { base: '#8a6440', seed: 82, grime: 0.12 });
const darkWood = paint('wood', { base: '#5a3a24', seed: 83, grime: 0.08 });
const wire = std('#3a3a40', 0.5, 0.6);
const leather = std('#7a4a2a', 0.6);

/** the compound's surface: grey dust with footprints, pebbles and a few tufts of weed */
function dustTex(seed: number, base = '#b4a88c') { // warm sandy grey: Rick's grounds are never cold grey
  const r = rng(seed);
  const t = canvasTexture(512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const v = r();
      c.fillStyle = v < 0.5 ? `rgba(70,66,60,${0.08 + r() * 0.12})` : `rgba(230,226,214,${0.08 + r() * 0.12})`;
      c.beginPath(); c.arc(r() * 512, r() * 512, 1 + r() * 3.5, 0, 6.3); c.fill();
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(60,56,50,${0.06 + r() * 0.06})`;
      c.beginPath(); c.ellipse(r() * 512, r() * 512, 6, 11, r() * 3, 0, 6.3); c.fill(); // footprints
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(200,170,90,${0.1 + r() * 0.15})`; c.beginPath(); c.arc(r() * 512, r() * 512, 2 + r() * 5, 0, 6.3); c.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** the yellow subsoil, with darker bands and grains */
function sandTex(seed: number) {
  const r = rng(seed);
  const t = canvasTexture(512, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#e8c04a'); g.addColorStop(1, '#d8a83a');
    c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 40 + r() * 30) { c.fillStyle = `rgba(160,110,30,${0.1 + r() * 0.1})`; c.fillRect(0, y, 512, 3 + r() * 6); }
    for (let i = 0; i < 2400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,80,20,0.18)' : 'rgba(255,240,180,0.2)'; c.fillRect(r() * 512, r() * 512, 2, 2); }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(150,140,130,0.6)'; c.beginPath(); c.ellipse(r() * 512, r() * 512, 4 + r() * 8, 3 + r() * 5, r() * 3, 0, 6.3); c.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The vaulting horse: a tapering plywood box with a padded leather top and holes for the carrying poles.
 *  `open` removes its front panel for the cutaway. Origin on the ground at its centre; long axis along x. */
function vaultingHorse(parent: THREE.Object3D, open = false) {
  const g = new THREE.Group();
  parent.add(g);
  const ply = paint('wood', { base: '#b88a54', seed: 90, grime: 0.06 });
  const H = 0.95, Lb = 1.4, Lt = 1.1, Wb = 0.8, Wt = 0.5; // about three feet tall (history.co.uk)
  // four sloping panels
  const panel = (pts: number[], m: THREE.Material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const p = mesh(geo, m, g);
    (p.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    return p;
  };
  const plyD = ply.clone(); plyD.side = THREE.DoubleSide;
  const b = (x: number, z: number) => [x, 0, z];
  const t = (x: number, z: number) => [x, H, z];
  if (!open) panel([...b(-Lb / 2, Wb / 2), ...b(Lb / 2, Wb / 2), ...t(Lt / 2, Wt / 2), ...t(-Lt / 2, Wt / 2)], plyD); // front
  panel([...b(Lb / 2, -Wb / 2), ...b(-Lb / 2, -Wb / 2), ...t(-Lt / 2, -Wt / 2), ...t(Lt / 2, -Wt / 2)], plyD); // back
  panel([...b(Lb / 2, Wb / 2), ...b(Lb / 2, -Wb / 2), ...t(Lt / 2, -Wt / 2), ...t(Lt / 2, Wt / 2)], plyD); // end
  panel([...b(-Lb / 2, -Wb / 2), ...b(-Lb / 2, Wb / 2), ...t(-Lt / 2, Wt / 2), ...t(-Lt / 2, -Wt / 2)], plyD); // end
  // battens (frame strips) on the panels, painted Red Cross box lettering on one end
  for (const s of [-1, 1]) for (const k of [-0.42, 0, 0.42]) {
    if (open && s > 0) continue;
    const bt = box(0.06, H * 1.02, 0.03, darkWood, g, k * (Lb + Lt) / 2, H / 2, s * (Wb + Wt) / 4);
    bt.rotation.x = s * -0.16;
  }
  // padded leather top with stitching, and its carrying-pole slots
  const top = box(Lt + 0.1, 0.16, Wt + 0.12, leather, g, 0, H + 0.08, 0);
  void top;
  for (const x of [-0.45, 0.45]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), std('#2a1a10'), g, x, H + 0.165, 0);
  for (const x of [-0.45, 0.45]) for (const s of [-1, 1]) if (!(open && s > 0)) mesh(new THREE.BoxGeometry(0.12, 0.08, 0.02), std('#1a120c'), g, x, 0.42, s * 0.33);
  return g;
}

/** Merge every static mesh under `root` (not instanced, not under a `keep` object) into one mesh per material and
 *  shadow setting. The CPU renderer pays per draw call, three times a frame (colour, normals, shadow): the camp's
 *  ~2,000 separate boxes cost more than their pixels. Called once, after the sets are built. */
function mergeStatic(root: THREE.Object3D, keep: THREE.Object3D[]) {
  root.updateMatrixWorld(true);
  const keepSet = new Set<THREE.Object3D>();
  for (const k of keep) k.traverse((o) => keepSet.add(o));
  const buckets = new Map<string, { mat: THREE.Material; cast: boolean; recv: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || keepSet.has(m) || Array.isArray(m.material) || m.userData.noInk) return;
    const mat = m.material as THREE.Material;
    if ((mat as THREE.MeshBasicMaterial).transparent) return;
    const key = mat.uuid + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : '');
    let b = buckets.get(key);
    if (!b) { b = { mat, cast: m.castShadow, recv: m.receiveShadow, geos: [], meshes: [] }; buckets.set(key, b); }
    let g = m.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2));
    g.applyMatrix4(m.matrixWorld);
    b.geos.push(g);
    b.meshes.push(m);
  });
  for (const b of buckets.values()) {
    if (b.meshes.length < 2) continue;
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    for (const m of b.meshes) m.removeFromParent();
    const mm = new THREE.Mesh(merged, b.mat);
    mm.castShadow = b.cast; mm.receiveShadow = b.recv;
    root.add(mm);
  }
}

/** a barracks hut on stilts: plank walls, shuttered windows, tar-paper roof, steps, a chimney */
function hut(parent: THREE.Object3D, x: number, z: number, ry = 0, len = 22) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  for (let i = -len / 2 + 1; i <= len / 2 - 1; i += 2.4) for (const s of [-1, 1]) box(0.25, 0.65, 0.25, darkWood, g, i, 0.32, s * 3.3);
  box(len, 0.2, 7.2, hutWood, g, 0, 0.75, 0);
  box(len, 2.6, 7, hutWood, g, 0, 2.15, 0);
  const roofM = paint('slabs', { base: '#3a3632', seed: 91, grime: 0.15 });
  for (const s of [-1, 1]) { const rf = box(len + 0.6, 0.12, 4.4, roofM, g, 0, 4.0, s * 1.85); rf.rotation.x = s * 0.42; }
  box(0.5, 1.6, 0.5, paint('brick', { base: '#8a4a34', seed: 92 }), g, len / 2 - 3, 4.6, 0.6);
  const winM = new THREE.MeshStandardMaterial({ color: '#c8d8e0', emissive: '#ffd8a0', emissiveIntensity: 0.0, roughness: 0.2 });
  for (let i = -len / 2 + 2; i < len / 2 - 1; i += 3.2) for (const s of [-1, 1]) {
    mesh(new THREE.PlaneGeometry(1.0, 1.1), winM, g, i, 2.3, s * 3.52, false).rotation.y = s > 0 ? 0 : Math.PI;
    box(1.2, 0.08, 0.12, darkWood, g, i, 1.72, s * 3.56);
    for (const sx of [-0.62, 0.62]) box(0.5, 1.15, 0.05, std('#4a6a4a', 0.7), g, i + sx * 1.1, 2.3, s * 3.58);
  }
  box(1.2, 2.0, 0.1, darkWood, g, -len / 2 + 0.01, 1.85, 0).rotation.y = Math.PI / 2;
  for (let k = 0; k < 3; k++) box(1.4, 0.12, 0.35, wood, g, -len / 2 - 0.3 - k * 0.3, 0.2 + k * 0.25, 0).rotation.y = Math.PI / 2;
  return g;
}

/** a guard tower ("goon box"): four tall legs with bracing, a cabin with a roof, a ladder, a searchlight */
function tower(parent: THREE.Object3D, p: THREE.Vector3) {
  const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  const H = 5.2;
  for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]) box(0.22, H, 0.22, darkWood, g, x, H / 2, z);
  for (let y = 1.2; y < H; y += 1.6) for (const s of [-1, 1]) { const br = box(2.8, 0.1, 0.1, darkWood, g, 0, y, s * 1.1); br.rotation.z = 0.45; const br2 = box(0.1, 0.1, 2.8, darkWood, g, s * 1.1, y, 0); br2.rotation.x = 0.45; }
  box(3.0, 0.15, 3.0, wood, g, 0, H, 0);
  for (const [x, z, w, d] of [[0, -1.45, 3, 0.1], [0, 1.45, 3, 0.1], [-1.45, 0, 0.1, 3], [1.45, 0, 0.1, 3]]) box(w, 1.1, d, hutWood, g, x, H + 0.6, z);
  for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) box(0.1, 2.2, 0.1, darkWood, g, x, H + 1.1, z);
  const rf = mesh(new THREE.ConeGeometry(2.6, 1.2, 4), paint('slabs', { base: '#3a3632', seed: 93 }), g, 0, H + 2.8, 0); rf.rotation.y = Math.PI / 4;
  const sl = mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.45, 16), std('#2a2c30', 0.4, 0.6), g, 1.0, H + 1.4, -1.4);
  sl.rotation.x = -1.2;
  const lens = mesh(new THREE.CircleGeometry(0.21, 16), new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#fff0c0', emissiveIntensity: 0.4 }), g, 1.0, H + 1.33, -1.62, false);
  lens.rotation.x = -1.2 + Math.PI / 2;
  for (let y = 0.4; y < H; y += 0.4) box(0.5, 0.05, 0.06, wood, g, 0, y, 1.6);
  for (const s of [-0.25, 0.25]) box(0.06, H, 0.06, wood, g, s, H / 2, 1.6);
  return { group: g, lens: lens.material as THREE.MeshStandardMaterial, cabinY: H + 0.1 };
}

export interface World {
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  gasLights: THREE.PointLight[];
  horse: THREE.Group; // the camp horse
  cutHorse: THREE.Group; // the open horse on the cutaway
  cutDigger: THREE.Object3D; // the spot the digger stands in the shaft
  sandBags: THREE.Group; // bags hung inside the cut horse
  bowlSand: THREE.Mesh; // the sand in his bowl
  spill: THREE.Group; // a spill of yellow grains on grey ground (the danger close-up)
  hole: THREE.Group; // the exit hole beyond the wire, opened on the night
  towerLights: THREE.MeshStandardMaterial[];
  searchBeams: THREE.Mesh[];
  hutWindows: THREE.MeshStandardMaterial;
  poles: THREE.Group; // the carrying poles through the horse
  soundRings: THREE.Group; // the cutaway's sound ripples from the landing / the scraping
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);

  // ---------------- the compound
  const dust = dustTex(11);
  dust.repeat.set(30, 30);
  const groundM = new THREE.MeshStandardMaterial({ map: dust, roughness: 1 });
  const gg = new THREE.PlaneGeometry(260, 260); gg.rotateX(-Math.PI / 2);
  mesh(gg, groundM, root, 0, 0, 30, false);
  // the two dents that mark the horse's spot
  for (const x of [-0.6, 0.6]) { const d = mesh(new THREE.CircleGeometry(0.22, 16), std('#7a756a', 1), root, HORSE.x + x, 0.012, HORSE.z, false); d.rotation.x = -Math.PI / 2; }
  // huts: two rows behind the yard, the canteen with its door open
  const hutWindows = new THREE.MeshStandardMaterial({ color: '#c8d8e0', emissive: '#ffcf80', emissiveIntensity: 0, roughness: 0.2 });
  for (const [x, z, ry] of [[-26, -14, 0], [2, -16, 0], [30, -14, 0], [-30, 6, Math.PI / 2], [34, 4, Math.PI / 2], [-6, -34, 0], [24, -34, 0]] as [number, number, number][]) {
    const h = hut(root, x, z, ry);
    h.traverse((o) => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).color?.getHexString() === 'c8d8e0') (o as THREE.Mesh).material = hutWindows; });
  }
  const can = hut(root, CANTEEN.x, CANTEEN.z, 0.15, 14);
  can.traverse((o) => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).color?.getHexString() === 'c8d8e0') (o as THREE.Mesh).material = hutWindows; });
  const sign = mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 76, (c) => {
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, 256, 76); c.fillStyle = '#2a2a30'; c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.fillText('CANTEEN', 128, 52);
  }) }), can, 0, 3.3, 3.55, false);
  void sign;
  // camp life props in the yard: benches, a washing line, a water tank, a fire pool, firewood
  for (const [x, z, ry] of [[-6, 0, 0.2], [7, 1.5, -0.4], [-3, -6, 0]] as [number, number, number][]) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; root.add(b);
    box(2.4, 0.08, 0.4, wood, b, 0, 0.48, 0); for (const sx of [-1, 1]) box(0.08, 0.48, 0.36, darkWood, b, sx * 1.0, 0.24, 0);
  }
  for (let i = 0; i < 2; i++) box(0.08, 2.2, 0.08, darkWood, root, -18 + i * 7, 1.1, -3);
  const line = mesh(new THREE.CylinderGeometry(0.008, 0.008, 7, 4), std('#3a3a3a'), root, -14.5, 2.1, -3, false); line.rotation.z = Math.PI / 2;
  for (let i = 0; i < 7; i++) { const sh = box(0.5, 0.65, 0.02, std(['#e8e4dc', '#8a9ab0', '#c8b898'][i % 3], 0.9), root, -17.6 + i * 0.95, 1.75, -3); sh.rotation.z = (R() - 0.5) * 0.1; }
  const bucketM = std('#c8322a', 0.5, 0.3);
  box(2.4, 0.1, 0.4, darkWood, root, CANTEEN.x + 4.5, 1.6, CANTEEN.z + 3.8);
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 12), bucketM, root, CANTEEN.x + 3.7 + i * 0.55, 1.42, CANTEEN.z + 3.8);
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 14), std(['#3a6a3a', '#8a3a2a', '#2a4a7a'][i % 3], 0.6, 0.3), root, 9 + (i % 3) * 0.62, 0.43, 2.5 + Math.floor(i / 3) * 0.62);
  const ball = mesh(new THREE.SphereGeometry(0.11, 14, 10), std('#7a4a2a', 0.6), root, 3.2, 0.11, 4.0); void ball;
  const tank = mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.6, 20), std('#4a5a4a', 0.6, 0.3), root, 14, 0.8, -4);
  void tank;
  for (let i = 0; i < 12; i++) { const lg = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), darkWood, root, 10 + (i % 4) * 0.26, 0.12 + Math.floor(i / 4) * 0.22, -7); lg.rotation.x = Math.PI / 2; }
  // the warning rail: a low wooden rail on posts, 4 m inside the wire
  for (let x = -60; x <= 60; x += 3) box(0.1, 0.5, 0.1, wood, root, x, 0.25, FENCE_Z - 4);
  const rail = box(120, 0.08, 0.08, wood, root, 0, 0.5, FENCE_Z - 4); void rail;
  // the double fence: tall posts, many strands of barbed wire, a coil between
  const strandG = new THREE.CylinderGeometry(0.012, 0.012, 120, 4); strandG.rotateZ(Math.PI / 2);
  for (const fz of [FENCE_Z, FENCE_Z + 2]) {
    for (let x = -60; x <= 60; x += 3) { const p = box(0.16, 3.0, 0.16, darkWood, root, x, 1.5, fz); p.rotation.z = (R() - 0.5) * 0.03; const arm = box(0.1, 0.6, 0.1, darkWood, root, x, 3.15, fz - 0.15); arm.rotation.x = -0.6; }
    for (let k = 0; k < 9; k++) mesh(strandG, wire, root, 0, 0.3 + k * 0.32, fz + 0.02, false);
    // the barbs: one instanced mesh, not ~900 separate boxes (draw calls are what's slow on the CPU renderer)
    const barbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), wire, 1800);
    let nb = 0;
    const bm = new THREE.Matrix4(), bq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.8, 0));
    for (let x = -60; x <= 60; x += 0.6) for (let k = 0; k < 9; k++) if ((x * 7 + k * 3) % 2 < 1 && nb < 1800) { bm.compose(V(x + 0.3, 0.3 + k * 0.32, fz + 0.02), bq, V(1, 1, 1)); barbs.setMatrixAt(nb++, bm); }
    barbs.count = nb;
    root.add(barbs);
  }
  const coil = new THREE.TorusGeometry(0.45, 0.012, 4, 14);
  const coils = new THREE.InstancedMesh(coil, wire, 240);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 240; i++) { m4.compose(V(-60 + i * 0.5, 0.45, FENCE_Z + 1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + 0.25, 0)), V(1, 1, 1)); coils.setMatrixAt(i, m4); }
  root.add(coils);
  // the towers, outside the wire
  const t1 = tower(root, TOWER1);
  const t2 = tower(root, TOWER2);
  // searchlight beams (shown at night only)
  const beamM = new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  const searchBeams = [TOWER1, TOWER2].map((p) => {
    const bg = new THREE.ConeGeometry(2.2, 22, 24, 1, true); bg.translate(0, -11, 0);
    const b = mesh(bg, beamM, root, p.x + 1, 6.6, p.z - 1.4, false);
    b.visible = false;
    return b;
  });
  // the pine forest beyond the wire: tall trunks, tiers of dark needles, light pines in front
  const trunkG = new THREE.CylinderGeometry(0.16, 0.26, 1, 7); trunkG.translate(0, 0.5, 0);
  const tierG = new THREE.IcosahedronGeometry(1, 1);
  const xs = (R2: number) => R2; void xs;
  const N = 420; // fewer, bigger pines: the CPU renderer pays per pixel of overdraw
  const trunks = new THREE.InstancedMesh(trunkG, paint('wood', { base: '#6a4a34', seed: 94 }), N);
  // cheap Lambert needles, no shadow receiving: the forest is overdraw-heavy and the CPU renderer pays per fragment
  const tiers = new THREE.InstancedMesh(tierG, new THREE.MeshLambertMaterial({ color: '#2e5a2c' }), N * 4);
  const tiers2 = new THREE.InstancedMesh(tierG, new THREE.MeshLambertMaterial({ color: '#3e7034' }), N * 2);
  tiers.receiveShadow = tiers2.receiveShadow = trunks.receiveShadow = false;
  let ti = 0, ti2 = 0;
  for (let i = 0; i < N; i++) {
    const x = -90 + R() * 180, z = 30 + R() * 50 + (Math.abs(x) > 70 ? -30 : 0);
    if (z < 29) continue;
    const h = 9 + R() * 8;
    m4.compose(V(x, 0, z), new THREE.Quaternion(), V(1.2, h, 1.2)); trunks.setMatrixAt(i, m4);
    for (let k = 0; k < 4; k++) { const s = 2.4 - k * 0.45; m4.compose(V(x + (R() - 0.5) * 0.4, h * 0.45 + k * h * 0.15, z + (R() - 0.5) * 0.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, 0)), V(s, s * 0.75, s)); tiers.setMatrixAt(ti++, m4); }
    if (i % 2 === 0) { m4.compose(V(x + 0.3, h * 0.55, z + 0.3), new THREE.Quaternion(), V(1.4, 1.1, 1.4)); tiers2.setMatrixAt(ti2++, m4); }
  }
  tiers.count = ti; tiers2.count = ti2;
  trunks.castShadow = tiers.castShadow = false; // off for render time: the forest is beyond the wire, its shadows barely show
  root.add(trunks, tiers, tiers2);
  // weeds along the fence line and by the huts (no ink, lit like the ground)
  const weedG = new THREE.ConeGeometry(0.02, 0.3, 3); weedG.translate(0, 0.15, 0); upNormals(weedG);
  const weeds = new THREE.InstancedMesh(weedG, std('#6aa83a', 0.9), 7000);
  for (let i = 0; i < 7000; i++) {
    // along the wire, round the huts' stilts and in worn-free patches of the yard
    const zone = i % 4;
    const x = -60 + R() * 120;
    const z = zone === 0 ? FENCE_Z - 3 + R() * 10 : zone === 1 ? FENCE_Z + 3 + R() * 9 : zone === 2 ? -10 + R() * 4 : -2 + R() * 4 + (Math.abs(x) < 8 ? 30 : 0);
    m4.compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.4, R() * 6, 0)), V(1, 0.6 + R(), 1)); weeds.setMatrixAt(i, m4);
  }
  weeds.userData.noInk = true;
  root.add(weeds);
  // the horse, its carrying poles, and the exit hole outside the wire (covered until the night)
  const horse = vaultingHorse(root);
  horse.position.copy(HORSE);
  const poles = new THREE.Group(); horse.add(poles);
  for (const x of [-0.45, 0.45]) { const p = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8), wood, poles, x, 0.42, 0); p.rotation.x = Math.PI / 2; }
  poles.visible = false;
  const hole = new THREE.Group(); hole.position.copy(EXIT); root.add(hole);
  const holeDark = mesh(new THREE.CircleGeometry(0.45, 20), std('#1a140c', 1), hole, 0, 0.01, 0, false); holeDark.rotation.x = -Math.PI / 2;
  const sandRing = mesh(new THREE.TorusGeometry(0.55, 0.14, 6, 20), new THREE.MeshStandardMaterial({ map: sandTex(12), roughness: 1 }), hole, 0, 0.04, 0); sandRing.rotation.x = Math.PI / 2; sandRing.scale.z = 0.4;
  hole.visible = false;
  // the danger close-up: a spill of yellow grains on the grey dust, by the horse
  const spill = new THREE.Group(); spill.position.set(HORSE.x + 1.6, 0.005, HORSE.z + 1.2); root.add(spill);
  const grainM = new THREE.MeshStandardMaterial({ color: '#f0c040', roughness: 0.8, emissive: '#5a3a00', emissiveIntensity: 0.15 });
  const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.006, 0), grainM, 900);
  for (let i = 0; i < 900; i++) { const a = R() * 6.3, r = Math.pow(R(), 1.6) * 0.32; m4.compose(V(Math.cos(a) * r * 1.4, 0.01, Math.sin(a) * r), new THREE.Quaternion(), V(1, 1, 1).multiplyScalar(0.6 + R())); grains.setMatrixAt(i, m4); }
  grains.userData.noInk = true;
  spill.add(grains);
  const pile = mesh(new THREE.ConeGeometry(0.07, 0.045, 14), grainM, spill, 0, 0.022, 0); pile.userData.noInk = true;

  // ---------------- the cutaway: a slab of ground sliced open, the open horse above, the shaft and tunnel below
  const cut = new THREE.Group(); cut.position.copy(CUT); root.add(cut);
  const sand = sandTex(13); sand.repeat.set(3, 2);
  const sandM = new THREE.MeshStandardMaterial({ map: sand, roughness: 1 });
  const crustM = new THREE.MeshStandardMaterial({ map: dustTex(14, '#8e897e'), roughness: 1 });
  const L = 16, D = 3.2, Wd = 6;
  // the block below ground: crust (0.3 m) over sand, with the cut face towards +z
  box(L, 0.3, Wd, [crustM, crustM, crustM, crustM, crustM, crustM], cut, L / 2 - 3, -0.15, 0);
  box(L, D, Wd, [sandM, sandM, sandM, sandM, sandM, sandM], cut, L / 2 - 3, -0.3 - D / 2, 0);
  // the hollow inside: a shaft under the horse and the tunnel running toward the fence (+x), carved as dark boxes on the face
  const voidM = new THREE.MeshStandardMaterial({ color: '#4a3618', roughness: 1 });
  box(0.9, 1.6, 0.05, voidM, cut, 0, -1.1, Wd / 2 + 0.01);
  box(9.5, 0.75, 0.05, voidM, cut, 4.6, -1.55, Wd / 2 + 0.01);
  // shoring boards in the shaft (Red Cross box plywood), and the tunnel's mouth beyond the wire
  for (const s of [-1, 1]) box(0.05, 1.5, 0.06, paint('wood', { base: '#b88a54', seed: 95 }), cut, s * 0.44, -1.05, Wd / 2 + 0.03);
  box(0.8, 1.4, 0.05, voidM, cut, 9.6, -0.9, Wd / 2 + 0.01);
  // grey ground on top beyond the slab, the fence on the cut, its microphone below
  const topG = new THREE.PlaneGeometry(80, 60); topG.rotateX(-Math.PI / 2); planeUVs(topG, 80, 60);
  const dust2 = dustTex(15); dust2.repeat.set(10, 8);
  mesh(topG, new THREE.MeshStandardMaterial({ map: dust2, roughness: 1 }), cut, 0, 0.001, -32, false);
  for (const fx of [8, 9.2]) { box(0.14, 3, 0.14, darkWood, cut, fx, 1.5, 0); for (let k = 0; k < 8; k++) box(0.012, 0.012, 6, wire, cut, fx, 0.35 + k * 0.32, 0); }
  const mic = new THREE.Group(); mic.position.set(8.6, -2.2, Wd / 2 + 0.05); cut.add(mic); // on the cut face, so it shows
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 16), std('#3a3a40', 0.4, 0.6), mic, 0, 0, 0);
  mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, 6.3, 0, Math.PI / 2), std('#b8a050', 0.3, 0.7), mic, 0, 0.2, 0);
  const cable = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 6), std('#1a1a1a'), cut, 8.6, -1.2, Wd / 2 + 0.05); void cable;
  // the cut horse and the man under it
  const cutHorse = vaultingHorse(cut, true);
  cutHorse.position.set(0, 0, Wd / 2 - 0.45); // at the cut face, its open side towards us
  const sandBags = new THREE.Group(); cutHorse.add(sandBags);
  const bagM = paint('burlap', { base: '#8a7a5a', seed: 96 });
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.CapsuleGeometry(0.08, 0.18, 4, 8), bagM, sandBags, -0.4 + (i % 3) * 0.4, 0.66 - Math.floor(i / 3) * 0.26, -0.1); b.scale.set(1, 1, 0.8); }
  sandBags.visible = false;
  const cutDigger = new THREE.Object3D(); cutDigger.position.set(CUT.x, -1.88, CUT.z + Wd / 2 + 0.08); scene.add(cutDigger); // just in front of the cut face, over the dark shaft
  const bowlSand = mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, 6.3, 0, Math.PI / 2), sandM, root, 0, -100, 0, false);
  const soundRings = new THREE.Group(); cut.add(soundRings);
  const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 4; i++) { const r = mesh(new THREE.RingGeometry(0.9, 1.0, 40), ringM.clone(), soundRings, 0, 1.6, Wd / 2 + 0.3, false); r.userData.i = i; }
  soundRings.visible = false;
  // a listening post at the slab's far end: a small hut with a guard's headphones on a table
  const lp = new THREE.Group(); lp.position.set(12.5, 0, -1); cut.add(lp);
  box(2.4, 2.4, 2.0, hutWood, lp, 0, 1.2, 0);
  const lpr = box(2.8, 0.12, 2.4, paint('slabs', { base: '#3a3632', seed: 97 }), lp, 0, 2.5, 0); lpr.rotation.z = 0.12;
  // trees behind the cutaway for depth
  for (let i = 0; i < 40; i++) {
    const x = -20 + R() * 50, z = -14 - R() * 30;
    const h = 8 + R() * 6;
    mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 7), paint('wood', { base: '#6a4a34', seed: 98 }), cut, x, h / 2, z);
    for (let k = 0; k < 3; k++) mesh(new THREE.IcosahedronGeometry(1.8 - k * 0.4, 1), std(k % 2 ? '#2e5a2c' : '#3e7034', 0.9), cut, x, h * 0.55 + k * 1.6, z).scale.y = 0.8;
  }

  // root's transform is identity, so world-space geometry can be added straight back to it
  mergeStatic(root, [horse, hole, spill, cutHorse, soundRings, ...searchBeams]);
  const lampLight = new THREE.PointLight('#ffc480', 0, 6, 2);
  scene.add(lampLight);
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffc070', emissiveIntensity: 2 });
  return {
    lampLight, lampGlass, windowGlass: hutWindows, gasLights: [], horse, cutHorse, cutDigger, sandBags, bowlSand, spill, hole,
    towerLights: [t1.lens, t2.lens], searchBeams, hutWindows, poles, soundRings,
  };
}
