// The Grass Shop film's sets (Doc Zap, Dec 2026). Units are metres, y is up.
// - STREET (origin): downtown Fortaleza, 2005. A row of shops faces +z across a sidewalk (z 0..3); the busy avenue runs
//   along x (z 3..15); across it the Banco Central (z 18..). The fake garden shop "Grama Sintética" is the green house
//   at x = 0, its open front looking into the shop room (z -8..0). Bookshop to its left, bakery to its right.
// - CUT (x = 500): the cross-section: the house, the avenue with its traffic and the bank sliced open along a plane
//   (the cut face looks +x); the tunnel 4 m down from the house's back room to under the vault floor.
// - VAULT (x = -500): the bank's vault room: steel walls, the round door, cages of banknote bricks, the hole in the floor.
// - LOT (x = 1000): the car dealership: eleven new pickups under bunting, the sales desk.
// Everything is built in code. Look rules: STYLE.md (Rick's round 4: every frame dense with props doing something).
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = rng(2005);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.45, 0.75, 0.48).normalize(); // a high tropical sun (Fortaleza is 3.7° south)
export const MOON_DIR = V(0.35, 0.5, -0.8).normalize();
export const MOON_SKY = V(0.3, 0.35, -0.9).normalize();

export const SHOP = V(0, 0, 0); // the shop's front, door at its centre
export const BANK = V(0, 0, 22); // the bank's front steps
export const CUT = V(500, 0, 0);
export const VAULT = V(-500, 0, 0);
export const LOT = V(1000, 0, 0);
export const TUNNEL_Y = -4; // the tunnel floor, 4 m under the avenue

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number, shadow = true) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, R);
  return mesh(g, m, parent, x, y, z, shadow);
}
const std = (color: string, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
function upNormals(g: THREE.BufferGeometry) {
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  n.needsUpdate = true;
}

/** A sign or label painted on a canvas: text on a coloured board with a darker border. */
function signTex(text: string, bg: string, fg: string, w = 1024, h = 256, font = 'bold 150px Poppins, sans-serif', border = '#00000055') {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = border; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = parseInt(font.match(/(\d+)px/)?.[1] ?? '150', 10);
    while (size > 20) { c.font = font.replace(/\d+px/, size + 'px'); if (c.measureText(text).width < w * 0.88) break; size -= 6; }
    c.fillText(text, w / 2, h / 2 + 6);
  });
}
const signMat = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });

// ---------------------------------------------------------------- materials
const asphaltTex = canvasTexture(512, 512, (c) => {
  const r = rng(11);
  c.fillStyle = '#4a4a50'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const v = 50 + r() * 50; c.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; c.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(30,30,34,${0.15 + r() * 0.15})`; c.beginPath(); c.ellipse(r() * 512, r() * 512, 20 + r() * 40, 8 + r() * 16, r() * 3, 0, 6.3); c.fill(); } // patches
  c.strokeStyle = 'rgba(25,25,28,0.5)'; c.lineWidth = 2;
  for (let i = 0; i < 10; i++) { c.beginPath(); let x = r() * 512, y = r() * 512; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); } // cracks
});
asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
const pavingTex = canvasTexture(512, 512, (c) => {
  const r = rng(12);
  c.fillStyle = '#c8b8a0'; c.fillRect(0, 0, 512, 512);
  // Fortaleza's sidewalks: square tiles with a wave of dark tiles (a nod to the coast)
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) {
    const wave = Math.abs(y / 32 - (8 + 4 * Math.sin(x / 70))) < 1;
    const v = (wave ? 70 : 190) + r() * 25;
    c.fillStyle = wave ? `rgb(${v * 0.9},${v * 0.8},${v * 0.75})` : `rgb(${v},${v * 0.94},${v * 0.86})`;
    c.fillRect(x + 1, y + 1, 30, 30);
  }
});
pavingTex.wrapS = pavingTex.wrapT = THREE.RepeatWrapping;
const earthTex = canvasTexture(512, 512, (c) => {
  const r = rng(13);
  // v2: strong coloured strata like Rick's cutaway (his: grass, orange soil with pebbles, blue rock)
  const bands: [number, string][] = [[0, '#5a6a8a'], [0.22, '#7a5444'], [0.45, '#a8623a'], [0.86, '#c8884a'], [0.95, '#6a8a3a']]; // bottom to top: blue rock, red clay, orange soil, sandy topsoil, a root line
  bands.forEach(([y0, col], i) => { c.fillStyle = col; c.fillRect(0, y0 * 512, 512, ((bands[i + 1]?.[0] ?? 1) - y0) * 512); });
  for (let y = 0; y < 512; y += 30 + r() * 40) { c.fillStyle = `rgba(${r() < 0.5 ? '230,170,90' : '90,50,25'},${0.06 + r() * 0.06})`; c.fillRect(0, y, 512, 3 + r() * 6); }
  for (let i = 0; i < 3000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,30,15,0.2)' : 'rgba(240,190,120,0.2)'; c.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 160; i++) { c.fillStyle = ['rgba(240,220,190,0.85)', 'rgba(120,90,70,0.8)', 'rgba(200,170,140,0.8)'][i % 3]; c.beginPath(); c.ellipse(r() * 512, r() * 512, 2 + r() * 7, 2 + r() * 5, r() * 3, 0, 6.3); c.fill(); }
});
earthTex.wrapS = earthTex.wrapT = THREE.RepeatWrapping;
const steelTex = canvasTexture(512, 512, (c) => {
  const r = rng(14);
  c.fillStyle = '#8e98a4'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.05})`; c.fillRect(0, r() * 512, 512, 1); }
  c.strokeStyle = 'rgba(40,46,56,0.6)'; c.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
  for (let y = 0; y < 512; y += 128) for (let x = 16; x < 512; x += 64) { c.fillStyle = '#5a626e'; c.beginPath(); c.arc(x, y + 10, 4, 0, 6.3); c.fill(); c.beginPath(); c.arc(x, y + 118, 4, 0, 6.3); c.fill(); }
});
steelTex.wrapS = steelTex.wrapT = THREE.RepeatWrapping;
/** a R$50 note brick, seen from its long side: the second family R$50's brown and orange, the jaguar's spots, a white band */
const brickTex = canvasTexture(256, 128, (c) => {
  const r = rng(15);
  for (let y = 0; y < 128; y += 3) { const v = r() * 18; c.fillStyle = `rgb(${196 + v},${132 + v},${82 + v * 0.5})`; c.fillRect(0, y, 256, 2); c.fillStyle = 'rgba(90,50,20,0.35)'; c.fillRect(0, y + 2, 256, 1); }
  c.fillStyle = '#f4ece0'; c.fillRect(110, 0, 36, 128); // the paper band
  c.fillStyle = '#6a3a1a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('50', 128, 70);
});
const cashM = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.8 });
const burlap = std('#9a947e', 0.95); // plain grey-tan sacking (painted burlap under the warm light read as pumpkins)
const turfM = paint('grass', { base: '#5a9a40', seed: 22 });
const woodM = paint('wood', { base: '#a8743e', seed: 23, grime: 0.05 });
const darkWood = paint('wood', { base: '#5a3a24', seed: 24, grime: 0.08 });
const plywood = paint('wood', { base: '#c89a60', seed: 25 });
const concrete = paint('slabs', { base: '#b8b0a4', seed: 26 });
const glass = new THREE.MeshStandardMaterial({ color: '#2a3a48', roughness: 0.08, metalness: 0.3, envMapIntensity: 1.4 });
const chrome = std('#d8dce0', 0.2, 0.9);
const tyre = std('#1a1a1c', 0.8);
const goodsBook = ['#a83a2a', '#2a5a8a', '#e8c040', '#3a7a4a', '#7a3a7a', '#e8e0d0'];
const SHUT_M = ['#3a7a8a', '#a8402a', '#2a6a3a', '#c8902a'].map((c) => std(c, 0.6));
const TILE_M = paint('tiles', { base: '#b05a3a', seed: 63 });
const TRUNK_M = paint('wood', { base: '#8a7258', seed: 31 });
const SKY_M = ['#e8d0b0', '#d0c0e0', '#c8e0d0', '#f0c8a8', '#e0e0e0'].map((c) => std(c, 0.9));
const plasterBase = paint('plaster', { base: '#ffffff', seed: 60, grime: 0.18 });
/** one painted plaster sheet shared by every house, tinted per house (painting a sheet per house cost minutes) */
const plasterTint = (color: string) => { const m = plasterBase.clone(); m.color = new THREE.Color(color); return m; };
const bulbM = new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#ffc060', emissiveIntensity: 2.6 });

