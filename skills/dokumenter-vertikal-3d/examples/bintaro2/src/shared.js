import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* uniforms bersama: cahaya & waktu untuk seluruh dunia */
export const U = {
  uT: { value: 0 },          // detik video
  uSunDir: { value: V(0.85, 0.28, 0.35).normalize() },
  uSunCol: { value: new THREE.Color(1.0, 0.8, 0.55) },
  uZenith: { value: new THREE.Color(0.16, 0.34, 0.62) },
  uHorizon: { value: new THREE.Color(0.92, 0.72, 0.52) },
  uCloud: { value: 0.45 },
  uFog: { value: 0.0022 },
};

export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5;} return s; }
`;

export const SKYFN = /* glsl */`
uniform vec3 uSunDir, uSunCol, uZenith, uHorizon;
uniform float uCloud;
vec3 skyColor(vec3 d, float detail){
  float h = clamp(d.y,0.,1.);
  vec3 c = mix(uHorizon, uZenith, pow(h,.55));
  float s = max(dot(d,uSunDir),0.);
  c += uSunCol*(pow(s,900.)*14. + pow(s,40.)*.45 + pow(s,5.)*.18);
  if(detail>.5 && d.y>0.01){
    vec2 q = d.xz/(d.y+.16)*1.3 + vec2(uT*.006, 0.);
    float cl = smoothstep(1.-uCloud, 1.25-uCloud*.5, fbm(q) + fbm(q*3.1)*.35);
    vec3 cc = mix(uHorizon*1.15, vec3(.9,.9,.93)*(uHorizon*.5+.55), h) + uSunCol*pow(s,6.)*.5;
    c = mix(c, cc, cl*smoothstep(0.01,.22,d.y)*.85);
  }
  if(d.y<0.) c = mix(uHorizon, uHorizon*.35, clamp(-d.y*4.,0.,1.));
  return c;
}
`;

/* material standar + goyang angin opsional (pohon) */
export function swayMat(mat, sway = 0) {
  if (!sway) return mat;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = U.uT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 io = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        #else
          vec3 io = (modelMatrix*vec4(0.,0.,0.,1.)).xyz;
        #endif
        float sw = sin(uT*1.7+io.x*.21+io.z*.17) + .5*sin(uT*3.1+io.z*.4);
        float hh = max(position.y,0.);
        transformed.x += sw*${sway.toFixed(4)}*hh*hh; transformed.z += sw*${(sway * 0.6).toFixed(4)}*hh*hh;`);
  };
  mat.customProgramCacheKey = () => `sway-${sway}`;
  return mat;
}
