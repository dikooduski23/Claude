// The elevator film's sets (Doc Zap, Dec 2026). Units are metres, y is up.
// - The hall (around the origin): New York's 1854 Crystal Palace inside, an iron-and-glass exhibition hall. Cast-iron
//   columns, a gallery, a ribbed glass dome the sun shines through, flags, exhibits and gas lamps. In the middle stands
//   the safety hoist: two tall guide rails with notched (ratchet) iron strips, a platform that rides between them, a
//   steel wagon spring above the platform holding the rope, and two iron teeth (pawls) at the spring's ends.
// - A plain old freight hoist in a corner of the hall, for "if the rope snaps, the platform can fall".
// - A modern elevator shaft far away (x = 400) for the last line: a car on steel rails with its safety brakes.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1854);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Towards the sun: high, from the front right, so it shines down through the dome. */
export const SUN_DIR = V(0.42, 0.82, 0.38).normalize();
export const MOON_DIR = V(0.3, 0.55, -0.78).normalize();
export const MOON_SKY = V(0.25, 0.3, -0.92).normalize();

// the hoist
export const RAIL_X = 1.55; // the rails' inner faces, either side of the platform
export const RAIL_TOP = 14;
export const PLAT_HIGH = 8.2; // the platform's floor when he gives the order
export const SPRING_UP = 2.55; // the spring's height above the platform floor
export const TOOTH_H = 0.12; // the ratchet's tooth pitch (4.7 in): the few-inch drop is exactly one tooth
/** the pawls' centre above the spring line: puts their flat bottoms 5 mm above a tooth's flat top at PLAT_HIGH, so the
 *  one-tooth drop (DROP) lands them on the next tooth down, never inside the rail (Diyar's QC: the old box pawls cut
 *  into the rail and z-fought with its iron strip) */
export const PAWL_DY = 0.035;
export const DROP = 0.12;
export const WINCH = V(5.2, 0, 0.6); // the winch post the rope runs down to (where the rope is cut)
export const OLD_HOIST = V(-17, 0, -10);
export const SHAFT = V(400, 0, 0);
export const LIFT = V(400, 0, 60); // a modern lift's inside, for the passenger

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

const ironGreen = std('#2f5a52', 0.55, 0.3);
const ironDark = std('#2a2a30', 0.45, 0.6);
const gold = std('#d4a640', 0.35, 0.6);
const cream = std('#efe4cc', 0.8);
const oak = paint('wood', { base: '#a8743e', seed: 41, grime: 0 });
const darkWood = paint('wood', { base: '#6a4428', seed: 42, grime: 0.05 });
const steel = std('#b8c0ca', 0.28, 0.8);
const toothIron = std('#b4bac4', 0.4, 0.45); // lighter than the strip, so the teeth read in the close-ups
const ropeM = std('#e0bc7a', 0.85);

/** A rope (a thin cylinder) from a to b; returns the mesh so a shot can move its ends with setRope. */
function rope(parent: THREE.Object3D, r = 0.05) {
  const m = mesh(new THREE.CylinderGeometry(r, r, 1, 8), ropeM, parent);
  return m;
}
export function setRope(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a);
  const len = Math.max(0.001, d.length());
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, len, 1);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  m.visible = len > 0.01;
}

export interface Hoist {
  group: THREE.Group;
  platform: THREE.Group; // moves up and down (its y is the floor of the platform)
  spring: THREE.Mesh; // scaled in y: 1 = held flat by the rope, opens when the rope is cut
  pawlL: THREE.Mesh;
  pawlR: THREE.Mesh;
  ropeUp: THREE.Mesh; // spring to the top pulley
  ropeDown: THREE.Mesh; // pulley to the winch (cut at the bottom)
  ropeEnd: THREE.Mesh; // the cut end that whips away
  pulley: THREE.Mesh;
}

export interface World {
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  hoist: Hoist;
  /** the old freight hoist: its platform with crates drops when its rope snaps */
  oldPlat: THREE.Group;
  oldRope: THREE.Mesh;
  /** the modern elevator car and its two safety brakes (glow when they grab) */
  car: THREE.Group;
  brakeGlow: THREE.MeshStandardMaterial;
  gasLights: THREE.PointLight[];
  axe: THREE.Group; // a real axe for the close-up at the rope
  lift: { doorL: THREE.Mesh; doorR: THREE.Mesh; dispCanvas: HTMLCanvasElement; dispTex: THREE.CanvasTexture; buttons: THREE.Mesh[]; btnOn: THREE.Material; btnOff: THREE.Material };
}

