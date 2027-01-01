// Peças partilhadas: uniformes globais, remendo dos materiais, aleatório e texturas.
import * as T from './three.js';
export { T };
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 },
  uLuz: { value: null }, uPo: { value: new T.Vector4() }, uPh: { value: new T.Vector4() }, uSa: { value: new T.Vector4(0, 1, 0, 0) }, uSb: { value: new T.Vector4() }, uSc: { value: new T.Vector4(0, 0, 1, 0) }, uSd: { value: new T.Vector2() }, uDen: { value: 0 }, uWorld: { value: new T.Vector2(1760, 1310) },
  uSun: { value: new T.Vector3(0, 1, 0) }, uGlow: { value: new T.Color(1, .8, .6) },
  uCube: { value: null }, uCubeOn: { value: 0 }, uLamp: { value: new T.Color(1, .72, .42) },
};
export const Q = { csm: null, level: 1 };
// Sombras com penumbra: nítidas junto ao objeto, suaves ao longe, como as do sol.
// O raio da luz traz a conversão de profundidade para largura no mapa de sombra.
export const PENUMBRA = .035;
export function sombrasSuaves(nivel) {
  const [nb, ns, mx] = [[5, 8, '5.'], [10, 18, '14.'], [12, 22, '14.']][nivel], ch = T.ShaderChunk, k = 'shadowmap_pars_fragment', ini = ch[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), fim = ch[k].indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', ini); if (ini < 0 || fim < 0) return false;
  ch[k] = ch[k].slice(0, ini) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 tx=1./shadowMapSize;float an=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),zb=0.,nz=0.;float rb=clamp(shadowRadius*.03,2.*tx.x,14.*tx.x);
  for(int i=0;i<${nb};i++){float q=(float(i)+.5)/${nb}.,t=an+float(i)*2.39996;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*sqrt(q)*rb));if(d<shadowCoord.z-.00006){zb+=d;nz++;}}
  if(nz>${nb}.-.5)shadow=0.;else if(nz>0.){float rp=clamp((shadowCoord.z-zb/nz)*shadowRadius,1.1*tx.x,${mx}*tx.x);shadow=0.;
  for(int i=0;i<${ns};i++){float q=(float(i)+.5)/${ns}.,t=an+float(i)*2.39996;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*sqrt(q)*rp,shadowCoord.z-rp*.0006/tx.x*.12);}
  shadow/=${ns}.;}
` + ch[k].slice(fim); return true;
}
// Revelação da fotografia, igual em todos os níveis: curva de filme, sombras frias, luzes quentes e pretos firmes.
export const REVELA = `vec3 revela(vec3 c){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=clamp(b*c,0.,1.);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c*=mix(vec3(.965,.995,1.05),vec3(1.045,1.,.93),smoothstep(.03,.6,l));return clamp(mix(c,c*c*(3.-2.*c),.16),0.,1.);}
`;
export function revelaLeve() { const k = 'tonemapping_pars_fragment', c = T.ShaderChunk, a = 'vec3 CustomToneMapping( vec3 color ) { return color; }'; if (!c[k].includes(a)) return false; c[k] = c[k].replace(a, `${REVELA}vec3 CustomToneMapping( vec3 color ) { return revela( color * toneMappingExposure ); }`); return true; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
export function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const GL = `
uniform float uDen,uTime,uNight,uWet,uRain,uCubeOn; uniform sampler2D uLuz; uniform vec2 uWorld; uniform vec3 uSun,uGlow,uLamp;
varying vec3 vW;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
vec3 luz(){return texture2D(uLuz,vec2((vW.x+uWorld.x)/(2.*uWorld.x),1.-(vW.z+uWorld.y)/(2.*uWorld.y))).rgb;}
`;
const FOG = `
#ifdef USE_FOG
 vec3 fd=normalize(vW-cameraPosition);
 float fdist=length(vW-cameraPosition);
 float fogF=1.-exp(-pow(fdist*fogDensity,1.5));
 float sg=pow(max(dot(fd,uSun),0.),7.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uGlow*sg,clamp(fogF,0.,1.));
