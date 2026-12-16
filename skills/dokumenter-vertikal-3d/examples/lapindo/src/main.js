import * as THREE from 'three';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { U, V, clamp, lerp, smooth, ease } from './shared.js';
import { buildWorld, PLACES } from './world.js';
import { makeSky, makeMud, makeSteam, makeJet, makeMotes, makeGhost, makeCutaway, CUT_Y } from './fx.js';
import { makeOverlay, W, H } from './overlay.js';
import { VO_OFFSET as O, DURATION } from './script.js';

const Q = new URLSearchParams(location.search);
const RENDER = Q.has('render');
const SCALE = +(Q.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc8a888, 0.0022);
const camera = new THREE.PerspectiveCamera(45, W / H, 0.4, 2600);

const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x5a4a30, 1.1); scene.add(hemi);

const sky = makeSky(); scene.add(sky);
const world = buildWorld(scene);
const mound = { uMound: { value: 0 } };
const mud = makeMud(mound); scene.add(mud);
const steam = makeSteam(); scene.add(steam);
const jet = makeJet(); scene.add(jet);
const motes = makeMotes(); scene.add(motes);
const ghost = makeGhost(world.footprints, PLACES); scene.add(ghost);
const cut = makeCutaway(); scene.add(cut);
const cutRig = world.rig.clone(true); cutRig.position.set(-6, 0.1, -3); cutRig.scale.setScalar(0.36); cut.add(cutRig);
const cutBg = new THREE.Color('#0d0b0a');