/** The modern lift: doors open 0..1, the display's text, the pressed button lit. */
export function setLift(w: World, open: number, text: string, pressed: boolean) {
  const L = w.lift;
  L.doorL.position.x = -0.47 - 0.92 * open;
  L.doorR.position.x = 0.47 + 0.92 * open;
  const c = L.dispCanvas.getContext('2d')!;
  c.fillStyle = '#0c0d10';
  c.fillRect(0, 0, 256, 96);
  c.fillStyle = '#ff9a2a';
  c.font = 'bold 64px Poppins, Inter, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 128, 52);
  L.dispTex.needsUpdate = true;
  L.buttons.forEach((b, i) => (b.material = pressed && i === 5 ? L.btnOn : L.btnOff));
}

/** Put the hoist's platform at height y; open 0..1 is the spring opening, push 0..1 the pawls going out over the teeth; cut 0..1
 *  runs the rope from whole to cut (the lower rope gone, the cut end whipping up). */
export function setHoist(w: World, y: number, open = 0, cut = 0, push = open) {
  const h = w.hoist;
  h.platform.position.y = y;
  // the spring: held flat (scale.y 1) by the rope's pull; open = bowed to 2.2x and the teeth pushed out into the rails
  h.spring.scale.set(1, 1 + 1.8 * open, 1);
  // the pawls' tips: 14 cm clear of the rail when held back, 2 cm from it when out (over a tooth, never in the strip)
  const tip = RAIL_X - 0.14 + 0.12 * push;
  h.pawlR.position.x = tip;
  h.pawlL.position.x = -tip;
  const top = V(0, RAIL_TOP + 0.2, 0);
  const sprTop = V(0, y + SPRING_UP + 0.12, 0);
  const pulleyR = V(0.55, RAIL_TOP + 0.2, 0);
  if (cut <= 0) {
    setRope(h.ropeUp, sprTop, top);
    setRope(h.ropeDown, pulleyR, WINCH.clone().add(V(0, 1.15, 0)));
    h.ropeEnd.visible = false;
  } else {
    // the rope is cut at the winch: the end flies up and slackens, the part to the spring stays with the platform
    setRope(h.ropeUp, sprTop, sprTop.clone().add(V(0, 1.4 + 2 * cut, 0)));
    h.ropeDown.visible = false;
    const endY = lerpN(1.15, RAIL_TOP - 4, Math.min(1, cut * 1.4));
    setRope(h.ropeEnd, pulleyR, V(WINCH.x - 0.6 * cut, endY, WINCH.z));
  }
}
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

