import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V, rng, lerp, clamp, smooth, ease, swayMat } from './shared.js';
import { TC, EXPLODE, BURN, CLEAN, FLY, RAIL_Y, TRACK_Z, LANE_X, PITCH, NCARS, roadY, krlX, roll1, truckFrontZ, truckThrow } from './story.js';
import { makeFire } from './fx.js';
import kabBin from '../models/krl_kabin.glb';
import tenBin from '../models/krl_tengah.glb';
import trukBin from '../models/truk_tangki.glb';
import propBin from '../models/props.glb';

const R = rng(2013);
const col = c => new THREE.Color(c);
function paint(g, c) {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (w, h, d, c, x = 0, y = 0, z = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
const cyl = (r0, r1, h, c, x = 0, y = 0, z = 0, s = 10) => paint(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y + h / 2, z), c);
const sph = (r, c, x, y, z, s = 12) => paint(new THREE.SphereGeometry(r, s, s).translate(x, y, z), c);
function beam(a, b, r, c) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return paint(g, c);
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02, ...o });
function mesh(parts, mat, cast = true) {
  const m = new THREE.Mesh(mergeGeometries(parts), mat || std());
  m.castShadow = cast; m.receiveShadow = true; return m;
}

/* ---------- orang (dari bagian 1) ---------- */
const SKIN = '#a56f4b', PANTS = '#46484c';
const limb = (a, b, r, c) => beam(V(...a), V(...b), r, c);
const hair = (y, c = '#15110f') => paint(new THREE.SphereGeometry(0.16, 8, 6, 0, 6.3, 0, 1.4).translate(0, y, -0.01), c);
function figure(sit) {
  const sh = [], sk = [];
  if (!sit) {
    sh.push(paint(new THREE.CapsuleGeometry(0.21, 0.42, 3, 8).translate(0, 1.08, 0), '#ffffff'));
    for (const s of [-1, 1]) {
      sh.push(limb([0.26 * s, 1.38, 0], [0.33 * s, 1.07, 0.04], 0.078, '#ffffff'));
      sk.push(limb([0.33 * s, 1.07, 0.04], [0.31 * s, 0.8, 0.13], 0.058, SKIN), sph(0.066, SKIN, 0.31 * s, 0.77, 0.14, 6),
        limb([0.1 * s, 0.74, 0], [0.11 * s, 0.06, 0], 0.095, PANTS), box(0.14, 0.08, 0.26, '#222', 0.11 * s, 0, 0.05));
    }
    sk.push(sph(0.15, SKIN, 0, 1.55, 0, 8), hair(1.58));
  } else {
    sh.push(paint(new THREE.CapsuleGeometry(0.2, 0.38, 3, 8).translate(0, 0.5, 0), '#ffffff'));
    for (const s of [-1, 1]) {
      sh.push(limb([0.25 * s, 0.8, 0], [0.29 * s, 0.52, 0.17], 0.075, '#ffffff'));
      sk.push(limb([0.29 * s, 0.52, 0.17], [0.19 * s, 0.44, 0.42], 0.056, SKIN), sph(0.062, SKIN, 0.18 * s, 0.44, 0.45, 6),
        limb([0.1 * s, 0.13, 0.02], [0.12 * s, 0.42, 0.42], 0.1, PANTS), limb([0.12 * s, 0.42, 0.42], [0.12 * s, 0.05, 0.56], 0.088, PANTS),
        box(0.13, 0.08, 0.24, '#222', 0.12 * s, 0, 0.6));
    }
    sk.push(sph(0.15, SKIN, 0, 1.07, 0.02, 8), hair(1.1));
  }
  return [mergeGeometries(sh), mergeGeometries(sk)];
}
const FIG = [figure(false), figure(true)];
const SHIRTS = ['#e9e4d6', '#3f6f8f', '#8f4f3f', '#6b7a3a', '#c9b48a', '#5a466e', '#a8a29a', '#d9d1bb', '#2f4a6a', '#9a3b34', '#e2c86a'];
const PASTEL = ['#d98aa6', '#e9e4d6', '#8fb3c9', '#c9a2d6', '#e6c07a', '#7fa88a', '#f0d6c8', '#3f4a6a'];
function crowd(spots, seed, palette = SHIRTS) {        // spot: [x, y, z, duduk?, arah?]
  const r = rng(seed), g = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  [0, 1].forEach(k => {
    const list = spots.filter(s => !!s[3] === !!k); if (!list.length) return;
    const [a, b] = FIG[k].map(geo => new THREE.InstancedMesh(geo, std({ roughness: 0.85 }), list.length));
    list.forEach(([x, y, z, , ry], i) => {
      o.position.set(x, y, z); o.rotation.set((r() - 0.5) * 0.08, ry ?? r() * 6.28, (r() - 0.5) * 0.08); o.scale.setScalar(0.92 + r() * 0.12); o.updateMatrix();
      a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(palette[(r() * palette.length) | 0]));
    });
    for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  });
  return g;
}
function person(shirt, pants, cap) {
  const g2 = new THREE.Group(), mat = std();
  const capsule = (r, l, c, y) => paint(new THREE.CapsuleGeometry(r, l, 4, 10).translate(0, y, 0), c);
  const head = [capsule(0.23, 0.42, shirt, 1.12), sph(0.2, SKIN, 0, 1.68, 0)];
  head.push(cap ? paint(new THREE.SphereGeometry(0.235, 12, 8, 0, 6.3, 0, 1.7).translate(0, 1.7, -0.02), cap) : paint(new THREE.SphereGeometry(0.215, 12, 8, 0, 6.3, 0, 1.45).translate(0, 1.7, -0.015), '#171210'));
  g2.add(mesh(head, mat));
  const legs = [-0.12, 0.12].map(x => { const l = mesh([capsule(0.095, 0.55, pants, -0.36)], mat); l.position.set(x, 0.78, 0); g2.add(l); return l; });
  const arms = [-0.31, 0.31].map(x => { const a = mesh([capsule(0.065, 0.46, shirt, -0.28)], mat); a.position.set(x, 1.38, 0); g2.add(a); return a; });
  g2.userData = { legs, arms, ph: R() * 6.28 }; return g2;
}
const walk = (p, t, moving = 1, rate = 7) => {
  const s = Math.sin(t * rate + p.userData.ph) * 0.6 * moving;
  p.userData.legs[0].rotation.x = s; p.userData.legs[1].rotation.x = -s;
  p.userData.arms[0].rotation.x = -s * 0.8; p.userData.arms[1].rotation.x = s * 0.8;
};

