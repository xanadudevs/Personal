// O que as pessoas levam: sacos de compras, mochilas, malas, guarda-chuvas quando chove e cães pela trela.
import * as T from './three.js';
import { patch, clamp, U } from './base.js';
import { piso } from './mundo.js';
const m4 = new T.Matrix4(), b4 = new T.Matrix4(), o4 = new T.Matrix4(), l4 = new T.Matrix4(), v = new T.Vector3(), w = new T.Vector3(), q4 = new T.Quaternion(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), cor = new T.Color(), RET = Math.PI / 2;
// Junta peças numa só geometria com cor por vértice; branco recebe a cor de cada exemplar.
function junta(l) { const p = [], n = [], c = []; for (const [g, k] of l) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); cor.set(k); for (let i = 0; i < q.attributes.position.count; i++) c.push(cor.r, cor.g, cor.b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
const bola = (x, y, z, a, b, c, n = 10) => new T.SphereGeometry(1, n, Math.round(n * .7)).scale(a, b, c).translate(x, y, z), tubo = (a, b, r, n = 5) => { const d = new T.Vector3(...b).sub(new T.Vector3(...a)), g = new T.CylinderGeometry(r, r, d.length(), n); return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const alca = (r, h, y, z, t = .006) => new T.TorusGeometry(r, t, 5, 12, Math.PI).scale(1, h / r, 1).translate(0, y, z);
// Saco: pendura-se pela origem, mais largo em cima, com pegas e compras a espreitar.
function saco() { const g = new T.BoxGeometry(.27, .32, .13, 2, 3, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + .16) / .32; p.setX(i, p.getX(i) * (.86 + .14 * k) + Math.sin(k * 9 + p.getZ(i) * 30) * .006); p.setZ(i, p.getZ(i) * (1.05 - .35 * k)); } g.translate(0, -.31, 0); g.computeVertexNormals(); return junta([[g, '#fff'], [alca(.055, .15, -.155, .035), '#fff'], [alca(.055, .15, -.155, -.035), '#fff'], [bola(-.06, -.15, 0, .05, .05, .035, 7), '#4f8a3c'], [bola(.05, -.15, .01, .045, .04, .035, 7), '#c8502e'], [tubo([.01, -.2, 0], [.06, -.03, .01], .02), '#c99552']]); }
// Mochila: a origem fica nas costas, à altura dos ombros.
const mochila = () => junta([[bola(0, -.16, -.085, .15, .23, .1, 12), '#fff'], [bola(0, -.23, -.165, .11, .11, .045, 10), '#d5d5d5'], [new T.BoxGeometry(.16, .008, .012).translate(0, -.155, -.2), '#2a2a2c'], [tubo([.1, .05, -.03], [.105, .1, .07], .018), '#3a3a3e'], [tubo([-.1, .05, -.03], [-.105, .1, .07], .018), '#3a3a3e'], [alca(.03, .05, .06, -.07, .008), '#3a3a3e']]);
const mala = () => junta([[bola(0, -.3, 0, .15, .11, .055, 12), '#fff'], [new T.BoxGeometry(.24, .05, .09).translate(0, -.215, 0), '#e6e6e6'], [alca(.07, .2, -.2, 0, .008), '#cfcfcf'], [bola(0, -.24, .05, .014, .014, .01, 6), '#d8b45a']]);
// Guarda-chuva: a origem é a mão; a cobertura tem oito gomos com varetas.
function chuva() { const P = [], N = 16, A = []; for (let j = 0; j <= 4; j++) { const t = j / 4, r = .56 * Math.sin(t * 1.25) / Math.sin(1.25), y = .86 - .24 * t * t; A.push(Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 6.2832, f = i % 2 ? 1 - .05 * t : 1; return [Math.cos(a) * r * f, y + (i % 2 ? .018 * t * t : 0), Math.sin(a) * r * f]; })); } for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const a = A[j][i], b = A[j][i + 1], c = A[j + 1][i + 1], d = A[j + 1][i]; P.push(...a, ...b, ...c, ...a, ...c, ...d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const l = [[g, '#fff'], [tubo([0, -.08, 0], [0, .93, 0], .008), '#77797c'], [tubo([0, -.12, 0], [0, .02, 0], .016, 7), '#3a2618']]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; l.push([tubo([0, .55, 0], [Math.cos(a) * .3, .78, Math.sin(a) * .3], .003, 3), '#9a9c9f']); } return junta(l); }
// Cão virado para +z, com as patas à parte para poderem andar.
const cao = () => junta([[bola(0, .36, -.1, .095, .105, .19, 12), '#fff'], [bola(0, .37, .1, .11, .125, .15, 12), '#fff'], [tubo([0, .42, .17], [0, .56, .28], .062, 8), '#fff'], [bola(0, .6, .3, .075, .075, .09, 12), '#fff'], [bola(0, .575, .4, .042, .038, .075, 9), '#e9e2d8'], [bola(0, .59, .47, .016, .014, .014, 6), '#111'], [bola(.035, .625, .365, .012, .012, .01, 6), '#111'], [bola(-.035, .625, .365, .012, .012, .01, 6), '#111'], [bola(.075, .6, .28, .02, .065, .04, 8), '#a89888'], [bola(-.075, .6, .28, .02, .065, .04, 8), '#a89888'], [tubo([0, .4, -.27], [0, .55, -.42], .018, 6), '#fff'], [new T.TorusGeometry(.068, .012, 5, 12).rotateX(-.75).translate(0, .485, .225), '#b3262a']]);
const pata = () => junta([[new T.CylinderGeometry(.034, .02, .32, 6).translate(0, -.15, 0), '#fff'], [bola(0, -.305, .015, .027, .018, .038, 7), '#e9e2d8']]);
const PANO = ['#f4f1ea', '#d9a441', '#2f6f4f', '#b3352b', '#2f5f8f', '#e9e4d8'], LONA = ['#23262b', '#2f4a6b', '#7a2f33', '#48604a', '#6a5138'], COURO = ['#6b3f24', '#1f1f22', '#a8703f', '#7c2733', '#c9b38f'], TELA = ['#1d2026', '#8f2430', '#274f7d', '#c99a2e', '#2f6b55', '#7d5a8c'], PELO = ['#c99a5c', '#f0e9dc', '#3a2e27', '#8a5a34', '#b9b3aa'], um = (l, e, k) => l[(e * k | 0) % l.length];
// Quem leva o quê: fica decidido pela pessoa, para não mudar a meio do passeio.
export function leva(p) { if (p.lv !== undefined) return p.lv; const e = p.est ?? Math.random(), r = e * 53.7 % 1; p.gc = e * 31.3 % 1 < .72; return p.lv = p.tu || p.novo === undefined && !p.e ? '' : r < .26 ? 'saco' : r < .46 ? 'mochila' : r < .6 ? 'mala' : r < .74 && p.e ? 'cao' : ''; }
export class Coisas {
  constructor(scene, max, nivel) {
    const mat = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: T.DoubleSide }), 'coisa'), G = (g, n) => { const m = new T.InstancedMesh(g, mat, n); m.setColorAt(0, cor.set('#fff')); m.count = 0; m.frustumCulled = false; m.castShadow = nivel > 0; m.receiveShadow = true; scene.add(m); return m; }, c = Math.ceil(max / 3);
    this.g = { saco: G(saco(), max), mochila: G(mochila(), max), mala: G(mala(), max), chuva: G(chuva(), max), cao: G(cao(), c), pata: G(pata(), c * 4), trela: G(junta([[new T.CylinderGeometry(.008, .008, 1, 5).translate(0, .5, 0), '#5a2a24']]), c) };
  }
  leva(p) { return leva(p); }
  zero(dt) { this.dt = dt; for (const k in this.g) this.g[k].count = 0; }
  mete(k, m, c) { const g = this.g[k]; if (g.count >= g.instanceMatrix.count) return; g.setMatrixAt(g.count, m); g.setColorAt(g.count++, cor.set(c)); }
  // O: ossos já calculados; J: articulações em descanso; e: altura da pessoa.
  put(p, O, J, e) {
    const k = leva(p), E = (p.est || 0) * 1000, c = Math.cos(p.a), s = Math.sin(p.a); if (!k && !p.chuva) return;
    b4.compose(v.set(p.x, p.y, p.z), q4.setFromAxisAngle(UP, p.a), s3.set(e, e, e)); const osso = i => { const o = O[i]; return o4.set(o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9], o[10], o[11], 0, 0, 0, 1); };
    const mao = i => { const a = J[i - 1], b = J[i]; return new T.Vector3(b[0] + (b[0] - a[0]) * .32, b[1] + (b[1] - a[1]) * .32, b[2] + (b[2] - a[2]) * .32).applyMatrix4(osso(i)).applyMatrix4(b4); };
    if (k === 'mochila' && !p.sent) this.mete('mochila', m4.multiplyMatrices(b4, osso(2)).multiply(l4.makeTranslation(0, J[10][1] - .06, J[10][2] - .125)), um(LONA, E, 7));
    if (k === 'saco' || k === 'mala') { const h = mao(8), b = Math.sin(p.f || 0) * Math.min(p.v || 0, 2) * .09; this.mete(k, m4.compose(h, q4.setFromEuler(new T.Euler(p.caido ? RET : b, p.a + RET, 0, 'YXZ')), s3.set(1, 1, 1)), k === 'saco' ? um(PANO, E, 7) : um(COURO, E, 7)); }
    if (p.chuva && !p.caido && (p.pz?.g || 0) > .5) { const h = mao(12), a = p.a + .3; this.mete('chuva', m4.compose(h, q4.setFromEuler(new T.Euler(-.1, a, .06, 'YXZ')), s3.set(1, clamp((p.pz.g - .5) * 2.2, .2, 1), 1)), um(TELA, E, 7)); }
    if (k === 'cao') this.cao(p, E, c, s, mao(8));
  }
  cao(p, E, c, s, h) {
    const t = .8 + (E % 1) * .45, tx = p.x + c * .36 + s * .85, tz = p.z - s * .36 + c * .85, d = p.cao ??= { x: tx, z: tz, a: p.a, f: 0 }, L = Math.hypot(tx - d.x, tz - d.z); if (L > 4) { d.x = tx; d.z = tz; } const i = 1 - Math.exp(-this.dt * 5), dx = (tx - d.x) * i, dz = (tz - d.z) * i, vel = this.dt > 1e-4 ? Math.hypot(dx, dz) / this.dt : 0; d.x += dx; d.z += dz; d.v = (d.v || 0) + (vel - (d.v || 0)) * i;
    const alvo = d.v > .25 ? Math.atan2(dx, dz) : p.a; d.a += Math.atan2(Math.sin(alvo - d.a), Math.cos(alvo - d.a)) * i; d.f = (d.f + d.v * this.dt * 7 / t) % 6.2832; d.y = piso(d.x, d.z, p.y + 1).y;
    const C = um(PELO, E, 3), an = clamp(d.v / 1.2, 0, 1), y = d.y + Math.abs(Math.sin(d.f)) * .012 * an; b4.compose(v.set(d.x, y, d.z), q4.setFromAxisAngle(UP, d.a), s3.set(t, t, t)); this.mete('cao', b4, C);
    for (let j = 0; j < 4; j++) this.mete('pata', m4.multiplyMatrices(b4, l4.makeRotationX(Math.sin(d.f + (j === 0 || j === 3 ? 0 : Math.PI)) * .55 * an).setPosition(j & 1 ? .06 : -.06, .32, j < 2 ? .14 : -.19)), C);
    w.set(0, .5, .2).applyMatrix4(b4); v.subVectors(h, w); const l = v.length(); this.mete('trela', m4.compose(w, q4.setFromUnitVectors(UP, v.divideScalar(l || 1)), s3.set(1, l, 1)), '#fff');
  }
  fim() { for (const k in this.g) { const g = this.g[k]; if (g.visible = g.count > 0) { g.instanceMatrix.needsUpdate = true; g.instanceColor.needsUpdate = true; } } }
}
