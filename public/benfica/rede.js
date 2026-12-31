// Rede viária: ruas, GPS e trânsito.
import { clamp, lerp, wrapA } from './base.js';
import { M, piso, furar, material, lomba } from './mundo.js';
export const N = { E: [], out: [], nodes: [] };
const C = 40, H = new Map(), hk = (x, z) => Math.floor(x / C) * 5000 + Math.floor(z / C);
export const VEL = [23, 17, 13.5, 11.5, 9, 8, 5, 5, 3, 5]; // m/s por classe
export function preparar(sinais) {
  N.nodes = Array.from({ length: M.nodes }, () => null); N.out = N.nodes.map(() => []);
  M.edges.forEach((q, i) => {
    const [a, b, cls, hw, ow, nm, priv, deck, link, f, pk] = q, p = [], c = [0]; for (let k = 0; k < f.length; k += 3) { p.push([f[k], f[k + 2], f[k + 1]]); const n = p.length; if (n > 1) c.push(c[n - 2] + Math.hypot(p[n - 1][0] - p[n - 2][0], p[n - 1][2] - p[n - 2][2])); }
    const e = { i, a, b, cls, hw, ow, nome: M.names[nm], priv, deck, link, p, c, L: c[c.length - 1], pk, sig: [], v: VEL[cls] * (link ? .75 : 1) }; N.E.push(e); N.nodes[a] = p[0]; N.nodes[b] = p[p.length - 1]; if (cls < 8) { if (ow >= 0) N.out[a].push([e, 1]); if (ow <= 0) N.out[b].push([e, -1]); }
    for (let k = 0; k < p.length - 1; k++) { const x0 = Math.min(p[k][0], p[k + 1][0]), x1 = Math.max(p[k][0], p[k + 1][0]), z0 = Math.min(p[k][2], p[k + 1][2]), z1 = Math.max(p[k][2], p[k + 1][2]); for (let x = Math.floor(x0 / C); x <= Math.floor(x1 / C); x++) for (let z = Math.floor(z0 / C); z <= Math.floor(z1 / C); z++) { const h = x * 5000 + z; let l = H.get(h); if (!l) H.set(h, l = []); l.push([e, k]); } }
  });
  // Rede principal: ruas de onde se chega a todo o lado e onde se consegue chegar (maior componente fortemente ligada).
  const V = N.nodes.map(() => []); for (const e of N.E) if (e.cls < 8) { if (e.ow >= 0) V[e.b].push(e.a); if (e.ow <= 0) V[e.a].push(e.b); }
  const varre = (s, viz) => { const S = new Uint8Array(M.nodes); S[s] = 1; const q = [s]; while (q.length) for (const m of viz(q.pop())) if (!S[m]) { S[m] = 1; q.push(m); } return S; }; let melhor = null, mn = 0;
  for (let t = 0, i = 0; t < 12 && i < N.E.length; i += 97) { const e = N.E[i]; if (e.cls > 5) continue; t++; const f = varre(e.a, n => N.out[n].map(([o, k]) => k > 0 ? o.b : o.a)), b = varre(e.a, n => V[n]); let n = 0; for (let j = 0; j < f.length; j++) n += f[j] &= b[j]; if (n > mn) { mn = n; melhor = f; } if (n > f.length / 2) break; }
  for (const e of N.E) e.pr = e.cls < 8 && !!(melhor[e.a] && melhor[e.b]);
  for (const s of sinais) { const r = perto(s.px, s.pz, null, 8); if (!r) continue; const t = tang(r.e, r.s), d = t[0] * Math.sin(s.a) + t[1] * Math.cos(s.a) > 0 ? 1 : -1; r.e.sig.push({ s: r.s, d, cl: s.cl, ph: s.ph, o: s }); }
}
// Lombas nas ruas de bairro compridas (não há registo de onde ficam as verdadeiras).
export function porLombas() {
  for (const e of N.E) { e.lom = []; if (e.cls !== 4 || e.deck || e.link || e.priv || !e.nome || e.L < 95 || e.hw < 2.2 || e.hw > 7) continue; const n = e.L > 240 ? 2 : 1;
    for (let k = 1; k <= n; k++) { const s = e.L * k / (n + 1), q = em(e, s), x = q[0], z = q[2]; let w = 0; while (w < e.hw + 2 && material(x - q[4] * w, z + q[3] * w) === 0 && material(x + q[4] * w, z - q[3] * w) === 0) w += .2; if (w < 1.8 || Math.abs(piso(x, z, q[1] + .5).y - q[1]) > .6) continue; lomba(x, z, q[3], q[4], w); e.lom.push(s); } }
}
export function perto(x, z, y = null, R = 60, ok) {
  let b = null, bd = R; const n = Math.ceil(R / C); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = H.get(hk(x + i * C, z + j * C)); if (l) for (const [e, k] of l) { if (ok && !ok(e)) continue; const a = e.p[k], q = e.p[k + 1], dx = q[0] - a[0], dz = q[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1); let d = Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z); if (y !== null) d += Math.max(0, Math.abs(lerp(a[1], q[1], t) - y) - 2) * 3; if (d < bd) { bd = d; b = { e, s: lerp(e.c[k], e.c[k + 1], t), d }; } } } return b;
}
export function em(e, s, o = [0, 0, 0, 0, 0]) { let i = 1; while (i < e.c.length - 1 && e.c[i] < s) i++; const a = e.p[i - 1], b = e.p[i], l = e.c[i] - e.c[i - 1] || 1, t = clamp((s - e.c[i - 1]) / l, 0, 1); o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; o[3] = (b[0] - a[0]) / l; o[4] = (b[2] - a[2]) / l; return o; }
const tang = (e, s) => { const o = em(e, s); return [o[3], o[4]]; };
// Desvio lateral (para a direita do sentido do traçado) da faixa certa.
export function faixa(e, d, r = .5) { let hw = e.hw, sh = 0; if (e.pk) { sh = -e.pk; hw -= 1; } if (e.ow) { const n = Math.max(1, Math.floor(hw * 2 / 3.2)); return sh - hw + 2 * hw * (Math.min(n - 1, r * n | 0) + .5) / n; } return sh + d * (hw < 2.6 ? Math.max(.15, hw - 1.55) : hw / 2); }
// Abre as paredes que o mapa deixou em cima das faixas (arcos, passagens sob prédios).
export function abrir() { for (const e of N.E) { if (e.cls > 7) continue; for (const d of e.ow ? [e.ow] : [1, -1]) for (let s = .5; s < e.L; s += 1.5) { const q = em(e, s), o = faixa(e, d, .5), x = q[0] - q[4] * o, z = q[2] + q[3] * o; furar(x, z, piso(x, z, q[1] + .4).y, 1.15); } } }
export function rota(x, z, tx, tz, livre) {
  const ok = e => e.cls < 8, pr = e => e.pr, a = perto(x, z, null, 160, ok), b = perto(tx, tz, null, 220, pr) || perto(tx, tz, null, 160, ok); if (!a || !b) return null;
  const r = caminho(a, b, livre); if (r) return r; const c = perto(x, z, null, 220, pr); return c && c.e !== a.e ? caminho(c, b, livre) : null;
}
function caminho(a, b, livre) {
  const dist = new Float64Array(M.nodes).fill(1e9), prev = new Array(M.nodes), h = []; const push = (d, n) => { let i = h.length; h.push([d, n]); while (i) { const p = i - 1 >> 1; if (h[p][0] <= d) break; [h[i], h[p]] = [h[p], h[i]]; i = p; } }, pop = () => { const r = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= h[i][0]) break; [h[i], h[c]] = [h[c], h[i]]; i = c; } } return r; };
  const st = (n, d) => { if (d < dist[n]) { dist[n] = d; prev[n] = null; push(d, n); } }; if (a.e.ow >= 0 || livre) st(a.e.b, a.e.L - a.s); if (a.e.ow <= 0 || livre) st(a.e.a, a.s);
  let best = 1e9, fim = -1, fd = 0; if (a.e === b.e && (livre || !a.e.ow || (b.s - a.s) * a.e.ow > 0)) { const q = [], d = b.s > a.s ? 1 : -1; for (let s = a.s; (b.s - s) * d > 0; s += 8 * d) q.push(em(a.e, s).slice(0, 3)); q.push(em(b.e, b.s).slice(0, 3)); return { p: q, L: Math.abs(b.s - a.s) }; }
  while (h.length) { const [d, n] = pop(); if (d > dist[n]) continue; if (d > best) break; if (n === b.e.a && (b.e.ow >= 0 || livre) && d + b.s < best) { best = d + b.s; fim = n; fd = 1; } if (n === b.e.b && (b.e.ow <= 0 || livre) && d + b.e.L - b.s < best) { best = d + b.e.L - b.s; fim = n; fd = -1; } for (const [e, k] of N.out[n]) { const m = k > 0 ? e.b : e.a, D = d + e.L * (1 + (10 - Math.min(10, e.v)) * .06 + (e.priv ? 3 : 0)); if (D < dist[m]) { dist[m] = D; prev[m] = [n, e, k]; push(D, m); } } }
  if (fim < 0) return null; const seg = []; let n = fim; while (prev[n]) { seg.push(prev[n]); n = prev[n][0]; } const P = []; const st0 = n === a.e.b ? 1 : -1; for (let s = a.s; st0 > 0 ? s < a.e.L : s > 0; s += 10 * st0) P.push(em(a.e, s).slice(0, 3)); for (const [, e, k] of seg.reverse()) P.push(...(k > 0 ? e.p : e.p.slice().reverse())); for (let s = fd > 0 ? 0 : b.e.L; fd > 0 ? s < b.s : s > b.s; s += 10 * fd) P.push(em(b.e, s).slice(0, 3)); P.push(em(b.e, b.s).slice(0, 3)); let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); return { p: P, L };
}
// Carros do trânsito.
const TP = ['hatch', 'hatch', 'hatch', 'sedan', 'sedan', 'suv', 'suv', 'van', 'brake'];
export const CORES_CARRO = [0xf0f0ee, 0xe4e6e8, 0x9ea3a8, 0x5d6268, 0x24272b, 0x101214, 0x26385c, 0x7c1b22, 0x3b5a78, 0xb9b1a0, 0x8a2f1f, 0x31503f];
export class Transito {
  constructor(n, sem) { this.max = n; this.a = []; this.sem = sem; this.nb = [1, 2, 3][[14, 26, 38].indexOf(n)] || 1; this.lsB = this.paragens(); this.ls = N.E.filter(e => e.cls < 6 && !e.priv && e.L > 18 && N.out[e.b].length + N.out[e.a].length > 0); }
  // Paragens verdadeiras do mapa, ligadas ao lado certo da rua.
  paragens() {
    const S = new Set(); this.par = []; for (const e of N.E) e.par = []; for (const [x, z, a, nm] of M.bus) { const r = perto(x, z, null, 13, e => e.cls > 0 && e.cls < 6 && !e.priv && !e.link && e.L > 26 && e.hw > 2.5); if (!r) continue; const q = em(r.e, r.s), d = (x - q[0]) * -q[4] + (z - q[2]) * q[3] > 0 ? 1 : -1, s = d > 0 ? r.s : r.e.L - r.s; if (r.e.ow && r.e.ow !== d || Math.abs(x) > 1700 || Math.abs(z) > 1250) continue; const p = { e: r.e, d, s: clamp(s + 1.5, 9, r.e.L - 5), x, z, a, nome: M.names[nm] || '' }; r.e.par.push(p); this.par.push(p); S.add(r.e); } return [...S];
  }
  nasceBus(x, z, fx, fz, longe) {
    for (let t = 0; t < 25; t++) { const e = this.lsB[Math.random() * this.lsB.length | 0], P = e.par[Math.random() * e.par.length | 0], d = P.d, s = Math.max(4, P.s - 45 * Math.random()), q = em(e, d > 0 ? s : e.L - s), D = Math.hypot(q[0] - x, q[2] - z); if (D > 330 || D < (longe ? 35 : 150) || !longe && D < 220 && (q[0] - x) * fx + (q[2] - z) * fz > 0 || this.a.some(o => Math.hypot(o.x - q[0], o.z - q[2]) < 18)) continue; const o = faixa(e, d, .95), X = q[0] - q[4] * o, Z = q[2] + q[3] * o, X3 = q[3] * d, Z3 = q[4] * d, c = { e, d, s, r: .95, v: 4, x: X, z: Z, y: q[1], a: Math.atan2(X3, Z3), fx: X + X3 * 2.9, fz: Z + Z3 * 2.9, rx: X - X3 * 2.9, rz: Z - Z3 * 2.9, tipo: 'autocarro', L: 11.4, larg: 2.5, cor: 0xe0a21a, w: 0, par: 0, bat: 0, brk: 0, seta: 0, vm: .85, vx: 0, vz: 0, W: 0, feita: null, para: 0 }; this.prox(c); this.a.push(c); return c; }
  }
  nasce(x, z, fx, fz, longe) {
    for (let t = 0; t < 30; t++) { const e = this.ls[Math.random() * this.ls.length | 0], s = Math.random() * e.L, q = em(e, s), D = Math.hypot(q[0] - x, q[2] - z); if (D > 330 || D < (longe ? 60 : 150) || !longe && D < 220 && (q[0] - x) * fx + (q[2] - z) * fz > 0) continue; const d = e.ow || (Math.random() < .5 ? 1 : -1); if (this.a.some(o => Math.hypot(o.x - q[0], o.z - q[2]) < 11)) continue; const r = Math.random(), o = faixa(e, d, r), X = q[0] - q[4] * o, Z = q[2] + q[3] * o, c = { e, d, s: d > 0 ? s : e.L - s, r, v: 5, x: X, z: Z, y: q[1], a: Math.atan2(q[3] * d, q[4] * d), rx: X - q[3] * d * 2.6, rz: Z - q[4] * d * 2.6, fx: X, fz: Z, tipo: TP[Math.random() * TP.length | 0], cor: CORES_CARRO[Math.random() * 12 | 0], w: 0, par: 0, bat: 0, brk: 0, seta: 0, vm: .82 + Math.random() * .3, vx: 0, vz: 0, W: 0 }; this.prox(c); this.a.push(c); return c; }
  }
  prox(c) { const n = c.d > 0 ? c.e.b : c.e.a, t = em(c.e, c.d > 0 ? c.e.L : 0), a0 = Math.atan2(t[3] * c.d, t[4] * c.d); let L = N.out[n].filter(([e, d]) => e !== c.e && !e.priv && e.cls < 7); if (!L.length) L = N.out[n].filter(([e]) => e !== c.e); if (!L.length) L = N.out[n]; if (!L.length) { c.nx = null; return; } if (c.L) { const l = L.filter(([e]) => e.hw > 2.6 && e.cls < 6 && !e.link); if (l.length) L = l; } let tot = 0; const W = L.map(([e, d]) => { const q = em(e, d > 0 ? 0 : e.L), k = Math.abs(wrapA(Math.atan2(q[3] * d, q[4] * d) - a0)), w = Math.exp(-k * 1.1) * (e.cls < 5 ? 2 : 1) * (c.L ? (e.par.some(p => p.d === d) ? 5 : 1) * (k > 1.9 ? .02 : 1) : 1); tot += w; return w; }); let r = Math.random() * tot, i = 0; while (i < W.length - 1 && (r -= W[i]) > 0) i++; c.nx = L[i]; const q = em(L[i][0], L[i][1] > 0 ? 0 : L[i][0].L); c.cv = wrapA(Math.atan2(q[3] * L[i][1], q[4] * L[i][1]) - a0); }
  // Pontos por onde o carro passa no cruzamento: fim da rua onde vem e princípio da seguinte.
  cruza(c) {
    if (c.pc && c.pc.e === c.e && c.pc.n === c.nx[0]) return c.pc.p; const p = [], f = (e, d, s) => { const q = em(e, d > 0 ? s : e.L - s), o = faixa(e, d, c.r); p.push([q[0] - q[4] * o, q[2] + q[3] * o]); }; for (let s = 6; s > 0; s -= 2) f(c.e, c.d, Math.max(0, c.e.L - s)); for (let s = 0; s < 9; s += 2) f(c.nx[0], c.nx[1], Math.min(s, c.nx[0].L)); c.pc = { e: c.e, n: c.nx[0], p }; return p;
  }
  choca(a, b) { return a.some(p => b.some(q => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 6.5)); }
  // Cada cruzamento é de quem lá chega primeiro; quem vem de rua mais pequena cede a passagem.
  passa(c, rest) {
    const n = c.d > 0 ? c.e.b : c.e.a; if (N.out[n].length < 2 || c.vez?.n === n) return true; const p = this.cruza(c); if (c.par > 14) { c.vez = { n, p, e: c.e }; return true; }
    for (const o of this.a) { if (o === c || o.bat || Math.abs(o.x - c.x) > 45 || Math.abs(o.z - c.z) > 45) continue; if (o.vez?.n === n && o.vez.e !== c.e) { if (this.choca(p, o.vez.p)) return false; continue; } if (o.vez || !o.nx || o.e === c.e || (o.d > 0 ? o.e.b : o.e.a) !== n || o.par > 1) continue; const ro = o.e.L - o.s; if (o.e.cls < c.e.cls && ro < 6 + o.v * 2.2 && this.choca(p, this.cruza(o))) return false; }
    c.vez = { n, p, e: c.e }; return true;
  }
  passo(dt, t, J, outros) {
    const A = this.a; for (let i = A.length - 1; i >= 0; i--) { const c = A[i], D = Math.hypot(c.x - J.x, c.z - J.z); if (D > 380 || !c.nx && c.s > c.e.L - 2 || c.bat > 12 && D > 90) { A.splice(i, 1); } } let nv = 0, bus = 0; for (const c of A) if (c.L) bus++; if (bus < this.nb && this.max && this.lsB.length) { if (!this.novo) this.nasceBus(J.x, J.z, Math.sin(J.a), Math.cos(J.a)); else while (bus++ < this.nb && this.nasceBus(J.x, J.z, Math.sin(J.a), Math.cos(J.a), true)); } while (A.length < this.max + bus && nv++ < 2) if (!this.nasce(J.x, J.z, Math.sin(J.a), Math.cos(J.a), this.novo)) break; this.novo = false;
    for (const c of A) {
      if (c.bat) { c.bat += dt; const k = Math.exp(-2.2 * dt); c.vx *= k; c.vz *= k; c.W *= k; c.x += c.vx * dt; c.z += c.vz * dt; c.a += c.W * dt; c.v = 0; c.brk = 1; c.seta = 1; c.y = lerp(c.y, piso(c.x, c.z, c.y + .6).y, Math.min(1, dt * 10)); if (c.bat > 5 && !c.dano) { c.bat = 0; const r = perto(c.x, c.z, c.y, 20, e => e.cls < 8); if (r) { c.e = r.e; c.d = r.e.ow || c.d; c.s = c.d > 0 ? r.s : r.e.L - r.s; const m = c.L ? 2.9 : 1.3; c.fx = c.x + Math.sin(c.a) * m; c.fz = c.z + Math.cos(c.a) * m; c.rx = c.x - Math.sin(c.a) * m; c.rz = c.z - Math.cos(c.a) * m; this.prox(c); } } continue; }
      let vt = c.e.v * c.vm; const rest = c.e.L - c.s; if (c.nx && Math.abs(c.cv) > .35) vt = Math.min(vt, Math.max(rest - 3, 0) * .55 + lerp(8, 3.6, Math.min(1, Math.abs(c.cv) / 1.5))); else if (!c.nx) vt = Math.min(vt, rest * .5); for (const l of c.e.lom) { const q = (c.d > 0 ? l : c.e.L - l) - c.s; if (q > -3 && q < 28) vt = Math.min(vt, 5.2 + Math.max(0, q - 2) * .35); }
      if (c.L) { // autocarro: encosta na paragem e espera que entrem
        if (c.para) { c.para += dt; c.porta = c.para > .8 ? c.feita : null; vt = 0; if (c.para > 5 && !(c.feita.fila > 0) || c.para > 14) { c.para = 0; c.porta = null; } }
        else for (const p of c.e.par) { if (p.d !== c.d || p === c.feita || p.fora) continue; const q = p.s - c.s; if (q < -2 || q > 45) continue; vt = Math.min(vt, Math.max(.0, q * .5)); if (q < 1.2 && c.v < .5) { c.para = .01; c.feita = p; vt = 0; } }
        vt = Math.min(vt, 11);
      }
      const sinal = (e, d, b) => { for (const g of e.sig) { if (g.d !== d || g.o.caido) continue; const q = b + (d > 0 ? g.s : e.L - g.s) - c.s - (c.L ? 5.2 : 3.4); if (q > -1.5 && q < 45 && this.sem.estado(g.cl, g.ph, t) > (q > 12 ? 0 : 1)) vt = Math.min(vt, q < .8 ? 0 : q * .55); } }; sinal(c.e, c.d, 0); if (c.nx && rest < 40) sinal(c.nx[0], c.nx[1], c.e.L);
      if (c.nx && rest < 7 + c.v * 1.3 && vt > 0 && !this.passa(c, rest)) vt = Math.min(vt, Math.max(0, rest - 4) * .6);
      const sa = Math.sin(c.a), ca = Math.cos(c.a), cl = (c.L || 4.7) / 2 - 2.35, V = 7 + cl + c.v * 1.5; for (const l of [A, outros]) for (const o of l) for (let m = o.L ? -1 : 0; m <= (o.L ? 1 : 0); m++) { if (o === c) continue; const dx = o.x + Math.sin(o.a) * m * 3.8 - c.x, dz = o.z + Math.cos(o.a) * m * 3.8 - c.z; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue; const f = dx * sa + dz * ca; if (f < .5 || f > V + 3) continue; const la = Math.abs(dx * ca - dz * sa); if (la > 1.75 + (o.pe ? .4 : 0) + (c.L ? .25 : 0) + (o.L ? .25 : 0) || Math.abs((o.y || c.y) - c.y) > 3) continue; const dir = o.pau ? 0 : Math.cos((o.a || 0) - c.a); if (c.par > 24 && !o.jog && !o.para && dir < .7 || dir < -.4 && !o.jog && l === A) continue; const g = f - cl - (o.pe ? 3 : 5.4); vt = Math.min(vt, Math.max(0, g * .75 + Math.max(0, (o.v || 0) * dir) * .6)); }
      // quem vai à frente na mesma faixa, mesmo que os dois se tenham juntado lado a lado
      for (const o of A) { if (o === c || o.bat) continue; let g; if (o.e === c.e && o.d === c.d) { if (o.s < c.s || o.s === c.s && A.indexOf(o) > A.indexOf(c)) continue; g = o.s - c.s; } else if (c.nx && o.e === c.nx[0] && o.d === c.nx[1]) g = rest + o.s; else continue; if (g < 32 && Math.abs(faixa(o.e, o.d, o.r) - faixa(o.e, o.d, c.r)) < 1.7) vt = Math.min(vt, Math.max(0, (g - 5.4 - (c.L ? 3.3 : 0) - (o.L ? 3.3 : 0)) * .75 + o.v * .6)); }
      // buzinadela de quem vem atrás: encosta à direita, abranda e deixa passar
      c.afasta = Math.max(0, (c.afasta || 0) - dt); if (c.afasta && rest > 6) vt *= .6; if (c.v > .6) c.enc = lerp(c.enc || 0, c.afasta && rest > 12 ? 1 : 0, Math.min(1, dt * 1.6));
      const ac = clamp((vt - c.v) * 2.2, -8.5, 2.3); if (c.L && ac < 0 && c.v < .05 && vt === 0) c.v = 0; c.brk = ac < -1.2 || c.v < .3 ? 1 : 0; c.v = Math.max(0, c.v + ac * dt); c.par = c.v < .4 ? c.par + dt : c.par > 24 && c.par < 26 ? c.par + dt : 0; c.seta = c.para ? 3 : c.nx && rest < 28 && Math.abs(c.cv) > .45 ? c.cv > 0 ? 2 : 3 : c.enc > .3 ? 3 : 0; c.s += c.v * dt; c.w += c.v * dt / (c.L ? .47 : .32);
      if (c.s >= c.e.L && c.nx) { c.s -= c.e.L; [c.e, c.d] = c.nx; this.prox(c); } if (c.vez && c.e !== c.vez.e && c.s > (c.L ? 11 : 7.5)) c.vez = null;
      const q = em(c.e, c.d > 0 ? Math.min(c.s, c.e.L) : Math.max(0, c.e.L - c.s)), o0 = faixa(c.e, c.d, c.r) + (c.L && !c.e.ow && !c.e.pk ? .4 * c.d : 0), lim = c.e.hw - (c.L ? 1.35 : .6) - (c.e.pk * c.d > 0 ? 2.2 : 0), o = c.enc > .02 ? o0 + c.d * c.enc * clamp(lim - o0 * c.d, 0, 1.3) : o0, tx = q[0] - q[4] * o, tz = q[2] + q[3] * o, k = Math.min(1, dt * (1.2 + c.v * .55)); c.fx += (tx - c.fx) * k; c.fz += (tz - c.fz) * k; let dx = c.fx - c.rx, dz = c.fz - c.rz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const ei = c.L ? 5.8 : 2.6; c.rx = c.fx - dx * ei; c.rz = c.fz - dz * ei; c.x = (c.fx + c.rx) / 2; c.z = (c.fz + c.rz) / 2; c.a = Math.atan2(dx, dz); c.vx = dx * c.v; c.vz = dz * c.v; const Y = piso(c.x, c.z, Math.max(q[1], c.y - 1)).y; c.y = Math.abs(Y - c.y) > 3 ? Y : lerp(c.y, Y, Math.min(1, dt * 12));
    }
  }
}