/* ---------- model Sculta ---------- */
const wireTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.strokeStyle = '#fff'; x.lineWidth = 14; x.beginPath();
  x.moveTo(-64, 0); x.lineTo(64, 128); x.moveTo(64, 0); x.lineTo(192, 128); x.moveTo(64, 0); x.lineTo(-64, 128); x.moveTo(192, 0); x.lineTo(64, 128); x.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
})();
async function loadGLB(bin) {
  const g = await new GLTFLoader().parseAsync(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), '');
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material;
    if (m.transparent) { m.depthWrite = false; o.castShadow = false; m.envMapIntensity = 1.6; m.opacity = 0.55; m.color.setRGB(0.05, 0.08, 0.09); }
    if (m.emissive && m.emissive.getHex()) m.emissiveIntensity = 1.6;
    if (m.name === 'alu') { m.metalness = 0.45; m.roughness = 0.32; }
    if (m.name === 'wiremesh') {
      const p = o.geometry.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[2 * i] = -p.getZ(i) / 0.045; uv[2 * i + 1] = p.getY(i) / 0.045; }
      o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      Object.assign(m, { alphaMap: wireTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }); o.castShadow = false;
    }
  });
  return g.scene;
}
/* ringsek: salin geometri tiap bagian, lalu siapkan versi penyok (koordinat dihitung di ruang 'root').
   fn(p) mengubah p (Vector3) di tempat; bagian yang tak tersentuh tidak diganti. */
function crushable(root, fn) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), list = [], p = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return;
    const M = inv.clone().multiply(o.matrixWorld), Mi = M.clone().invert();
    const g0 = o.geometry, g1 = g0.clone(), pos = g1.attributes.position; let moved = false;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(M); const x = p.x, y = p.y, z = p.z;
      fn(p); if (p.x !== x || p.y !== y || p.z !== z) moved = true;
      p.applyMatrix4(Mi); pos.setXYZ(i, p.x, p.y, p.z);
    }
    if (!moved) return;
    g1.computeVertexNormals(); list.push([o, g0, g1]);
  });
  return on => list.forEach(([o, a, b]) => { o.geometry = on ? b : a; });
}
const hash3 = p => Math.sin(p.x * 7.13 + p.y * 3.71 + p.z * 5.37) * Math.sin(p.x * 2.31 - p.y * 6.17 + p.z * 1.93);

