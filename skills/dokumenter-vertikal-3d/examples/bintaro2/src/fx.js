import * as THREE from 'three';
import { U, NOISE, SKYFN, rng } from './shared.js';

const shared = () => ({ uT: U.uT, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uZenith: U.uZenith, uHorizon: U.uHorizon, uCloud: U.uCloud, uFog: U.uFog });

export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared(),
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT; ${NOISE} ${SKYFN} varying vec3 vD; void main(){ gl_FragColor=vec4(skyColor(normalize(vD),1.),1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), m); s.renderOrder = -10; s.frustumCulled = false; return s;
}

/* ---------- debu tabrakan: billboard instanced, umur dihitung dari detik sejak benturan ---------- */
export function makeDust() {
  const R = rng(64), N = 300, base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  const s = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) s.set([R(), R(), R(), R()], i * 4);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const uni = { ...shared(), uAge: { value: -1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uAge, uT, uFog; uniform vec3 uSunDir;
      attribute vec4 seed; varying vec2 vUv; varying float vA, vSun, vFog, vS;
      void main(){
        vUv = uv; vS = seed.w;
        float born = seed.x*seed.x*1.6, age = uAge - born;
        vec3 c = vec3(-14. + (seed.y-.5)*26., .8 + seed.z*2.5, (seed.w-.5)*7.);
        float k = clamp(age/7., 0., 1.);
        c.y += pow(k,.6)*(7. + seed.z*12.);
        c.x += (seed.y-.5)*k*16. + k*k*10.;
        c.z += (seed.w-.5)*k*12.;
        float size = 1.0 + pow(k,.5)*(3. + seed.z*3.5);
        vA = step(0., age)*smoothstep(0.,.25,age)*pow(1.-k,2.4)*.15;
        vec4 mv = viewMatrix*vec4(c,1.);
        float cr = sin(seed.x*40. + uT*.2*(seed.y-.5)), cc = cos(seed.x*40. + uT*.2*(seed.y-.5));
        mv.xy += mat2(cc,cr,-cr,cc)*position.xy*size;
        vec3 sv = (viewMatrix*vec4(uSunDir,0.)).xyz;
        vSun = dot(normalize(position.xy+vec2(1e-4)), normalize(sv.xy+vec2(1e-4)))*length(position.xy)*2.;
        vA *= smoothstep(1., 6., -mv.z);
        vFog = 1.-exp(-pow(uFog*-mv.z,2.));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      ${NOISE}
      uniform vec3 uSunCol,uHorizon;
      varying vec2 vUv; varying float vA, vSun, vFog, vS;
      void main(){
        vec2 q = vUv-.5; float r = length(q)*2.;
        float n = fbm(q*3.2 + vS*17.);
        float a = smoothstep(1., .25, r + (n-.5)*.7)*vA;
        vec3 base = vec3(.46,.38,.30);
        vec3 c = base*(.55 + .45*uHorizon) + uSunCol*.28*clamp(vSun*.5+.5,0.,1.);
        c = mix(c, uHorizon, vFog*.7);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.userData.u = uni; return o;
}

/* ---------- debu halus di udara pagi ---------- */
export function makeMotes() {
  const R = rng(9), N = 700, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) p.set([(R() - 0.5) * 140, R() * 30, (R() - 0.5) * 60], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: shared(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; varying float vA; void main(){ vec3 p=position; p.x+=sin(uT*.21+p.z)*2.; p.y+=sin(uT*.33+p.x)*1.2;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(90./-mv.z,1.,7.); vA=smoothstep(2.,12.,-mv.z)*(.5+.5*sin(uT*1.4+position.x*9.)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uSunCol; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uSunCol*.6, smoothstep(1.,0.,r)*vA*.35); }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

/* ---------- api & asap: billboard instanced, umur dari detik sejak menyala (deterministik) ----------
   kind 0 = lidah api, 1 = asap hitam, 2 = bola api ledakan, 3 = bara.  uExt = setengah ukuran benda yang terbakar (x, z) */
export function makeFire(seed, kind, N, size) {
  const R = rng(seed), base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  const s = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) s.set([R(), R(), R(), R()], i * 4);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const uni = { ...shared(), uAge: { value: -1 }, uPow: { value: 0 }, uSize: { value: size }, uExt: { value: new THREE.Vector2(1, 1) } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: kind === 1 ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uAge, uPow, uSize, uT, uFog; uniform vec2 uExt; attribute vec4 seed; varying vec2 vUv; varying float vA, vK, vFog, vS;
      void main(){
        vUv = uv; vS = seed.w;
        float K = ${kind}.;
        float L = K == 1. ? 9. : K == 2. ? 2.2 : K == 3. ? 2.6 + seed.z : .9 + seed.z*.7;
        float ph = K == 2. ? clamp(uAge/L, 0., 1.) : fract(seed.x*7.31 + uAge/L);
        float alive = K == 2. ? step(0., uAge)*step(uAge, L) : step(ph*L, uAge);
        // titik lahir: tersebar di sepanjang benda yang terbakar, lebih rapat di tengah
        vec2 sp = vec2(seed.y-.5, seed.w-.5)*2.; sp *= mix(vec2(.35), vec2(1.), abs(sp));
        vec3 c = vec3(sp.x*uExt.x, 0., sp.y*uExt.y);
        float size, stretch = 1.;
        if (K == 0.) {
          c.y = pow(ph,.75)*3.4*uSize*(.7+seed.z*.6);
          c.xz *= 1.-ph*.45; c.x += sin(uT*3.1+seed.x*20.)*ph*.35*uSize;
          size = uSize*(1.1 - ph*.7)*(.65+seed.z*.6); stretch = 1.5;
          vA = smoothstep(0.,.1,ph)*pow(1.-ph,1.4);
        } else if (K == 1.) {
          c.y = uSize*2. + pow(ph,.85)*48.;
          c.x -= ph*ph*16. + sin(uT*.25+seed.x*9.)*ph*3.; c.z += ph*ph*7.;
          c.xz *= 1.+ph*1.2;
          size = (uSize*2.2 + ph*18.)*(.75+seed.z*.5);
          vA = smoothstep(0.,.08,ph)*pow(1.-ph,1.1)*.95;
        } else if (K == 2.) {
          vec3 d = normalize(vec3(seed.y-.5, seed.z*.9+.15, seed.w-.5)); float r = pow(ph,.3)*uSize*3.;
          c = d*r*(.55+seed.x*.6); c.y += ph*ph*uSize*7.;
          size = uSize*(1.2 + pow(ph,.4)*3.2);
          vA = (1.-smoothstep(.1,1.,ph))*.08;
        } else {
          c.y = ph*(6. + seed.z*10.)*uSize*.6;
          c.x += sin(uT*1.7+seed.x*30.)*ph*2. - ph*ph*4.; c.z += cos(uT*1.3+seed.w*30.)*ph*1.5;
          size = .09 + seed.z*.1;
          vA = smoothstep(0.,.05,ph)*(1.-ph)*(.5+.5*sin(uT*14.+seed.y*60.))*2.5;
        }
        vA *= alive*uPow; vK = ph;
        vec4 mv = modelViewMatrix*vec4(c,1.);
        float a = K == 0. ? (seed.y-.5)*.5 : seed.x*40. + uT*(seed.y-.5)*.6, cr = sin(a), cc = cos(a);
        mv.xy += mat2(cc,cr,-cr,cc)*(position.xy*vec2(1., stretch) + vec2(0., (stretch-1.)*.4))*size;
        vFog = 1.-exp(-pow(uFog*-mv.z,2.));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      ${NOISE}
      uniform vec3 uSunCol, uHorizon; uniform float uT; varying vec2 vUv; varying float vA, vK, vFog, vS;
      void main(){
        vec2 q = vUv-.5; float K = ${kind}.;
        if (K == 3.) { float r = length(q)*2.; gl_FragColor = vec4(vec3(2.4,.9,.25), smoothstep(1.,0.,r)*vA); return; }
        float n = fbm(q*3. + vec2(vS*17., vS*5. - uT*(K == 0. ? 1.6 : .15)));
        float r = length(q*vec2(1., K == 0. ? .85 : 1.))*2.;
        float a = smoothstep(1., .15, r + (n-.5)*1.1)*vA;
        vec3 c;
        if (K == 1.) {
          float lit = smoothstep(.3, 0., vK);
          c = mix(vec3(.045,.042,.04), vec3(.2,.19,.18), n*.6) + uSunCol*.05 + vec3(.55,.2,.05)*lit*lit;
          c = mix(c, uHorizon*.55, vFog*.3);
        } else {
          // putih-kuning di inti, oranye, merah tua di ujung
          float h = clamp(1.-vK*1.15 + (1.-r)*.35, 0., 1.);
          c = mix(vec3(.5,.06,.01), vec3(1.6,.55,.08), smoothstep(.1,.6,h));
          c = mix(c, vec3(1.9,1.1,.35), smoothstep(.7,1.,h));
          c *= K == 2. ? .5 : 1.;
          a *= K == 2. ? .6 : .2;
        }
        gl_FragColor = vec4(c, a);
      }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = kind === 1 ? 6 : 7; o.userData.u = uni; return o;
}