function buildHoist(root: THREE.Object3D): Hoist {
  const g = new THREE.Group();
  root.add(g);
  // the two guide rails: tall oak beams with an iron ratchet strip (saw teeth) on their inner faces
  const toothGeo = new THREE.BufferGeometry();
  {
    // one tooth: a wedge pointing inwards (towards the platform): a slope underneath (the platform rides up past it), a flat top (a falling pawl lands on it)
    const v = [0, 0, -0.09, 0, 0, 0.09, 0, TOOTH_H, -0.09, 0, TOOTH_H, 0.09, 0.07, TOOTH_H, -0.09, 0.07, TOOTH_H, 0.09];
    const idx = [0, 2, 4, 1, 5, 3, 0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4, 0, 4, 5, 0, 5, 1];
    toothGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    toothGeo.setIndex(idx);
    toothGeo.computeVertexNormals();
  }
  for (const side of [-1, 1]) {
    box(0.42, RAIL_TOP, 0.42, oak, g, side * (RAIL_X + 0.27), RAIL_TOP / 2, 0);
    box(0.06, RAIL_TOP, 0.22, ironDark, g, side * (RAIL_X + 0.03), RAIL_TOP / 2, 0);
    const n = Math.floor(RAIL_TOP / TOOTH_H);
    const im = new THREE.InstancedMesh(toothGeo, toothIron, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeScale(side < 0 ? 1 : -1, 1, 1).setPosition(side * RAIL_X, i * TOOTH_H, 0);
      im.setMatrixAt(i, m);
    }
    im.castShadow = im.receiveShadow = true;
    g.add(im);
    // diagonal braces to the floor
    const br = box(0.18, 6.5, 0.18, darkWood, g, side * (RAIL_X + 1.9), 2.8, 0);
    br.rotation.z = side * 0.42;
  }
  // the crossbeam and the pulley at the top
  box(RAIL_X * 2 + 1.4, 0.45, 0.5, oak, g, 0, RAIL_TOP + 0.2, 0);
  const pulley = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24), ironDark, g, 0, RAIL_TOP + 0.75, 0);
  pulley.rotation.x = Math.PI / 2;
  box(0.12, 0.9, 0.3, ironDark, g, 0, RAIL_TOP + 0.6, 0);
  // the platform: an oak floor with a rail on three sides, crates and a barrel on it
  const platform = new THREE.Group();
  g.add(platform);
  box(RAIL_X * 2 - 0.08, 0.16, 2.3, oak, platform, 0, -0.08, 0);
  box(RAIL_X * 2 - 0.08, 0.1, 0.1, darkWood, platform, 0, 0.95, -1.1);
  for (const side of [-1, 1]) {
    box(0.08, 1.0, 0.08, darkWood, platform, side * (RAIL_X - 0.1), 0.5, -1.1);
    box(0.1, 0.1, 1.2, darkWood, platform, side * (RAIL_X - 0.1), 0.95, -0.55);
    // the iron frame posts from the platform up to the spring's ends
    box(0.09, SPRING_UP, 0.09, ironDark, platform, side * (RAIL_X - 0.24), SPRING_UP / 2, 0);
  }
  const crate = paint('wood', { base: '#b88a54', seed: 43, grime: 0.05 });
  box(0.7, 0.6, 0.6, crate, platform, -0.8, 0.3, -0.55);
  box(0.55, 0.5, 0.5, crate, platform, -0.75, 0.85, -0.6);
  const bar = mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.8, 14), darkWood, platform, 0.85, 0.4, -0.6);
  bar.rotation.y = 0.4;
  // the wagon spring: a flattened oval of leaf steel across the top, the rope tied at its middle
  const sg = new THREE.TorusGeometry(1, 0.085, 10, 64);
  sg.scale(RAIL_X - 0.24, 0.24, 1);
  const spring = mesh(sg, std('#3e4450', 0.35, 0.8), platform, 0, SPRING_UP, 0);
  // two extra leaves under the top one, as a real carriage spring has
  for (const k of [0.92, 0.84]) {
    const lg = new THREE.TorusGeometry(1, 0.05, 6, 48, Math.PI);
    lg.scale((RAIL_X - 0.24) * k, 0.24 * k, 1);
    const l = mesh(lg, std('#3e4450', 0.35, 0.8), spring, 0, 0, 0.02);
    l.rotation.z = 0;
  }
  box(0.22, 0.2, 0.22, ironDark, spring, 0, 0.16, 0); // the rope's clamp at the middle
  // the two iron pawls ("teeth") at the spring's ends: a steel dog with a flat bottom that lands on a tooth's flat top and a
  // chamfered back, its tip pointing at the rail; blued steel, so it reads against the pale teeth
  const dog = new THREE.Shape();
  dog.moveTo(-0.34, -0.1);
  dog.lineTo(0, -0.1);
  dog.lineTo(0, -0.03);
  dog.lineTo(-0.09, 0.1);
  dog.lineTo(-0.34, 0.1);
  dog.closePath();
  const pawlG = new THREE.ExtrudeGeometry(dog, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  pawlG.translate(0, 0, -0.07);
  const blued = std('#2c3a56', 0.3, 0.7);
  const pawlR = mesh(pawlG, blued, platform, RAIL_X - 0.14, SPRING_UP + PAWL_DY, 0);
  const pawlL = mesh(pawlG, blued, platform, -(RAIL_X - 0.14), SPRING_UP + PAWL_DY, 0);
  pawlL.scale.x = -1;
  // an iron link from each spring end down to its pawl
  for (const side of [-1, 1]) box(0.05, 0.14, 0.05, ironDark, platform, side * (RAIL_X - 0.3), SPRING_UP + 0.06, 0);
  const ropeUp = rope(g);
  const ropeDown = rope(g);
  const ropeEnd = rope(g);
  return { group: g, platform, spring, pawlL, pawlR, ropeUp, ropeDown, ropeEnd, pulley };
}