/* gosong: tiap material disalin lalu diberi shader tambahan (koordinat lokal, jadi pola tidak "berenang" saat benda bergerak)
   burn 0..1 = sebaran hangus (menjalar dari titik acak), hole 0..1 = panel terbakar tembus, glow = bara menyala.
   Kaca pecah bertahap begitu panas. */
const BURN_GLSL = /* glsl */`
  varying vec3 vBP; uniform float uBurn, uHole, uGlow, uT, uGlass;
  float bh3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float bvn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(bh3(i), bh3(i+vec3(1,0,0)), f.x), mix(bh3(i+vec3(0,1,0)), bh3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(bh3(i+vec3(0,0,1)), bh3(i+vec3(1,0,1)), f.x), mix(bh3(i+vec3(0,1,1)), bh3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float bfbm(vec3 p){ return bvn(p)*.55 + bvn(p*2.03+3.1)*.3 + bvn(p*4.1+7.7)*.15; }
`;
function burnable(root) {
  const U = { uBurn: { value: 0 }, uHole: { value: 0 }, uGlow: { value: 0 }, uT: { value: 0 } };
  const lamps = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material = o.material.clone(), glass = m.transparent && m.name !== 'wiremesh';
    if (m.emissive && m.emissive.getHex()) lamps.push(m);
    if (!glass) m.side = THREE.DoubleSide;
    m.customProgramCacheKey = () => 'burn' + (glass ? 'g' : '');
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uGlass: { value: glass ? 1 : 0 } });
      sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = position;');
      sh.fragmentShader = BURN_GLSL + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float bn = bfbm(vBP * .55), front = uBurn * 1.4 - .25, ch = smoothstep(-.08, .08, front - bn);
          if (uGlass > .5) { if (uBurn > .05 + bh3(floor(vBP * 2.5)) * .35) discard; }
          else if (uHole > 0. && bfbm(vBP * 1.3 + 7.) < uHole * .62 - .04) discard;
          float ash = bvn(vBP * 6.);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.028, .024, .02), vec3(.16, .15, .14), ash * ash * .7), ch);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .97, ch);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0., ch);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float edge = smoothstep(.06, 0., abs(front - bn)) * step(.02, uBurn);
          float crack = smoothstep(.6, .78, bfbm(vBP * 3.1 + vec3(0., uT * .25, 0.))) * ch;
          totalEmissiveRadiance += vec3(1., .3, .05) * (edge * 2.4 + crack * 1.3 * (.6 + .4 * sin(uT * 9. + bn * 30.))) * uGlow;`);
    };
  });
  return (burn, hole, glow, t) => {
    U.uBurn.value = burn; U.uHole.value = hole; U.uGlow.value = glow; U.uT.value = t;
    lamps.forEach(m => { m.emissiveIntensity = 1.6 * (1 - Math.min(1, burn * 4)); });
  };
}

export async function buildWorld(scene) {
  const W = { group: new THREE.Group() };
  scene.add(W.group);
  const G = W.group, dm = new THREE.Object3D();
  const [kab, ten, truk, props] = await Promise.all([kabBin, tenBin, trukBin, propBin].map(loadGLB));

  /* properti: tiap node dipusatkan (dasar di y = 0), lalu dipasang sebagai instanced mesh */
  const PROP = {};
  props.children.slice().forEach(n => {
    const b = new THREE.Box3().setFromObject(n), c = b.getCenter(V());
    const parts = []; n.updateMatrixWorld(true);
    n.traverse(o => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-c.x, n.name === 'flydeck' ? 0 : -b.min.y, -c.z); parts.push([g, o.material]); } });
    PROP[n.name] = parts;
  });
  W.prop = PROP;
  const place = (name, list, parent = G) => {      // list: [x, y, z, ry, s]
    const grp = new THREE.Group();
    for (const [g, m] of PROP[name]) {
      const im = new THREE.InstancedMesh(g, m, list.length);
      list.forEach(([x, y, z, r, s = 1], i) => { dm.position.set(x, y, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
      im.castShadow = !m.transparent; im.receiveShadow = true; im.frustumCulled = false; grp.add(im);
    }
    parent.add(grp); return grp;
  };

  /* ---------- tanah ---------- */
  const SX = 1800, SZ = 700, cw = 4096, ch = 1592, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d'), PX = x => (x / SX + 0.5) * cw, PZ = z => (z / SZ + 0.5) * ch, S = v => v / SX * cw;
  g.fillStyle = '#5d6b37'; g.fillRect(0, 0, cw, ch);
  const greens = ['#56702f', '#667d35', '#77863c', '#4c6629', '#87864a', '#6a6a40', '#8a8068'];
  for (let x = -900; x < 900; x += 14 + R() * 10) for (let z = -350; z < 350; z += 11 + R() * 9) {
    g.fillStyle = greens[(R() * greens.length) | 0]; g.globalAlpha = 0.8; g.fillRect(PX(x), PZ(z), S(14 + R() * 8), S(10 + R() * 6));
  }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(80,74,64,.65)'; g.fillRect(0, PZ(-7), cw, S(14));
  g.fillStyle = 'rgba(120,112,98,.8)'; g.fillRect(PX(-9), 0, S(18), ch);
  for (let i = 0; i < 26000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,240,190,.07)'; g.fillRect(R() * cw, R() * ch, 2 + R() * 4, 2 + R() * 4); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SX, SZ).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 }));
  ground.position.y = -0.02; ground.receiveShadow = true; G.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f5c33', roughness: 1 }));
  far.position.y = -0.3; G.add(far);

  /* ---------- rel ganda + bantalan beton ---------- */
  const rail = [box(1800, 0.45, 9, '#7a7266', 0, 0, 0), box(1800, 0.06, 10.5, '#8a8072', 0, 0, 0)];
  for (const z of [-2, 2]) for (const dz of [-0.53, 0.53]) rail.push(box(1800, 0.15, 0.08, '#9ea3a8', 0, 0.6, z + dz));
  G.add(mesh(rail, std({ roughness: 0.7, metalness: 0.2 }), false));
  const NS = 2 * Math.ceil(1800 / 0.6), sl = new THREE.InstancedMesh(box(0.24, 0.16, 2.5, '#9a968c'), std(), NS);
  let si = 0; for (const z of [-2, 2]) for (let x = -900; x < 900; x += 0.6) { dm.position.set(x, 0.44, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); sl.setMatrixAt(si++, dm.matrix); }
  sl.count = si; sl.receiveShadow = true; sl.frustumCulled = false; G.add(sl);

  /* ---------- jalan Bintaro Permai (naik ke level rel) ---------- */
  const rtex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 2048; const x = c.getContext('2d');
    x.fillStyle = '#3b3b3c'; x.fillRect(0, 0, 256, 2048);
    for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)'; x.fillRect(Math.random() * 256, Math.random() * 2048, 2, 2); }
    x.fillStyle = '#e8e4d8'; x.fillRect(8, 0, 6, 2048); x.fillRect(242, 0, 6, 2048);
    for (let y = 0; y < 2048; y += 128) x.fillRect(125, y, 6, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 20); t.anisotropy = 8; return t;
  })();
  const rg = new THREE.PlaneGeometry(8, 320, 1, 320).rotateX(-Math.PI / 2), rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) rp.setY(i, roadY(rp.getZ(i)) + 0.03);
  rg.computeVertexNormals();
  const road = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.9 })); road.receiveShadow = true; G.add(road);
  W.xdeck = mesh([box(8.4, 0.3, 9.6, '#77746c', 0, 0.44, 0)], std(), false); G.add(W.xdeck);
  G.add(mesh([box(1.2, 0.35, 320, '#a8a397', -4.6, 0, 0), box(1.2, 0.35, 320, '#a8a397', 4.6, 0, 0)], std(), false));
  // 2018: perlintasan sebidang ditutup permanen; jalan lama dipagari beton + pagar kawat
  const shut = [];
  for (const z of [-6.2, 6.2]) {
    for (let x = -3.6; x <= 3.6; x += 1.2) shut.push(box(1.1, 0.8, 0.6, '#c9c4b8', x, roadY(z), z), box(1.1, 0.12, 0.62, '#c23a2c', x, roadY(z) + 0.55, z));
    shut.push(box(9, 0.06, 0.06, '#777', 0, roadY(z) + 2.2, z), box(9, 1.4, 0.02, '#8d939a', 0, roadY(z) + 0.8, z));
    for (let x = -4.4; x <= 4.4; x += 2.2) shut.push(box(0.08, 2.2, 0.08, '#777', x, roadY(z), z));
  }
  W.shut = mesh(shut, std({ roughness: 0.7 })); W.shut.visible = false; G.add(W.shut);

  /* ---------- perlintasan: palang, lampu, pos jaga ---------- */
  W.crossing = [place('palang', [[-5.0, 0, -7.6, Math.PI], [5.0, 0, 7.6, 0]]), place('sinyal', [[-5.7, 0, -5.6, Math.PI / 2], [5.7, 0, 5.6, -Math.PI / 2]]), place('posjaga', [[-10.5, 0, -10.5, 0]])];
  W.sig = PROP.sinyal.map(([, m]) => m).filter(m => m.name === 'p_siglamp');
  W.sig.forEach(m => { m.emissive.set('#ff2a14'); });

  /* ---------- listrik aliran atas ---------- */
  const masts = [];
  for (let x = -865; x <= 865; x += 50) { masts.push([x, 0, 6.3, 0]); masts.push([x, 0, -6.3, Math.PI]); }
  place('tiang', masts);
  const wires = [];
  for (const z of [-2, 2]) wires.push(box(1800, 0.025, 0.025, '#2a2a2a', 0, 5.95, z), box(1800, 0.03, 0.03, '#2a2a2a', 0, 7.0, z));
  for (let x = -896; x < 900; x += 9) for (const z of [-2, 2]) wires.push(box(0.015, 1.05, 0.015, '#333', x, 5.96, z));
  G.add(mesh(wires, std({ roughness: 0.5, metalness: 0.6 }), false));

  /* ---------- ruko di tepi jalan, kampung di belakang ---------- */
  const ruko = [];
  for (let z = 20; z < 170; z += 14.5) { ruko.push([-11.6, 0, z, 0]); ruko.push([11.6, 0, z, Math.PI]); ruko.push([-11.6, 0, -z - 4, 0]); if (z > 30) ruko.push([11.6, 0, -z, Math.PI]); }
  place('ruko', ruko);
  const placed = ruko.map(([x, , z]) => [x, z, 9]).concat([[-10.5, -10.5, 6], [28, 10, 22]]);   // area jatuh truk dibiarkan terbuka
  const houses = [];
  const free = (x, z, r) => Math.abs(z) > 13 + r * 0.5 && Math.abs(x) > 19 && !placed.some(([a, b, rr]) => Math.hypot(x - a, z - b) < r + rr);
  for (let i = 0; i < 44; i++) {
    const cx = -880 + R() * 1760, cz = (R() < 0.5 ? -1 : 1) * (22 + R() * 220), rx = 22 + R() * 30, rz = 16 + R() * 20;
    for (let k = 0; k < 40; k++) { const x = cx + (R() * 2 - 1) * rx, z = cz + (R() * 2 - 1) * rz; if (free(x, z, 4.4)) { placed.push([x, z, 4.4]); houses.push([x, 0, z, (R() < 0.75 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.2 + (R() < 0.5 ? Math.PI : 0), 0.9 + R() * 0.25]); } }
  }
  for (let i = 0; i < 220; i++) { const x = (R() * 2 - 1) * 120, z = (R() < 0.5 ? -1 : 1) * (14 + R() * 90); if (free(x, z, 4.4)) { placed.push([x, z, 4.4]); houses.push([x, 0, z, R() * 6.28, 0.9 + R() * 0.2]); } }
  place('rumah', houses);

  /* ---------- pohon ---------- */
  const palm = [];
  for (let i = 0; i < 7; i++) { const t = i / 7; palm.push(cyl(0.17 - t * 0.05, 0.22 - t * 0.05, 1.12, i % 2 ? '#7d6a50' : '#8b775b', t * t * 0.9, i * 1.05, 0, 7)); }
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.28 + R() * 0.3, f = new THREE.PlaneGeometry(1, 1, 10, 2).translate(0.5, 0, 0), p = f.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k); const w = Math.sin(Math.PI * Math.min(u * 0.92 + 0.05, 1)) * 1.1 * (k % 2 ? 1 : 0.62); p.setXYZ(k, u * 3.8, Math.sin(u * 2.6) * 1.0 - u * u * 1.7 - Math.abs(v) * 0.5, v * w); }
    f.computeVertexNormals(); f.rotateY(a).translate(0.85, 7.4, 0); palm.push(paint(f, i % 2 ? '#3f6e26' : '#598a2f'));
  }
  const palmGeo = mergeGeometries(palm);
  const bush = mergeGeometries([cyl(0.2, 0.3, 2.2, '#5a4632'), ...Array.from({ length: 7 }, () => paint(new THREE.IcosahedronGeometry(1.1 + R() * 0.7, 1).translate((R() - 0.5) * 2.2, 3 + R() * 1.4, (R() - 0.5) * 2.2), R() < 0.5 ? '#355c22' : '#46702a'))]);
  const big = mergeGeometries([cyl(0.35, 0.5, 5, '#5a4632'), ...Array.from({ length: 9 }, () => paint(new THREE.IcosahedronGeometry(2.2 + R() * 1.2, 1).translate((R() - 0.5) * 4.5, 6 + R() * 3, (R() - 0.5) * 4.5), R() < 0.5 ? '#2f5220' : '#3f6526'))]);
  for (const [geo, n, sw, near] of [[palmGeo, 800, 0.0016, 120], [bush, 800, 0.0022, 160], [big, 340, 0.0012, 60]]) {
    const list = []; let guard = 0;
    while (list.length < n && guard++ < 30000) {
      const pb = list.length < near, x = pb ? (R() * 2 - 1) * 120 : (R() * 2 - 1) * 880, z = pb ? (R() < 0.5 ? -1 : 1) * (12 + R() * 50) : (R() * 2 - 1) * 330;
      if (Math.abs(z) < 11 || Math.abs(x) < 15 || placed.some(([a, b, rr]) => Math.hypot(x - a, z - b) < rr)) continue;
      list.push([x, z, R() * 6.28, 0.75 + R() * 0.5]);
    }
    const im = new THREE.InstancedMesh(geo, swayMat(std({ side: THREE.DoubleSide }), sw), list.length);
    list.forEach(([x, z, r, s], i) => { dm.position.set(x, 0, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im);
  }

  /* ---------- warga & antrean kendaraan ---------- */
  const folk = [];
  for (let i = 0; i < 46; i++) { const s = R() < 0.5 ? -1 : 1; folk.push([s * (5.2 + R() * 0.9), 0.35, (R() < 0.5 ? -1 : 1) * (14 + R() * 70), 0, R() * 6.28]); }
  G.add(crowd(folk, 77));
  W.queue = new THREE.Group(); G.add(W.queue);
  place('motor', [[1.35, roadY(9.0), 9.0, -Math.PI / 2], [2.45, roadY(10.2), 10.2, -Math.PI / 2], [1.6, roadY(25), 25, -Math.PI / 2]], W.queue);
  W.queue.add(crowd([[1.35, roadY(9.0) + 0.42, 8.9, 1, 0], [2.45, roadY(10.2) + 0.42, 10.1, 1, 0], [1.6, roadY(25) + 0.42, 24.9, 1, 0]], 88));
  place('mobil', [[1.9, roadY(14), 14.2, -Math.PI / 2], [1.9, roadY(20), 19.8, -Math.PI / 2], [-1.9, roadY(31), 31, Math.PI / 2], [1.9, 0, -30, -Math.PI / 2], [-1.9, 0, -44, Math.PI / 2]], W.queue);

  /* ---------- KRL: kabin depan, 6 gerbong tengah, kabin belakang ---------- */
  const train = new THREE.Group(); train.position.set(0, RAIL_Y, TRACK_Z); G.add(train);
  const car0 = new THREE.Group(); car0.position.set(0, 0, 1.45); train.add(car0);
  const k0 = kab.clone(); k0.position.z = -1.45; car0.add(k0);
  W.burnCar = burnable(k0);
  W.crushCar = crushable(k0, p => {
    const d = (p.x - 7.2) / 3.4; if (d <= 0) return;
    const k = Math.min(d, 1.3), n = hash3(p);
    p.x = 7.2 + (p.x - 7.2) * 0.5 - 0.15 * k * k + n * 0.14 * k;          // moncong melesak ±1,5 m
    p.y += (n * 0.16 - 0.1 * k) * k;
    p.z = p.z * (1 + 0.06 * k) + hash3(p.clone().multiplyScalar(1.7)) * 0.1 * k;
  });
  const cars = [car0];
  for (let i = 1; i < NCARS; i++) {
    const c = new THREE.Group(), m = (i === NCARS - 1 ? kab : ten).clone();
    if (i === NCARS - 1) m.rotation.y = Math.PI;
    c.add(m); c.position.x = -PITCH * i; train.add(c); cars.push(c);
  }
  Object.assign(W, { train, cars, car0 });
  W.lamps = []; k0.traverse(o => { if (o.isMesh && o.material.name === 'lamp') W.lamps.push(o.material); });
  // awak kabin
  W.crew = [['#e9e4d6', '#2b3346', -0.5, 8.85], ['#e9e4d6', '#2b3346', 0.62, 8.85], ['#33507a', '#2b2b2b', 0.95, 8.15]].map(([s, p, z, x]) => {
    const c = person(s, p, '#1d2a44'); c.position.set(x, 1.3, z); c.rotation.y = Math.PI / 2; k0.add(c); return c;
  });
  // penumpang gerbong wanita
  const pax = [];
  for (const x of [-8.7, -7.9, -4.9, -4.1, -3.3, 0.6, 1.4, 2.2, 4.2, 5.0, 5.8, 7.9]) for (const s of [-1, 1]) if (R() < 0.75) pax.push([x, 1.3, s * 1.08, 1, s > 0 ? Math.PI : 0]);
  for (let i = 0; i < 8; i++) pax.push([-8 + R() * 15, 1.3, (R() - 0.5) * 0.8, 0, R() * 6.28]);
  W.pax = crowd(pax, 1131, PASTEL); k0.add(W.pax);
  W.movers = [0, 1, 2, 3, 4].map(i => { const p = person(PASTEL[i], '#3a3a44', PASTEL[(i + 3) % PASTEL.length]); p.position.set(6 - i * 0.9, 1.3, (i % 2 ? 0.35 : -0.3)); p.rotation.y = -Math.PI / 2; k0.add(p); p.userData.x0 = 6.6 - i * 1.0; return p; });

  /* ---------- truk tangki ---------- */
  const truckG = new THREE.Group(); G.add(truckG);
  const tm = truk.clone(); tm.rotation.y = -Math.PI / 2; truckG.add(tm);
  W.burnTruck = burnable(tm);
  W.crushTruck = crushable(tm, p => {
    if (p.z < -0.2) return;
    const w = Math.exp(-((p.x + 2.4) ** 2) / 3.2 - ((p.y - 2.0) ** 2) / 2.2); if (w < 0.02) return;
    const n = hash3(p);
    p.z -= w * (1.05 + n * 0.18) * Math.min(1, (p.z + 0.2) / 1.5);   // tangki penyok ke dalam
    p.x += w * n * 0.12; p.y += w * (n * 0.1 - 0.12);
  });
  W.truck = truckG;

  /* ---------- api, asap, bola api, cahaya api ---------- */
  const fire = (seed, sz) => {
    const o = { flame: makeFire(seed, 0, 260, sz), smoke: makeFire(seed + 1, 1, 170, sz), ball: makeFire(seed + 2, 2, 90, sz), ember: makeFire(seed + 3, 3, 160, sz), light: new THREE.PointLight('#ff7a2e', 0, 60, 1.6) };
    G.add(o.flame, o.smoke, o.ball, o.ember, o.light); return o;
  };
  W.fireT = fire(51, 1.6); W.fireC = fire(61, 1.2); W.fireI = fire(71, 1.1);   // I = semburan bensin di titik benturan
  for (const k of ['flame', 'smoke', 'ember']) { W.fireT[k].userData.u.uExt.value.set(2.6, 2.2); W.fireC[k].userData.u.uExt.value.set(7.5, 1.2); W.fireI[k].userData.u.uExt.value.set(4, 3); }

  /* ---------- jalan layang (2018) ---------- */
  const fly = new THREE.Group(); G.add(fly);
  const piers = [], decks = [];
  for (const z of [-48, -30, -12, 12, 30, 48]) piers.push([0, 0, z, Math.PI / 2]);
  for (const z of [-50, -30, -10, 10, 30, 50]) decks.push([0, 0, z, Math.PI / 2]);
  place('flypier', piers, fly); place('flydeck', decks, fly);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z0 = s * (60 + i * 20), y0 = 8.75 * (1 - (i + 0.5) / 4);
    const seg = place('flydeck', [[0, 0, 0, Math.PI / 2]], fly); seg.position.set(0, y0 - 8.75, z0 + s * 10); seg.rotation.x = s * Math.atan2(8.75 / 4, 20);
    fly.add(mesh([box(9.6, Math.max(0.1, y0 - 0.6), 20, '#8a877f', 0, 0, z0 + s * 10)], std(), true));
  }
  W.fly = fly;

  /* ---------- pembaruan deterministik dari detik cerita sv ---------- */
  const tmp = V();
  W.update = (t, sv) => {
    const after = sv >= TC, clean = sv >= CLEAN;
    train.visible = W.truck.visible = W.queue.visible = !clean;
    // KRL
    train.position.x = krlX(sv);
    car0.rotation.set(roll1(sv), 0, 0); car0.position.y = 0;
    cars[1].rotation.set(0, after ? -0.06 * ease((sv - TC - 0.4) / 1.2) : 0, 0);
    W.lamps.forEach(m => { m.emissiveIntensity = after ? 0 : 2.2; });
    W.crew.forEach(c => { c.visible = !after; });
    W.pax.visible = !after;
    W.movers.forEach((p, i) => {
      p.visible = !after;
      const k = clamp((sv - 50.4 - i * 0.25) / 4.2);
      p.position.x = p.userData.x0 - 13 * k;
      walk(p, t, k > 0 && k < 1 ? 1 : 0, 8);
    });
    W.burnCar(clean ? 0 : 0.3 * smooth(TC + 0.3, TC + 3, sv) + 0.7 * smooth(BURN - 0.8, BURN + 5.5, sv), clean ? 0 : 0.45 * smooth(BURN + 0.5, BURN + 6.5, sv), after && !clean ? 1 : 0, t); W.crushCar(after);
    // truk
    if (!after) {
      const fz = truckFrontZ(sv);
      truckG.position.set(LANE_X, roadY(fz - 4.5), fz - 5.2); truckG.rotation.set(0, 0, 0);
    } else {
      const th = truckThrow(sv);
      truckG.position.set(th.x, lerp(0.72, 0.05, th.k) + th.y + 1.1 * Math.sin(th.roll), th.z);
      truckG.rotation.set(0, th.yaw, -th.roll, 'YXZ');
    }
    W.burnTruck(clean ? 0 : 0.45 * smooth(TC + 0.1, TC + 1.8, sv) + 0.55 * smooth(EXPLODE - 0.2, EXPLODE + 2.5, sv), clean ? 0 : 0.6 * smooth(EXPLODE - 0.1, EXPLODE + 1.6, sv), after && !clean ? 1 : 0, t); W.crushTruck(after);
    // api
    const setFire = (f, ign, at, pow, ballAge) => {
      const age = sv - ign, on = age > 0 && pow > 0;
      for (const k of ['flame', 'smoke', 'ember']) { f[k].visible = on; f[k].position.copy(at); f[k].userData.u.uAge.value = age; f[k].userData.u.uPow.value = pow; }
      f.ball.visible = ballAge >= 0 && ballAge < 2.7; f.ball.position.copy(at); f.ball.userData.u.uAge.value = ballAge; f.ball.userData.u.uPow.value = 1;
      f.light.position.copy(at).y += 3; f.light.intensity = (on ? pow * (70 + 22 * Math.sin(t * 17) + 12 * Math.sin(t * 29)) : 0) + (ballAge >= 0 && ballAge < 1.2 ? 700 * (1 - ballAge / 1.2) : 0);
    };
    // bensin langsung tersulut saat benturan: bola api di titik tabrakan, genangan menyala, tangki terbakar sambil terpental
    setFire(W.fireI, TC, tmp.set(LANE_X - 0.6, 0.8, TRACK_Z + 0.6), clean ? 0 : 0.85 * smooth(TC, TC + 0.5, sv), clean ? -1 : sv - TC);
    tmp.copy(truckG.position); tmp.y = Math.max(0.6, tmp.y - 0.5);
    setFire(W.fireT, TC, tmp, clean ? 0 : 0.45 * smooth(TC, TC + 0.35, sv) + 0.55 * smooth(EXPLODE - 0.25, EXPLODE + 0.6, sv), clean ? -1 : sv - EXPLODE);
    car0.updateMatrixWorld(true); const cp = car0.localToWorld(V(-2, 1.6, -1.45));
    setFire(W.fireC, TC + 0.2, cp, clean ? 0 : 0.4 * smooth(TC + 0.2, TC + 1.4, sv) + 0.6 * smooth(BURN - 1.2, BURN + 1.5, sv), -1);
    // lampu perlintasan berkedip sejak kereta mendekat
    const blink = !clean && sv > 39 && Math.floor(t * 2.2) % 2 === 0;
    W.sig.forEach(m => { m.emissiveIntensity = blink ? 3.5 : 0; });
    // jalan layang tumbuh (time-lapse)
    fly.visible = sv >= FLY;
    const closed = sv >= FLY + 1.2;
    W.crossing.forEach(o => { o.visible = !closed; }); W.xdeck.visible = !closed; W.shut.visible = closed;
    fly.scale.set(1, Math.max(0.001, ease((sv - FLY) / 2.4)), 1);
  };
  return W;
}