/* ---------- kurva keadaan (detik narasi) ---------- */
const curve = keys => v => {
  if (v <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (v <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return lerp(x, y, (v - a) / (b - a)); }
  return keys[keys.length - 1][1];
};
const mudR = curve([[22.1, 0], [23.2, 6], [24.2, 9], [29, 17], [33.2, 24], [36, 39], [39.3, 56], [42, 74], [45.2, 96], [50.5, 125], [59, 160], [63, 185]]);
const mudL = curve([[22.1, 0], [22.8, 0.45], [25, 0.6], [33.2, 0.7], [36, 1.05], [39.3, 2.1], [42.5, 3.5], [45.2, 4.4], [50.5, 5.6], [59, 6.4], [66, 6.9]]);
const erupt = curve([[21.9, 0], [22.6, 1.25], [24.2, 1], [33, 0.85], [40, 0.6], [59, 0.45], [63, 0.3], [76, 0.3]]);
const steamA = curve([[21.9, 0], [23, 1], [40, 0.9], [59, 0.8], [75, 0.75]]);
const wispA = curve([[24, 0], [28, 1], [75, 0.9]]);
const levee = curve([[40, 0], [45.2, 0.35], [46.6, 0.62], [48.2, 1]]);

/* suasana: sunDir, sunCol, zenith, horizon, cloud, fog, sunInt, exposure, saturation */
const MOOD = {
  pagi: [[-0.62, 0.42, 0.45], [1.0, 0.78, 0.5], [0.13, 0.30, 0.62], [0.90, 0.68, 0.46], 0.40, 0.0026, 3.4, 1.02, 1.12],
  rig: [[-0.72, 0.30, -0.15], [1.0, 0.70, 0.40], [0.11, 0.22, 0.46], [0.88, 0.56, 0.34], 0.52, 0.0030, 3.3, 1.0, 1.08],
  abu: [[-0.45, 0.50, 0.30], [0.85, 0.80, 0.72], [0.20, 0.24, 0.29], [0.47, 0.45, 0.42], 0.82, 0.0036, 2.3, 1.02, 0.86],
  siang: [[0.42, 0.50, 0.52], [1.0, 0.86, 0.66], [0.17, 0.27, 0.42], [0.64, 0.56, 0.47], 0.66, 0.0028, 2.8, 1.0, 0.92],
  senja: [[-0.20, 0.13, -0.97], [1.0, 0.50, 0.20], [0.05, 0.09, 0.22], [0.74, 0.35, 0.17], 0.55, 0.0024, 2.6, 0.90, 1.1],
};
const moodAt = curve.bind(null);
const MK = [[0, 'pagi'], [9.0, 'pagi'], [9.6, 'rig'], [17, 'rig'], [23.5, 'abu'], [33, 'abu'], [39, 'abu'], [45, 'siang'], [59, 'siang'], [62.9, 'siang'], [63.6, 'senja']];
function mood(v) {
  let a = MK[0], b = MK[0];
  for (const k of MK) { if (k[0] <= v) a = b = k; else { b = k; break; } }
  const f = a === b ? 0 : smooth(a[0], b[0], v), A = MOOD[a[1]], B = MOOD[b[1]];
  return A.map((x, i) => Array.isArray(x) ? x.map((c, j) => lerp(c, B[i][j], f)) : lerp(x, B[i], f));
}

/* ---------- daftar shot: [mulai, posA, posB, targetA, targetB, fovA, fovB, goyang] ---------- */
const SHOTS = [
  [-O, [46, 62, 118], [8, 17, 58], [-4, 0, -6], [-5, 6, -8], 44, 46, 0.1],
  [4.5, [19.5, 2.7, 39], [23, 2.3, 36.5], [20.5, 2.4, 22], [23.5, 2.2, 22], 42, 38, 0.25],
  [6.35, [19, 3.1, 70.2], [17.5, 2.6, 71], [-2, 3.0, 77], [6, 2.8, 77], 46, 44, 0.6],
  [9.35, [2, 2.6, 16], [-1, 17, 24], [-15, 11, -13], [-16.5, 24, -13], 54, 50, 0.12],
  [16.95, [12, 3.0, 19], [7, 4.6, 14], [-5, 3.4, -5], [-1.2, 3.2, -1], 52, 46, 0.2],
  [24.2, [30, 40, 50], [-12, 70, 58], [0, 0, 0], [0, 0, 3], 46, 46, 0.1],
  [33.2, [-6, 10.5, 50], [-13.5, 8, 44], [-18.5, 2.4, 23], [-19.5, 2.6, 22], 44, 40, 0.3],
  [39.34, [36, 12, 42], [33, 10.5, 37], [24.5, 4, 16], [24.5, 3.4, 16], 40, 37, 0.5],
  [40.2, [-18, 18, -2], [-22, 16.5, -6], [-43, 8, -35], [-43, 7, -35], 46, 43, 0.5],
  [40.99, [42, 14, 4], [39, 12.5, 0], [29, 7.5, -22], [28.5, 6.5, -22], 42, 39, 0.5],
  [42.08, [101, 15, 37], [93, 12, 35], [68, 0.5, 31], [64, 0.5, 30.5], 40, 40, 0.4],
  [43.0, [34, 24, 58], [62, 56, 92], [8, 3, 2], [0, 0, -10], 46, 48, 0.2],
  [45.2, [62, 14, 94], [10, 17, 97], [28, 4, 60], [-8, 4, 55], 48, 46, 0.2],
  [50.55, [0, -21, 128], [0.6, -24, 114], [0, -21, 0], [0, -23, 0], 40, 40, 0.0],
  [59.1, [-78, 92, 118], [-38, 126, 96], [0, 0, -18], [0, 0, -20], 46, 46, 0.05],
  [63.1, [10, 12.5, 54], [6, 58, 100], [1, 12, -10], [0, 4, -16], 52, 50, 0.12],
];
const CUT_SHOT = 13;
const shotIndex = v => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (v >= SHOTS[i][0]) k = i; return k; };
const nz = (t, s) => Math.sin(t * 1.3 + s) * 0.6 + Math.sin(t * 2.9 + s * 2.3) * 0.3 + Math.sin(t * 6.1 + s * 5.1) * 0.1;

