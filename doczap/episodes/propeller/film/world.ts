// The propeller film's sets (Doc Zap, Dec 2026). Units are metres, y is up.
// - AIRFIELD (origin): a French aerodrome in spring 1915. Grass, canvas hangars, a windsock, fuel drums, the tricolour.
// - SKY (x = 600, 300 m up): the patchwork countryside below and clouds around, for the flying shots.
// - TEST (x = -300): a propeller on a test stand, for "one bad bullet, and his propeller shatters".
// - CRASH (x = 1200): a field behind German lines, where he is forced down.
// - WORKSHOP (x = 1600): Fokker's brick workshop with the captured plane, benches and the new gear.
// - CAM (x = 2000): the synchroniser, big and clean, for the "You see" cutaway.
// The aircraft are built in code: the Morane-Saulnier L parasol with steel deflector wedges on its propeller, the German
// Albatros two-seater, and the Fokker Eindecker with its synchronised gun.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1915);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.45, 0.7, 0.55).normalize();
export const MOON_DIR = V(0.3, 0.55, -0.78).normalize();
export const MOON_SKY = V(0.25, 0.3, -0.92).normalize();

export const AIRFIELD = V(0, 0, 0);
export const SKY = V(600, 70, 0); // 1 vs 1: low enough that the countryside reads behind the planes, like Rick's flying shots
export const TEST = V(-300, 0, 0);
export const CRASH = V(1200, 0, 0);
export const WORKSHOP = V(1600, 0, 0);
export const CAM = V(2000, 0, 0);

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

/** Doped aircraft linen (Dec 3 2026, from the 1 vs 1 against Rick's: our planes read as plain CG, his sets are dense
 *  with drawn detail): rib tapes with stitching, a darker seam line, oil streaks and blotchy dope, plus a bump. */
const linenCache = new Map<string, THREE.MeshStandardMaterial>();
function linen(base: string, seed: number, ribs = 10) {
  const key = base + seed + ribs;
  const hit = linenCache.get(key);
  if (hit) return hit;
  const r = rng(seed);
  const col = new THREE.Color(base);
  const sh = (k: number) => '#' + col.clone().multiplyScalar(k).getHexString();
  const draw = (c: CanvasRenderingContext2D, bump: boolean) => {
    c.fillStyle = bump ? '#808080' : base;
    c.fillRect(0, 0, 512, 512);
    // blotchy dope
    for (let i = 0; i < 70; i++) {
      c.fillStyle = bump ? `rgba(${r() < 0.5 ? 0 : 255},${0},0,0.03)` : `rgba(${r() < 0.5 ? '60,40,20' : '255,250,230'},${0.04 + r() * 0.05})`;
      c.beginPath();
      c.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 6.3);
      c.fill();
    }
    // rib tapes across, each with stitching
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * step + step / 2;
      c.fillStyle = bump ? '#b8b8b8' : sh(1.08);
      c.fillRect(x - 5, 0, 10, 512);
      c.fillStyle = bump ? '#5a5a5a' : sh(0.72);
      for (let y = 0; y < 512; y += 12) {
        c.fillRect(x - 3, y, 2, 6);
        c.fillRect(x + 2, y + 6, 2, 6);
      }
      if (!bump) {
        c.fillStyle = sh(0.86);
        c.fillRect(x + 5, 0, 2, 512);
      }
    }
    // a seam along the middle, and oil streaks trailing back
    c.fillStyle = bump ? '#606060' : sh(0.7);
    c.fillRect(0, 254, 512, 3);
    if (!bump)
      for (let i = 0; i < 6; i++) {
        const y = r() * 512;
        const g = c.createLinearGradient(0, y, 512, y);
        g.addColorStop(0, 'rgba(50,36,22,0.18)');
        g.addColorStop(1, 'rgba(50,36,22,0)');
        c.fillStyle = g;
        c.fillRect(0, y, 512, 3 + r() * 6);
      }
  };
  const map = canvasTexture(512, 512, (c) => draw(c, false));
  const bmp = canvasTexture(512, 512, (c) => draw(c, true));
  bmp.colorSpace = THREE.NoColorSpace;
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bmp, bumpScale: 1.5, roughness: 0.78 });
  linenCache.set(key, m);
  return m;
}
const wood = paint('wood', { base: '#a8743e', seed: 81, grime: 0 });
const darkWood = paint('wood', { base: '#6a4428', seed: 82, grime: 0.05 });
const steel = std('#c4ccd6', 0.25, 0.85);
const wedgeSteel = std('#cfd6de', 0.38, 0.45); // bright enough to read as steel against the dark wood
const gunMetal = std('#2a2c32', 0.4, 0.7);
const brass = std('#c8a050', 0.3, 0.75);
const rubber = std('#1e1e22', 0.9);

/** every normal pointing up: grass lit like the ground it grows from, with no ink edge on each blade */
function upNormals(g: THREE.BufferGeometry) {
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  n.needsUpdate = true;
}

/** soft smoke: billboards with a feathered grey puff (solid spheres read as a stack of balls in close shots) */
let smokeTex: THREE.CanvasTexture | null = null;
function smokePuff(parent: THREE.Object3D, x: number, y: number, z: number, size: number, shade = '#8a8486', opacity = 0.75) {
  if (!smokeTex)
    smokeTex = canvasTexture(128, 128, (c) => {
      const r = rng(77);
      for (let k = 0; k < 6; k++) {
        const cx = 64 + (r() - 0.5) * 30, cy = 64 + (r() - 0.5) * 30, rr = 30 + r() * 20;
        const g = c.createRadialGradient(cx, cy, 2, cx, cy, rr);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.6, 'rgba(255,255,255,0.25)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }
    });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: shade, transparent: true, opacity, depthWrite: false }));
  sp.position.set(x, y, z);
  sp.scale.setScalar(size);
  parent.add(sp);
  return sp;
}

/** A two-blade wooden propeller (the hub at the origin, blades along y), optionally with the steel deflector wedges on
 *  the back of each blade where the bullets cross. Returns the group that spins (about z) and the blades. */
function propeller(wedges: boolean) {
  const p = new THREE.Group();
  const blades: THREE.Mesh[] = [];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.06, 0.1);
  bladeShape.quadraticCurveTo(-0.13, 0.6, -0.09, 1.25);
  bladeShape.quadraticCurveTo(0, 1.32, 0.09, 1.25);
  bladeShape.quadraticCurveTo(0.13, 0.6, 0.06, 0.1);
  bladeShape.closePath();
  const bg = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  bg.translate(0, 0, -0.02);
  const bladeWood = paint('wood', { base: '#9a6a3a', seed: 83, grime: 0 });
  for (const a of [0, Math.PI]) {
    const b = mesh(bg, bladeWood, p);
    b.rotation.z = a;
    b.rotation.y = 0.18; // the blade's pitch
    blades.push(b);
    if (wedges) {
      // the deflector: a steel wedge on the back of the blade, its sharp edge facing the gun (bullets glance off it)
      const wg = new THREE.BufferGeometry();
      const v = [-0.1, 0, 0, 0.1, 0, 0, -0.1, 0.22, 0, 0.1, 0.22, 0, 0, 0, -0.09, 0, 0.22, -0.09];
      wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      wg.setIndex([0, 1, 3, 0, 3, 2, 0, 4, 1, 2, 3, 5, 0, 2, 5, 0, 5, 4, 1, 4, 5, 1, 5, 3]);
      wg.computeVertexNormals();
      const w = mesh(wg, wedgeSteel, b, 0, 0.5, -0.025);
      w.userData.wedge = true;
    }
  }
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16), gunMetal, p).rotation.x = Math.PI / 2;
  mesh(new THREE.ConeGeometry(0.12, 0.22, 16), std('#d8d8dc', 0.3, 0.6), p, 0, 0, 0.16).rotation.x = Math.PI / 2;
  // the blur disc: a faint ring the blades make when they spin fast (shown by the film when the prop runs)
  const disc = mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({ color: '#c8a878', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), p, 0, 0, 0.01, false);
  disc.userData.disc = true;
  return { group: p, blades, disc };
}

