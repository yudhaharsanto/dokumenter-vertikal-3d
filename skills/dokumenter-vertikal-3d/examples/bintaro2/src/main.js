import * as THREE from 'three';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { U, V, clamp, lerp, smooth, ease } from './shared.js';
import { buildWorld } from './world.js';
import { makeSky, makeMotes } from './fx.js';
import { TC, EXPLODE, X87, krlX } from './story.js';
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
let world = null;
const motes = makeMotes(); scene.add(motes);

/* ---------- kurva bantu ---------- */
const curve = keys => v => {
  if (v <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (v <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return lerp(x, y, (v - a) / (b - a)); }
  return keys[keys.length - 1][1];
};

/* suasana: sunDir, sunCol, zenith, horizon, cloud, fog, sunInt, exposure, saturation */
const MOOD = {
  siang: [[0.35, 0.85, 0.40], [1.0, 0.95, 0.86], [0.18, 0.36, 0.66], [0.82, 0.84, 0.82], 0.45, 0.0022, 3.6, 0.98, 1.05],
  tegang: [[0.42, 0.78, 0.46], [1.0, 0.88, 0.74], [0.17, 0.30, 0.52], [0.80, 0.76, 0.70], 0.60, 0.0026, 3.4, 1.0, 0.94],
  asap: [[0.40, 0.75, 0.45], [0.95, 0.76, 0.60], [0.20, 0.20, 0.22], [0.56, 0.50, 0.46], 0.85, 0.0040, 2.2, 1.0, 0.74],
  senja: [[-0.90, 0.13, 0.35], [1.0, 0.56, 0.30], [0.12, 0.16, 0.30], [0.86, 0.54, 0.40], 0.35, 0.0022, 2.5, 0.95, 1.0],
};
const MK = [[0, 'siang'], [42, 'siang'], [45.3, 'tegang'], [61.0, 'tegang'], [61.6, 'asap'], [74.6, 'asap'], [75.0, 'senja']];
function mood(v) {
  let a = MK[0], b = MK[0];
  for (const k of MK) { if (k[0] <= v) a = b = k; else { b = k; break; } }
  const f = a === b ? 0 : smooth(a[0], b[0], v), A = MOOD[a[1]], B = MOOD[b[1]];
  return A.map((x, i) => Array.isArray(x) ? x.map((c, j) => lerp(c, B[i][j], f)) : lerp(x, B[i], f));
}

/* ---------- daftar shot (detik narasi) ----------
   x = sepanjang rel (KRL ke +x), z = melintang (rel KRL di z = -2), jalan di x = 0.
   fol 'krl': kamera ikut kereta; sv: detik cerita yang ditampilkan (kilas maju) */
const S = (s, pa, pb, ta, tb, f, sh, o = {}) => ({ s, pa, pb, ta, tb, f, sh, ...o });
const SHOTS = [
  S(-O, [-226, 34, 40], [-40, 40, 46], [-200, 0, -2], [0, 0, -2], [40, 40], 0.05, { sv: [52, 56] }),
  S(3.92, [12, 1.5, -5.6], [10.5, 1.4, -5.3], [-60, 2.6, -2], [-60, 2.5, -2], [30, 28], 0.15, { sv: [55.5, 57.6] }),
  S(6.08, [-8, 1.4, -6.5], [-7.2, 1.9, 2.5], [1.9, 2.0, -1.8], [1.9, 2.2, 0.6], [36, 36], 0.2, { sv: [38, 41] }),
  S(10.32, [17, 3.3, -2.9], [13.6, 3.4, -2.4], [9, 3.2, -2], [9, 3.3, -2], [32, 30], 0.15, { fol: 'krl', sv: [53, 55.5], dof: 0.6 }),
  S(13.64, [46, 58, 74], [32, 36, 52], [0, 0, 0], [0, 1, 0], [40, 40], 0.05),
  S(18.64, [-6, 2.2, -11], [2, 2.4, -10.5], [4, 2.6, -2], [6, 2.6, -2], [36, 36], 0.25, { fol: 'krl' }),
  S(21.40, [5, 3.2, -9.5], [-3, 3.2, -9.0], [1, 2.6, -2], [-5, 2.6, -2], [38, 38], 0.25, { fol: 'krl' }),
  S(23.80, [15.5, 3.7, -4.8], [13.8, 3.6, -3.8], [9, 3.4, -2], [9, 3.4, -2], [34, 32], 0.2, { fol: 'krl' }),
  S(25.84, [17.5, 3.0, -6.5], [14.5, 3.3, -4.6], [9.5, 3.3, -2], [9.5, 3.4, -2], [32, 28], 0.2, { fol: 'krl', sv: [50, 55.7] }),
  S(31.56, [-8, 2.4, 8], [-7.5, 2.5, 7], [1.9, 2.0, -12], [1.9, 2.0, -4], [38, 38], 0.15),
  S(34.92, [5.6, 1.5, 15], [5.0, 1.6, 13.5], [1.9, 1.3, 8], [1.9, 1.5, 6], [36, 36], 0.2),
  S(37.00, [-7, 21, -13], [-5, 17, -10], [1.5, 0, -0.6], [1.5, 0, -0.4], [40, 40], 0.08),
  S(40.04, [6.2, 2.4, -6.5], [5.8, 2.3, -6.2], [-60, 2.2, 4], [-60, 2.2, 4], [34, 30], 0.2),
  S(43.60, [-13, 1.5, -15.5], [-12, 1.7, -14.5], [-5.2, 4, -7.6], [-5.2, 4.4, -7.6], [44, 44], 0.2),
  S(45.28, [32, 1.3, -3.3], [25, 1.25, -3.1], [0, 2.5, -2], [0, 2.5, -2], [34, 34], 0.35, { fol: 'krl' }),
  S(48.08, [9.4, 3.5, -2.1], [9.6, 3.5, -2.1], [80, 1.6, -2], [80, 1.6, -2], [30, 16], 0.3, { fol: 'krl', dof: 0.2 }),
  S(49.92, [3, 3.1, -6.2], [-4, 3.1, -6.0], [-1, 2.7, -2], [-7, 2.7, -2], [36, 36], 0.25, { fol: 'krl' }),
  S(54.44, [14.5, 3.5, -2.5], [12.6, 3.5, -2.3], [9, 3.4, -2], [9, 3.4, -2], [30, 28], 0.3, { fol: 'krl', dof: 0.5 }),
  S(56.51, [9, 3.6, 9.5], [7.6, 3.3, 8.4], [-30, 2.2, -2], [-30, 2.2, -2], [36, 36], 0.2),
  S(58.75, [-15, 3.2, 15], [-13.5, 3.2, 13.5], [1, 1.8, -1], [1.5, 1.8, -1], [44, 44], 0.15),
  S(62.48, [38, 9, 24], [36, 10, 22], [12, 1.5, 3], [22, 1.5, 7], [42, 42], 0.15),
  S(64.99, [30, 7, 27], [29.5, 7.5, 26.5], [23.9, 2.5, 8.4], [23.9, 4, 8.4], [40, 40], 0.2),
  S(66.56, [2, 12, -18], [6, 14, -18], [12, 1, 0], [13, 1, 0], [42, 42], 0.15),
  S(69.28, [-30, 50, 72], [-40, 64, 84], [14, 4, 4], [14, 8, 4], [42, 42], 0.05),
  S(72.56, [30, 3.2, 10], [28.5, 3.4, 9], [20, 1.6, 0.5], [20, 1.8, 0.5], [36, 34], 0.15),
  S(74.88, [-17, 2.0, -17], [-14.5, 2.0, -14.5], [-5, 2.5, -6], [-5, 2.6, -6], [36, 36], 0.1),
  S(77.56, [-1.5, 1.2, -1.2], [-6, 1.25, -1.3], [-200, 2.4, -2], [-200, 2.4, -2], [34, 34], 0.1),
  S(81.12, [48, 26, 48], [40, 21, 42], [0, 4, 0], [0, 5, 0], [40, 40], 0.06),
  S(84.96, [-20, 40, 52], [-170, 52, 62], [0, 0, -2], [-200, 0, -2], [42, 42], 0.05),
];
const CUTS = [13.64, 31.56, 74.88, 81.12, 84.96];
const shotIndex = v => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (v >= SHOTS[i].s) k = i; return k; };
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
  ov: { value: ovTex }, flash: { value: 0 }, t: { value: 0 }, expo: { value: 1 }, sat: { value: 1 }, fade: { value: 1 }, focus: { value: 30 }, dof: { value: 1 }, near: { value: 0.4 }, far: { value: 2600 } };