#endif`;
// Todos os materiais passam por aqui: sombras em cascata, nevoeiro com luz do sol e candeeiros.
export function patch(m, key, o = {}) {
  if (Q.csm) Q.csm.setupMaterial(m);
  const prev = Q.csm ? m.onBeforeCompile : null;
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime;${o.vp || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vb || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
 {vec4 w4=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w4=instanceMatrix*w4;
 #endif
 vW=(modelMatrix*w4).xyz;}
 ${o.ve || ''}`);
    if (o.vn) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vn}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL}${o.fp || ''}`).replace('#include <fog_fragment>', FOG);
    const put = (a, b) => { if (b) f = f.replace(a, `${a}\n${b}`); };
    put('#include <map_fragment>', o.fc); put('#include <roughnessmap_fragment>', o.fr); put('#include <metalnessmap_fragment>', o.fm);
    put('#include <normal_fragment_maps>', o.fn);
    put('#include <emissivemap_fragment>', o.fe !== undefined ? o.fe : 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*4.2;');
    put('#include <opaque_fragment>', o.fo);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key + (Q.csm ? 'c' : '');
  return m;
}
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); f && f(g, w, h); return c; };
// Depois de enviados para a placa gráfica, os dados do que não mexe saem da memória.
export const solta = g => { const n = g.attributes.normal; if (n?.array instanceof Float32Array) g.setAttribute('normal', new T.BufferAttribute(Int8Array.from(n.array, v => Math.round(clamp(v, -1, 1) * 127)), 3, true)); const f = function () { this.array = null; }; for (const k in g.attributes) g.attributes[k].onUpload(f); g.index?.onUpload(f); return g; };
export const soltaTela = t => { t.onUpdate = () => { t.image.width = t.image.height = 1; t.onUpdate = null; }; return t; };
export function tex(c, o = {}) { const t = new T.CanvasTexture(c); t.colorSpace = o.lin ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
// Várias telas numa só textura em camadas. O canal alfa vem de uma segunda tela.
export function arrayTex(list, size, lin) { return camadas(juntaCamadas(list, size), size, list.length, lin); }
export function juntaCamadas(list, size) {
  const n = size * size * 4, d = new Uint8Array(n * list.length);
  list.forEach((p, i) => {
    const [a, b] = p, x = a.getContext('2d').getImageData(0, 0, size, size).data;
    if (b) { const y = b.getContext('2d').getImageData(0, 0, size, size).data; for (let k = 3; k < n; k += 4) x[k] = y[k - 3]; }
    const w = size * 4; for (let j = 0; j < size; j++) d.set(x.subarray(j * w, j * w + w), i * n + (size - 1 - j) * w); // a primeira linha da textura é a de baixo
  });
  return d;
}
export function camadas(d, size, n, lin) {
  const t = new T.DataArrayTexture(d, size, size, n);
  t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = lin ? T.NoColorSpace : T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
// Junta triângulos soltos numa geometria.
export class Geo {
  constructor(extra = {}) { this.p = []; this.n = []; this.u = []; this.i = []; this.x = {}; for (const k in extra) this.x[k] = { s: extra[k], a: [] }; this.c = 0; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, e) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); if (e) for (const k in e) for (const q of e[k]) this.x[k].a.push(q); return this.c++; }
  quad(a, b, c, d, n, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], e) {
    const k = this.c; [a, b, c, d].forEach((p, i) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[i][0], uv[i][1], e));
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (nx * n[0] + ny * n[1] + nz * n[2] >= 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  // Caixa orientada: centro da base, meia-largura (ao longo de t), altura, meia-profundidade.
  box(x, y, z, a, hw, h, hd, e, bottom) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c], F = [[c, 0, -s], [-c, 0, s], [s, 0, c], [-s, 0, -c]];
    this.quad(P(hw, 0, -hd), P(hw, h, -hd), P(hw, h, hd), P(hw, 0, hd), F[0], undefined, e); this.quad(P(-hw, 0, -hd), P(-hw, h, -hd), P(-hw, h, hd), P(-hw, 0, hd), F[1], undefined, e);
    this.quad(P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd), F[2], undefined, e); this.quad(P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, h, -hd), P(-hw, h, -hd), F[3], undefined, e);
    this.quad(P(-hw, h, -hd), P(hw, h, -hd), P(hw, h, hd), P(-hw, h, hd), [0, 1, 0], undefined, e); if (bottom) this.quad(P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd), [0, -1, 0], undefined, e);
  }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    for (const k in this.x) g.setAttribute(k, new T.Float32BufferAttribute(this.x[k].a, this.x[k].s));
    g.setIndex(this.c > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
}
