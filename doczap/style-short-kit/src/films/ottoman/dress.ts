// Round 4 set dressing (Diyar: "1 vs 1 with Rick's"). The reference sets are dense: every patch of ground has tufts,
// flowers, stones, bushes and props, so the frame is full of small lit-and-shaded shapes (measured edge density 0.085
// against our bare hill's 0.043). Everything here is instanced, so thousands of pieces cost a few draw calls.
import * as THREE from 'three';
import { rng } from '../../engine/util';

const R = rng(1857);
type HFn = (x: number, z: number) => number;

const std = (color: string, rough = 0.85, flat = true) => new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: flat });

/** Scatter n instances of geo over the hill, avoiding the road; each gets a random scale, turn and colour from cols. */
function scatter(
  root: THREE.Object3D, H: HFn, geo: THREE.BufferGeometry, mat: THREE.Material, n: number,
  area: { x0: number; x1: number; z0: number; z1: number }, s0: number, s1: number, cols: string[],
  keep: (x: number, z: number) => boolean, tilt = 0.15, sink = 0,
) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const c = new THREE.Color();
  let k = 0;
  for (let tries = 0; k < n && tries < n * 6; tries++) {
    const x = area.x0 + R() * (area.x1 - area.x0);
    const z = area.z0 + R() * (area.z1 - area.z0);
    if (!keep(x, z)) continue;
    const s = s0 + R() * (s1 - s0);
    e.set((R() - 0.5) * tilt, R() * Math.PI * 2, (R() - 0.5) * tilt);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, H(x, z) - sink * s, z), q, new THREE.Vector3(s, s * (0.8 + R() * 0.4), s));
    im.setMatrixAt(k, m);
    im.setColorAt(k, c.set(cols[Math.floor(R() * cols.length)]).offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.06));
    k++;
  }
  im.count = k;
  im.castShadow = true;
  im.receiveShadow = true;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  root.add(im);
  return im;
}

/** A clump of three or four grass blades (thin cones leaning out), merged into one geometry. */
function tuftGeo() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(0.05, 0.42 + (i % 3) * 0.1, 3);
    g.translate(0, 0.2, 0);
    g.rotateZ((i - 2) * 0.28);
    g.rotateY(i * 1.3);
    parts.push(g.toNonIndexed());
  }
  return merge(parts);
}

function merge(parts: THREE.BufferGeometry[]) {
  let n = 0;
  for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) {
    const g = p.index ? p.toNonIndexed() : p;
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    if (!g.userData.smooth) g.computeVertexNormals();
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

/** A soft lumpy ball with smooth normals (foliage reads painted, not faceted). */
function blob(r: number, x: number, y: number, z: number, seed: number) {
  const g0 = new THREE.IcosahedronGeometry(r, 2);
  const g = g0.index ? g0.toNonIndexed() : g0;
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.09 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 7 + seed * 2) * Math.sin(v.z * 8);
    const d = v.clone().normalize();
    n.set([d.x, d.y, d.z], i * 3);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x + x, v.y + y, v.z + z);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.userData.smooth = true;
  return g;
}

/** A bush: a few lumpy balls. */
function bushGeo() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    parts.push(blob(0.42 + (i % 2) * 0.16, Math.cos(i * 1.7) * 0.42, 0.38 + (i % 3) * 0.14, Math.sin(i * 1.7) * 0.42, i));
  }
  return merge(parts);
}

/** An Istanbul cypress: a tall pointed column of foliage on a short trunk. */
function cypress(root: THREE.Object3D, x: number, y: number, z: number, s: number, leaf: THREE.Material, bark: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.2, 6), bark);
  trunk.position.y = 0.6;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 6.5, 14, 3), leaf);
  crown.position.y = 4.0;
  const mid = new THREE.Mesh(blob(0.95, 0, 0, 0, 3), leaf);
  mid.scale.set(1, 1.6, 1);
  mid.position.y = 2.2;
  for (const o of [trunk, crown, mid]) {
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
  }
  g.scale.setScalar(s);
  root.add(g);
}

/** An umbrella pine: a flat wide canopy of lumps on a leaning trunk. */
function pine(root: THREE.Object3D, x: number, y: number, z: number, s: number, leaf: THREE.Material, bark: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 4.2, 7), bark);
  trunk.position.y = 2.1;
  trunk.rotation.z = 0.12;
  g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(blob(1.1, 0, 0, 0, i), leaf);
    const a = (i / 6) * Math.PI * 2;
    b.position.set(0.25 + Math.cos(a) * 1.3, 4.3 + (i % 2) * 0.3, Math.sin(a) * 1.3);
    b.scale.set(1.2, 0.55, 1.2);
    g.add(b);
  }
  const top = new THREE.Mesh(blob(1.3, 0, 0, 0, 9), leaf);
  top.position.set(0.3, 4.75, 0);
  top.scale.set(1.3, 0.55, 1.3);
  g.add(top);
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  g.scale.setScalar(s);
  root.add(g);
}

/** A barrel with two iron bands. */
function barrel(root: THREE.Object3D, x: number, y: number, z: number, wood: THREE.Material, iron: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 14), wood);
  b.position.y = 0.48;
  b.scale.set(1, 1, 1);
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 8), wood);
  bulge.scale.set(1, 1.2, 1);
  bulge.position.y = 0.48;
  g.add(b, bulge);
  for (const h of [0.2, 0.76]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.025, 6, 20), iron);
    r.rotation.x = Math.PI / 2;
    r.position.y = h;
    g.add(r);
  }
  g.rotation.y = R() * 6;
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  root.add(g);
}