/* ---------- pasca-proses ---------- */
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quadScene.add(quad); quad.frustumCulled = false;
const rt = (w, h, opts = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...opts });
const main = rt(RW, RH, { samples: +(Q.get('msaa') ?? 4) });
main.depthTexture = new THREE.DepthTexture(RW, RH);
const mips = [2, 4, 8, 16, 32].map(d => ({ a: rt(RW / d | 0, RH / d | 0, { depthBuffer: false }), b: rt(RW / d | 0, RH / d | 0, { depthBuffer: false }) }));
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const down = pass(`uniform sampler2D tex; uniform vec2 px; uniform float thr; varying vec2 vUv; void main(){
  vec3 c=vec3(0.); for(int x=-1;x<=1;x+=2) for(int y=-1;y<=1;y+=2) c+=texture2D(tex,vUv+vec2(x,y)*px).rgb; c*=.25;
  if(thr>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-thr,0.)/max(l,1e-4); c=min(c,vec3(8.)); }
  gl_FragColor=vec4(c,1.); }`, { tex: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
const blur = pass(`uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){
  vec3 c=texture2D(tex,vUv).rgb*.227;
  c+=(texture2D(tex,vUv+dir*1.385).rgb+texture2D(tex,vUv-dir*1.385).rgb)*.316;
  c+=(texture2D(tex,vUv+dir*3.231).rgb+texture2D(tex,vUv-dir*3.231).rgb)*.070;
  gl_FragColor=vec4(c,1.); }`, { tex: { value: null }, dir: { value: new THREE.Vector2() } });

const overlay = makeOverlay(SCALE);
const ovTex = new THREE.CanvasTexture(overlay.canvas); ovTex.minFilter = ovTex.magFilter = THREE.LinearFilter; ovTex.generateMipmaps = false;
const FU = { tex: { value: main.texture }, depth: { value: main.depthTexture }, b1: { value: mips[1].a.texture }, b2: { value: mips[2].a.texture }, b3: { value: mips[3].a.texture }, b4: { value: mips[4].a.texture }, soft: { value: mips[0].a.texture },
  ov: { value: ovTex }, t: { value: 0 }, expo: { value: 1 }, sat: { value: 1 }, fade: { value: 1 }, focus: { value: 30 }, dof: { value: 1 }, near: { value: 0.4 }, far: { value: 2600 } };
const final = pass(/* glsl */`
  uniform sampler2D tex,depth,b1,b2,b3,b4,soft,ov; uniform float t,expo,sat,fade,focus,dof,near,far; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  float lin(float d){ return near*far/(far-d*(far-near)); }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    vec2 q=vUv-.5; float r2=dot(q,q);
    float d=lin(texture2D(depth,vUv).x);
    float coc=clamp(abs(d-focus)/(focus*1.9+5.)-.12,0.,1.)*dof;
    coc=max(coc, smoothstep(.34,.5,abs(q.y))*.45*dof);
    vec2 ca=q*r2*.006;
    vec3 sharp=vec3(texture2D(tex,vUv-ca).r, texture2D(tex,vUv).g, texture2D(tex,vUv+ca).b);
    vec3 c=mix(sharp, texture2D(soft,vUv).rgb, smoothstep(0.,.7,coc));
    vec3 bloom=texture2D(b1,vUv).rgb*.34+texture2D(b2,vUv).rgb*.3+texture2D(b3,vUv).rgb*.26+texture2D(b4,vUv).rgb*.24;
    c+=bloom*.55;
    c=aces(c*expo*.92);
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,sat);
    c*=mix(vec3(.93,1.0,1.08), vec3(1.07,1.0,.92), smoothstep(.05,.65,l));
    c=pow(max(c,0.),vec3(1./2.2));
    c=mix(c, c*c*(3.-2.*c), .22);
    c*=1.-smoothstep(.12,.62,r2*vec2(1.).x+q.x*q.x*.6)*.55;
    c+=(h(vUv*vec2(1080.,1920.)+fract(t*7.13))-.5)*.035*(1.-l*.6);
    c*=fade;
    vec4 o=texture2D(ov,vUv);
    c=mix(c,o.rgb,o.a);
    gl_FragColor=vec4(c,1.);
  }`, FU);

function blit(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }
function post() {
  let src = main.texture, sw = RW, sh = RH;
  // separuh resolusi tanpa ambang (untuk depth of field), lalu rantai bloom
  mips.forEach((m, i) => {
    down.uniforms.tex.value = src; down.uniforms.px.value.set(0.7 / sw, 0.7 / sh); down.uniforms.thr.value = i === 1 ? 1.15 : 0; blit(down, m.a);
    blur.uniforms.tex.value = m.a.texture; blur.uniforms.dir.value.set((i ? 1 : 0.8) / m.a.width, 0); blit(blur, m.b);
    blur.uniforms.tex.value = m.b.texture; blur.uniforms.dir.value.set(0, (i ? 1 : 0.8) / m.a.height); blit(blur, m.a);
    src = m.a.texture; sw = m.a.width; sh = m.a.height;
  });
  blit(final, null);
}

/* ---------- satu frame, sepenuhnya deterministik ---------- */
const tmp = V(), tg = V();
const project = (x, y, z) => { tmp.set(x, y + CUT_Y, z).project(camera); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H]; };
function renderAt(t) {
  t = clamp(t, 0, DURATION);
  const v = t - O, si = shotIndex(v), s = SHOTS[si], end = si + 1 < SHOTS.length ? SHOTS[si + 1][0] : DURATION - O;
  const [start, pa, pb, ta, tb, fa, fb, shake] = s;
  const uRaw = clamp((v - start) / (end - start)), u = si === 15 ? ease(clamp((v - start) / 9)) : lerp(uRaw, ease(uRaw), 0.6);
  const isCut = si === CUT_SHOT, oy = isCut ? CUT_Y : 0;

  U.uT.value = t; U.uR.value = mudR(v); U.uL.value = mudL(v);
  camera.position.set(lerp(pa[0], pb[0], u), lerp(pa[1], pb[1], u) + oy, lerp(pa[2], pb[2], u));
  tg.set(lerp(ta[0], tb[0], u), lerp(ta[1], tb[1], u) + oy, lerp(ta[2], tb[2], u));
  const quake = si === 4 ? smooth(21.9, 22.2, v) * (1 - smooth(22.8, 24, v)) : 0;
  const amp = shake * 0.12 + quake * 0.5;
  camera.position.x += nz(t, 1) * amp; camera.position.y += nz(t, 4) * amp * 0.6; tg.x += nz(t, 7) * amp * 0.6; tg.y += nz(t, 9) * amp * 0.4;
  camera.fov = lerp(fa, fb, u); camera.updateProjectionMatrix(); camera.lookAt(tg); camera.updateMatrixWorld();
  sky.position.copy(camera.position);

  const [sd, sc, zen, hor, cloud, fog, sint, expo, sat] = mood(v);
  U.uSunDir.value.set(...sd).normalize(); U.uSunCol.value.setRGB(...sc); U.uZenith.value.setRGB(...zen); U.uHorizon.value.setRGB(...hor); U.uCloud.value = cloud;
  const high = camera.position.y - oy > 30 ? 0.55 : 1;
  U.uFog.value = fog * high; scene.fog.density = fog * high; scene.fog.color.setRGB(...hor);
  sun.color.setRGB(...sc); sun.intensity = sint; hemi.intensity = isCut ? 1.6 : 1.25; hemi.color.setRGB(lerp(zen[0], 1, .45), lerp(zen[1], 1, .45), lerp(zen[2], 1, .45));
  const span = high < 1 ? 130 : 56;
  const focusPt = tg.clone(); if (isCut) focusPt.set(0, CUT_Y, 0);
  sun.target.position.copy(focusPt); sun.position.copy(focusPt).addScaledVector(V(sd[0], Math.max(sd[1], 0.2), sd[2]).normalize(), 220);
  const c = sun.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 20; c.far = 460; c.updateProjectionMatrix();

  const inHouse = si === 6;
  const lev = levee(v);
  world.update(t, {
    kids: v < 16, folk: v >= 33.2 && v < 39.34, folkT: Math.max(0, v - 33.2) * 1.0 + 1.2, rig: v < 33.2,
    trainX: v < 30 ? 14 + (v - 7.6) * 17 : 22 + (v - 48.4) * 13,
    levee: lev, sinkSchool: smooth(39.0, 45, v), sinkFactory: smooth(40.0, 46, v), sinkMosque: smooth(40.6, 48, v),
  });
  // warga mengarungi lumpur setinggi lutut
  if (inHouse) world.folk.forEach(f => { const d = Math.hypot(f.position.x, f.position.z * 1.08); const th = mudL(v) * 0.82 * (1 - smooth(mudR(v) - 7, mudR(v), d)); f.position.y += Math.max(0, th - 0.55); });
  ghost.userData.u.uA.value = smooth(66.4, 69.2, v); ghost.visible = v > 66;

  mound.uMound.value = 2.6 * smooth(22, 24, v) * (1 - smooth(59, 66, v) * 0.4);
  const ju = jet.userData.u; ju.uJet.value = erupt(v) * (v > 63 ? 0.8 : 1); jet.visible = v > 21.9;
  const su = steam.userData.u; su.uSteam.value = steamA(v); su.uWisp.value = wispA(v) * (high < 1 ? 0.5 : 1); su.uTall.value = v < 24 ? lerp(0.4, 1, smooth(22, 24, v)) : 1; steam.visible = v > 21.9;
  motes.visible = v < 17 || v > 63;

  const outdoor = !isCut;
  for (const o of [sky, mud, world.group]) o.visible = outdoor;
  if (isCut) { steam.visible = jet.visible = motes.visible = ghost.visible = false; }
  cut.visible = isCut; cutRig.visible = true; cutRig.traverse(o => { o.visible = true; });
  scene.background = isCut ? cutBg : null;
  if (isCut) { scene.fog.density = 0; sun.intensity = 4; hemi.intensity = 2.6; }
  const cu = cut.userData.u;
  cu.uBore.value = smooth(52.3, 53.4, v) * (1 - smooth(55.5, 56.5, v) * 0.45);
  cu.uQuake.value = smooth(56.2, 57.0, v);
  cu.uFlow.value = smooth(51.0, 55.0, v);

  // warna & transisi
  FU.t.value = t; FU.expo.value = expo; FU.sat.value = sat;
  let fade = smooth(0, 1.0, t);
  for (const cutAt of [9.35, 16.95, 24.2, 33.2, 45.2, 50.55, 59.1, 63.1]) fade *= lerp(0.08, 1, smooth(0, 0.22, Math.abs(v - cutAt)));
  fade *= 1 - smooth(DURATION - 0.8, DURATION, t) * 0.85;
  FU.fade.value = fade;
  FU.focus.value = camera.position.distanceTo(tg);
  FU.dof.value = isCut ? 0 : (camera.position.y > 30 ? 0.25 : 0.85);

  overlay.draw(t, { project }); ovTex.needsUpdate = true;
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  post();
}

/* ---------- pemutar, narasi, ekspor ---------- */
const $ = id => document.getElementById(id);
let playing = false, T = 0, last = 0, voBuf = null, voEl = null, busy = false;
window.DURATION = DURATION;
window.renderAt = renderAt;
window.ready = document.fonts.load('600 100px Fraunces').then(() => Promise.all([document.fonts.load('300 40px Fraunces'), document.fonts.load('500 30px Inter'), document.fonts.load('700 30px Inter'), document.fonts.ready])).then(() => { renderAt(+(Q.get('t') || 0)); return true; });

function setPlay(p) {
  playing = p; $('play').textContent = p ? 'Jeda' : 'Putar';
  if (voEl) { if (p && T >= O && T < O + voEl.duration) { voEl.currentTime = T - O; voEl.play(); } else voEl.pause(); }
  last = performance.now();
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!playing || busy) return;
  const dt = Math.min((now - last) / 1000, 0.5); last = now; T += dt;
  if (voEl) {
    const v = T - O;
    if (v >= 0 && v < voEl.duration) { if (voEl.paused) { voEl.currentTime = v; voEl.play(); } else if (!voEl.seeking) T = O + voEl.currentTime; }
  }
  if (T >= DURATION) { T = DURATION; setPlay(false); }
  renderAt(T); $('seek').value = T; stamp();
}
const stamp = () => { $('time').textContent = `${T.toFixed(1)} / ${DURATION} dtk`; };