/** A machine gun (a barrel with a cooling jacket, the receiver, a drum or strip) pointing along +z. */
function machineGun(parent: THREE.Object3D) {
  const g = new THREE.Group();
  parent.add(g);
  box(0.12, 0.14, 0.5, gunMetal, g, 0, 0, 0);
  const jacket = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), std('#3a3c42', 0.45, 0.6), g, 0, 0.01, 0.5);
  jacket.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const r = mesh(new THREE.TorusGeometry(0.053, 0.008, 6, 16), brass, g, 0, 0.01, 0.28 + i * 0.09);
    r.rotation.x = 0;
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.01, 0.82);
  g.add(muzzle);
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 10), new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffb040', emissiveIntensity: 2.2, transparent: true, opacity: 0.85, depthWrite: false }));
  flash.rotation.x = Math.PI / 2;
  flash.position.set(0, 0.01, 0.98);
  flash.visible = false;
  flash.userData.flash = true;
  g.add(flash);
  return { gun: g, muzzle, flash };
}

export interface Plane {
  group: THREE.Group;
  prop: THREE.Group;
  blades: THREE.Mesh[];
  disc: THREE.Mesh;
  muzzle: THREE.Object3D | null;
  flash?: THREE.Mesh;
  seat: THREE.Vector3; // where the pilot's feet go (local)
  smoke?: THREE.Group;
}

