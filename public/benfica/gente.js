// Pessoas: corpo, roupa e cara do MakeHuman (CC0), esqueleto de 21 ossos e movimento calculado a partir da marcha humana.
import * as T from './three.js';
import { patch, clamp, lerp, Q, U } from './base.js';
import { Coisas } from './coisas.js';
const B = 21, PAI = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19], G_ = Math.PI / 180, TAU = Math.PI * 2;
let MOD = null; export const uRel = { value: 0 };
export async function carregaGente(leve, url = n => new URL(n, import.meta.url).href) {
  const d = await (await fetch(url('./pessoas.bin'))).arrayBuffer(), n = new DataView(d).getUint32(0, true), L = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))), tl = new T.TextureLoader();
  MOD = await Promise.all(L.map(async m => {
    const o = 4 + n + m.off, V = new DataView(d, o), N = m.nv, p = new Float32Array(N * 3), nn = new Int8Array(N * 3), uv = new Float32Array(N * 2), os = new Uint8Array(N * 3), w = new Uint8Array(N * 3), mt = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const k = i * 24; for (let q = 0; q < 3; q++) { p[3 * i + q] = m.mn[q] + V.getUint16(k + 2 * q, true) / 65535 * (m.mx[q] - m.mn[q]); nn[3 * i + q] = V.getInt8(k + 8 + q); os[3 * i + q] = V.getUint8(k + 16 + q); w[3 * i + q] = V.getUint8(k + 20 + q); } mt[i] = V.getUint16(k + 6, true); uv[2 * i] = V.getUint16(k + 12, true) / 65535; uv[2 * i + 1] = V.getUint16(k + 14, true) / 65535; }
    const geo = (a, c) => { const g = new T.BufferGeometry(), A = (n, v, s, z) => g.setAttribute(n, new T.BufferAttribute(v, s, z)); A('position', p, 3); A('normal', nn, 3, true); A('uv', uv, 2); A('aB', os, 3); A('aG', w, 3, true); A('aM', mt, 1); g.setIndex(new T.BufferAttribute(new Uint16Array(d.slice(o + N * 24 + a * 2, o + N * 24 + (a + c) * 2)), 1)); return g; };
    const carga = async (f, cor) => { const t = leve ? new T.Texture(await createImageBitmap(await (await fetch(url(f))).blob(), { resizeWidth: cor ? 512 : 256, resizeHeight: cor ? 512 : 256, resizeQuality: 'high', colorSpaceConversion: 'none' })) : await tl.loadAsync(url(f)); t.needsUpdate = true; t.flipY = false; t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; return t; }; const [map, nor] = await Promise.all([carga(`./p_${m.nome}.webp`, 1), carga(`./p_${m.nome}n.webp`, 0)]);
    const J = m.juntas; // da posição de descanso, com os braços abertos, para os braços ao longo do corpo
    m.A = [6, 10].map(k => { const v = new T.Vector3(...J[k + 1]).sub(new T.Vector3(...J[k])).normalize(), e = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(v, new T.Vector3(0, -1, 0))).elements; return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]; });
    // o cotovelo e o pulso do descanso vêm meio dobrados: S endireita-os
    const vira = (a, b) => { const e = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(a, b)).elements; return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]; }, dir = (A, a, b) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return new T.Vector3(A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]).normalize(); };
    m.S = [6, 10].map((k, l) => m3(vira(dir(m.A[l], J[k + 1], J[k + 2]), new T.Vector3(0, -1, 0)), m.A[l]));
    m.anca = Math.atan2(J[15][0] - .085, J[13][1] - J[15][1]); return { ...m, g: [geo(0, m.n0), geo(m.n0, m.n1)], map, nor };
  }));
}
// ângulos em graus ao longo da passada, a começar no apoio do calcanhar
const curva = l => t => { const x = (t - Math.floor(t)) * 10, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return l[i] + (l[i + 1] - l[i]) * (f * .5 + s * .5); };
const AN = { h: curva([29, 25, 16, 6, -4, -11, -5, 13, 27, 32, 29]), k: curva([5, 16, 17, 9, 5, 11, 37, 62, 50, 18, 5]), t: curva([1, -6, 3, 7, 10, 7, -16, -9, 0, 3, 1]) }, CO = { h: curva([36, 31, 15, -2, -14, -6, 17, 40, 52, 47, 36]), k: curva([18, 38, 40, 25, 19, 54, 92, 106, 82, 38, 18]), t: curva([6, 18, 22, 2, -22, -14, -4, 2, 5, 6, 6]) };
export const passada = v => v < .05 ? 1 : lerp(.72 + .5 * v, .95 + .46 * v, corre(v)); const corre = v => clamp((v - 2.7) / 1.3, 0, 1);
export const avanca = (p, v, dt) => { p.f = (p.f + v * dt * TAU / passada(v)) % TAU; };
// matrizes 3×4 por linhas
const mul = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o; };
const m3 = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; }, tr = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const X = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Z = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }, I3 = X(0), I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const emT = (R, j) => [R[0], R[1], R[2], j[0] - R[0] * j[0] - R[1] * j[1] - R[2] * j[2], R[3], R[4], R[5], j[1] - R[3] * j[0] - R[4] * j[1] - R[5] * j[2], R[6], R[7], R[8], j[2] - R[6] * j[0] - R[7] * j[1] - R[8] * j[2]];
const pt = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
// Gestos: por braço [à frente, para o lado, torção, cotovelo, torção do antebraço, pulso], e a inclinação do tronco. L é o esquerdo.
export const GES = {
  acena: t => ({ R: [35, 105, 0, 62 + Math.sin(t * 9) * 24], y: 0 }),
  fala: t => ({ L: [16 + 7 * Math.sin(t * 2.1), 9, -18, 48 + 26 * Math.sin(t * 2.7 + 1)], R: [20 + 9 * Math.sin(t * 2.4 + 2), 10, -18, 62 + 26 * Math.sin(t * 3.1)], c: Math.sin(t * 3.3) * 4 }),
  susto: t => ({ L: [58, 28, -30, 82], R: [62, 28, -30, 78], i: -9 }), telefone: () => ({ R: [90, 31, -24, 135], c: 3 }), aponta: () => ({ R: [84, 14, 0, 6] }),
  zanga: t => ({ R: [96, 32, 0, 72 + Math.sin(t * 13) * 26], L: [10, 24, -40, 78], i: 5 }), rendido: () => ({ L: [22, 118, 0, 62], R: [22, 118, 0, 62] }), arma: () => ({ L: [74, -24, 24, 23], R: [81, -14, -12, 15], i: 2 }), cruza: () => ({ L: [30, 4, -68, 96], R: [33, 4, -68, 92] }), encolhe: t => ({ L: [118, 34, -50, 128], R: [118, 34, -50, 128], i: 24, c: 26 }), mexe: t => ({ R: [48 + 6 * Math.sin(t * 5), 4, -22, 42 + 8 * Math.sin(t * 5)] }), telemovel: () => ({ R: [34, 6, -28, 84], c: 24 }), chuva: t => ({ R: [30 + Math.sin(t * 1.3) * 2, 4, -14, 92], y: 0 }),
};
const O = new Array(B), qv = [];
export function pose(p, m, t, dt) {
  const s = p.pz ??= { v: 0, g: 0, G: '', o: 0, op: 0, s: 0, d: 0, y: 0, ri: Math.random() * 9 }, k = r => 1 - Math.exp(-r * dt), J = m.juntas, v = p.sent || p.br >= 2 ? 0 : p.v || 0; s.v += (v - s.v) * k(9); const am = clamp(s.v / 1, 0, 1), r = corre(s.v), f = p.f / TAU, sent = p.sent || p.br >= 1.5 ? 1 : 0; s.s += (sent - s.s) * k(sent && s.novo === undefined ? 99 : 7); s.novo = 1; s.d += ((p.caido ? 1 : 0) - s.d) * k(p.caido ? 7 : 3);
  const ges = p.ges || (p.br > .3 && p.br < 1.5 ? 'susto' : ''); if (ges) { if (ges !== s.G && s.g < .15) s.G = ges; else if (ges !== s.G) s.g -= s.g * k(16); } s.g += ((ges && ges === s.G ? 1 : 0) - s.g) * k(9); const E = s.g > .01 && GES[s.G]?.(t + s.ri) || null, eg = (a, i, d) => E?.[a] ? lerp(d, E[a][i] ?? 0, s.g) : d;
  // para onde olha
  let oy = 0, op = 0; if (p.olha && !p.caido) { let a = Math.atan2(p.olha.x - p.x, p.olha.z - p.z) - p.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.9) oy = clamp(a, -1.15, 1.15); } s.o += (oy - s.o) * k(5); s.op += ((E?.c || 0) * s.g * G_ - s.op) * k(8);
  const ida = 1 - am, re = Math.sin(t * 1.7 + s.ri), pes = Math.sin(t * .42 + s.ri * 3) * ida, amp = lerp(clamp(passada(s.v) / 1.42, .55, 1.25), clamp(.72 + s.v * .06, .8, 1.12), r), tw = Math.sin(p.f + .5) * am, R = new Array(B).fill(I3);
  R[0] = m3(Y((-5 * tw * (1 + r)) * G_), m3(X((3 * r + (E?.i || 0) * s.g * .25) * G_), Z(Math.sin(p.f) * am * -2.5 * G_ + pes * .02))); const inc = lerp(2 * am, 9, r) + (E?.i || 0) * s.g; R[1] = m3(Y(5 * tw * (1 + r) * G_), m3(X(inc * .5 * G_), Z(Math.sin(p.f) * am * 2 * G_ - pes * .03))); R[2] = m3(Y(5 * tw * (1 + r * .8) * G_), X((inc * .5 + re * .7 * ida) * G_)); R[3] = m3(Y(s.o * .4 - 2 * tw * G_), X((-inc * .4) * G_ + s.op * .4)); R[4] = m3(Y(s.o * .6 - 2 * tw * G_), X((-inc * .5 + re * .4) * G_ + s.op * .6));
  for (let l = 0; l < 2; l++) {
    const c = f + l * .5, sg = l ? -1 : 1, q = 13 + 4 * l, a = m.anca * (1 - s.s * .3); let h = lerp(lerp(0, AN.h(c), am), CO.h(c), r) * amp, n = lerp(lerp(3, AN.k(c), am), CO.k(c), r), z = lerp(lerp(3, AN.t(c), am), CO.t(c), r); if (ida > .5) { const w = Math.max(0, pes * sg) * 9; h += w * .55; n += w; z += w * .45; }
    h = lerp(h, 84, s.s); n = lerp(n, 82, s.s); z = lerp(z, 0, s.s); if (p.vy && !p.chao) { h = lerp(h, l ? 38 : 8, .8); n = lerp(n, l ? 62 : 34, .8); z = -14; }
    R[q] = m3(Z(-sg * a), X(-h * G_)); R[q + 1] = X(n * G_); R[q + 2] = m3(X(-z * G_ + (s.s < .5 ? 0 : 0)), Z(sg * a)); const ap = c - Math.floor(c); R[q + 3] = X(-(r < .5 ? 26 * am * Math.max(0, 1 - Math.abs(ap - .56) / .13) : 30 * Math.max(0, 1 - Math.abs(ap - .36) / .12)) * G_);
    const e = l ? 'R' : 'L', bal = -AN.h(c + .02) + 10; let af = lerp(bal * .62 * am, -Math.cos((c) * TAU) * 34 - 4, r), el = lerp(lerp(12, 22 + Math.max(0, af) * .7, am), 88 + Math.max(0, af) * .5, r), ab = lerp(lerp(m.mulher ? 13 : 10, m.mulher ? 9 : 7, am), 12, r), tc = lerp(-10, -26, r); if (s.s > .01) { af = lerp(af, 24, s.s); el = lerp(el, 52, s.s); ab = lerp(ab, 8, s.s); tc = lerp(tc, -24, s.s); }
    af = eg(e, 0, af); ab = eg(e, 1, ab); tc = eg(e, 2, tc); el = eg(e, 3, el); const A = m.A[l], u = 6 + 4 * l; R[u - 1] = Z(sg * (Math.max(0, ab - 60) * .35 - 9 * clamp(1 - Math.hypot(ab, af) / 90, 0, 1)) * G_); R[u] = m3(m3(X(-af * G_), m3(Z(sg * ab * G_), Y(sg * tc * G_))), A); const F = m.S[l], tf = eg(e, 4, 0); R[u + 1] = m3(tr(A), m3(m3(X(-el * G_), Y(sg * tf * G_)), F)); R[u + 2] = m3(tr(F), m3(m3(X(-eg(e, 5, 4) * G_), Y(sg * tf * .6 * G_)), F));
  }
  for (let i = 0; i < B; i++) { const l = emT(R[i], J[i]); O[i] = PAI[i] < 0 ? l : mul(O[PAI[i]], l); }
  // o pé mais baixo assenta no chão; a correr há um instante no ar
  let lo = 9; for (let i = 0; i < 4; i++) lo = Math.min(lo, pt(O[(i < 2 ? 15 : 19) + (i & 1)], m.sola[i])[1]); let y = -lo; if (r) { const u = (f * 2) % 1; y += r * .055 * Math.sin(Math.PI * clamp((u - .68) / .4 + (u < .08 ? 2.5 : 0), 0, 1)) ** 2; } if (p.vy && !p.chao) y = 0; y = lerp(y, 0, s.s); const T4 = s.d > .01 ? mul([1, 0, 0, 0, 0, 1, 0, .14 * s.d, 0, 0, 1, 0], emT(X(-88 * s.d * G_), [0, 0, 0])) : I4; T4[7] += 0; const topo = s.d > .01 ? T4 : [1, 0, 0, 0, 0, 1, 0, y, 0, 0, 1, 0]; for (let i = 0; i < B; i++) O[i] = mul(topo, O[i]);
  return O;
}
const VP = 'attribute vec3 aB,aG;attribute float aM;attribute vec4 iT;uniform highp sampler2D tOs;varying vec3 vT;varying float vM;\nmat3x4 osso(float b){int x=int(b+.5)*3,y=int(iT.w+.5);return mat3x4(texelFetch(tOs,ivec2(x,y),0),texelFetch(tOs,ivec2(x+1,y),0),texelFetch(tOs,ivec2(x+2,y),0));}\n', SK = 'mat3x4 mO=osso(aB.x)*aG.x+osso(aB.y)*aG.y+osso(aB.z)*aG.z;';
const LONGE = [8, 16, 24], m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export class Pessoas {
  constructor(scene, max, nivel = 1) {
    this.max = max; this.longe = LONGE[nivel]; this.d = new Float32Array(B * 3 * 4 * max); this.tex = new T.DataTexture(this.d, B * 3, max, T.RGBAFormat, T.FloatType); this.tex.minFilter = this.tex.magFilter = T.NearestFilter; this.tex.needsUpdate = true; const uni = { tOs: { value: this.tex }, uRel }; this.tri = MOD.reduce((s, m) => Math.max(s, m.n1 / 3), 0);
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SK + 'transformed=vec4(transformed,1.)*mO;'); }; dm.customProgramCacheKey = () => 'genteS';
    this.coisas = new Coisas(scene, max, nivel);
    this.g = MOD.map((m, i) => { const mt = patch(new T.MeshStandardMaterial({ map: m.map, normalMap: m.nor, normalScale: new T.Vector2(.9, .9), roughness: .85, side: T.DoubleSide }), 'gente', {
      uniforms: uni, vp: VP, vn: SK + 'objectNormal=vec4(objectNormal,0.)*mO;', vb: 'transformed=vec4(transformed,1.)*mO;vT=iT.rgb;vM=aM;', fp: 'varying vec3 vT;varying float vM;uniform float uRel;',
      fc: 'if((vM>2.5&&vM<3.5||vM>.5&&vM<1.5)&&diffuseColor.a<.42)discard;if(vM>.5&&vM<1.5){float mk=clamp((1.-diffuseColor.a)*3.2,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vT*2.4,mk);}diffuseColor.a=1.;',
      fr: 'roughnessFactor=vM<.5?.56:vM<1.5?.92:vM<2.5?.5:vM<3.5?.55:.12;', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(uLamp*luz().g*uNight*4.2+uDen*vec3(1.,.88,.72)*(.45+1.3*uNight)+uRel*uNight*1.1);if(vM<.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.07,.022,.012)*(1.-uNight);' });
      return m.g.map((g, l) => { const n = l ? max : i ? 12 : 4, M = new T.InstancedMesh(g, mt, n); g.setAttribute('iT', M.iT = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); M.iT.setUsage(T.DynamicDrawUsage); M.frustumCulled = false; M.castShadow = nivel > 0 || !l; M.receiveShadow = true; M.customDepthMaterial = dm; M.count = 0; M.nx = n; scene.add(M); return M; }); });
  }
  zero(t = 0, cam) { this.dt = clamp(t - (this.t ?? t), 0, .1); this.t = t; this.n = 0; this.coisas.zero(this.dt); if (cam) this.cam = cam; for (const l of this.g) for (const m of l) m.count = 0; }
  put(p, rua) {
    if (this.n >= this.max) return; const i = veste(p), m = MOD[i], c = this.cam?.position, d = c ? Math.hypot(p.x - c.x, p.z - c.z, p.y + 1 - c.y) : 0; let l = p.tu || d < this.longe ? 0 : 1; if (!l && this.g[i][0].count >= this.g[i][0].nx) l = 1;
    const M = this.g[i][l], k = M.count++, r = this.n++, o = pose(p, m, this.t, this.dt), D = this.d, z = r * B * 12; for (let b = 0; b < B; b++) for (let q = 0; q < 12; q++) D[z + b * 12 + q] = o[b][q]; const e = p.t || 1; M.setMatrixAt(k, m4.compose(v3.set(p.x, p.y, p.z), q4.setFromAxisAngle(UP, p.a), s3.set(e, e, e))); M.iT.setXYZW(k, ...p.c1, r); if (p.tu) p.osso = o[12].slice(); else if (rua && d < 90) this.coisas.put(p, o, m.juntas, e);
  }
  fim() { this.coisas.fim(); this.tex.needsUpdate = true; for (const l of this.g) for (const m of l) if (m.visible = m.count > 0) { m.instanceMatrix.needsUpdate = true; m.iT.needsUpdate = true; } }
}
export const veste = p => { p.est ??= Math.random(); return p.mod ??= p.tu ? 0 : 1 + (p.est * 9973 | 0) % (MOD.length - 1); };
export const modelos = () => MOD;