export function dressHill(root: THREE.Object3D, H: HFn, opts: { roadHalf: number; avoid: (x: number, z: number) => boolean }) {
  const offRoad = (x: number, z: number) => Math.abs(x) > opts.roadHalf && !opts.avoid(x, z) && H(x, z) > 0.2;
  const hill = { x0: -45, x1: 45, z0: -4, z1: 60 };
  // the side-view shots look at the road from x 20 to 25: keep bushes and trees out of that line of sight
  const sideView = (x: number, z: number) => x > 3 && x < 27 && z > 10 && z < 34;

  // the dirt track the logs lie on: packed brown earth, slightly wider than the logs
  {
    const segs = 120;
    const g = new THREE.PlaneGeometry(5.6, 40, 6, segs);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 16);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)) + 0.035);
    g.computeVertexNormals();
    const tex = earthTexture();
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: true });
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    root.add(o);
  }

  const grassCols = ['#6a9a3a', '#7eaa40', '#5a8a34', '#92b048', '#76a23c'];
  scatter(root, H, tuftGeo(), std('#ffffff', 0.9), 5200, hill, 0.7, 1.4, grassCols, offRoad, 0.25);
  // flowers: little white, yellow and red heads
  const flower = new THREE.IcosahedronGeometry(0.07, 0);
  flower.translate(0, 0.3, 0);
  scatter(root, H, flower, std('#ffffff', 0.6), 1400, hill, 0.8, 1.3, ['#fff6e0', '#ffd23f', '#ff6b5a', '#f4f0ff', '#ffb0d0'], offRoad, 0.1);
  // stones
  scatter(root, H, new THREE.DodecahedronGeometry(0.22, 0), std('#ffffff', 0.95), 320, hill, 0.5, 2.0, ['#a49a8c', '#8e8478', '#b8ae9e', '#7a7268'], offRoad, 1.2, 0.3);
  // bushes
  scatter(root, H, bushGeo(), std('#ffffff', 0.9, false), 140, { x0: -50, x1: 50, z0: -2, z1: 70 }, 0.8, 1.6, ['#5f8a38', '#4c7a34', '#7a9a40', '#3f6a34'], (x, z) => Math.abs(x) > 9 && offRoad(x, z) && !sideView(x, z), 0.1);

  // trees: cypresses and umbrella pines along the hill's flanks, framing the road
  const leafC = std('#3a6a3a', 0.9, false);
  const leafP = std('#5a8a3c', 0.9, false);
  const bark = std('#5a3e2a', 0.95);
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (9 + R() * 34);
    const z = -2 + R() * 64;
    if (!offRoad(x, z) || sideView(x, z)) continue;
    if (R() < 0.62) cypress(root, x, H(x, z), z, 0.8 + R() * 0.6, leafC, bark);
    else pine(root, x, H(x, z), z, 0.8 + R() * 0.4, leafP, bark);
  }

  // props along the road: barrels, crates and rope coils, the work site of the haul
  const wood = std('#8a5a34', 0.8, false);
  const crateM = std('#a8784a', 0.85, false);
  const iron = std('#3a3a40', 0.5, false);
  const rope = std('#c8a874', 0.9, false);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (3.3 + R() * 2.2);
    const z = -1 + R() * 36;
    if (opts.avoid(x, z)) continue;
    const y = H(x, z);
    const pick = R();
    if (pick < 0.45) barrel(root, x, y, z, wood, iron);
    else if (pick < 0.8) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), crateM);
      c.position.set(x, y + 0.33, z);
      c.rotation.y = R() * 1.5;
      c.castShadow = c.receiveShadow = true;
      root.add(c);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.84), wood);
      lid.position.set(x, y + 0.7, z);
      lid.rotation.y = c.rotation.y;
      lid.castShadow = true;
      root.add(lid);
    } else {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 6, 16), rope);
      t.rotation.x = Math.PI / 2;
      t.position.set(x, y + 0.09, z);
      const t2 = t.clone();
      t2.position.y += 0.15;
      t2.scale.setScalar(0.8);
      for (const o of [t, t2]) {
        o.castShadow = o.receiveShadow = true;
        root.add(o);
      }
    }
  }
}

/** Packed earth with ruts, stones and soft edges (alpha fades at the track's sides). */
function earthTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const x = c.getContext('2d')!;
  x.fillStyle = '#a07a4e';
  x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 2200; i++) {
    x.fillStyle = R() < 0.5 ? 'rgba(70,45,25,0.18)' : 'rgba(210,170,120,0.18)';
    x.beginPath();
    x.ellipse(R() * 256, R() * 1024, 2 + R() * 7, 1 + R() * 4, R() * 3, 0, 6.3);
    x.fill();
  }
  // two cart ruts
  for (const rx of [80, 176]) {
    x.fillStyle = 'rgba(60,38,20,0.22)';
    x.fillRect(rx - 7, 0, 14, 1024);
  }
  // fade the edges into the grass
  const gd = x.createLinearGradient(0, 0, 256, 0);
  gd.addColorStop(0, 'rgba(0,0,0,1)');
  gd.addColorStop(0.16, 'rgba(0,0,0,0)');
  gd.addColorStop(0.84, 'rgba(0,0,0,0)');
  gd.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = gd;
  x.fillRect(0, 0, 256, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