// ---------------------------------------------------------------- props
/** A car or pickup: body, cabin, glass, wheels, lights. Origin on the ground at its centre; long axis along x. */
function car(parent: THREE.Object3D, color: string, pickup = false, len = 4.2) {
  const g = new THREE.Group(); parent.add(g);
  const paintM = std(color, 0.25, 0.35);
  box(len, 0.62, 1.75, paintM, g, 0, 0.62, 0);
  if (pickup) {
    box(len * 0.38, 0.62, 1.68, paintM, g, len * 0.12, 1.2, 0);
    box(len * 0.3, 0.42, 1.6, glass, g, len * 0.12, 1.24, 0).scale.set(1.04, 1, 1.03);
    box(len * 0.42, 0.18, 0.06, paintM, g, -len * 0.27, 1.02, 0.85); box(len * 0.42, 0.18, 0.06, paintM, g, -len * 0.27, 1.02, -0.85); // the bed's sides
  } else {
    box(len * 0.52, 0.55, 1.62, paintM, g, -len * 0.04, 1.18, 0);
    box(len * 0.46, 0.38, 1.66, glass, g, -len * 0.04, 1.2, 0);
  }
  for (const [x, z] of [[len * 0.33, 0.82], [len * 0.33, -0.82], [-len * 0.32, 0.82], [-len * 0.32, -0.82]]) {
    const w = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), tyre, g, x, 0.34, z); w.rotation.x = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10), chrome, g, x, 0.34, z); hub.rotation.x = Math.PI / 2;
  }
  for (const z of [0.6, -0.6]) { box(0.06, 0.16, 0.36, std('#fff8e0', 0.2), g, len / 2, 0.75, z); box(0.06, 0.14, 0.3, std('#c02020', 0.3), g, -len / 2, 0.75, z); }
  box(0.1, 0.16, 1.8, chrome, g, len / 2 + 0.03, 0.42, 0); box(0.1, 0.16, 1.8, chrome, g, -len / 2 - 0.03, 0.42, 0);
  return g;
}
/** A city bus, yellow and green, with windows down its side. */
function bus(parent: THREE.Object3D) {
  const g = new THREE.Group(); parent.add(g);
  box(11, 2.4, 2.5, std('#f0c020', 0.35, 0.2), g, 0, 1.6, 0);
  box(11.02, 0.5, 2.52, std('#2a8a3a', 0.4), g, 0, 0.85, 0);
  for (let i = 0; i < 6; i++) box(1.4, 0.9, 2.54, glass, g, -4.2 + i * 1.65, 2.2, 0);
  box(0.06, 1.2, 2.2, glass, g, 5.52, 2.0, 0);
  for (const x of [3.6, -3.4]) for (const z of [1.2, -1.2]) { const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), tyre, g, x, 0.5, z); w.rotation.x = Math.PI / 2; }
  const dest = box(2.2, 0.35, 0.05, signMat(signTex('CENTRO', '#1a1a1a', '#ffb020', 512, 96, 'bold 70px monospace')), g, 5.53, 2.6, 0); dest.rotation.y = Math.PI / 2;
  return g;
}
/** A palm tree: a curved ringed trunk and a crown of drooping fronds. */
function palm(parent: THREE.Object3D, x: number, z: number, h = 7, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const trunkM = TRUNK_M;
  const bend = (r() - 0.5) * 0.8;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const y = (i / N) * h;
    const seg = mesh(new THREE.CylinderGeometry(0.17 - i * 0.008, 0.2 - i * 0.008, h / N + 0.02, 9), trunkM, g, bend * Math.pow(i / N, 2), y + h / N / 2, 0);
    seg.rotation.z = -bend * 2 * (i / N) * 0.25;
  }
  const crown = new THREE.Group(); crown.position.set(bend, h, 0); g.add(crown);
  const frondM = std('#3a8a2e', 0.8);
  const frondM2 = std('#56a83a', 0.8);
  for (let i = 0; i < 11; i++) {
    const fg = new THREE.Group(); fg.rotation.y = (i / 11) * Math.PI * 2 + r(); crown.add(fg);
    const len = 2.2 + r() * 0.8;
    for (let k = 0; k < 4; k++) { // a frond droops in four segments, each a flattened leafy blade
      const seg = box(len / 4, 0.03, 0.55 - k * 0.1, k % 2 ? frondM : frondM2, fg, (k + 0.5) * len / 4 * 0.95, -Math.pow(k / 3, 2) * 0.9, 0);
      seg.rotation.z = -0.25 - k * 0.22;
    }
  }
  for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.11, 8, 6), std('#6a4a20', 0.6), crown, (r() - 0.5) * 0.3, -0.15, (r() - 0.5) * 0.3); // coconuts
  return g;
}
/** A burlap sand sack, tied at the neck. Origin at its base. */
function sack(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
  const b = mesh(new THREE.CapsuleGeometry(0.2, 0.22, 4, 10), burlap, g, 0, 0.3, 0); b.scale.set(1, 1, 0.75);
  mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.14, 8), burlap, g, 0, 0.55, 0);
  mesh(new THREE.TorusGeometry(0.065, 0.015, 5, 10), std('#6a4a2a'), g, 0, 0.53, 0).rotation.x = Math.PI / 2;
  return g;
}
/** A roll of fake turf, lying (axis along z) or standing. */
function turfRoll(parent: THREE.Object3D, x: number, y: number, z: number, standing = false, len = 1.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, len, 16), turfM, g, 0, standing ? len / 2 : 0.22, 0);
  if (!standing) c.rotation.x = Math.PI / 2;
  const end = mesh(new THREE.CylinderGeometry(0.221, 0.221, len + 0.01, 16, 1, true), std('#2a6a20'), g, 0, standing ? len / 2 : 0.22, 0);
  end.visible = false;
  return g;
}
/** A wooden pallet with a stack of something on it. */
function pallet(parent: THREE.Object3D, x: number, z: number) {
  for (let i = 0; i < 3; i++) box(1.2, 0.04, 0.12, woodM, parent, x, 0.13, z - 0.45 + i * 0.45);
  for (let i = 0; i < 3; i++) box(0.12, 0.1, 1.0, darkWood, parent, x - 0.5 + i * 0.5, 0.05, z);
}
/** A potted plant: terracotta pot and a round leafy crown. */
function plant(parent: THREE.Object3D, x: number, z: number, s = 1, seed = 1) {
  const r = rng(seed);
  mesh(new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.35 * s, 12), std('#b85a30', 0.8), parent, x, 0.175 * s, z);
  for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry((0.22 + r() * 0.1) * s, 1), std(i % 2 ? '#2e7a2a' : '#4a9a34', 0.8), parent, x + (r() - 0.5) * 0.2 * s, (0.5 + r() * 0.3) * s, z + (r() - 0.5) * 0.2 * s);
}
/** A street lamp on a concrete post with its arm over the road. */
function streetLamp(parent: THREE.Object3D, x: number, z: number, dir = 1) {
  mesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 8), concrete, parent, x, 3.5, z);
  box(0.08, 0.08, 1.8, std('#5a5a5a', 0.5, 0.5), parent, x, 6.9, z + dir * 0.9);
  box(0.5, 0.15, 0.3, std('#4a4a4a', 0.5, 0.5), parent, x, 6.82, z + dir * 1.8);
}