/** The Morane-Saulnier L "parasol": a slim fuselage, the wing held above on struts, French roundels, a front gun. */
function morane(parent: THREE.Object3D, wedges = true, kills = 0): Plane {
  const g = new THREE.Group();
  parent.add(g);
  const doped = linen('#d8c8a0', 84);
  // fuselage: a tapered box from the engine cowling (front, +z) to the tail
  const fg = new THREE.CylinderGeometry(0.42, 0.12, 5.4, 4, 1);
  fg.rotateY(Math.PI / 4);
  fg.rotateX(Math.PI / 2);
  fg.scale(1, 1.05, 1);
  const fus = mesh(fg, doped, g, 0, 0, -1.6);
  fus.scale.set(1.1, 1, 1);
  // the rotary engine's round cowling at the front
  mesh(new THREE.CylinderGeometry(0.5, 0.46, 0.5, 24), std('#8a9098', 0.55, 0.35), g, 0, 0, 1.25).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.48, 0.03, 8, 32), std('#5a5e66', 0.35, 0.7), g, 0, 0, 1.5);
  // the parasol wing above, on struts, with roundels on top
  const wingTex = canvasTexture(1024, 256, (c) => {
    c.fillStyle = '#e2d4ac';
    c.fillRect(0, 0, 1024, 256);
    for (let x = 24; x < 1024; x += 48) {
      c.fillStyle = 'rgba(255,248,226,0.5)'; c.fillRect(x - 4, 0, 8, 256);
      c.fillStyle = 'rgba(110,86,52,0.55)';
      for (let y = 0; y < 256; y += 10) c.fillRect(x - 1, y, 2, 5);
      c.fillStyle = 'rgba(110,86,52,0.2)'; c.fillRect(x + 4, 0, 2, 256);
    }
    c.fillStyle = 'rgba(110,86,52,0.35)'; c.fillRect(0, 40, 1024, 3); c.fillRect(0, 216, 1024, 3);
    const rr = rng(7);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(90,64,36,${0.03 + rr() * 0.05})`; c.beginPath(); c.ellipse(rr() * 1024, rr() * 256, 30 + rr() * 60, 10 + rr() * 30, 0, 0, 6.3); c.fill(); }
    for (const cx of [150, 874]) {
      for (const [r, col] of [[96, '#c8323a'], [64, '#f4ecd8'], [32, '#2c4a8e']] as [number, string][]) {
        c.fillStyle = col; c.beginPath(); c.arc(cx, 128, r, 0, 6.3); c.fill();
      }
    }
  });
  const wing = mesh(new THREE.BoxGeometry(11.2, 0.09, 1.9), [std('#d8c8a0'), std('#d8c8a0'), new THREE.MeshStandardMaterial({ map: wingTex, roughness: 0.8 }), std('#cdbd96'), std('#d8c8a0'), std('#d8c8a0')], g, 0, 1.75, 0.2);
  wing.castShadow = true;
  for (const sx of [-1, 1]) {
    for (const [dz, dx] of [[0.7, 0.55], [-0.4, 0.55]]) {
      const st = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), darkWood, g, sx * dx, 0.95, dz);
      st.rotation.z = sx * 0.28;
    }
    // bracing wires from the wing to the fuselage
    const wire = mesh(new THREE.CylinderGeometry(0.006, 0.006, 4.6, 4), gunMetal, g, sx * 2.6, 0.9, 0.2, false);
    wire.rotation.z = sx * 1.22;
  }
  // tail: fin with the tricolour, tailplane
  const fin = mesh(new THREE.BoxGeometry(0.05, 0.9, 0.9), new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => {
    ['#2c4a8e', '#f4ecd8', '#c8323a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, 0, 64, 64); c.fillRect(i * 21, 0, 22, 64); });
    c.fillStyle = '#2c4a8e'; c.fillRect(0, 0, 21, 64); c.fillStyle = '#f4ecd8'; c.fillRect(21, 0, 22, 64); c.fillStyle = '#c8323a'; c.fillRect(43, 0, 21, 64);
  }), roughness: 0.8 }), g, 0, 0.45, -4.0);
  fin.castShadow = true;
  box(2.6, 0.05, 0.8, doped, g, 0, 0.05, -4.0);
  // undercarriage: V struts and two spoked wheels
  for (const sx of [-1, 1]) {
    const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), darkWood, g, sx * 0.45, -0.75, 0.5);
    leg.rotation.z = sx * -0.35;
    const wh = mesh(new THREE.TorusGeometry(0.33, 0.07, 8, 24), rubber, g, sx * 0.75, -1.25, 0.5);
    wh.rotation.y = Math.PI / 2;
    mesh(new THREE.CircleGeometry(0.3, 16), std('#cfc3a0', 0.7), g, sx * 0.75, -1.25, 0.5).rotation.y = sx * Math.PI / 2;
  }
  box(1.5, 0.04, 0.04, darkWood, g, 0, -1.25, 0.5);
  // the cockpit opening and the gun on the cowling in front of the pilot, firing through the propeller
  // the cockpit: a padded leather rim round the opening (a dark slab here read as a table in front of him)
  const rim = mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), std('#4a2e1c', 0.6), g, 0, 0.42, -0.72);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 1.3, 1);
  mesh(new THREE.CircleGeometry(0.33, 20), std('#1e1410', 0.9), g, 0, 0.41, -0.72).rotation.x = -Math.PI / 2;
  const { gun, muzzle, flash } = machineGun(g);
  gun.position.set(0, 0.62, 0.15);
  // kill marks painted on the side (for "then two more")
  const killTex = canvasTexture(256, 64, (c) => {
    c.clearRect(0, 0, 256, 64);
    drawKills(c, kills);
  });
  const killPlane = mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshBasicMaterial({ map: killTex, transparent: true, depthWrite: false }), g, 0.47, 0.05, -0.2, false);
  killPlane.rotation.y = Math.PI / 2;
  killPlane.userData.kills = { tex: killTex, canvas: killTex.image as HTMLCanvasElement, n: kills };
  const { group: prop, blades, disc } = propeller(wedges);
  prop.position.set(0, 0, 1.62);
  g.add(prop);
  return { group: g, prop, blades, disc, muzzle, flash, seat: V(0, -0.36, -0.75) };
}

/** n painted victory marks: small black crosses on a white disc, as pilots painted them */
function drawKills(c: CanvasRenderingContext2D, n: number) {
  for (let i = 0; i < n; i++) {
    const x = 32 + i * 64;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 11 : 27;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      c.lineTo(x + Math.cos(a) * r, 33 + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = '#f2c230';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#2a1e10';
    c.stroke();
  }
}
/** Repaint a Morane's kill marks (n crosses). */
export function setKills(p: Plane, n: number) {
  const k = p.group.children.find((o) => o.userData.kills)?.userData.kills as { tex: THREE.CanvasTexture; canvas: HTMLCanvasElement; n: number } | undefined;
  if (!k) return;
  const c = k.canvas.getContext('2d')!;
  if (k.n === n) return;
  k.n = n;
  c.clearRect(0, 0, 256, 64);
  drawKills(c, n);
  k.tex.needsUpdate = true;
}

/** The German Albatros two-seater: a biplane, pale green-grey, black crosses. */
function albatros(parent: THREE.Object3D): Plane {
  const g = new THREE.Group();
  parent.add(g);
  const skin = linen('#b8b89a', 85);
  const crossTex = canvasTexture(512, 128, (c) => {
    c.fillStyle = '#c8c4a4'; c.fillRect(0, 0, 512, 128);
    for (const cx of [90, 422]) {
      c.fillStyle = '#f4f0e0'; c.fillRect(cx - 46, 18, 92, 92);
      c.fillStyle = '#1a1a1e'; c.fillRect(cx - 12, 22, 24, 84); c.fillRect(cx - 42, 52, 84, 24);
    }
  });
  const wingM = [skin, skin, new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.8 }), skin, skin, skin];
  mesh(new THREE.BoxGeometry(12.8, 0.08, 1.7), wingM, g, 0, 1.3, 0.1);
  mesh(new THREE.BoxGeometry(11.6, 0.08, 1.5), wingM, g, 0, -0.1, 0.0);
  for (const sx of [-1, 1]) for (const x of [1.4, 4.2]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), darkWood, g, sx * x, 0.6, 0.1);
  const fg = new THREE.CylinderGeometry(0.5, 0.15, 6.6, 6);
  fg.rotateX(Math.PI / 2);
  mesh(fg, skin, g, 0, 0.3, -1.8);
  box(0.95, 0.75, 0.9, std('#6a6a6e', 0.4, 0.6), g, 0, 0.35, 1.5);
  const fin = mesh(new THREE.BoxGeometry(0.05, 1.0, 1.0), new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => {
    c.fillStyle = '#c8c4a4'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1a1a1e'; c.fillRect(26, 8, 12, 48); c.fillRect(10, 26, 44, 12);
  }) }), g, 0, 0.9, -5.0);
  fin.castShadow = true;
  box(3.4, 0.05, 0.9, skin, g, 0, 0.35, -5.0);
  const { group: prop, blades, disc } = propeller(false);
  prop.position.set(0, 0.35, 2.05);
  g.add(prop);
  const smoke = new THREE.Group();
  g.add(smoke);
  const puffM = new THREE.MeshStandardMaterial({ color: '#6a6264', roughness: 1 }); // cartoon smoke: solid puffs (see-through spheres read as blue bubbles)
  for (let i = 0; i < 14; i++) {
    const pf = smokePuff(smoke, (R() - 0.5) * 0.5, 0.9 + i * 0.12, 1.4 - i * 1.0, 0.8 + i * 0.28, '#4a4446', 0.85); // pouring from the hit engine and trailing back
    pf.userData.i = i;
  }
  smoke.visible = false;
  return { group: g, prop, blades, disc, muzzle: null, seat: V(0, -0.2, -0.4), smoke };
}

/** The Fokker Eindecker: a slim monoplane, pale doped linen, black crosses, a synchronised gun on the cowling. */
function eindecker(parent: THREE.Object3D): Plane {
  const g = new THREE.Group();
  parent.add(g);
  const skin = linen('#d6ccb0', 86);
  const crossTex = canvasTexture(512, 128, (c) => {
    c.fillStyle = '#d6ccb0'; c.fillRect(0, 0, 512, 128);
    for (const cx of [80, 432]) {
      c.fillStyle = '#f4f0e0'; c.fillRect(cx - 44, 20, 88, 88);
      c.fillStyle = '#1a1a1e'; c.fillRect(cx - 12, 24, 24, 80); c.fillRect(cx - 40, 52, 80, 24);
    }
  });
  mesh(new THREE.BoxGeometry(9.5, 0.08, 1.7), [skin, skin, new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.8 }), skin, skin, skin], g, 0, 0.1, 0.1);
  const fg = new THREE.CylinderGeometry(0.42, 0.1, 6.2, 8);
  fg.rotateX(Math.PI / 2);
  mesh(fg, skin, g, 0, 0.2, -1.7);
  mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.45, 24), std('#9aa0a8', 0.35, 0.7), g, 0, 0.2, 1.4).rotation.x = Math.PI / 2;
  box(0.05, 0.8, 0.9, skin, g, 0, 0.6, -4.6);
  box(2.6, 0.05, 0.8, skin, g, 0, 0.2, -4.6);
  const { gun, muzzle, flash } = machineGun(g);
  gun.position.set(0.12, 0.72, 0.35);
  const { group: prop, blades, disc } = propeller(false);
  prop.position.set(0, 0.2, 1.75);
  g.add(prop);
  return { group: g, prop, blades, disc, muzzle, flash, seat: V(0, -0.3, -0.6) };
}

export interface World {
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  gasLights: THREE.PointLight[];
  hero: Plane; // his Morane, in the sky (the hook, the fight, the loop)
  heroGround: Plane; // his Morane on the airfield / the crash field
  enemy: Plane; // the Albatros
  fokkers: Plane[]; // the Eindeckers that own the sky
  captured: Plane; // his captured Morane in the workshop
  testProp: ReturnType<typeof propeller>; // the propeller on the test stand
  splinters: THREE.Group;
  tracers: THREE.Mesh[]; // bullets in flight (glowing streaks)
  sparks: THREE.Group; // the spark where a bullet glances off a wedge
  cam: { shaft: THREE.Group; disc: THREE.Mesh; follower: THREE.Mesh; rod: THREE.Mesh; trigger: THREE.Mesh; blade: THREE.Group; gunFlash: THREE.Mesh };
  clouds: THREE.Group;
  land: THREE.Mesh;
  heroCrash: Plane;
  fokkerWs: Plane;
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);

  // ---------------- the airfield: grass, canvas hangars, a windsock, drums, the tricolour, a line of trees
  const grassTex = paint('grass', { seed: 91, grime: 0, tint: '#c0f080' }); // Rick's lawns are a vivid lime green
  const gg = new THREE.PlaneGeometry(400, 400);
  gg.rotateX(-Math.PI / 2);
  planeUVs(gg, 400, 400);
  mesh(gg, grassTex, root, 0, 0, 0, false);
  const canvasM = linen('#d8ccb0', 92);
  const stripeM = linen('#8e7a5a', 93);
  for (const [hx, hz] of [[-22, -18], [-6, -22], [10, -20]]) {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz);
    h.rotation.y = R() * 0.3 - 0.15;
    root.add(h);
    // a canvas hangar: a half-cylinder tent over wooden ribs, the door flaps tied open
    const hg = new THREE.CylinderGeometry(5.5, 5.5, 12, 24, 1, true, 0, Math.PI);
    hg.rotateZ(Math.PI / 2);
    hg.rotateY(Math.PI / 2);
    const tentM = canvasM.clone();
    tentM.side = THREE.DoubleSide; // seen through the open door: the inside must render
    mesh(hg, tentM, h, 0, 0, 0);
    const back = mesh(new THREE.CircleGeometry(5.5, 24, 0, Math.PI), tentM, h, 0, 0, -6);
    void back;
    for (let k = -5; k <= 5; k += 2.5) {
      const rib = mesh(new THREE.TorusGeometry(5.55, 0.08, 6, 24, Math.PI), darkWood, h, 0, 0, k);
      rib.rotation.z = 0;
    }
    for (const sx of [-1, 1]) {
      const flap = mesh(new THREE.PlaneGeometry(2.2, 5), stripeM, h, sx * 4.2, 2.5, 6.4);
      flap.rotation.y = sx * 0.6;
      (flap.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    }
  }
  // the windsock on its pole
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 7, 8), std('#e8e0d0', 0.6), root, 16, 3.5, -4);
  const sock = mesh(new THREE.ConeGeometry(0.45, 2.4, 16, 1, true), new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => {
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f4ecd8' : '#e05a2a'; c.fillRect(0, i * 16, 64, 16); }
  }), side: THREE.DoubleSide }), root, 17.2, 6.8, -4);
  sock.rotation.z = Math.PI / 2 + 0.25;
  // fuel drums, a tool cart, the tricolour on a pole
  for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14), std(['#5a6a3a', '#7a3a2a', '#3a4a5a'][i % 3], 0.6, 0.3), root, -14 + (i % 4) * 0.7, 0.45, -8 + Math.floor(i / 4) * 0.7);
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 8, 8), std('#e8e0d0', 0.6), root, -2, 4, -10);
  const flag = mesh(new THREE.PlaneGeometry(2.4, 1.6, 8, 1), new THREE.MeshStandardMaterial({ map: canvasTexture(96, 64, (c) => {
    c.fillStyle = '#2c4a8e'; c.fillRect(0, 0, 32, 64); c.fillStyle = '#f4ecd8'; c.fillRect(32, 0, 32, 64); c.fillStyle = '#c8323a'; c.fillRect(64, 0, 32, 64);
  }), side: THREE.DoubleSide }), root, -0.8, 7.2, -10, false);
  const fp = flag.geometry.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < fp.count; k++) fp.setZ(k, 0.15 * Math.sin(fp.getX(k) * 2.4));
  flag.geometry.computeVertexNormals();
  // a line of poplars along the field's edge, and grass tufts near the camera
  const leaf = std('#4a7a34', 0.85);
  const leaf2 = std('#6a9a3c', 0.85);
  for (let i = 0; i < 26; i++) {
    const x = -60 + i * 5 + R() * 2;
    mesh(new THREE.CylinderGeometry(0.15, 0.2, 2, 6), darkWood, root, x, 1, -45);
    // a poplar: a column of leafy clumps in two greens (a plain cone read as a toy tree)
    const sc = 0.8 + R() * 0.4;
    for (let k = 0; k < 7; k++) {
      const cl = mesh(new THREE.IcosahedronGeometry(1.25 - Math.abs(k - 2.5) * 0.16, 1), k % 2 ? leaf : leaf2, root, x + (R() - 0.5) * 0.5, (2.6 + k * 1.15) * sc, -45 + (R() - 0.5) * 0.5);
      cl.scale.set(sc, sc * 1.25, sc);
      cl.rotation.set(R() * 3, R() * 3, R() * 3);
    }
  }
  const tuftG = new THREE.ConeGeometry(0.018, 0.22, 3);
  upNormals(tuftG);
  tuftG.translate(0, 0.2, 0);
  const tufts = new THREE.InstancedMesh(tuftG, std('#7aa040', 0.9), 2600);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 2600; i++) {
    const x = (R() - 0.5) * 60, z = (R() - 0.5) * 50 + 5;
    m4.makeRotationY(R() * 6).setPosition(x, 0, z);
    tufts.setMatrixAt(i, m4);
  }
  tufts.receiveShadow = true;
  tufts.userData.noInk = true;
  root.add(tufts);

  // his Morane parked on the field (wedges on), and the same plane in the sky
  // bunting between the flagpole and the hangars, and a painted sign: the background has things to read
  {
    const flagCols = ['#2c4a8e', '#f4ecd8', '#c8323a'];
    const pts = [V(-0.8, 6.8, -10), V(-14, 5.2, -12.5)];
    for (const [p0, p1] of [[pts[0], pts[1]], [V(-0.8, 6.8, -10), V(12, 5.0, -13)]] as [THREE.Vector3, THREE.Vector3][]) {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const p = p0.clone().lerp(p1, k); p.y -= Math.sin(k * Math.PI) * 1.2;
        const fg = new THREE.BufferGeometry();
        fg.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3));
        fg.computeVertexNormals();
        const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: flagCols[i % 3], side: THREE.DoubleSide, roughness: 0.8 }));
        f.position.copy(p); f.lookAt(p.clone().add(V(0, 0, 1))); root.add(f);
      }
      const rope = mesh(new THREE.CylinderGeometry(0.01, 0.01, p0.distanceTo(p1), 4), std('#3a2a1a'), root, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 0.75, (p0.z + p1.z) / 2, false);
      rope.lookAt(p1.clone().setY((p0.y + p1.y) / 2 - 0.75)); rope.rotateX(Math.PI / 2);
    }
    const sign = mesh(new THREE.PlaneGeometry(3.4, 1.0), new THREE.MeshStandardMaterial({ map: canvasTexture(512, 150, (c) => {
      c.fillStyle = '#f0e2c0'; c.fillRect(0, 0, 512, 150); c.strokeStyle = '#6a2a1e'; c.lineWidth = 10; c.strokeRect(6, 6, 500, 138);
      c.fillStyle = '#2c4a8e'; c.font = 'bold 70px Georgia'; c.textAlign = 'center'; c.fillText('AÉRODROME', 256, 100);
    }), roughness: 0.8 }), root, -6, 4.2, -15.9, false);
    void sign;
    for (const x of [-7.6, -4.4]) box(0.15, 4.2, 0.15, darkWood, root, x, 2.1, -16);
    // a bicycle against a hangar, oil drums, a spare propeller on a trestle
    for (const [x, z] of [[-3.5, -10.5], [-3.0, -10.8], [-3.3, -11.3]]) mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14), std('#8a3a2a', 0.6, 0.3), root, x, 0.45, z);
    const spareProp = propeller(false); spareProp.disc.visible = false; spareProp.group.position.set(-12, 1.1, -9); spareProp.group.rotation.set(0, 0.4, 1.2); root.add(spareProp.group);
    box(1.6, 0.08, 0.5, darkWood, root, -12, 0.75, -9.1);
  }
  // a second Morane parked by the hangars, and a fuel truck: the field looks in use
  const spare = morane(root, false, 0);
  spare.group.position.set(-9, 1.55, -5);
  spare.group.rotation.set(-0.12, 0.9, 0);
  spare.disc.visible = false;
  const truck = new THREE.Group(); truck.position.set(9, 0, -7); truck.rotation.y = -0.6; root.add(truck);
  box(2.2, 1.3, 1.6, std('#3a5a3a', 0.6, 0.2), truck, -1.0, 1.15, 0);
  box(0.9, 0.9, 1.5, std('#3a5a3a', 0.6, 0.2), truck, 0.7, 0.95, 0);
  mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.0, 16), std('#b8382e', 0.5, 0.3), truck, -1.0, 2.1, 0).rotation.z = Math.PI / 2;
  for (const [wx, wz] of [[-1.6, 0.8], [-1.6, -0.8], [0.6, 0.8], [0.6, -0.8]]) { const wh = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14), rubber, truck, wx, 0.42, wz); wh.rotation.x = Math.PI / 2; }
  const heroGround = morane(root, true, 0);
  heroGround.group.position.set(2, 1.55, 2);
  heroGround.group.rotation.set(-0.12, 0.5, 0); // tail down on its skid
  heroGround.disc.visible = false; // parked: the engine is off
  const sky = new THREE.Group();
  sky.position.copy(SKY);
  root.add(sky);
  const hero = morane(sky, true, 0);
  const enemy = albatros(sky);
  enemy.group.position.set(0, 2, 40);
  const fokkers = [0, 1, 2, 3, 4].map(() => eindecker(sky));

  // the countryside far below the flying shots: a patchwork of fields, roads and woods
  const fieldsTex = canvasTexture(1024, 1024, (c) => {
    const cols = ['#7aa04a', '#9ab85a', '#c8b86a', '#6a8a3a', '#b8a050', '#8aa858', '#a8984a'];
    for (let i = 0; i < 260; i++) {
      c.fillStyle = cols[Math.floor(R() * cols.length)];
      c.save(); c.translate(R() * 1024, R() * 1024); c.rotate(R() * 0.6 - 0.3);
      c.fillRect(-60, -40, 60 + R() * 120, 40 + R() * 90); c.restore();
    }
    c.strokeStyle = 'rgba(200,180,140,0.8)'; c.lineWidth = 5;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(R() * 1024, 0); c.bezierCurveTo(R() * 1024, 300, R() * 1024, 700, R() * 1024, 1024); c.stroke(); }
    c.fillStyle = 'rgba(40,70,30,0.8)';
    for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse(R() * 1024, R() * 1024, 10 + R() * 30, 8 + R() * 20, R() * 3, 0, 6.3); c.fill(); }
  });
  fieldsTex.wrapS = fieldsTex.wrapT = THREE.RepeatWrapping;
  fieldsTex.repeat.set(6, 6);
  const land = new THREE.PlaneGeometry(6000, 6000);
  land.rotateX(-Math.PI / 2);
  const landMesh = mesh(land, new THREE.MeshStandardMaterial({ map: fieldsTex, roughness: 1 }), root, SKY.x, -2, SKY.z, false); // under every set's own ground
  // rolling hills, woods and hedges on the land (children of it, so they stream past with it)
  {
    const hillM = new THREE.MeshStandardMaterial({ color: '#6aa040', roughness: 1 });
    const hillM2 = new THREE.MeshStandardMaterial({ color: '#8ab84a', roughness: 1 });
    for (let i = 0; i < 70; i++) {
      const hx = (R() - 0.5) * 560, hz = -400 + R() * 2400; // kept within 280 m of the flight line: the other sets (x -300, 0, 1200+) never see them
      if (Math.abs(hx) < 60) continue;
      const h = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillM : hillM2, landMesh, hx, 0, hz, false);
      h.scale.set(40 + R() * 70, 8 + R() * 22, 50 + R() * 90);
    }
    const treeG = new THREE.IcosahedronGeometry(1, 1);
    const trees = new THREE.InstancedMesh(treeG, new THREE.MeshStandardMaterial({ color: '#3e7a30', roughness: 0.9 }), 5000);
    const m4t = new THREE.Matrix4();
    for (let i = 0; i < 5000; i++) {
      // clumps: woods and hedgerow lines
      const c = Math.floor(i / 50), r2 = rng(c * 7 + 3);
      const cx2 = (r2() - 0.5) * 500, cz2 = -300 + r2() * 1800;
      const line = c % 3 === 0;
      const x = line ? cx2 + (i % 50) * 4 : cx2 + (R() - 0.5) * 60, z = line ? cz2 : cz2 + (R() - 0.5) * 60;
      if (Math.abs(x) < 25 || Math.abs(x) > 270) { m4t.makeScale(0, 0, 0); trees.setMatrixAt(i, m4t); continue; }
      const sz = 3 + R() * 4;
      m4t.compose(V(x, sz * 0.8, z), new THREE.Quaternion(), V(sz, sz * 1.2, sz));
      trees.setMatrixAt(i, m4t);
    }
    landMesh.add(trees);
  }
  // clouds: clusters of soft white blobs around the flight path
  const clouds = new THREE.Group();
  clouds.position.copy(SKY);
  root.add(clouds);
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#e8eef8', emissiveIntensity: 0.25 });
  for (let i = 0; i < 70; i++) {
    const cg = new THREE.Group();
    const cx = (R() - 0.5) * 400;
    const cy = Math.abs(cx) < 35 ? 30 + R() * 50 : 12 + R() * 60; // above the low flight path
    cg.position.set(cx, cy, -250 + R() * 1000);
    for (let k = 0; k < 6; k++) {
      const b = mesh(new THREE.IcosahedronGeometry(6 + R() * 6, 2), cloudM, cg, (R() - 0.5) * 18, (R() - 0.3) * 5, (R() - 0.5) * 12, false);
      b.scale.y = 0.6;
    }
    clouds.add(cg);
  }

  // tracers and sparks (the film moves them)
  const tracerM = new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffb040', emissiveIntensity: 1.8 });
  const tracers: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const t = mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.6, 6), tracerM, root, 0, -500, 0, false);
    t.rotation.x = Math.PI / 2;
    tracers.push(t);
  }
  const sparks = new THREE.Group();
  root.add(sparks);
  const sparkM = new THREE.MeshStandardMaterial({ color: '#fff4c0', emissive: '#ffc040', emissiveIntensity: 5 });
  for (let i = 0; i < 9; i++) {
    const s = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 4), sparkM, sparks, 0, 0, 0, false);
    s.userData.dir = V(R() - 0.5, R() - 0.3, R() - 0.2).normalize();
  }
  sparks.visible = false;

  // ---------------- the test stand: a propeller on a wooden trestle in a field, a target board behind
  const test = new THREE.Group();
  test.position.copy(TEST);
  root.add(test);
  mesh(gg.clone(), grassTex, test, 0, 0, 0, false);
  box(0.4, 2.2, 0.4, darkWood, test, 0, 1.1, 0);
  box(1.6, 0.25, 1.0, darkWood, test, 0, 0.12, 0);
  const testProp = propeller(false);
  testProp.group.position.set(0, 2.3, 0.3);
  test.add(testProp.group);
  const splinters = new THREE.Group();
  splinters.position.set(0, 2.3, 0.35);
  test.add(splinters);
  const splM = paint('wood', { base: '#9a6a3a', seed: 87, grime: 0 });
  for (let i = 0; i < 16; i++) {
    const sp = mesh(new THREE.BoxGeometry(0.03 + R() * 0.05, 0.12 + R() * 0.3, 0.02), splM, splinters, 0, 0, 0);
    sp.userData.dir = V(R() - 0.5, R() * 0.8 + 0.1, R() * 0.6).normalize();
    sp.userData.spin = V(R() * 9, R() * 9, R() * 9);
  }
  splinters.visible = false;

  // ---------------- the crash field behind German lines: churned grass, a fence, a barn, a hedge
  const crash = new THREE.Group();
  crash.position.copy(CRASH);
  root.add(crash);
  mesh(gg.clone(), paint('grass', { seed: 94, grime: 0.05, tint: '#b8e878' }), crash, 0, 0, 0, false);
  const heroCrash = morane(crash, true, 3);
  heroCrash.group.position.set(0, 1.4, 0);
  heroCrash.group.rotation.set(-0.16, -0.6, 0.06);
  heroCrash.prop.rotation.z = 0.7;
  heroCrash.disc.visible = false;
  const barnM = paint('wood', { base: '#8a3a2a', seed: 95, grime: 0.15 });
  box(9, 5, 7, barnM, crash, -16, 2.5, -22);
  const roof = mesh(new THREE.ConeGeometry(6.6, 3, 4), paint('slabs', { base: '#5a4a3a', seed: 96, grime: 0.1 }), crash, -16, 6.4, -22);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.8;
  for (let i = 0; i < 14; i++) box(0.12, 1.1, 0.12, darkWood, crash, -20 + i * 3, 0.55, 12);
  box(42, 0.08, 0.06, darkWood, crash, 0, 0.9, 12);
  for (let i = 0; i < 18; i++) mesh(new THREE.IcosahedronGeometry(1.4, 1), std('#4a6a2a', 0.9), crash, -30 + i * 3.6, 1.0, -30);
  const smokeM = new THREE.MeshStandardMaterial({ color: '#8e898a', roughness: 1 });
  for (let i = 0; i < 10; i++) smokePuff(crash, 0.3 + i * 0.2 + Math.sin(i * 1.7) * 0.15, 1.6 + i * 0.45, 1.2 - i * 0.25, 0.8 + i * 0.25, '#625c5e', 0.9 - i * 0.05); // a soft drifting column
  void smokeM;

  // ---------------- Fokker's workshop: brick walls, tall windows, benches, an engine on a stand, the captured Morane
  const ws = new THREE.Group();
  ws.position.copy(WORKSHOP);
  root.add(ws);
  const brick = paint('brick', { base: '#9a4a34', seed: 97, grime: 0.1 });
  const floorM = paint('slabs', { base: '#7a7068', seed: 98, grime: 0.15 });
  const fl = new THREE.PlaneGeometry(30, 24);
  fl.rotateX(-Math.PI / 2);
  planeUVs(fl, 30, 24);
  mesh(fl, floorM, ws, 0, 0, 0, false);
  // the windows: small iron-framed panes with the yard outside (sky, trees, a chimney), not blank white
  const winTex = canvasTexture(256, 448, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 448); g.addColorStop(0, '#6aa8e8'); g.addColorStop(0.7, '#cfe4f4'); g.addColorStop(1, '#e8f0e0');
    c.fillStyle = g; c.fillRect(0, 0, 256, 448);
    c.fillStyle = '#9a5a44'; c.fillRect(150, 160, 34, 220); c.fillStyle = '#7a4a38'; c.fillRect(146, 150, 42, 16);
    c.fillStyle = '#5a8a44'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(i * 34, 380, 40, 60, 0, 0, 6.3); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(110, 0); c.lineTo(0, 200); c.fill();
    c.fillStyle = '#2a2a30'; for (let x = 0; x <= 256; x += 64) c.fillRect(x - 5, 0, 10, 448); for (let y = 0; y <= 448; y += 64) c.fillRect(0, y - 5, 256, 10);
  });
  const windowGlass = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.7, roughness: 0.3 });
  box(30, 9, 0.4, brick, ws, 0, 4.5, -12);
  box(0.4, 9, 24, brick, ws, -15, 4.5, 0);
  box(0.4, 9, 24, brick, ws, 15, 4.5, 0);
  for (let k = -12; k <= 12; k += 4) {
    mesh(new THREE.PlaneGeometry(2.4, 4.2), windowGlass, ws, k, 4.6, -11.78, false);
    box(2.6, 0.12, 0.2, std('#3a3a40', 0.5, 0.5), ws, k, 2.45, -11.75);
    box(0.1, 4.2, 0.12, std('#3a3a40', 0.5, 0.5), ws, k, 4.6, -11.75);
  }
  for (let x = -12; x <= 12; x += 6) box(0.3, 0.3, 24, darkWood, ws, x, 8.6, 0);
  box(30.4, 0.2, 24.4, paint('wood', { base: '#5a3a26', seed: 99, grime: 0 }), ws, 0, 8.85, 0);
  const captured = morane(ws, true, 3);
  captured.group.position.set(-3, 1.55, -3);
  captured.group.rotation.set(-0.12, 0.7, 0);
  captured.disc.visible = false;
  // benches with tools and parts; an engine on a stand; a blackboard with the timing sketch
  for (const [bx, bz] of [[6, -8], [8, 2], [-9, 4]]) {
    box(3.2, 0.12, 1.1, darkWood, ws, bx, 0.95, bz);
    for (const sx of [-1.4, 1.4]) box(0.1, 0.95, 0.9, darkWood, ws, bx + sx, 0.47, bz);
    for (let k = 0; k < 4; k++) box(0.25, 0.12, 0.15, std(['#3a3a40', '#c8a050', '#7a7a80'][k % 3], 0.4, 0.6), ws, bx - 1 + k * 0.6, 1.08, bz + (R() - 0.5) * 0.5);
  }
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.45, 9), std('#8a9098', 0.35, 0.7), ws, 5, 1.4, -2).rotation.x = Math.PI / 2;
  box(0.9, 0.9, 0.9, std('#3a3a40', 0.5, 0.4), ws, 5, 0.45, -2);
  const board = mesh(new THREE.PlaneGeometry(3.2, 2), new THREE.MeshStandardMaterial({ map: canvasTexture(512, 320, (c) => {
    c.fillStyle = '#1e2a24'; c.fillRect(0, 0, 512, 320);
    c.strokeStyle = '#e8e8e0'; c.lineWidth = 4;
    c.beginPath(); c.arc(170, 160, 80, 0, 6.3); c.stroke();
    c.beginPath(); c.moveTo(170, 160); c.lineTo(170, 70); c.moveTo(170, 160); c.lineTo(170, 250); c.stroke();
    c.beginPath(); c.arc(170, 160, 30, -0.6, 0.6); c.stroke();
    c.beginPath(); c.moveTo(250, 160); c.lineTo(430, 160); c.stroke();
    c.font = '28px Georgia'; c.fillStyle = '#e8e8e0'; c.fillText('1200 / min', 300, 120);
  }), roughness: 0.9 }), ws, -6, 3.6, -11.75, false);
  board.castShadow = false;
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffc070', emissiveIntensity: 2.4 });
  const gasLights: THREE.PointLight[] = [];
  for (const [lx, lz] of [[-6, -4], [6, -4], [0, 4]]) {
    mesh(new THREE.CylinderGeometry(0.01, 0.01, 2, 4), gunMetal, ws, lx, 7.6, lz);
    mesh(new THREE.ConeGeometry(0.5, 0.35, 16, 1, true), std('#2a4a3a', 0.5, 0.4), ws, lx, 6.6, lz);
    mesh(new THREE.SphereGeometry(0.16, 12, 10), lampGlass, ws, lx, 6.45, lz, false);
    const L = new THREE.PointLight('#ffc880', 6, 12, 2);
    L.position.set(WORKSHOP.x + lx, 6.3, WORKSHOP.z + lz);
    scene.add(L);
    gasLights.push(L);
  }
  // a new Eindecker in the workshop: "they build something better"
  const fokkerWs = eindecker(ws);
  fokkerWs.group.position.set(5.5, 1.3, 5.5);
  fokkerWs.group.rotation.y = 0.6; // its nose and gun towards the camera for the reveal
  fokkerWs.disc.visible = false;

  // ---------------- the cam cutaway: the engine's shaft, a cam disc, the follower and rod to the trigger, a blade passing
  const camRoot = new THREE.Group();
  camRoot.position.copy(CAM);
  root.add(camRoot);
  const camFloor = new THREE.PlaneGeometry(14, 10);
  camFloor.rotateX(-Math.PI / 2);
  mesh(camFloor, new THREE.MeshStandardMaterial({ color: '#223040', roughness: 0.9 }), camRoot, 0, 0.6, 2, false);
  const backdrop = mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: '#3a5470', roughness: 1 }), camRoot, 0, 3, -2.5, false);
  backdrop.receiveShadow = true;
  const shaft = new THREE.Group();
  shaft.position.set(-0.6, 2.4, 0);
  camRoot.add(shaft);
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 16), steel, shaft, 0, 0, 0).rotation.x = Math.PI / 2;
  // the cam: a round disc with one raised lobe (a bump) that pushes the follower once a turn
  const camShape = new THREE.Shape();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const d = Math.min(a % Math.PI, Math.PI - (a % Math.PI)); // two lobes, one per blade
    const lobe = Math.exp(-(d * d) / 0.06) * 0.2;
    const r = 0.42 + lobe;
    if (i === 0) camShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else camShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const camG = new THREE.ExtrudeGeometry(camShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  camG.translate(0, 0, -0.07);
  const disc = mesh(camG, std('#d4a640', 0.3, 0.75), shaft, 0, 0, 0);
  // the follower (a roller on top of the cam) and the rod up to the gun's trigger
  const follower = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), steel, camRoot, -0.6, 2.95, 0);
  follower.rotation.x = Math.PI / 2;
  const rod = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), std('#b8c0ca', 0.3, 0.8), camRoot, -0.6, 3.75, 0);
  // the gun above: receiver, barrel to the right, through the propeller's path
  const gunC = new THREE.Group();
  gunC.position.set(-0.4, 4.3, 0);
  camRoot.add(gunC);
  box(1.0, 0.36, 0.34, gunMetal, gunC, 0, 0, 0);
  const barrel = mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 12), std('#3a3c42', 0.45, 0.6), gunC, 1.7, 0.02, 0);
  barrel.rotation.z = Math.PI / 2;
  const trigger = mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), std('#c84a3a', 0.4, 0.3), gunC, -0.2, -0.26, 0);
  const gunFlash = mesh(new THREE.ConeGeometry(0.2, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffb040', emissiveIntensity: 5, transparent: true, opacity: 0.9 }), gunC, 3.2, 0.02, 0, false);
  void barrel;
  gunFlash.rotation.z = -Math.PI / 2;
  gunFlash.visible = false;
  // a propeller blade sweeping past in front of the muzzle (on the same shaft timing)
  const blade = new THREE.Group();
  blade.position.set(1.6, 3.0, 0.4);
  camRoot.add(blade);
  const bp = propeller(false);
  bp.disc.visible = false;
  blade.add(bp.group);
  bp.group.scale.setScalar(1.2);
  const camLight = new THREE.PointLight('#fff0dc', 10, 12, 2);
  camLight.position.set(CAM.x + 0.5, 6, CAM.z + 3);
  scene.add(camLight);

  // ---------------- set dressing (Dec 3 2026, the 1 vs 1 against Rick's: his frames are dense with things to look at,
  // ours measured 2.6% edge pixels to his 5.5-8.8%): crates, tools, flowers, shelves, every set
  const crateM = paint('wood', { base: '#a87a48', seed: 120, grime: 0.05 });
  const crateTex = (label: string) =>
    new THREE.MeshStandardMaterial({
      map: canvasTexture(256, 256, (c) => {
        c.fillStyle = '#a87a48'; c.fillRect(0, 0, 256, 256);
        c.strokeStyle = '#6a4626'; c.lineWidth = 14; c.strokeRect(8, 8, 240, 240);
        c.beginPath(); c.moveTo(16, 16); c.lineTo(240, 240); c.stroke();
        c.fillStyle = 'rgba(30,22,16,0.8)'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText(label, 128, 140);
        for (let i = 0; i < 6; i++) { c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc([24, 232, 24, 232, 128, 128][i], [24, 24, 232, 232, 24, 232][i], 6, 0, 6.3); c.fill(); }
      }),
      roughness: 0.8,
    });
  const crateMats = ['MUNITIONS', 'FRAGILE', 'GNOME', 'HUILE'].map(crateTex);
  const crate = (parent: THREE.Object3D, x: number, z: number, s = 0.7, rot = 0, y = 0) => {
    const b = box(s, s, s, [crateM, crateM, crateM, crateM, crateMats[Math.floor(R() * 4)], crateMats[Math.floor(R() * 4)]], parent, x, y + s / 2, z);
    b.rotation.y = rot;
    return b;
  };
  const tool = std('#5a5e66', 0.4, 0.7);
  const red = std('#b8382e', 0.5, 0.2);
  /** a red tool chest with drawers and spanners on top */
  const toolChest = (parent: THREE.Object3D, x: number, z: number, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    box(1.0, 0.8, 0.5, red, g, 0, 0.4, 0);
    for (let i = 0; i < 3; i++) { box(0.92, 0.02, 0.02, std('#2a2a2e', 0.5), g, 0, 0.2 + i * 0.22, 0.26); box(0.16, 0.04, 0.04, brass, g, 0, 0.27 + i * 0.22, 0.27); }
    for (let i = 0; i < 4; i++) { const sp = box(0.32, 0.025, 0.05, tool, g, -0.3 + i * 0.2, 0.82, (R() - 0.5) * 0.3); sp.rotation.y = R() * 3; }
    return g;
  };
  /** a wooden ladder leaning on something */
  const ladder = (parent: THREE.Object3D, x: number, z: number, rot: number, h = 3) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(0, rot, -0.25); parent.add(g);
    for (const sx of [-0.22, 0.22]) box(0.06, h, 0.06, wood, g, sx, h / 2, 0);
    for (let y = 0.3; y < h; y += 0.32) box(0.44, 0.04, 0.05, wood, g, 0, y, 0);
  };
  /** meadow flowers and tall grass, instanced, around a centre */
  const meadow = (parent: THREE.Object3D, cx: number, cz: number, w: number, d: number, n: number, seed: number) => {
    const r = rng(seed);
    const stemG = new THREE.CylinderGeometry(0.006, 0.009, 0.36, 4); stemG.translate(0, 0.18, 0);
    const headG = new THREE.IcosahedronGeometry(0.026, 1);
    const bladeG = new THREE.ConeGeometry(0.014, 0.32, 3); bladeG.translate(0, 0.16, 0); // fine painted tufts, not spikes
    upNormals(bladeG); // lit and inked like the ground: no black outline on every blade
    const stems = new THREE.InstancedMesh(stemG, std('#5a8a30', 0.9), n);
    const blades = new THREE.InstancedMesh(bladeG, std('#5aa830', 0.9), n * 2);
    const cols = ['#f4e04a', '#ffffff', '#e84a3a', '#c86ae0', '#ffb030'];
    const heads = cols.map((c) => new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.15 }), n));
    const counts = cols.map(() => 0);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const x = cx + (r() - 0.5) * w, z = cz + (r() - 0.5) * d, s = 0.5 + r() * 0.6;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3));
      m.compose(V(x, -1, z), q, V(s, s, s)); stems.setMatrixAt(i, m); // stems hidden below ground
      const k = Math.floor(r() * cols.length);
      m.compose(V(x, 0.12 + 0.12 * s, z), q, V(s, s, s)); if (i % 3 === 0) heads[k].setMatrixAt(counts[k]++, m);
      for (let j = 0; j < 2; j++) {
        q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5));
        m.compose(V(x + (r() - 0.5) * 0.4, 0, z + (r() - 0.5) * 0.4), q, V(1, 0.4 + r() * 0.5, 1)); blades.setMatrixAt(i * 2 + j, m);
      }
    }
    heads.forEach((h, k) => { h.count = counts[k]; h.userData.noInk = true; parent.add(h); });
    stems.receiveShadow = blades.receiveShadow = true;
    blades.userData.noInk = stems.userData.noInk = true;
    parent.add(stems, blades);
  };
  // the airfield: mechanics' things round his plane, flowers along the edges, sandbags by the hangars
  crate(root, -1.6, 0.5, 0.8, 0.3); crate(root, -1.0, 0.0, 0.6, -0.2); crate(root, -1.3, 0.3, 0.55, 0.6, 0.8);
  toolChest(root, 4.6, 3.4, -0.6);
  crate(root, 2.54, 4.66, 0.7, 0.5); // he stands on it to fit the wedges
  ladder(root, 3.4, -0.4, 0.4);
  crate(root, -9.5, 3.5, 0.7, 0.2); crate(root, 1.5, 9.8, 0.6, -0.4);
  const sandM = paint('burlap', { base: '#b8a078', seed: 121 });
  for (let i = 0; i < 22; i++) { const sb = mesh(new THREE.CapsuleGeometry(0.22, 0.4, 4, 8), sandM, root, -26 + (i % 11) * 0.62, 0.22 + Math.floor(i / 11) * 0.36, -11); sb.rotation.z = Math.PI / 2; sb.scale.set(1, 1, 0.7); }
  meadow(root, 0, 8, 26, 10, 2400, 122);
  meadow(root, -8, -6, 18, 6, 500, 123);
  // a bicycle-wheeled fuel cart and a mechanic's bench under the flag
  box(2.2, 0.08, 0.8, darkWood, root, -4.5, 0.85, -6); for (const sx of [-1, 1]) box(0.08, 0.85, 0.7, darkWood, root, -4.5 + sx, 0.42, -6);
  for (let k = 0; k < 5; k++) mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.25, 10), std(['#c8a050', '#7a3a2a', '#3a4a5a'][k % 3], 0.4, 0.5), root, -5.3 + k * 0.4, 1.0, -6);
  // the test stand: a target board and sandbags behind the propeller, flowers
  box(2.6, 2.2, 0.15, paint('wood', { base: '#c8a070', seed: 124 }), test, 0, 1.6, -4);
  const tgt = mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, (c) => { for (let i = 5; i > 0; i--) { c.fillStyle = i % 2 ? '#c8323a' : '#f4ecd8'; c.beginPath(); c.arc(128, 128, i * 25, 0, 6.3); c.fill(); } }) }), test, 0, 1.7, -3.9, false);
  void tgt;
  for (let i = 0; i < 14; i++) { const sb = mesh(new THREE.CapsuleGeometry(0.22, 0.4, 4, 8), sandM, test, -2 + (i % 7) * 0.62, 0.22 + Math.floor(i / 7) * 0.36, -4.5); sb.rotation.z = Math.PI / 2; }
  toolChest(test, 1.6, -0.6, -0.4);
  crate(test, -1.5, -0.8, 0.6, 0.4);
  meadow(test, 0, 0, 14, 12, 600, 125);
  // the crash field: wildflowers, hay bales, a broken wheel, his torn-off wheel
  meadow(crash, 0, 2, 26, 18, 3000, 126);
  const hayM = paint('burlap', { base: '#d8b860', seed: 127 });
  {
    const fh = new THREE.Group(); fh.position.set(-14, 0, 1); fh.rotation.y = Math.PI / 2 + 0.3; crash.add(fh);
    const wallM = paint('plaster', { base: '#f0d090', seed: 128, grime: 0.12 });
    box(8, 4.2, 6, wallM, fh, 0, 2.1, 0);
    const rf = mesh(new THREE.ConeGeometry(6.2, 3.2, 4), paint('tiles', { base: '#a84a32', seed: 129 }), fh, 0, 5.8, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.78);
    const winM = new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#ffb860', emissiveIntensity: 0.6 });
    for (const wx of [-2.6, 0, 2.6]) { mesh(new THREE.PlaneGeometry(1.0, 1.2), winM, fh, wx, 2.4, 3.01, false); box(1.3, 0.12, 0.2, darkWood, fh, wx, 1.75, 3.05); for (const sx of [-0.62, 0.62]) box(0.5, 1.3, 0.06, std('#3a6a5a', 0.6), fh, wx + sx * 1.2, 2.4, 3.05); }
    box(1.2, 2.2, 0.1, darkWood, fh, 3.4, 1.1, 3.02);
    mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 8), paint('brick', { base: '#8a4a34', seed: 130 }), fh, -2.5, 7.0, -1);
    const stoneM = paint('stone', { base: '#b0a898', seed: 131 });
    for (let i = 0; i < 16; i++) box(1.0, 0.7, 0.6, stoneM, crash, -8.5, 0.35, -6 + i * 1.02).rotation.y = (R() - 0.5) * 0.1;
    const cart = new THREE.Group(); cart.position.set(-10, 0, 6.5); cart.rotation.y = 0.7; crash.add(cart);
    box(2.4, 0.15, 1.4, darkWood, cart, 0, 0.9, 0); box(2.4, 0.5, 0.08, darkWood, cart, 0, 1.2, 0.68); box(2.4, 0.5, 0.08, darkWood, cart, 0, 1.2, -0.68);
    for (const sz of [-0.8, 0.8]) { const wh = mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20), darkWood, cart, 0, 0.55, sz); for (let k = 0; k < 6; k++) box(0.04, 1.05, 0.04, darkWood, cart, 0, 0.55, sz).rotation.x = (k * Math.PI) / 6; void wh; }
    for (let i = 0; i < 9; i++) mesh(new THREE.IcosahedronGeometry(0.6 + R() * 0.5, 1), std('#4a7a34', 0.9), crash, -8 + R() * 1.5, 0.6, -10 + i * 2.4);
  }
  for (const [hx, hz] of [[-7, -2], [-8.5, -1], [6, -6], [-6, 6]]) { const h = mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 18), hayM, crash, hx, 0.7, hz); h.rotation.z = Math.PI / 2; h.rotation.y = R(); }
  // the workshop: shelves of parts, spare propellers on the wall, a pegboard of tools, crates, a hoist chain
  for (const [sx, sz, ry] of [[-14.6, -4, Math.PI / 2], [-14.6, 4, Math.PI / 2], [14.6, -2, -Math.PI / 2]] as [number, number, number][]) {
    const sh = new THREE.Group(); sh.position.set(sx, 0, sz); sh.rotation.y = ry; ws.add(sh);
    for (const px of [-1.4, 1.4]) box(0.08, 3, 0.5, darkWood, sh, px, 1.5, 0);
    for (let y = 0.5; y < 3; y += 0.7) {
      box(2.9, 0.06, 0.5, darkWood, sh, 0, y, 0);
      for (let k = 0; k < 5; k++) {
        const t = R();
        if (t < 0.4) box(0.35, 0.3, 0.3, std(['#7a5a3a', '#3a4a5a', '#8a3a2a'][k % 3], 0.7), sh, -1.1 + k * 0.55, y + 0.18, 0);
        else if (t < 0.7) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 12), std(['#c8a050', '#5a5e66', '#3a6a4a'][k % 3], 0.4, 0.6), sh, -1.1 + k * 0.55, y + 0.17, 0);
        else mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 14), tool, sh, -1.1 + k * 0.55, y + 0.15, 0);
      }
    }
  }
  for (let k = 0; k < 4; k++) { const sp = propeller(false); sp.disc.visible = false; sp.group.position.set(-9 + k * 3.2, 5.2, -11.6); sp.group.rotation.z = 0.3 + k * 0.4; sp.group.scale.setScalar(0.9); ws.add(sp.group); }
  const peg = mesh(new THREE.PlaneGeometry(3.4, 1.8), new THREE.MeshStandardMaterial({ map: canvasTexture(512, 270, (c) => {
    c.fillStyle = '#c8a878'; c.fillRect(0, 0, 512, 270); c.fillStyle = '#6a5038';
    for (let x = 16; x < 512; x += 24) for (let y = 16; y < 270; y += 24) { c.beginPath(); c.arc(x, y, 2.5, 0, 6.3); c.fill(); }
    c.strokeStyle = '#3a3a40'; c.lineWidth = 9; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = 40 + i * 52; c.beginPath(); c.moveTo(x, 40); c.lineTo(x + (i % 2 ? 8 : -6), 150 + (i % 3) * 30); c.stroke(); c.beginPath(); c.arc(x, 40, 12, 0, 6.3); c.stroke(); }
  }), roughness: 0.85 }), ws, 9, 2.4, -11.75, false);
  void peg;
  crate(ws, 10, 4.5, 0.8, 0.2); crate(ws, 10.9, 4.2, 0.6, -0.3); crate(ws, 10.4, 4.4, 0.55, 0.5, 0.8);
  crate(ws, -11, -9, 0.9, 0.1); crate(ws, -10, -9.4, 0.7, 0.4);
  toolChest(ws, 2.5, -8.5, 0);
  for (let i = 0; i < 18; i++) mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10), tool, ws, 2 + Math.sin(i) * 0.04, 8.5 - i * 0.1, -6).rotation.y = i % 2 ? 0 : Math.PI / 2;
  // a poster on the wall: the factory's name
  mesh(new THREE.PlaneGeometry(1.6, 2.2), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 352, (c) => {
    c.fillStyle = '#e8d8b0'; c.fillRect(0, 0, 256, 352); c.fillStyle = '#2a2a30'; c.font = 'bold 40px Georgia'; c.textAlign = 'center';
    c.fillText('FOKKER', 128, 70); c.font = '24px Georgia'; c.fillText('FLUGZEUGWERKE', 128, 104); c.fillText('SCHWERIN', 128, 320);
    c.strokeStyle = '#2a2a30'; c.lineWidth = 6; c.beginPath(); c.moveTo(40, 210); c.lineTo(216, 210); c.moveTo(128, 160); c.lineTo(128, 250); c.moveTo(100, 230); c.lineTo(156, 230); c.stroke();
  }), roughness: 0.9 }), ws, 14.75, 3.4, 6, false).rotation.y = -Math.PI / 2;

  const lampLight = new THREE.PointLight('#ffc480', 0, 6, 2);
  scene.add(lampLight);
  return {
    lampLight, lampGlass, windowGlass, gasLights, hero, heroGround, enemy, fokkers, captured, testProp, splinters, tracers, sparks,
    cam: { shaft, disc, follower, rod, trigger, blade, gunFlash }, clouds, land: landMesh, heroCrash, fokkerWs,
  };
}