const final = pass(/* glsl */`
  uniform sampler2D tex,depth,b1,b2,b3,b4,soft,ov; uniform float t,expo,sat,fade,focus,dof,near,far,flash; varying vec2 vUv;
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
    c=mix(c, vec3(l)*vec3(1.12,.98,.78), flash*.78);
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
const tg = V();
const follow = (k, sv) => k === 'krl' ? krlX(sv) : 0;
const pin = (x, z) => { const p = V(x, 1, z).project(camera); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H, p.z < 1]; };
function renderAt(t) {
  if (!world) return;
  t = clamp(t, 0, DURATION);
  const v = t - O, si = shotIndex(v), s = SHOTS[si], end = si + 1 < SHOTS.length ? SHOTS[si + 1].s : DURATION - O;
  const uRaw = clamp((v - s.s) / (end - s.s)), u = lerp(uRaw, ease(uRaw), 0.6);
  const sv = s.sv ? lerp(s.sv[0], s.sv[1], uRaw) : v;
  const fx = follow(s.fol, sv);

  U.uT.value = t;
  camera.position.set(lerp(s.pa[0], s.pb[0], u) + fx, lerp(s.pa[1], s.pb[1], u), lerp(s.pa[2], s.pb[2], u));
  tg.set(lerp(s.ta[0], s.tb[0], u) + fx, lerp(s.ta[1], s.tb[1], u), lerp(s.ta[2], s.tb[2], u));
  const quake = s.sv ? 0 : smooth(TC - 0.05, TC + 0.05, v) * (1 - smooth(TC + 0.4, TC + 1.8, v)) + 0.7 * smooth(EXPLODE - 0.05, EXPLODE + 0.05, v) * (1 - smooth(EXPLODE + 0.3, EXPLODE + 1.4, v));
  const amp = s.sh * 0.12 + quake * 0.6;
  camera.position.x += nz(t, 1) * amp; camera.position.y += nz(t, 4) * amp * 0.6; tg.x += nz(t, 7) * amp * 0.6; tg.y += nz(t, 9) * amp * 0.4;
  camera.fov = lerp(s.f[0], s.f[1], u); camera.updateProjectionMatrix(); camera.lookAt(tg); camera.updateMatrixWorld();
  sky.position.copy(camera.position);

  const [sd, sc, zen, hor, cloud, fog, sint, expo, sat] = mood(s.flash ? sv : v);
  U.uSunDir.value.set(...sd).normalize(); U.uSunCol.value.setRGB(...sc); U.uZenith.value.setRGB(...zen); U.uHorizon.value.setRGB(...hor); U.uCloud.value = cloud;
  const cy = camera.position.y, high = cy > 200 ? 0.3 : cy > 30 ? 0.55 : 1;
  U.uFog.value = fog * high; scene.fog.density = fog * high; scene.fog.color.setRGB(...hor);
  sun.color.setRGB(...sc); sun.intensity = sint; hemi.intensity = 1.25; hemi.color.setRGB(lerp(zen[0], 1, .45), lerp(zen[1], 1, .45), lerp(zen[2], 1, .45));
  const span = cy > 200 ? 380 : cy > 30 ? 150 : 60;
  sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(V(sd[0], Math.max(sd[1], 0.2), sd[2]).normalize(), 420);
  const c = sun.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 20; c.far = 900; c.updateProjectionMatrix();

  world.update(t, sv);
  motes.position.set(tg.x, 0, tg.z); motes.visible = cy < 30;

  // warna & transisi
  FU.t.value = t; FU.expo.value = expo * (s.sv ? 1 : 1 + 0.9 * Math.max(0, 1 - Math.abs(v - TC - 0.04) / 0.14) + 0.5 * Math.max(0, 1 - Math.abs(v - EXPLODE - 0.05) / 0.35)); FU.sat.value = sat; FU.flash.value = s.flash ? 1 : 0;
  let fade = smooth(0, 0.35, t);
  for (const cutAt of CUTS) fade *= lerp(0.08, 1, smooth(0, 0.2, Math.abs(v - cutAt)));
  fade *= 1 - smooth(58.75, 58.95, v) * (1 - smooth(59.95, 60.15, v));       // hening: layar gelap sebelum benturan
  fade *= 1 - smooth(DURATION - 0.8, DURATION, t) * 0.85;
  FU.fade.value = fade;
  FU.focus.value = camera.position.distanceTo(tg);
  FU.dof.value = s.dof ?? (cy > 30 ? 0.2 : 0.85);

  overlay.draw(t, { sv, pins: [pin(X87, -2), pin(0, -2)] }); ovTex.needsUpdate = true;
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  post();
}

/* ---------- pemutar, narasi, ekspor ---------- */
const $ = id => document.getElementById(id);
let playing = false, T = 0, last = 0, voBuf = null, voEl = null, busy = false;
window.DURATION = DURATION;
window.renderAt = renderAt;
window.ready = buildWorld(scene).then(w => { world = w; window.WORLD = w; }).then(() => document.fonts.load('600 100px Fraunces').then(() => Promise.all([document.fonts.load('300 40px Fraunces'), document.fonts.load('500 30px Inter'), document.fonts.load('700 30px Inter'), document.fonts.ready])).then(() => { renderAt(+(Q.get('t') || 0)); return true; }));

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
  const off = Math.abs(voBuf.duration - 88.2);
  $('status').textContent = `Narasi dimuat: ${voBuf.duration.toFixed(1)} dtk` + (off > 1.5 ? ' — durasinya beda dari naskah (88,2 dtk), timing bisa meleset.' : '. Timing cocok.');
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
    const a = Object.assign(document.createElement('a'), { href: url, download: `Tragedi Bintaro II ${RW}x${RH} ${fps}fps.mp4` }); a.click();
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
  // 4K 120 fps tak bisa diputar real-time (decode M2 ±0,87×) -> jadi slow motion di player
  if (SCALE >= 2) $('fps').querySelector('option:last-child').remove();
  $('res').value = String(SCALE); $('res').onchange = e => { Q.set('scale', e.target.value); location.search = Q; };
  stamp(); requestAnimationFrame(loop);
  if (window.VO_B64) loadVO(new File([Uint8Array.from(atob(window.VO_B64), c => c.charCodeAt(0))], 'narasi.mp3', { type: 'audio/mpeg' }))
    .catch(() => { $('status').textContent = 'Narasi tertanam tidak bisa dibaca. Pakai tombol Ganti narasi.'; });
}