async function loadVO(file) {
  const bytes = await file.arrayBuffer();
  const ac = new AudioContext(); voBuf = await ac.decodeAudioData(bytes.slice(0)); ac.close();
  voEl = new Audio(URL.createObjectURL(file)); voEl.preload = 'auto';
  const off = Math.abs(voBuf.duration - 69);
  $('status').textContent = `Narasi dimuat: ${voBuf.duration.toFixed(1)} dtk` + (off > 1.5 ? ' — durasinya beda dari naskah (69 dtk), timing bisa meleset.' : '. Timing cocok.');
}

async function exportMP4() {
  if (busy) return;
  if (!('VideoEncoder' in window)) { $('status').textContent = 'Browser ini tidak mendukung ekspor. Pakai Chrome atau Edge terbaru di komputer.'; return; }
  setPlay(false); busy = true; $('export').disabled = $('fps').disabled = $('res').disabled = true;
  try {
    const fps = +$('fps').value, dur = Math.min(DURATION, +(Q.get('limit') || DURATION)), total = Math.round(dur * fps);
    let vcfg = null, vName = 'avc';
    for (const codec of ['avc1.640034', 'avc1.640033', 'avc1.640032', 'avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) {
      const c = { codec, width: RW, height: RH, bitrate: Math.min(14e6 * fps / 30 * SCALE * SCALE, 50e6), framerate: fps };
      if ((await VideoEncoder.isConfigSupported(c)).supported) { vcfg = c; break; }
    }
    if (!vcfg) {
      const c = { codec: 'vp09.00.40.08', width: RW, height: RH, bitrate: 14e6, framerate: fps };
      if ((await VideoEncoder.isConfigSupported(c)).supported) { vcfg = c; vName = 'vp9'; }
    }
    if (!vcfg) throw new Error('Encoder video tidak tersedia di browser ini.');
    let acfg = null, aName = 'aac';
    if (voBuf && 'AudioEncoder' in window) for (const [codec, name] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
      if ((await AudioEncoder.isConfigSupported(c)).supported) { acfg = c; aName = name; break; }
    }
    const withAudio = !!acfg;
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: vName, width: RW, height: RH, frameRate: fps }, ...(withAudio ? { audio: { codec: aName, sampleRate: 48000, numberOfChannels: 2 } } : {}), fastStart: 'in-memory' });
    let err = null;
    const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { err = e; } }); ve.configure(vcfg);
    if (withAudio) {
      const off = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000), src = off.createBufferSource(); src.buffer = voBuf; src.connect(off.destination); src.start(O);
      const mix = await off.startRendering();
      const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { err = e; } }); ae.configure(acfg);
      for (let i = 0; i < mix.length; i += 4800) {
        const n = Math.min(4800, mix.length - i), data = new Float32Array(n * 2);
        data.set(mix.getChannelData(0).subarray(i, i + n), 0); data.set(mix.getChannelData(1).subarray(i, i + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data }); ae.encode(ad); ad.close();
      }
      await ae.flush();
    }
    for (let i = 0; i < total; i++) {
      if (err) throw err;
      renderAt(i / fps);
      const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      ve.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      while (ve.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 5));
      if (i % 5 === 0) { $('status').textContent = `Merender frame ${i} / ${total} (${(i / total * 100).toFixed(0)}%) — biarkan tab ini terbuka.`; await new Promise(r => setTimeout(r, 0)); }
    }
    await ve.flush(); if (err) throw err; muxer.finalize();
    const url = URL.createObjectURL(new Blob([muxer.target.buffer], { type: 'video/mp4' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `Lumpur Lapindo ${RW}x${RH} ${fps}fps.mp4` }); a.click();
    $('status').textContent = `Selesai: MP4 ${RW}×${RH}, ${fps} fps` + (withAudio ? ', dengan narasi.' : ', tanpa suara.');
  } catch (e) { $('status').textContent = 'Ekspor gagal: ' + e.message; }
  busy = false; $('export').disabled = $('fps').disabled = $('res').disabled = false;
}

