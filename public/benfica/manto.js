// Manto: o que cresce ou cai no chão à volta do jogador. Relva em tufos, flores do campo e arbustos, só nos jardins e matas.
// O chão divide-se em quadrados que se reaproveitam: ao andar, só se refazem os que ficaram para trás.
import { T, U, patch, rnd, Geo } from './base.js';
import { M, piso, material } from './mundo.js';
import { leafTex } from './pinturas.js';
export const uCar = { value: new T.Vector4(0, 0, 0, 0) }; // carro: x, z, rumo e se está lá
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), p3 = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), e3 = new T.Euler(), cor = new T.Color(), NADA = new T.Matrix4().makeScale(0, 0, 0);
const h1 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const ondas = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h1(i, j) * (1 - a) + h1(i + 1, j) * a) * (1 - b) + (h1(i, j + 1) * (1 - a) + h1(i + 1, j + 1) * a) * b; };
export class Manto {
  constructor(scene, cel, R, tipos, gera) {
    this.cel = cel; this.R = R; this.N = 2 * R + 1; this.gera = gera; this.c = new Array(this.N * this.N).fill(null); this.cx = this.cz = 1e9; this.fila = []; this.uF = { value: new T.Vector4(0, 0, (R - .1) * cel, 0) };
    this.t = tipos.map(({ g, mat, K }) => { const B = this.N * this.N, m = new T.InstancedMesh(g, mat(this.uF), K * (B + 1)); m.setColorAt(0, cor.set(0xffffff)); m.count = 0; for (const a of [m.instanceMatrix, m.instanceColor]) { a.cheio = true; a.onUpload(() => { a.cheio = false; }); } m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; scene.add(m); return { m, K, n: 0, B, b: new Map(), dono: [] }; });
  }
  // Só os quadrados com alguma coisa ocupam lugar: o último bloco tapa o buraco do que sai. O bloco B é o rascunho.
  arruma(t, s) {
    const { K, m, B } = t, copia = (de, para) => { for (const [at, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { at.array.copyWithin(para * K * w, de * K * w, (de + 1) * K * w); if (!at.cheio) at.addUpdateRange(para * K * w, K * w); at.needsUpdate = true; } };
    let b = t.b.get(s); if (t.n) { for (let i = t.n; i < K; i++) m.setMatrixAt(B * K + i, NADA); if (b === undefined) { b = t.dono.length; t.dono.push(s); t.b.set(s, b); } copia(B, b); }
    else if (b !== undefined) { const u = t.dono.pop(); t.b.delete(s); if (u !== s) { t.dono[b] = u; t.b.set(u, b); copia(t.dono.length, b); } } m.count = t.dono.length * K; m.visible = m.count > 0;
  }
  // Põe um elemento do tipo k no quadrado que se está a encher.
  put(k, x, y, z, a, sx, sy, c, rx = 0, rz = 0) { const t = this.t[k]; if (t.n >= t.K) return false; const i = t.B * t.K + t.n++; t.m.setMatrixAt(i, m4.compose(p3.set(x, y, z), rx || rz ? q4.setFromEuler(e3.set(rx, a, rz, 'YXZ')) : q4.setFromAxisAngle(UP, a), s3.set(sx, sy, sx))); t.m.setColorAt(i, c); return true; }
  passo(x, z, max) {
    const { N, R, cel } = this, cx = Math.floor(x / cel), cz = Math.floor(z / cel); this.uF.value.x = x; this.uF.value.y = z;
    if (cx !== this.cx || cz !== this.cz) { const salto = Math.abs(cx - this.cx) + Math.abs(cz - this.cz) > 3; this.cx = cx; this.cz = cz; this.fila = []; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = cx + i, b = cz + j, s = ((a % N) + N) % N + N * (((b % N) + N) % N), q = this.c[s]; if (!q || q[0] !== a || q[1] !== b) this.fila.push([a, b, s, i * i + j * j]); } this.fila.sort((a, b) => b[3] - a[3]); if (salto) { max = 1e9; for (const { m } of this.t) for (const a of [m.instanceMatrix, m.instanceColor]) { a.cheio = true; a.clearUpdateRanges(); } } }
    let n = 0; while (this.fila.length && n++ < max) { const [a, b, s] = this.fila.pop(); this.c[s] = [a, b]; for (const t of this.t) t.n = 0; this.gera(this, a * cel, b * cel, cel, rnd((a * 7919 + b * 104729) >>> 0)); for (const t of this.t) this.arruma(t, s); }
  }
}
// Vento, encolher ao longe e deitar-se debaixo do carro.
export const CRESCE = `vec3 io=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);transformed*=smoothstep(uF.z,uF.z*.72,length(io.xz-uF.xy));
{float ww=max(position.y,0.)*.16;transformed.x+=sin(uTime*1.9+io.x*.35+io.z*.2)*ww*.6+sin(uTime*4.7+io.x*2.)*ww*.25;transformed.z+=cos(uTime*1.5+io.z*.4)*ww*.5;
vec2 cd=io.xz-uCar.xy;float cs=sin(uCar.z),cc=cos(uCar.z);vec2 cl=vec2(cd.x*cc-cd.y*cs,cd.x*cs+cd.y*cc);float db=uCar.w*smoothstep(1.25,.8,abs(cl.x))*smoothstep(2.9,2.2,abs(cl.y));transformed.y*=1.-.88*db;transformed.xz*=1.+.5*db;}`;
const VERDE = /* igual em todos */ { roughness: 1, side: T.DoubleSide, vertexColors: true };
function tufo(n, r, leve) { // folhas de erva curvas: escuras no pé, claras na ponta
  const P = [], C = [], N = [], I = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r() * .13, h = .13 + r() * .17, w = .007 + r() * .006, b = a + (r() - .5) * 2, v = .03 + r() * .1, x = Math.cos(a) * d, z = Math.sin(a) * d, tx = -Math.sin(b), tz = Math.cos(b), t = .8 + r() * .4, k = P.length / 3, pt = (u, lar, e) => { const o = v * u * u; P.push(x + Math.cos(b) * o + tx * lar, h * u, z + Math.sin(b) * o + tz * lar); N.push(0, 1, 0); C.push(e * t, e * t, e * t * .9); }; pt(0, -w, .42); pt(0, w, .42); if (leve) { pt(1, 0, 1.2); I.push(k, k + 1, k + 2); } else { pt(.55, -w * .8, .85); pt(.55, w * .8, .85); pt(1, 0, 1.3); I.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
function flor() { // pé fino e seis pétalas; o meio é mais escuro
  const P = [], C = [], N = [], I = [], v = (x, y, z, c) => { P.push(x, y, z); N.push(0, 1, 0); C.push(...c); return P.length / 3 - 1; }, pe = [.12, .2, .04], h = .24; I.push(v(-.004, 0, 0, pe), v(.004, 0, 0, pe), v(0, h, 0, pe)); const m = v(0, h + .004, 0, [.75, .5, .08]); for (let i = 0; i < 6; i++) { const a = i * 1.0472; I.push(m, v(Math.cos(a - .42) * .034, h + .014, Math.sin(a - .42) * .034, [1, 1, 1]), v(Math.cos(a + .42) * .034, h + .014, Math.sin(a + .42) * .034, [1, 1, 1])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
function moita(leve) { // arbusto: raminhos à volta de uma bola achatada
  const r = rnd(501), G = new Geo({ color: 3 }), n = leve ? 20 : 34; for (let i = 0; i < n; i++) { const a = i * 2.4, y = .05 + .95 * r(), w = Math.sqrt(1 - y * y), m = [Math.cos(a) * w, y, Math.sin(a) * w], R = .34 + r() * .14, c = [m[0] * R, .1 + m[1] * R * .95, m[2] * R], s = .27 + r() * .12, u = new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), v = u.clone().cross(new T.Vector3(m[0] + (r() - .5) * .7, m[1] + (r() - .5) * .7, m[2] + (r() - .5) * .7)).normalize(), e = (.42 + .6 * y) * (.85 + r() * .3), P = (x, z) => [c[0] + (u.x * x + v.x * z) * s, Math.max(-.05, c[1] + (u.y * x + v.y * z) * s), c[2] + (u.z * x + v.z * z) * s]; G.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [m[0] * .7, m[1] * .6 + .5, m[2] * .7], undefined, { color: [e, e, e * .92] }); }
  return G.build();
}
const LUZES = 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*1.6;float tl=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uGlow*tl*.7;';
const VERDES = Array.from({ length: 24 }, (_, i) => new T.Color().setHSL(.215 + (i % 5) * .011, .4 + (i % 4) * .045, .135 + (i % 6) * .014)), PET = [0xf4f1e6, 0xf4f1e6, 0xf0c52c, 0xf0c52c, 0xf0c52c, 0xb48ad0, 0xc8402c].map(c => new T.Color(c));
const jardim = (x, z) => { const m = material(x, z); return m === 2 || m === 9 ? m : 0; };
// Folhas caídas à volta de cada árvore; debaixo dos jacarandás são flores. Ficam no piso que lá houver.
const SECA = [[0x6f6a2c, 0x8a7a30, 0x7c5a26, 0x586a2c], [0x5f6a34, 0x77753a, 0x6a5a30, 0x56622f], [0x6b4426, 0x7a5230, 0x5d3c22, 0x6b4426], [0x8f80bc, 0x9c8ec8, 0x8272ae, 0xa89cd0]].map(l => l.map(c => new T.Color(c)));
function folhinha() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.05, .004, 0, 0, .012, .026, .055, .02, 0, 0, .012, -.026], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('color', new T.Float32BufferAttribute([.8, .8, .8, 1, 1, 1, .9, .9, .9, 1, 1, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }
export function jardins(scene, nivel, fora, arv) {
  const leve = !nivel, r = rnd(88), pecas = (key, o = {}) => uF => patch(new T.MeshStandardMaterial({ ...VERDE, ...o }), key, { uniforms: { uF, uCar }, vp: 'uniform vec4 uF,uCar;', vb: CRESCE, fn: 'normal=normalize(vNormal);', fe: LUZES, fo: 'gl_FragColor.rgb-=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*.9;', fc: o.map ? 'if(diffuseColor.a>.02)diffuseColor.rgb/=diffuseColor.a;' : '' });
  const relva = new Manto(scene, 4, [4, 7, 10][nivel], [{ g: tufo(leve ? 9 : 11, r, leve), mat: pecas('erva'), K: [60, 84, 84][nivel] }, { g: flor(), mat: pecas('flor'), K: [8, 16, 16][nivel] }], (G, x0, z0, c, r) => {
    if (fora(x0 + c / 2, z0 + c / 2)) return; const K = G.t[0].K, n = Math.ceil(Math.sqrt(K)), l = c / n; for (let i = 0; i < K; i++) { const x = x0 + (i % n + r()) * l, z = z0 + ((i / n | 0) + r()) * l, a = r() * 6.283, q = r(), m = jardim(x, z); if (!m || !jardim(x + .25, z) || !jardim(x - .25, z) || !jardim(x, z + .25) || !jardim(x, z - .25)) continue; const p = piso(x, z, 1e9); if (p.deck || p.mat !== m) continue; const d = ondas(x * .16, z * .16); if (d < .2 && q < .5) continue; G.put(0, x, p.y - .01, z, a, .9 + q * .6, (.55 + d * .95) * (m === 9 ? 1.35 : 1), VERDES[(q * 97 | 0) % 24]); }
    for (let i = 0; i < G.t[1].K * 2; i++) { const x = x0 + r() * c, z = z0 + r() * c, k = ondas(x * .09 + 40, z * .09); if (k < .42 || r() > (k - .34) * 2.6 || !jardim(x, z)) continue; const p = piso(x, z, 1e9); if (p.deck) continue; G.put(1, x, p.y, z, r() * 6.283, .8 + r() * .5, .65 + r() * .6, PET[(ondas(x * .05 + 9, z * .05) * 5 + r() * 2.2) % 7 | 0]); }
  });
  const moitas = new Manto(scene, 12, [3, 6, 9][nivel], [{ g: moita(leve), mat: pecas('moita', { map: leafTex(1), alphaTest: .41 }), K: [7, 9, 9][nivel] }], (G, x0, z0, c, r) => {
    if (fora(x0 + c / 2, z0 + c / 2)) return; for (let i = 0; i < G.t[0].K; i++) { const x = x0 + r() * c, z = z0 + r() * c, k = ondas(x * .07 + 13, z * .07 + 5), s = .6 + r() * .85, t = r(); if (k < .56) continue; let ok = true; for (let q = 0; q < 8 && ok; q++) ok = !!jardim(x + Math.cos(q * .785) * 1.6, z + Math.sin(q * .785) * 1.6); if (!ok || !jardim(x, z)) continue; const p = piso(x, z, 1e9); if (p.deck) continue; G.put(0, x, p.y - .05, z, t * 6.283, s, s * (.8 + t * .35), cor.setRGB(.95 + t * .35, 1.05 + t * .15, .8)); }
  });
  const A = M.treeA, L = new Map(), lk = (x, z) => Math.floor(x / 4) * 4001 + Math.floor(z / 4); for (let i = 0; i < A.length; i += 4) { const k = lk(A[i], A[i + 1]); let l = L.get(k); if (!l) L.set(k, l = []); l.push(i / 4); }
  const folhas = new Manto(scene, 4, [4, 6, 9][nivel], [{ g: folhinha(), mat: pecas('folhinha'), K: [52, 96, 110][nivel] }], (G, x0, z0, c) => {
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of L.get(lk(x0 + 2 + a * 4, z0 + 2 + b * 4)) || []) { if (arv.fora.has(i)) continue; const r = rnd(i * 17 + 3), t = SECA[A[4 * i + 2]], n = [70, 130, 150][nivel]; for (let j = 0; j < (A[4 * i + 2] === 3 ? n * 1.8 : n); j++) { const w = r() * 6.283, d = .3 + Math.pow(r(), .75) * 3.3, x = A[4 * i] + Math.cos(w) * d, z = A[4 * i + 1] + Math.sin(w) * d, e = r() * 6.283, s = .9 + r() * .8, k = r(); if (x < x0 || x >= x0 + c || z < z0 || z >= z0 + c) continue; if (material(x, z) === 0 && k > .35) continue; const p = piso(x, z, 1e9); if (p.deck) continue; G.put(0, x, p.y + .006, z, e, s, s, t[k * 97 % 4 | 0], (k - .5) * .3, (s - 1.3) * .3); } }
  });
  return { relva, moitas, folhas, passo(f, carro, max) { uCar.value.set(carro.x, carro.z, carro.a, carro.ar ? 0 : 1); relva.passo(f.x, f.z, max); moitas.passo(f.x, f.z, 1); folhas.passo(f.x, f.z, max); } };
}