export function buildWorld(scene: THREE.Scene, camPts: THREE.Vector3[] = []): World {
  const root = new THREE.Group();
  scene.add(root);
  const nearCam = (x: number, z: number, r = 2) => camPts.some((c) => c.y < 11 && Math.hypot(x - c.x, z - c.z) < r);

  // ---------------- the hall's floor: oak boards, with a red carpet ring around the hoist
  const fg = new THREE.PlaneGeometry(80, 80);
  fg.rotateX(-Math.PI / 2);
  planeUVs(fg, 80, 80);
  mesh(fg, paint('wood', { base: '#b07a44', seed: 44, grime: 0, rotate: true }), root, 0, 0, 0, false);
  const carpet = new THREE.MeshStandardMaterial({
    map: canvasTexture(512, 512, (c) => {
      c.fillStyle = '#8e1f26';
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = '#d4a640';
      c.lineWidth = 10;
      c.strokeRect(18, 18, 476, 476);
      c.fillStyle = 'rgba(212,166,64,0.55)';
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          c.beginPath();
          c.arc(48 + i * 60, 48 + j * 60, 9, 0, 6.3);
          c.fill();
        }
    }),
    roughness: 0.95,
  });
  const cg = new THREE.RingGeometry(3.4, 9.5, 48);
  cg.rotateX(-Math.PI / 2);
  mesh(cg, carpet, root, 0, 0.012, 0, false);

  // ---------------- cast-iron columns with gold capitals, a gallery on them, the outer walls with tall windows
  const colG = new THREE.CylinderGeometry(0.28, 0.34, 9, 16);
  for (let x = -32; x <= 32; x += 8)
    for (let z = -32; z <= 32; z += 8) {
      const r = Math.hypot(x, z);
      if (r < 14 || Math.abs(x) > 30 || Math.abs(z) > 30) continue;
      if (nearCam(x, z, 2.2)) continue;
      if (Math.hypot(x - (OLD_HOIST.x + 1.3), z - (OLD_HOIST.z + 2.6)) < 6) continue; // the old-hoist shot's line of sight
      mesh(colG, ironGreen, root, x, 4.5, z);
      mesh(new THREE.CylinderGeometry(0.55, 0.3, 0.6, 16), gold, root, x, 9.1, z);
      mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 16), gold, root, x, 0.12, z);
    }
  // the gallery: a ring deck at 9.4 m around the dome, a gold railing
  const deck = new THREE.RingGeometry(18, 31, 64, 1);
  deck.rotateX(Math.PI / 2);
  mesh(deck, oak, root, 0, 9.4, 0);
  const railG = new THREE.TorusGeometry(18.1, 0.06, 6, 96);
  railG.rotateX(Math.PI / 2);
  mesh(railG, gold, root, 0, 10.4, 0);
  mesh(railG, gold, root, 0, 9.9, 0);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5), gold, root, Math.cos(a) * 18.1, 9.9, Math.sin(a) * 18.1);
  }
  // the outer walls: cream, with tall arched windows full of bright sky
  const windowGlass = new THREE.MeshStandardMaterial({ color: '#cfe6f6', emissive: '#e8f4ff', emissiveIntensity: 1.1, roughness: 0.2 });
  const wallM = paint('plaster', { base: '#efe2c4', seed: 45, grime: 0.05 });
  for (const [wx, wz, ry] of [[0, -34, 0], [0, 34, Math.PI], [-34, 0, Math.PI / 2], [34, 0, -Math.PI / 2]] as [number, number, number][]) {
    const wall = new THREE.Group();
    wall.position.set(wx, 0, wz);
    wall.rotation.y = ry;
    root.add(wall);
    box(70, 20, 0.6, wallM, wall, 0, 10, 0);
    for (let k = -30; k <= 30; k += 6) {
      const wg = new THREE.PlaneGeometry(3.2, 7);
      mesh(wg, windowGlass, wall, k, 4.6, 0.32, false);
      mesh(new THREE.CircleGeometry(1.6, 24, 0, Math.PI), windowGlass, wall, k, 8.1, 0.32, false);
      box(0.18, 9.2, 0.2, ironGreen, wall, k - 1.7, 4.6, 0.4);
      box(0.18, 9.2, 0.2, ironGreen, wall, k + 1.7, 4.6, 0.4);
      box(3.6, 0.2, 0.25, ironGreen, wall, k, 1.0, 0.4);
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 6), ironGreen, wall, k, 4.6, 0.36);
      for (let yy = 2.2; yy < 8; yy += 1.75) box(3.2, 0.06, 0.1, ironGreen, wall, k, yy, 0.38);
    }
  }

  // ---------------- the glass dome: iron ribs and pale glass, so the sun throws the ribs' shadows on the floor
  const domeR = 18;
  const glass = new THREE.MeshStandardMaterial({ color: '#d8ecf8', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const dg = new THREE.SphereGeometry(domeR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = mesh(dg, glass, root, 0, 10.4, 0, false);
  dome.receiveShadow = false;
  for (let i = 0; i < 24; i++) {
    const rib = new THREE.TorusGeometry(domeR, 0.12, 6, 40, Math.PI / 2);
    const m = mesh(rib, ironGreen, root, 0, 10.4, 0);
    m.rotation.set(0, (i / 24) * Math.PI * 2, Math.PI / 2);
    m.rotation.order = 'YXZ';
  }
  for (const k of [0.25, 0.5, 0.72, 0.9]) {
    const ring = new THREE.TorusGeometry(domeR * Math.cos(k * Math.PI / 2), 0.1, 6, 96);
    ring.rotateX(Math.PI / 2);
    mesh(ring, ironGreen, root, 0, 10.4 + domeR * Math.sin(k * Math.PI / 2), 0);
  }
  // the flat roof over the rest of the hall (beyond the dome): glass in an iron grid
  const roofG = new THREE.PlaneGeometry(70, 70);
  roofG.rotateX(Math.PI / 2);
  const roofHole = mesh(roofG, new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0 }), root, 0, 19.9, 0, false);
  roofHole.visible = false;

  // ---------------- flags of the exhibiting nations hanging from the gallery, colourful stripes
  const flagCols = [['#c8323a', '#f4ecd8', '#2c4a8e'], ['#2e7a4a', '#f4ecd8', '#c8323a'], ['#e8b830', '#2c4a8e'], ['#2c4a8e', '#f4ecd8'], ['#c8323a', '#e8b830'], ['#1f1f24', '#e8b830', '#c8323a']];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + 0.06;
    const cols = flagCols[i % flagCols.length];
    const tex = canvasTexture(96, 256, (c) => {
      const n = cols.length;
      const vertical = i % 2 === 0;
      cols.forEach((col, k) => {
        c.fillStyle = col;
        if (vertical) c.fillRect((96 / n) * k, 0, 96 / n + 1, 256);
        else c.fillRect(0, (256 / n) * k, 96, 256 / n + 1);
      });
    });
    const f = mesh(new THREE.PlaneGeometry(1.5, 4.0, 1, 6), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 }), root, Math.cos(a) * 18.5, 7.3, Math.sin(a) * 18.5, false);
    f.lookAt(0, 7.3, 0);
    const p = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) p.setZ(k, 0.12 * Math.sin(p.getY(k) * 1.8 + i));
    f.geometry.computeVertexNormals();
  }

  // ---------------- exhibits around the floor: steam engines, carriages, statues, palms, display tables, crates
  const brass = std('#c8a050', 0.3, 0.75);
  const green = std('#2e6a4a', 0.5, 0.2);
  const red = std('#a8322c', 0.6);
  const cloth = [std('#7a1f2a', 0.9), std('#2c4a7e', 0.9), std('#2e6a4a', 0.9)];
  const leaf = std('#3e7a34', 0.85);
  const exhibit = (x: number, z: number, kind: number) => {
    if (nearCam(x, z, 2.6)) return;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z) + (R() - 0.5) * 0.6;
    root.add(g);
    if (kind === 0) {
      // a steam engine: boiler, flywheel, piston, brass trim, on a plinth
      box(2.4, 0.4, 1.4, darkWood, g, 0, 0.2, 0);
      const b = mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 20), green, g, -0.3, 0.9, 0);
      b.rotation.z = Math.PI / 2;
      mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 20), brass, g, -1.1, 0.9, 0).rotation.z = Math.PI / 2;
      const fw = mesh(new THREE.TorusGeometry(0.6, 0.07, 8, 28), ironDark, g, 0.8, 1.1, 0.5);
      fw.rotation.y = 0;
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), brass, g, 0.2, 1.5, 0);
      mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 10), ironDark, g, -0.7, 1.6, 0);
    } else if (kind === 1) {
      // a display table with a cloth and small wares on it
      const cl = cloth[Math.floor(R() * 3)];
      box(2.2, 0.85, 1.0, cl, g, 0, 0.42, 0);
      for (let k = 0; k < 5; k++) {
        const kk = R();
        const o = kk < 0.4 ? mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 10), brass, g, -0.8 + k * 0.4, 1.0, (R() - 0.5) * 0.4)
          : kk < 0.7 ? box(0.25, 0.2, 0.25, darkWood, g, -0.8 + k * 0.4, 0.95, (R() - 0.5) * 0.4)
          : mesh(new THREE.SphereGeometry(0.12, 12, 8), std(['#3a7ab0', '#c84a3a', '#e8c050'][k % 3], 0.3), g, -0.8 + k * 0.4, 0.97, (R() - 0.5) * 0.4);
        o.castShadow = true;
      }
    } else if (kind === 2) {
      // a statue on a plinth
      box(1.0, 1.4, 1.0, cream, g, 0, 0.7, 0);
      mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.4, 12), std('#e8e4dc', 0.6), g, 0, 2.1, 0);
      mesh(new THREE.SphereGeometry(0.26, 14, 10), std('#e8e4dc', 0.6), g, 0, 3.0, 0);
    } else if (kind === 3) {
      // a potted palm
      mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.7, 14), red, g, 0, 0.35, 0);
      mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6), darkWood, g, 0, 1.4, 0);
      for (let k = 0; k < 8; k++) {
        const fr = mesh(new THREE.ConeGeometry(0.22, 1.6, 4), leaf, g, 0, 2.2, 0);
        fr.geometry = fr.geometry.clone();
        fr.rotation.set(1.05, (k / 8) * Math.PI * 2, 0, 'YXZ');
        fr.position.set(Math.sin((k / 8) * Math.PI * 2) * 0.55, 2.0, Math.cos((k / 8) * Math.PI * 2) * 0.55);
      }
    } else if (kind === 4) {
      // a carriage: a body on four big wheels
      box(2.0, 0.8, 1.2, red, g, 0, 1.2, 0);
      box(1.2, 0.7, 1.2, std('#1f1f24', 0.5), g, -0.2, 1.95, 0);
      for (const [wx, wz] of [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]]) {
        const wh = mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 24), std('#e8c050', 0.5), g, wx, 0.55, wz);
        wh.rotation.y = 0;
      }
    } else {
      // a stack of crates and barrels
      const cr = paint('wood', { base: '#b88a54', seed: 46 + Math.floor(R() * 4), grime: 0.05 });
      box(0.9, 0.8, 0.9, cr, g, 0, 0.4, 0);
      box(0.8, 0.7, 0.8, cr, g, 0.1, 1.15, 0.05);
      mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.9, 14), darkWood, g, 1.0, 0.45, 0.2);
    }
  };
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2;
    const r = 10.5 + R() * 18;
    exhibit(Math.cos(a) * r, Math.sin(a) * r, i % 6);
  }

  // ---------------- gas lamps: brass posts with glass globes around the carpet, gasoliers hanging from the gallery
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffc070', emissiveIntensity: 2.4 });
  const gasLights: THREE.PointLight[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * 9.8;
    const z = Math.sin(a) * 9.8;
    if (nearCam(x, z, 1.2)) continue;
    mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 8), brass, root, x, 1.6, z);
    for (const dx of [-0.35, 0.35]) mesh(new THREE.SphereGeometry(0.2, 14, 10), lampGlass, root, x + dx * Math.sin(a), 3.3, z - dx * Math.cos(a), false);
    if (i % 2 === 0) {
      const L = new THREE.PointLight('#ffb466', 6, 12, 2);
      L.position.set(x, 3.3, z);
      scene.add(L);
      gasLights.push(L);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 15;
    const z = Math.sin(a) * 15;
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 4), ironDark, root, x, 8.2, z);
    const ring = new THREE.TorusGeometry(0.8, 0.05, 6, 24);
    ring.rotateX(Math.PI / 2);
    mesh(ring, brass, root, x, 7.0, z);
    for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.14, 10, 8), lampGlass, root, x + Math.cos(k) * 0.8, 7.12, z + Math.sin(k) * 0.8, false);
  }
  const lampLight = new THREE.PointLight('#ffc480', 0, 6, 2);
  lampLight.position.set(0, 4, 4);
  scene.add(lampLight);

  // ---------------- the safety hoist in the middle
  const hoist = buildHoist(root);
  // the winch: a post with a drum the rope winds on, where the rope is cut
  box(0.5, 1.6, 0.5, darkWood, root, WINCH.x + 0.4, 0.8, WINCH.z);
  const drum = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 16), oak, root, WINCH.x + 0.4, 1.15, WINCH.z);
  drum.rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 20), ironDark, root, WINCH.x + 0.4, 1.15, WINCH.z + 0.45);
  box(0.9, 0.12, 0.9, darkWood, root, WINCH.x + 0.4, 0.06, WINCH.z);
  // a small sign on a stand: the inventor's name is not shown (unnamed hero); just "SAFETY HOIST"
  const signTex = canvasTexture(512, 192, (c) => {
    c.fillStyle = '#1f3a34';
    c.fillRect(0, 0, 512, 192);
    c.strokeStyle = '#d4a640';
    c.lineWidth = 10;
    c.strokeRect(10, 10, 492, 172);
    c.fillStyle = '#f2e2b0';
    c.font = 'bold 66px Georgia';
    c.textAlign = 'center';
    c.fillText('SAFETY HOIST', 256, 122);
  });
  const sign = mesh(new THREE.PlaneGeometry(1.8, 0.68), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }), root, -3.3, 1.9, 2.6, false);
  sign.rotation.y = 0.35;
  box(0.08, 1.6, 0.08, brass, root, -3.3, 0.8, 2.6);

  // ---------------- the old freight hoist in a corner: a rough frame, a plain platform with crates, a frayed rope
  const old = new THREE.Group();
  old.position.copy(OLD_HOIST);
  root.add(old);
  for (const side of [-1, 1]) box(0.3, 9, 0.3, darkWood, old, side * 1.3, 4.5, 0);
  box(3.0, 0.3, 0.4, darkWood, old, 0, 9.1, 0);
  const oldPlat = new THREE.Group();
  old.add(oldPlat);
  box(2.2, 0.14, 2.0, darkWood, oldPlat, 0, 0, 0);
  const crate2 = paint('wood', { base: '#a87a44', seed: 47, grime: 0.1 });
  box(0.8, 0.7, 0.8, crate2, oldPlat, -0.4, 0.42, 0);
  box(0.6, 0.55, 0.6, crate2, oldPlat, 0.5, 0.35, 0.2);
  box(0.55, 0.5, 0.55, crate2, oldPlat, -0.3, 1.0, 0.05);
  const oldRope = rope(old, 0.03);
  oldPlat.position.y = 5.5;

  // ---------------- the modern shaft (x = 400): concrete walls, two steel T-rails, the car with its safety brakes
  const shaft = new THREE.Group();
  shaft.position.copy(SHAFT);
  root.add(shaft);
  const conc = paint('slabs', { base: '#8e9298', seed: 48, grime: 0.15 });
  box(0.4, 30, 6, conc, shaft, -2.6, 10, 0);
  box(0.4, 30, 6, conc, shaft, 2.6, 10, 0);
  box(5.6, 30, 0.4, conc, shaft, 0, 10, -2.6);
  for (const side of [-1, 1]) {
    box(0.08, 30, 0.22, steel, shaft, side * 1.75, 10, 0);
    box(0.22, 30, 0.06, steel, shaft, side * 1.85, 10, 0);
    for (let y = 0; y < 26; y += 3) box(0.5, 0.12, 0.3, ironDark, shaft, side * 2.15, y, 0);
  }
  const car = new THREE.Group();
  shaft.add(car);
  const stain = std('#c8ccd2', 0.25, 0.9);
  box(3.1, 2.6, 2.6, stain, car, 0, 1.3, 0.2);
  box(3.3, 0.3, 2.8, ironDark, car, 0, -0.1, 0.2);
  box(3.3, 0.25, 2.8, ironDark, car, 0, 2.75, 0.2);
  const lit = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 0.6 });
  box(0.12, 2.2, 0.04, lit, car, 0, 1.3, 1.53);
  for (const side of [-1, 1]) box(1.12, 2.2, 0.06, std('#aeb4bc', 0.2, 0.95), car, side * 0.6, 1.3, 1.54);
  box(3.1, 0.12, 0.08, ironDark, car, 0, 2.45, 1.55);
  const brakeGlow = new THREE.MeshStandardMaterial({ color: '#d0302a', emissive: '#ff4a2a', emissiveIntensity: 0, roughness: 0.4, metalness: 0.4 });
  for (const side of [-1, 1]) {
    // the safety brake: a steel housing under the car, two jaws either side of the rail's blade (they glow when they grab)
    box(0.32, 0.5, 0.62, ironDark, car, side * 1.45, -0.4, 0);
    for (const jz of [-0.16, 0.16]) box(0.22, 0.34, 0.08, brakeGlow, car, side * 1.75, -0.4, jz);
  }
  const shaftLight = new THREE.PointLight('#e8f0ff', 8, 14, 2);
  shaftLight.position.set(SHAFT.x, 6, SHAFT.z + 2);
  scene.add(shaftLight);

  // ---------------- a modern lift's inside (x = 400, z = 60), rebuilt after Diyar's review: a deep car seen from its back
  // corner, the doors and the lobby in front, the button panel on the right wall, a display over the doors, warm lights
  const lift = new THREE.Group();
  lift.position.copy(LIFT);
  root.add(lift);
  const panelTex = canvasTexture(256, 512, (c) => {
    // brushed steel: fine vertical streaks, a seam every panel
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, '#9aa2ac'); g.addColorStop(0.5, '#c8ced6'); g.addColorStop(1, '#a4acb6');
    c.fillStyle = g; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'; c.fillRect(R() * 256, 0, 1 + R() * 2, 512); }
    c.fillStyle = 'rgba(30,34,40,0.55)'; c.fillRect(0, 0, 3, 512); c.fillRect(253, 0, 3, 512);
  }, [3, 1]);
  const brushed = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.35, metalness: 0.75 });
  const LW = 2.2, LD = 3.4, LH = 2.7, zf = 1.2, zb = zf - LD;
  box(LW, LH, 0.08, brushed, lift, 0, LH / 2, zb);
  for (const sx of [-1, 1]) box(0.08, LH, LD, brushed, lift, sx * LW / 2, LH / 2, (zf + zb) / 2);
  const tiles = paint('slabs', { base: '#3a3632', seed: 49, grime: 0 });
  box(LW, 0.06, LD, tiles, lift, 0, 0.03, (zf + zb) / 2);
  box(LW, 0.06, LD, std('#f2f0ec', 0.6), lift, 0, LH, (zf + zb) / 2);
  const down = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff2dc', emissiveIntensity: 1.4 });
  for (const [dx, dz] of [[-0.55, -1.4], [0.55, -1.4], [-0.55, 0.2], [0.55, 0.2]]) {
    const d = mesh(new THREE.CircleGeometry(0.11, 20), down, lift, dx, LH - 0.035, dz, false);
    d.rotation.x = Math.PI / 2;
  }
  const rail = std('#7a4a2a', 0.5, 0.1);
  for (const sx of [-1, 1]) box(0.06, 0.06, LD - 0.6, rail, lift, sx * (LW / 2 - 0.08), 0.95, (zf + zb) / 2);
  // the door frame, the two door leaves (they slide shut in the shot), the display over them
  box(0.18, LH, 0.16, std('#5a6068', 0.3, 0.8), lift, -LW / 2 + 0.09, LH / 2, zf);
  box(0.18, LH, 0.16, std('#5a6068', 0.3, 0.8), lift, LW / 2 - 0.09, LH / 2, zf);
  box(LW, 0.42, 0.16, std('#5a6068', 0.3, 0.8), lift, 0, LH - 0.21, zf);
  const leafM = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.3, metalness: 0.8, color: '#e8ecf2' });
  const doorL = box(0.94, 2.25, 0.05, leafM, lift, -0.47, 1.13, zf + 0.12);
  const doorR = box(0.94, 2.25, 0.05, leafM, lift, 0.47, 1.13, zf + 0.12);
  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = 256; dispCanvas.height = 96;
  const dispTex = new THREE.CanvasTexture(dispCanvas);
  dispTex.colorSpace = THREE.SRGBColorSpace;
  mesh(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshStandardMaterial({ map: dispTex, emissive: '#ffffff', emissiveMap: dispTex, emissiveIntensity: 1.3 }), lift, 0, LH - 0.21, zf - 0.085, false).rotation.y = Math.PI;
  // the button panel on the right wall, near the doors
  const panelM = std('#2a2c30', 0.25, 0.7);
  const pnl = box(0.04, 0.9, 0.34, panelM, lift, LW / 2 - 0.06, 1.25, zf - 0.45);
  pnl.castShadow = false;
  const btnOff = new THREE.MeshStandardMaterial({ color: '#d8dce2', emissive: '#ffe8b0', emissiveIntensity: 0.15, roughness: 0.3, metalness: 0.6 });
  const btnOn = new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#ffb84a', emissiveIntensity: 2.0 });
  const buttons: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const bt = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), btnOff, lift, LW / 2 - 0.085, 0.95 + Math.floor(i / 2) * 0.15, zf - 0.53 + (i % 2) * 0.16, false);
    bt.rotation.z = Math.PI / 2;
    buttons.push(bt);
  }
  // the lobby beyond the doors: marble floor, a warm wall with a painting, a plant and two sconces
  box(8, 0.06, 6, paint('slabs', { base: '#e8e0d2', seed: 50, grime: 0 }), lift, 0, 0.0, zf + 3.1);
  box(8, 4, 0.2, paint('plaster', { base: '#c8a070', seed: 51, grime: 0 }), lift, 0, 2, zf + 5.2);
  box(1.4, 0.9, 0.05, gold, lift, 0, 1.9, zf + 5.08);
  box(1.25, 0.75, 0.04, std('#3a6a8a', 0.7), lift, 0, 1.9, zf + 5.05);
  mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.55, 14), std('#f2ece0', 0.6), lift, 1.6, 0.28, zf + 4.6);
  mesh(new THREE.IcosahedronGeometry(0.45, 1), std('#3e7a34', 0.85), lift, 1.6, 0.95, zf + 4.6);
  for (const sx of [-1.4, 1.4]) mesh(new THREE.SphereGeometry(0.12, 12, 10), down, lift, sx, 2.4, zf + 5.0, false);
  const lobbyLight = new THREE.PointLight('#ffd8a8', 7, 9, 2);
  lobbyLight.position.set(LIFT.x, 2.6, LIFT.z + zf + 3);
  scene.add(lobbyLight);
  const liftLight = new THREE.PointLight('#fff2dc', 4, 6, 2);
  liftLight.position.set(LIFT.x, 2.45, LIFT.z - 0.6);
  scene.add(liftLight);

  // a real axe for the close-up at the rope (the cutter's drawn axe is too small there)
  const axe = new THREE.Group();
  const handle = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.9, 8), oak, axe, 0, 0.45, 0);
  handle.castShadow = true;
  const headShape = new THREE.Shape();
  headShape.moveTo(-0.05, 0.0);
  headShape.lineTo(0.22, -0.05);
  headShape.quadraticCurveTo(0.27, 0.07, 0.22, 0.19);
  headShape.lineTo(-0.05, 0.14);
  headShape.closePath();
  const hg = new THREE.ExtrudeGeometry(headShape, { depth: 0.05, bevelEnabled: false });
  hg.translate(0, 0, -0.025);
  mesh(hg, steel, axe, 0.02, 0.8, 0);
  root.add(axe);
  axe.visible = false;

  const liftParts = { doorL, doorR, dispCanvas, dispTex, buttons, btnOn, btnOff };
  return { lampLight, lampGlass, windowGlass, hoist, oldPlat, oldRope, car, brakeGlow, gasLights, axe, lift: liftParts };
}