// ---------------------------------------------------------------- buildings
/** A two-storey shop house: plastered front, roller shutter or open front, balcony, tiled awning, sign. */
function shopHouse(parent: THREE.Object3D, x: number, wide: number, color: string, sign: string, signBg: string, seed: number, open = false) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); parent.add(g);
  const plaster = plasterTint(color);
  const H = 7.2;
  // front wall with a wide opening on the ground floor (open: the shop room shows; else a roller shutter half up)
  box(wide, H - 3.2, 0.3, plaster, g, 0, 3.2 + (H - 3.2) / 2, -0.15); // upper
  box(0.6, 3.2, 0.3, plaster, g, -wide / 2 + 0.3, 1.6, -0.15);
  box(0.6, 3.2, 0.3, plaster, g, wide / 2 - 0.3, 1.6, -0.15);
  if (!open) {
    const sh = box(wide - 1.2, 1.4, 0.06, std('#9aa0a6', 0.5, 0.6), g, 0, 2.5, -0.1); void sh;
    for (let i = 0; i < 10; i++) box(wide - 1.2, 0.02, 0.07, std('#6a7078', 0.5, 0.6), g, 0, 1.85 + i * 0.13, -0.08);
    box(wide - 1.2, 1.8, 0.05, std('#2a2420'), g, 0, 0.9, -0.6); // dark inside
    // goods on the sidewalk in front
  }
  // the sides and back so the box reads solid from any camera
  box(0.3, H, 9, plaster, g, -wide / 2 + 0.15, H / 2, -4.6);
  box(0.3, H, 9, plaster, g, wide / 2 - 0.15, H / 2, -4.6);
  box(wide, H, 0.3, plaster, g, 0, H / 2, -9.0);
  box(wide, 0.25, 9, std('#8a8070', 0.9), g, 0, H + 0.12, -4.6); // flat roof
  box(wide + 0.2, 0.5, 0.35, plaster, g, 0, H + 0.4, -0.15); // parapet
  // first-floor windows with shutters and a balcony with a railing
  const shut = SHUT_M[seed % 4];
  for (const wx of wide > 7 ? [-wide / 4, wide / 4] : [0]) {
    box(1.3, 1.6, 0.1, glass, g, wx, 5.0, 0.02);
    box(0.62, 1.7, 0.06, shut, g, wx - 0.98, 5.0, 0.05).rotation.y = 0.5;
    box(0.62, 1.7, 0.06, shut, g, wx + 0.98, 5.0, 0.05).rotation.y = -0.5;
    box(1.9, 0.1, 0.8, concrete, g, wx, 4.1, 0.4);
    for (let i = 0; i < 9; i++) box(0.03, 0.75, 0.03, std('#2a2a2a', 0.5, 0.6), g, wx - 0.9 + i * 0.225, 4.5, 0.78);
    box(1.9, 0.05, 0.05, std('#2a2a2a', 0.5, 0.6), g, wx, 4.88, 0.78);
  }
  // tiled awning over the shop front and the sign above it
  const aw = box(wide + 0.1, 0.12, 1.4, TILE_M, g, 0, 3.35, 0.6); aw.rotation.x = 0.18;
  box(wide * 0.86, 0.85, 0.1, signMat(signTex(sign, '#f6efdc', signBg, 1024, 256, 'bold 150px Poppins, sans-serif', signBg)), g, 0, 3.95, 0.16);
  // an AC unit and a satellite dish: everyday clutter
  box(0.8, 0.5, 0.45, std('#e8e8e4', 0.5), g, wide / 2 - 1.0, 6.2, 0.25);
  const dish = mesh(new THREE.SphereGeometry(0.4, 12, 6, 0, 6.3, 0, 0.9), std('#e0e0e0', 0.4, 0.3), g, -wide / 2 + 1, H + 0.9, -1); dish.rotation.x = -1.1;
  return g;
}

/** The Banco Central: a modernist concrete block on pilotis, a granite plaza, a flagpole and brass lettering. */
function bank(parent: THREE.Object3D) {
  const g = new THREE.Group(); g.position.copy(BANK); parent.add(g);
  const conc = paint('slabs', { base: '#d6cfc2', seed: 40 });
  const granite = paint('stone', { base: '#8a8478', seed: 41 });
  box(30, 0.4, 6, granite, g, 0, 0.2, 2.5); // the plaza steps
  box(28, 0.25, 4, granite, g, 0, 0.52, 3.2);
  for (let i = 0; i < 8; i++) box(0.8, 4.5, 0.8, conc, g, -12.6 + i * 3.6, 2.9, 4.6); // pilotis
  box(30, 11, 16, conc, g, 0, 5.15 + 5.5, 13); // the block
  // window bands: strips of dark glass and concrete fins
  for (let row = 0; row < 3; row++) {
    box(29.6, 1.8, 0.1, glass, g, 0, 6.6 + row * 3.4, 4.96);
    for (let i = 0; i < 21; i++) box(0.22, 2.2, 0.6, conc, g, -14.4 + i * 1.44, 6.6 + row * 3.4, 5.2);
  }
  box(20, 3.6, 0.2, glass, g, 0, 2.6, 8.0); // the lobby glass behind the pilotis
  const name = box(16, 1.0, 0.1, signMat(signTex('BANCO CENTRAL DO BRASIL', '#d6cfc2', '#6a5530', 2048, 128, 'bold 100px serif', '#00000000')), g, 0, 15.9, 4.95); void name;
  // flagpole with the flag (green, the yellow rhombus, the blue disc)
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 12, 8), chrome, g, 13, 6, 1.2);
  const flagTex = canvasTexture(300, 210, (c) => {
    c.fillStyle = '#009c3b'; c.fillRect(0, 0, 300, 210);
    c.fillStyle = '#ffdf00'; c.beginPath(); c.moveTo(150, 18); c.lineTo(282, 105); c.lineTo(150, 192); c.lineTo(18, 105); c.closePath(); c.fill();
    c.fillStyle = '#002776'; c.beginPath(); c.arc(150, 105, 52, 0, 6.3); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.arc(150, 160, 80, -2.2, -0.95); c.stroke();
  });
  const flag = mesh(new THREE.PlaneGeometry(2.4, 1.7, 8, 1), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }), g, 14.25, 11, 1.2);
  const fp = flag.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, 0.12 * Math.sin((fp.getX(i) + 1.2) * 2.6));
  fp.needsUpdate = true; flag.geometry.computeVertexNormals();
  // a security booth and planters on the plaza
  box(1.4, 2.4, 1.4, conc, g, -13, 1.85, 1.2); box(1.0, 0.8, 0.05, glass, g, -13, 2.3, 0.48);
  for (let i = 0; i < 4; i++) { box(1.6, 0.6, 1.6, granite, g, -6 + i * 4, 0.95, 0.8); plant(g, -6 + i * 4, 0.8, 1.6, 50 + i); }
  return g;
}

// ---------------------------------------------------------------- merge (the CPU renderer pays per draw call)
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
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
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