if (RENDER) document.body.classList.add('render');
else {
  $('play').onclick = () => { if (T >= DURATION - 0.05) T = 0; setPlay(!playing); };
  $('seek').max = DURATION;
  $('seek').oninput = e => { if (busy) return; T = +e.target.value; setPlay(false); renderAt(T); stamp(); };
  $('vo').onchange = e => e.target.files[0] && loadVO(e.target.files[0]).catch(() => { $('status').textContent = 'File audio tidak bisa dibaca.'; });
  $('export').onclick = exportMP4; $('export').textContent = `Ekspor MP4 ${RW}×${RH}`;
  // 4K 120 fps tak bisa diputar real-time (decode Apple M2 ±0,87×) -> jadi slow motion di player
  if (SCALE >= 2) $('fps').querySelector('option:last-child').remove();
  $('res').value = String(SCALE); $('res').onchange = e => { Q.set('scale', e.target.value); location.search = Q; };
  stamp(); requestAnimationFrame(loop);
  if (window.VO_B64) loadVO(new File([Uint8Array.from(atob(window.VO_B64), c => c.charCodeAt(0))], 'narasi.mp3', { type: 'audio/mpeg' }))
    .catch(() => { $('status').textContent = 'Narasi tertanam tidak bisa dibaca. Pakai tombol Ganti narasi.'; });
}