export interface World {
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  towerLights: THREE.MeshStandardMaterial[];
  van: THREE.Group; // the company van at the shop door
  vanSacks: THREE.Group; // sacks in its open back
  carried: THREE.Group; // the sack a gang member carries (moved by the shots)
  roll: THREE.Group; // the turf roll unrolled on the sidewalk in the hook (scale.z = how far)
  traffic: THREE.Group[]; // cars on the avenue (moved by the shots)
  cutTraffic: THREE.Group[]; // cars on the cut's avenue
  shovel: THREE.Group; // the digger's shovel
  spark: THREE.Mesh; // the clang on the concrete
  vaultDoor: THREE.Group; // swings open on Monday
  cash: THREE.InstancedMesh; // the vault's bricks (count 0 when it's gone)
  floorHole: THREE.Group; // the hole in the vault floor (Monday)
  cutCash: THREE.Group; // basins of cash in the cut's tunnel
  desk: THREE.Group; // the dealer's desk with its stacks
  deskCash: THREE.Group;
  roomSacks: THREE.Group; // the sacks piling up in the back room
  cutSacks: THREE.Group[]; // sacks travelling up the cut (shaft to van)
  tunnelLights: THREE.PointLight[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const m4 = new THREE.Matrix4();

  // ================================================================ STREET
  // the avenue: asphalt with lane lines and a zebra crossing, kerbs, sidewalks both sides
  const asphalt = asphaltTex.clone(); asphalt.needsUpdate = true; asphalt.repeat.set(20, 2.4);
  const roadG = new THREE.PlaneGeometry(200, 12); roadG.rotateX(-Math.PI / 2); planeUVs(roadG, 200, 12);
  mesh(roadG, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.95 }), root, 0, 0, 9, false);
  const lineM = std('#f4f0e0', 0.7);
  for (let x = -96; x < 100; x += 5) box(2.4, 0.01, 0.14, lineM, root, x, 0.006, 9, false);
  for (const z of [3.4, 14.6]) box(200, 0.01, 0.12, std('#f0c020', 0.7), root, 0, 0.006, z, false);
  for (let i = 0; i < 8; i++) box(0.5, 0.012, 3.0, lineM, root, -16 + i * 0.95, 0.007, 9, false);
  const paving = pavingTex.clone(); paving.needsUpdate = true; paving.repeat.set(50, 1);
  const pavM = new THREE.MeshStandardMaterial({ map: paving, roughness: 0.9 });
  box(200, 0.18, 3, pavM, root, 0, 0.09, 1.5);
  box(200, 0.18, 3.4, pavM, root, 0, 0.09, 16.7);
  box(200, 0.2, 0.2, concrete, root, 0, 0.1, 3.05); box(200, 0.2, 0.2, concrete, root, 0, 0.1, 15.0);
  // the ground beyond, under the bank plaza and behind the shops
  const farG = new THREE.PlaneGeometry(400, 300); farG.rotateX(-Math.PI / 2);
  mesh(farG, std('#9a8a74', 1), root, 0, -0.02, 0, false);

  // the row of shops: bookshop, the green fake garden shop, bakery, and more down the street both ways
  const rowSpec: [number, number, string, string, string][] = [
    [-22, 7, '#e8b0a0', 'FARMÁCIA', '#2a8a4a'], [-14.5, 7.5, '#f0d080', 'CALÇADOS', '#a8402a'], [-7, 7, '#a8c8e0', 'LIVROS', '#2a4a8a'],
    [7, 7, '#f0a860', 'PADARIA', '#8a3a1a'], [14.5, 7.5, '#d8a0c0', 'ÓTICA', '#5a2a6a'], [22, 7, '#c0d8a0', 'LANCHES', '#c0302a'],
    [-30, 8, '#e0e0d0', 'TECIDOS', '#3a3a8a'], [30, 8, '#f0c0a0', 'BAZAR', '#2a7a7a'],
  ];
  rowSpec.forEach(([x, w, col, s, bg], i) => shopHouse(root, x, w, col, s, bg, 60 + i));
  // THE SHOP: freshly painted green, wide open front, its sign, turf rolls and plants out on the sidewalk
  shopHouse(root, 0, 7, '#7aa860', 'GRAMA SINTÉTICA', '#2a6a34', 70, true);
  const shopSign2 = box(2.4, 0.9, 0.06, signMat(signTex('Grama • Jardins', '#f4f0e0', '#1f7a2a', 768, 288, 'bold 90px Poppins, sans-serif')), root, -2.6, 2.3, 0.35); shopSign2.rotation.y = 0.12; // a sandwich board
  box(0.06, 0.95, 0.5, darkWood, root, -2.6, 0.62, 0.62).rotation.x = 0.3;
  turfRoll(root, 2.4, 0.18, 0.9, true, 1.4); turfRoll(root, 2.85, 0.18, 0.6, true, 1.2); turfRoll(root, 2.0, 0.18, 0.5, true, 1.5);
  plant(root, -1.2, 0.5, 1.2, 1); plant(root, 1.3, 0.6, 1.0, 2); plant(root, -3.2, 1.6, 0.9, 3);
  // the hook's roll: a strip of turf unrolled across the sidewalk (scale.z grows), the roll at its end
  const roll = new THREE.Group(); roll.position.set(0.4, 0.19, 0.3); root.add(roll);
  const strip = box(1.6, 0.03, 1, turfM, roll, 0, 0.015, 0.5, false); strip.userData.strip = true;
  turfRoll(roll, 0, 0, 1, false, 1.6).rotation.y = Math.PI / 2;
  // the shop room behind the open front: turf rolls stacked, a desk with a phone and a fan, a calendar, a back curtain
  const room = new THREE.Group(); root.add(room);
  box(6.4, 0.05, 8.6, paint('tiles', { base: '#c8b090', seed: 71 }), room, 0, 0.025, -4.6, false);
  box(6.4, 0.1, 8.6, std('#f0ece0', 0.9), room, 0, 3.15, -4.6); // ceiling
  for (let i = 0; i < 6; i++) turfRoll(room, -2.7 + (i % 3) * 0.48, 0.05 + Math.floor(i / 3) * 0.44, -6.5, false, 1.8);
  for (let i = 0; i < 5; i++) turfRoll(room, 2.6, 0.05, -2.0 - i * 0.5, true, 1.4 + (i % 2) * 0.3);
  box(1.6, 0.06, 0.8, woodM, room, -0.6, 0.8, -3.2); for (const [dx, dz] of [[-0.7, -0.33], [0.7, -0.33], [-0.7, 0.33], [0.7, 0.33]]) box(0.06, 0.8, 0.06, darkWood, room, -0.6 + dx, 0.4, -3.2 + dz);
  box(0.25, 0.1, 0.18, std('#1a1a1a', 0.4), room, -1.0, 0.88, -3.1); // the phone
  mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), std('#d8d8d0', 0.5), room, -0.1, 1.1, -3.4).rotation.x = 1.2; // the desk fan
  box(0.04, 0.3, 0.04, std('#d8d8d0', 0.5), room, -0.1, 0.95, -3.45);
  box(0.6, 0.8, 0.02, signMat(signTex('AGOSTO 2005', '#ffffff', '#c02020', 256, 340, 'bold 34px sans-serif')), room, 1.0, 1.9, -8.82); // calendar on the back wall
  box(0.9, 0.6, 0.02, signMat(signTex('GRAMA!', '#4caa38', '#ffffff', 300, 200, 'bold 70px Poppins, sans-serif')), room, -1.6, 2.0, -8.82); // a poster
  // the back curtain: a hanging sheet of fake turf, hiding the door to the back room (and the hole)
  box(1.6, 2.4, 0.04, turfM, room, 1.2, 1.2, -8.6);
  box(1.8, 0.06, 0.06, chrome, room, 1.2, 2.45, -8.58);
  // v2: shelves packed with garden goods on both side walls (Rick's prize counter: every shelf full and colourful)
  const goodsCols = ['#e84a3a', '#f0c020', '#2a8ae0', '#f4f0e8', '#8a5a2a', '#3aa84a', '#e870a0', '#ff8a20'];
  for (const sx of [-3.0, 3.0]) {
    for (let lv = 0; lv < 4; lv++) {
      box(0.5, 0.04, 4.6, darkWood, room, sx, 0.4 + lv * 0.62, -4.4);
      for (let k = 0; k < 14; k++) {
        const kind = (k * 7 + lv * 3 + (sx > 0 ? 5 : 0)) % 4, col = goodsCols[(k + lv * 2) % 8];
        const z = -6.5 + k * 0.32;
        if (kind === 0) box(0.26, 0.34, 0.2, std(col, 0.6), room, sx, 0.59 + lv * 0.62, z); // a seed box
        else if (kind === 1) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), std(col, 0.4, 0.3), room, sx, 0.54 + lv * 0.62, z); // a can
        else if (kind === 2) plant(room, sx, z, 0.55, k + lv * 14);
        else box(0.3, 0.42, 0.14, burlap, room, sx, 0.63 + lv * 0.62, z); // a bag of soil
      }
    }
  }
  for (let i = 0; i < 3; i++) box(0.7, 0.9, 0.02, signMat(signTex(['PROMOÇÃO!', 'GRAMA 10m²', 'JARDINS'][i], ['#f0c020', '#ffffff', '#e84a3a'][i], '#1a3a1a', 300, 380, 'bold 52px Poppins, sans-serif')), room, -2.4 + i * 1.6, 2.3, -8.82);
  box(1.4, 0.9, 0.7, woodM, room, 1.6, 0.45, -3.4); box(1.42, 0.05, 0.72, std('#2a6a34', 0.5), room, 1.6, 0.92, -3.4); // the counter
  box(0.36, 0.26, 0.3, std('#3a3a40', 0.4), room, 1.3, 1.08, -3.4); // a till
  const roomSacks = new THREE.Group(); room.add(roomSacks);
  for (let i = 0; i < 14; i++) sack(roomSacks, -2.6 + (i % 7) * 0.5, Math.floor(i / 7) * 0.42, -7.8, R() * 3, 0.9);
  const bulb = mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbM, room, 0, 2.9, -4.5, false); void bulb;
  // the company van at the kerb, back doors open, a sack in it
  const van = new THREE.Group(); van.position.set(-2.8, 0, 6.2); van.rotation.y = -Math.PI / 2; root.add(van); // parked nose out, its back doors to the shop
  box(4.8, 1.9, 2.0, std('#f4f2ec', 0.35, 0.2), van, 0, 1.4, 0);
  box(1.3, 1.1, 1.96, std('#f4f2ec', 0.35, 0.2), van, 2.9, 1.0, 0);
  box(0.9, 0.7, 2.0, glass, van, 2.95, 1.55, 0);
  const logo = box(2.6, 0.8, 0.02, signMat(signTex('GRAMA SINTÉTICA', '#ffffff', '#1f7a2a', 1024, 300)), van, -0.2, 1.6, 1.01); void logo;
  const logo2 = box(2.6, 0.8, 0.02, signMat(signTex('GRAMA SINTÉTICA', '#ffffff', '#1f7a2a', 1024, 300)), van, -0.2, 1.6, -1.01); logo2.rotation.y = Math.PI;
  for (const [x, z] of [[1.8, 0.95], [1.8, -0.95], [-1.7, 0.95], [-1.7, -0.95]]) { const w = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16), tyre, van, x, 0.38, z); w.rotation.x = Math.PI / 2; }
  box(0.04, 1.5, 1.9, std('#1a1a1c', 0.9), van, -2.41, 1.35, 0); // the open back: dark inside
  const vanSacks = new THREE.Group(); van.add(vanSacks);
  for (let i = 0; i < 4; i++) sack(vanSacks, -2.1 + (i % 2) * 0.5, 0.55 + Math.floor(i / 2) * 0.4, -0.4 + (i % 2) * 0.6, i, 0.9);
  const carried = new THREE.Group(); root.add(carried); sack(carried, 0, 0, 0, 0, 0.95);
  // traffic: cars and a bus on the avenue (the shots drive them), parked cars at the far kerb
  const traffic: THREE.Group[] = [];
  const cols = ['#c8302a', '#2a5aa8', '#e8e4dc', '#f0b020', '#3a3a3e', '#2a8a6a', '#a8a8b0'];
  for (let i = 0; i < 7; i++) { const c = car(root, cols[i], i === 3); c.position.set(-40 + i * 13, 0, i % 2 ? 6.2 : 11.8); if (i % 2 === 0) c.rotation.y = Math.PI; traffic.push(c); }
  const b = bus(root); b.position.set(10, 0, 11.8); b.rotation.y = Math.PI; traffic.push(b);
  for (let i = 0; i < 5; i++) { const c = car(root, cols[(i + 2) % 7], i === 1); c.position.set(-26 + i * 6.2 + (i > 2 ? 14 : 0), 0, 14.1); }
  // palms, street lamps, power poles and the sagging cables between them (every frame dense, Rick's round 4)
  for (let i = 0; i < 9; i++) palm(root, -36 + i * 9 + (i === 4 ? 3.5 : 0), 2.3, 6.5 + (i % 3), 80 + i);
  for (let i = 0; i < 7; i++) palm(root, -30 + i * 10, 18.2, 7 + (i % 2), 90 + i);
  for (let i = 0; i < 6; i++) streetLamp(root, -25 + i * 10, 2.75, 1);
  const cableM = std('#1a1a1a', 0.6);
  for (let i = 0; i < 9; i++) {
    const x = -45 + i * 10; // never at x = 0: a pole in front of the shop door blocked the close shots
    mesh(new THREE.CylinderGeometry(0.11, 0.14, 9, 8), concrete, root, x, 4.5, 2.6);
    box(1.6, 0.1, 0.1, concrete, root, x, 8.6, 2.6);
    if (i < 8) for (const dz of [-0.6, 0, 0.6]) for (let k = 0; k < 6; k++) { // a sagging cable in six straight pieces
      const t0 = k / 6, t1 = (k + 1) / 6;
      const y0 = 8.65 - 0.6 * 4 * t0 * (1 - t0), y1 = 8.65 - 0.6 * 4 * t1 * (1 - t1);
      const p0 = V(x + 10 * t0, y0, 2.6 + dz), p1 = V(x + 10 * t1, y1, 2.6 + dz);
      const c = mesh(new THREE.CylinderGeometry(0.012, 0.012, p0.distanceTo(p1), 4), cableM, root, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, p0.z, false);
      c.lookAt(p1); c.rotateX(Math.PI / 2);
    }
  }
  // v2: the bookshop's open door and window show full shelves and a warm lamp (the neighbours' shot was empty dark)
  for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 18; k++) box(0.12, 0.3 + (k % 3) * 0.05, 0.22, std(goodsBook[(k + lv) % 6], 0.7), root, -9.6 + k * 0.27, 0.42 + lv * 0.46, -0.42);
  for (let lv = 0; lv < 3; lv++) box(5.0, 0.04, 0.3, darkWood, root, -7.2, 0.25 + lv * 0.46, -0.42);
  mesh(new THREE.SphereGeometry(0.16, 12, 10), bulbM, root, -7.0, 1.75, -0.3, false);
  for (let i = 0; i < 6; i++) box(0.5, 0.06, 0.36, std(goodsBook[i % 6], 0.7), root, -9.2 + i * 0.6, 0.9, 0.5); // a table of books on the sidewalk
  box(3.8, 0.05, 0.6, darkWood, root, -7.7, 0.84, 0.5); box(0.06, 0.66, 0.5, darkWood, root, -9.5, 0.51, 0.5); box(0.06, 0.66, 0.5, darkWood, root, -5.9, 0.51, 0.5);
  // hanging plants and a striped awning over the bakery door, crates of fruit outside it
  for (let i = 0; i < 4; i++) plant(root, 4.6 + i * 0.55, 0.45, 0.75, 200 + i);
    // a news kiosk, a bus stop, rubbish bins, a fruit cart: life on the sidewalk
  box(1.6, 2.2, 1.2, std('#2a6a9a', 0.5), root, 11, 1.29, 1.6); box(1.8, 0.1, 1.5, std('#f0c020', 0.5), root, 11, 2.45, 1.6);
  for (let i = 0; i < 6; i++) box(0.3, 0.4, 0.02, signMat(signTex(['O POVO', 'DIÁRIO', 'JORNAL', 'NOTÍCIAS', 'FUTEBOL', 'REVISTA'][i], ['#ffffff', '#f0e0c0', '#ffe0e0', '#e0f0ff', '#e0ffe0', '#fff0c0'][i], '#1a1a1a', 256, 340, 'bold 46px sans-serif')), root, 10.4 + (i % 3) * 0.4, 1.3 + Math.floor(i / 3) * 0.45, 2.22);
  for (const x of [-10.5, 5.5]) mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.8, 12), std('#e86a20', 0.6), root, x, 0.58, 2.5);
  const cart = new THREE.Group(); cart.position.set(-10, 0.18, 2.2); root.add(cart);
  box(1.4, 0.5, 0.8, woodM, cart, 0, 0.85, 0); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 14), tyre, cart, 0.3, 0.3, 0.42).rotation.x = Math.PI / 2;
  for (let i = 0; i < 18; i++) mesh(new THREE.SphereGeometry(0.09, 8, 6), std(['#f0a020', '#c02a1a', '#f0e040', '#4aa030'][i % 4], 0.5), cart, -0.55 + (i % 6) * 0.22, 1.15 + Math.floor(i / 6) * 0.06, -0.25 + Math.floor(i / 6) * 0.22);
  const umb = mesh(new THREE.ConeGeometry(1.1, 0.4, 10), std('#e84a3a', 0.6), cart, 0, 2.3, 0); void umb;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), chrome, cart, 0, 1.6, 0);
  bank(root);
  // far skyline beyond the bank: tall blocks in warm pastels, so no frame shows empty sky at street level
  for (let i = 0; i < 14; i++) {
    const h = 14 + R() * 26;
    box(9 + R() * 6, h, 8 + R() * 6, SKY_M[i % 5], root, -70 + i * 11, h / 2, 50 + R() * 20);
  }
  for (let i = 0; i < 10; i++) {
    const h = 12 + R() * 18;
    box(8 + R() * 4, h, 8, SKY_M[(i + 2) % 5], root, -60 + i * 13, h / 2, -22 - R() * 8);
  }

  // ================================================================ CUT: the cross-section (cut face looks +x)
  const cut = new THREE.Group(); cut.position.copy(CUT); root.add(cut);
  const earthM = new THREE.MeshStandardMaterial({ map: (() => { const t = earthTex.clone(); t.needsUpdate = true; t.repeat.set(0.35, 1 / 6.5); t.offset.set(0, 0); return t; })(), roughness: 1, color: '#e8dccc' }); // UVs are in metres: one set of layers over the 6.5 m depth
  const DEPTH = 6.5, ZA = -10, ZB = 32;
  // the block of ground below the street, cut along x = 0 (we see its face); the hollows are dark boxes set on the face
  box(6, DEPTH, ZB - ZA, earthM, cut, -3, -DEPTH / 2, (ZA + ZB) / 2);
  box(6.02, 0.25, 12, new THREE.MeshStandardMaterial({ map: (() => { const t = asphaltTex.clone(); t.needsUpdate = true; t.repeat.set(1, 3); return t; })(), roughness: 0.95 }), cut, -3, 0.12, 9); // the avenue's crust
  box(6.02, 0.3, 3, pavM, cut, -3, 0.15, 1.5); box(6.02, 0.3, 3.4, pavM, cut, -3, 0.15, 16.7);
  for (let z = 4; z < 15; z += 1.7) box(0.05, 0.12, 0.9, lineM, cut, -0.3, 0.26, z, false);
  // pipes and cables in the ground: the city's guts the tunnel passes under
  for (const [y, z, r, col] of [[-1.0, 6, 0.3, '#5a6a7a'], [-1.4, 11, 0.22, '#8a5a3a'], [-0.7, 13.5, 0.14, '#2a2a2a']] as [number, number, number, string][]) {
    const p = mesh(new THREE.CylinderGeometry(r, r, 6.1, 14), std(col, 0.5, 0.4), cut, -3, y, z); p.rotation.z = Math.PI / 2;
    mesh(new THREE.CircleGeometry(r, 14), std('#1a1a1a'), cut, 0.02, y, z, false).rotation.y = Math.PI / 2;
  }
  // the tunnel: a lit hollow on the face from the house's back room (z -7.5) to under the vault (z 26), boards and plastic
  const voidM = new THREE.MeshStandardMaterial({ color: '#e0a060', emissive: '#7a4018', emissiveIntensity: 0.6, roughness: 1 }); // the lit inside
  box(0.05, 0.75, 33.5, voidM, cut, 0.01, TUNNEL_Y + 0.38, 9.2, false);
  box(0.05, DEPTH - 2.5 + 0.6, 0.9, voidM, cut, 0.01, TUNNEL_Y + (DEPTH - 2.5) / 2 + 0.05, -7.5, false); // the shaft under the back room
  box(0.05, 1.6, 0.9, voidM, cut, 0.01, TUNNEL_Y + 0.8 + 0.4, 26.0, false); // up to the vault floor
  for (let z = -7; z < 26; z += 0.9) box(0.06, 0.08, 0.06, plywood, cut, 0.04, TUNNEL_Y + 0.78, z); // roof boards
  box(0.06, 0.03, 33.5, std('#e8f0f4', 0.2), cut, 0.04, TUNNEL_Y + 0.02, 9.2); // plastic sheet floor
  const tunnelLights: THREE.PointLight[] = [];
  for (let z = -6; z < 26; z += 3) { mesh(new THREE.SphereGeometry(0.06, 8, 6), bulbM, cut, 0.08, TUNNEL_Y + 0.65, z, false); }
  box(0.04, 0.04, 33.5, std('#1a1a1a'), cut, 0.08, TUNNEL_Y + 0.7, 9.2, false); // the light cable
  const ac = mesh(new THREE.CylinderGeometry(0.08, 0.08, 33, 8), std('#c8c8c0', 0.5), cut, 0.1, TUNNEL_Y + 0.55, 9.2); ac.rotation.x = Math.PI / 2; // the air-conditioning hose
  for (const z of [3, 15]) { const l = new THREE.PointLight('#ffb860', 6, 7, 2); l.position.set(CUT.x + 0.8, TUNNEL_Y + 0.6, CUT.z + z); scene.add(l); tunnelLights.push(l); }
  // the concrete under the vault: a slab with rebar ends showing on the cut
  box(6.02, 1.1, 8, concrete, cut, -3, 0.55 - 1.1 + 0.02, 26);
  for (let i = 0; i < 12; i++) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 6), std('#7a3a1a', 0.5, 0.6), cut, 0.02, -0.9 + (i % 3) * 0.35, 22.5 + Math.floor(i / 3) * 2.3, false).rotation.z = Math.PI / 2;
  // the house above the shaft, sliced: shop room in front, back room full of sacks, the green front and its sign
  const houseCut = new THREE.Group(); houseCut.position.set(-3, 0, 0); cut.add(houseCut);
  const green = plasterTint('#7aa860');
  box(6, 7.2, 0.3, green, houseCut, 0, 3.6, -9.0); box(6, 3.2 + 0.0, 0.3, green, houseCut, 0, 5.6, -0.15);
  box(6, 0.25, 9, std('#8a8070', 0.9), houseCut, 0, 7.3, -4.6); box(6, 0.2, 9, std('#c8b090', 0.9), houseCut, 0, 3.6, -4.6); // roof and first floor
  box(6, 0.12, 9, paint('tiles', { base: '#c8b090', seed: 76 }), houseCut, 0, 0.06, -4.6);
  box(6, 3.4, 0.2, std('#efe6d6', 0.9), houseCut, 0, 1.8, -5.6); // the wall between shop and back room
  box(6.05, 0.7, 0.08, signMat(signTex('GRAMA SINTÉTICA', '#1f7a2a', '#ffffff')), houseCut, 0, 3.85, 0.05);
  for (let i = 0; i < 3; i++) turfRoll(houseCut, 1.6, 0.12, -1.5 - i * 1.1, true, 1.4);
  for (let i = 0; i < 18; i++) sack(houseCut, 2.4 - (i % 6) * 0.55, 0.12 + Math.floor(i / 6) * 0.42, -7.0 - (i % 2) * 0.6, R() * 3, 0.95);
  const cutVan = new THREE.Group(); cutVan.position.set(-2.4, 0.3, 3.2); cut.add(cutVan);
  box(4.8, 1.9, 2.0, std('#f4f2ec', 0.35, 0.2), cutVan, 0, 1.4, 0); cutVan.rotation.y = Math.PI / 2;
  box(0.02, 0.8, 2.6, signMat(signTex('GRAMA SINTÉTICA', '#ffffff', '#1f7a2a', 1024, 300)), cutVan, 0, 1.6, 1.01).rotation.y = Math.PI / 2;
  // the bank above the vault end: its plaza, pilotis and the vault room's floor
  const bankCut = new THREE.Group(); bankCut.position.set(-3, 0, 18); cut.add(bankCut);
  const conc2 = paint('slabs', { base: '#d6cfc2', seed: 43 });
  box(6, 0.5, 14, paint('stone', { base: '#8a8478', seed: 44 }), bankCut, 0, 0.25, 7);
  box(6, 9, 10, conc2, bankCut, 0, 0.5 + 4.5 + 4.2, 9);
  for (const z of [3, 6]) box(0.8, 4.2, 0.8, conc2, bankCut, 0, 2.6, z);
  box(6.02, 3.4, 5, std('#4a5462', 0.5, 0.5), bankCut, 0, 2.2, 8.2); // the vault room seen through the cut
  const cutCage = new THREE.Group(); cutCage.position.set(-1, 0.55, 8.2); bankCut.add(cutCage);
  for (let i = 0; i < 3; i++) { box(1.2, 1.4, 0.9, std('#6a7480', 0.5, 0.6), cutCage, 1.1, 0.7, -1.4 + i * 1.4); box(1.0, 1.1, 0.7, cashM, cutCage, 1.15, 0.65, -1.4 + i * 1.4); }
  // traffic on the cut's avenue
  const cutTraffic: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const c = car(cut, cols[(i * 2) % 7], i === 2); c.position.set(-3, 0.25, -2 + i * 7); c.rotation.y = -Math.PI / 2; c.scale.setScalar(0.95); cutTraffic.push(c); }
  // the sacks travelling up: from the tunnel to the shaft, up to the room, out to the van (the "you see" shot moves them)
  const cutSacks: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const g2 = new THREE.Group(); cut.add(g2); sack(g2, 0, 0, 0, i, 0.8); g2.position.set(0.35, TUNNEL_Y + 0.05, -6 + i * 3); cutSacks.push(g2); }
  // basins of cash on the tunnel floor (the weekend)
  const cutCash = new THREE.Group(); cut.add(cutCash);
  for (let i = 0; i < 4; i++) { const bs = mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.22, 14), std('#3a6ac8', 0.5), cutCash, 0.4, TUNNEL_Y + 0.12, 18 + i * 1.6); void bs; box(0.4, 0.12, 0.3, cashM, cutCash, 0.4, TUNNEL_Y + 0.27, 18 + i * 1.6); }
  cutCash.visible = false;
  // the digger's shovel and the spark of its clang (the shots place them)
  const shovel = new THREE.Group(); root.add(shovel);
  box(0.035, 0.9, 0.035, woodM, shovel, 0, 0.45, 0); const blade = box(0.24, 0.3, 0.02, std('#8a8e94', 0.35, 0.8), shovel, 0, -0.1, 0); void blade;
  const spark = mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.9, depthWrite: false }), root, 0, -100, 0, false);
  spark.userData.noInk = true;
  // a dark rocky backdrop behind the cut, and the ground plane under the set
  box(1, 30, 80, std('#2a2420', 1), cut, -8, 0, 10);
  box(30, 0.2, 80, std('#9a8a74', 1), cut, -12, 0.0, 10);

  // ================================================================ VAULT (x = -500)
  const vault = new THREE.Group(); vault.position.copy(VAULT); root.add(vault);
  const steelM = new THREE.MeshStandardMaterial({ map: (() => { const t = steelTex.clone(); t.needsUpdate = true; t.repeat.set(3, 1); return t; })(), roughness: 0.4, metalness: 0.6 });
  box(12, 0.2, 10, paint('slabs', { base: '#8a8e90', seed: 45 }), vault, 0, -0.1, 0); // floor
  box(12, 4, 0.3, steelM, vault, 0, 2, -5); box(0.3, 4, 10, steelM, vault, -6, 2, 0); box(0.3, 4, 10, steelM, vault, 6, 2, 0);
  box(12, 0.3, 10, std('#5a626c', 0.5, 0.5), vault, 0, 4.1, 0);
  // fluorescent tubes
  for (let i = 0; i < 3; i++) box(2.2, 0.08, 0.16, new THREE.MeshStandardMaterial({ color: '#f0f8ff', emissive: '#e0f0ff', emissiveIntensity: 2.2 }), vault, -3.5 + i * 3.5, 3.92, 0, false);
  // the cages ("containers") of R$50 bricks: wire mesh boxes, bricks stacked inside (instanced)
  const cageM = std('#6a7480', 0.45, 0.7);
  const N = 5 * 6 * 7 * 4;
  const cash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.12, 0.16), cashM, N);
  let ci = 0;
  for (let c = 0; c < 5; c++) {
    const cx = c < 3 ? -4.6 : 4.6, cz = c < 3 ? -3.0 + c * 2.2 : -2.0 + (c - 3) * 2.2; // along the side walls, in shot from the door
    for (const [w, h, d, x, y, z] of [[1.9, 0.05, 1.4, 0, 0.1, 0], [1.9, 0.05, 1.4, 0, 1.9, 0], [0.05, 1.85, 1.4, -0.95, 1.0, 0], [0.05, 1.85, 1.4, 0.95, 1.0, 0], [1.9, 1.85, 0.05, 0, 1.0, -0.7]] as number[][]) box(w, h, d, cageM, vault, cx + x, y, cz + z);
    for (let y = 0; y < 7; y++) for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 4; iz++) {
      m4.compose(V(VAULT.x + cx - 0.72 + ix * 0.36, 0.2 + y * 0.13 + 0.06, cz - 0.5 + iz * 0.3), new THREE.Quaternion(), V(1, 1, 1));
      if (ci < N) cash.setMatrixAt(ci++, m4);
    }
  }
  cash.count = ci; cash.castShadow = true; cash.receiveShadow = true;
  root.add(cash);
  // the round vault door, hinged on its left: a thick disc, bolts, a wheel
  const vaultDoor = new THREE.Group(); vaultDoor.position.set(VAULT.x - 1.9, 0, 4.85); root.add(vaultDoor);
  const doorG = new THREE.Group(); doorG.position.set(1.8, 1.9, 0); vaultDoor.add(doorG);
  const disc = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.5, 40), std('#9aa2ac', 0.3, 0.8), doorG, 0, 0, 0); disc.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const bo = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), chrome, doorG, Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0); bo.rotation.x = Math.PI / 2; }
  const wheel = mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 24), chrome, doorG, 0, 0, 0.32); void wheel;
  for (let i = 0; i < 3; i++) box(0.9, 0.05, 0.05, chrome, doorG, 0, 0, 0.32).rotation.z = (i * Math.PI) / 3;
  box(4.1, 4, 0.3, steelM, vault, -3.95, 2, 5.2); box(4.3, 4, 0.3, steelM, vault, 3.85, 2, 5.2); box(3.6, 0.4, 0.3, steelM, vault, -0.1, 3.8, 5.2); // the front wall round the door
  box(12, 0.2, 10, paint('slabs', { base: '#8a8e90', seed: 45 }), vault, 0, -0.1, 10); // the corridor outside
  box(12, 4.4, 0.3, std('#c8ccd0', 0.8), vault, 0, 2.2, 15); box(0.3, 4.4, 10, std('#c8ccd0', 0.8), vault, -6, 2.2, 10); box(0.3, 4.4, 10, std('#c8ccd0', 0.8), vault, 6, 2.2, 10); box(12, 0.3, 10, std('#9aa0a6', 0.8), vault, 0, 4.3, 10);
  // the hole in the floor: a dark ring of broken concrete, rubble, a rope from the tunnel
  const floorHole = new THREE.Group(); floorHole.position.set(VAULT.x + 0.5, 0.01, 0.3); root.add(floorHole);
  mesh(new THREE.CircleGeometry(0.6, 20), std('#140c06', 1), floorHole, 0, 0.005, 0, false).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 14; i++) { const a = R() * 6.3; mesh(new THREE.DodecahedronGeometry(0.06 + R() * 0.1, 0), concrete, floorHole, Math.cos(a) * (0.7 + R() * 0.4), 0.05, Math.sin(a) * (0.7 + R() * 0.4)); }
  const rope = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6), std('#c8a060', 0.8), floorHole, 0.4, 0.3, 0.3); rope.rotation.z = 1.1;
  floorHole.visible = false;
  // v2: filing cabinets, a desk with a green banker's lamp, warm light pooling on the floor
  for (let i = 0; i < 3; i++) { box(0.9, 1.5, 0.6, std('#7a8490', 0.4, 0.5), vault, 5.0, 0.75, 1.6 + i * 0.95); for (let d = 0; d < 3; d++) box(0.3, 0.04, 0.02, chrome, vault, 4.6, 0.4 + d * 0.45, 1.6 + i * 0.95); }
  box(1.4, 0.06, 0.7, darkWood, vault, 2.4, 0.8, -4.2); box(0.08, 0.8, 0.6, darkWood, vault, 1.75, 0.4, -4.2); box(0.08, 0.8, 0.6, darkWood, vault, 3.05, 0.4, -4.2);
  mesh(new THREE.SphereGeometry(0.16, 12, 6, 0, 6.3, 0, 1.5), std('#1f6a3a', 0.3), vault, 2.0, 1.28, -4.2); mesh(new THREE.SphereGeometry(0.08, 8, 6), bulbM, vault, 2.0, 1.2, -4.2, false);
  const vlamp = new THREE.PointLight('#ffc070', 5, 6, 2); vlamp.position.set(VAULT.x + 2.0, 1.4, -3.8); scene.add(vlamp);
  for (let i = 0; i < 4; i++) box(0.5, 0.36, 0.38, cashM, vault, -1.5 + i * 0.7, 0.18, -4.3); // bricks on pallets by the back wall
    // a calendar and a clock on the wall (the countdown)
  box(0.7, 0.9, 0.02, signMat(signTex('SEXTA 5', '#ffffff', '#1a1a1a', 300, 380, 'bold 64px sans-serif')), vault, 4.6, 2.4, -4.83).userData.cal = true;
  mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 30), std('#f4f4f0', 0.5), vault, 2.8, 2.9, -4.82).rotation.x = Math.PI / 2;

  // ================================================================ LOT (x = 1000): the car dealership
  const lot = new THREE.Group(); lot.position.copy(LOT); root.add(lot);
  const lotTex = asphaltTex.clone(); lotTex.needsUpdate = true; lotTex.repeat.set(6, 6);
  const lg = new THREE.PlaneGeometry(60, 60); lg.rotateX(-Math.PI / 2);
  mesh(lg, new THREE.MeshStandardMaterial({ map: lotTex, roughness: 0.9 }), lot, 0, 0.005, 0, false);
  const pk = ['#e8e4dc', '#c8302a', '#3a3a3e', '#2a5aa8', '#a8a8b0', '#e8e4dc', '#2a8a6a', '#c8302a', '#3a3a3e', '#f0b020', '#e8e4dc'];
  for (let i = 0; i < 11; i++) { // eleven pickups in two rows, shiny, price stickers on the windscreens
    const c = car(lot, pk[i], true, 4.6);
    c.position.set(-12 + (i % 6) * 4.2, 0, i < 6 ? -6 : -12);
    c.rotation.y = -Math.PI / 2;
    box(0.5, 0.3, 0.02, signMat(signTex('R$', '#ffef40', '#c02020', 128, 80, 'bold 50px sans-serif')), c, 1.1, 1.3, 0.86);
  }
  // bunting (triangle flags strung over the lot), a showroom with a big sign, a balloon arch
  for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 26; i++) {
    const f = mesh(new THREE.ConeGeometry(0.18, 0.4, 3), std(['#e8302a', '#f0c020', '#2a6ad8', '#2aa84a'][i % 4], 0.6), lot, -14 + i * 1.1, 5.2 - 0.6 * Math.sin((i / 25) * Math.PI), -3 - r2 * 5, false);
    f.rotation.x = Math.PI;
  }
  box(26, 6, 8, plasterTint('#f4f0e8'), lot, 0, 3, -20);
  box(22, 3.4, 0.1, glass, lot, 0, 2.2, -15.95);
  box(12, 1.4, 0.15, signMat(signTex('BRILHE CAR', '#c02020', '#ffffff', 1024, 160, 'bold 110px Poppins, sans-serif')), lot, 0, 6.4, -15.9);
  palm(lot, -16, -16, 7, 160); palm(lot, 16, -16, 8, 161);
  // the sales desk out front: a table, a chair, a phone, and the stacks of cash the shots slap down
  const desk = new THREE.Group(); desk.position.set(4, 0, -1.5); lot.add(desk);
  box(1.8, 0.06, 0.9, woodM, desk, 0, 0.82, 0);
  for (const [dx, dz] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) box(0.06, 0.82, 0.06, darkWood, desk, dx, 0.41, dz);
  box(0.25, 0.1, 0.18, std('#1a1a1a', 0.4), desk, 0.6, 0.9, -0.2);
  for (let i = 0; i < 4; i++) box(0.3, 0.02, 0.4, std('#ffffff', 0.8), desk, -0.5 + i * 0.05, 0.86 + i * 0.01, 0.1); // papers
  const deskCash = new THREE.Group(); desk.add(deskCash);
  for (let i = 0; i < 9; i++) box(0.32, 0.12, 0.16, cashM, deskCash, -0.3 + (i % 3) * 0.33, 0.91 + Math.floor(i / 3) * 0.12, 0.2 + (i % 2) * 0.02);
  // a sunny backdrop: low buildings behind the lot
  for (let i = 0; i < 6; i++) box(10, 8 + R() * 6, 6, SKY_M[i % 5], lot, -25 + i * 10, 5, -32);

  // ---------------- merge and hand back the moving parts
  mergeStatic(root, [van, carried, roll, ...traffic, ...cutTraffic, shovel, vaultDoor, floorHole, cutCash, desk, roomSacks, ...cutSacks]);
  const lampLight = new THREE.PointLight('#ffc480', 0, 6, 2);
  scene.add(lampLight);
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffc070', emissiveIntensity: 2 });
  // weeds in the pavement cracks (no ink)
  const weedG = new THREE.ConeGeometry(0.02, 0.22, 3); weedG.translate(0, 0.11, 0); upNormals(weedG);
  const weeds = new THREE.InstancedMesh(weedG, std('#5aa83a', 0.9), 900);
  for (let i = 0; i < 900; i++) { m4.compose(V(-60 + R() * 120, 0.18, R() < 0.5 ? 0.1 + R() * 0.3 : 2.75 + R() * 0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(1, 0.6 + R(), 1)); weeds.setMatrixAt(i, m4); }
  weeds.userData.noInk = true; root.add(weeds);
  return {
    lampLight, lampGlass, windowGlass: lampGlass, towerLights: [],
    van, vanSacks, carried, roll, traffic, cutTraffic, shovel, spark, vaultDoor, cash, floorHole, cutCash, desk, deskCash, roomSacks, cutSacks, tunnelLights,
  };
}
