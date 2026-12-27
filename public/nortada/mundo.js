// Nortada: o terreno, os obstáculos e os caminhos. Sem nada de imagem, para se poder testar em Node.
import M from './mapa.js';
export const mapa = M;
export const sorteio = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const lim = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- Relevo: spline sobre a grelha real, avaliada de 4 em 4 metros ----------
const P = 4, NP = 2 * M.R / P + 1, HP = new Float32Array(NP * NP);
const bs = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
export function altLonge(x, z) {
  const fx = (x + M.L) / M.G, fz = (z + M.L) / M.G, i = Math.floor(fx), j = Math.floor(fz), a = bs(fx - i), b = bs(fz - j); let h = 0;
  for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) h += a[u] * b[v] * M.H[lim(j + v - 1, 0, M.N - 1) * M.N + lim(i + u - 1, 0, M.N - 1)];
  return h;
}
for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) HP[j * NP + i] = altLonge(i * P - M.R, j * P - M.R);
export const grelha = { P, NP, HP };
export function chao(x, z) {
  const fx = lim((x + M.R) / P, 0, NP - 1.001), fz = lim((z + M.R) / P, 0, NP - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NP + i;
  return (HP[k] * (1 - u) + HP[k + 1] * u) * (1 - v) + (HP[k + NP] * (1 - u) + HP[k + NP + 1] * u) * v;
}
export function dentro(p, x, z) {
  let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) d = !d; return d;
}

// ---------- Obstáculos: prismas verticais numa grelha de 4 m ----------
const C = 4, NC = 2 * M.R / C, cel = Array.from({ length: NC * NC }, () => []), celP = Array.from({ length: NC * NC }, () => []);
export const obst = []; const arestas = [];
const ci = v => lim(Math.floor((v + M.R) / C), 0, NC - 1);
export function obstaculo(p, y0, y1, tipo) {
  const o = { p, y0, y1, tipo }; obst.push(o); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    const k = (i + 2) % p.length, a = [p[i], p[i + 1], p[k], p[k + 1], o, 0], n = arestas.push(a) - 1;
    for (let j = ci(Math.min(a[1], a[3]) - .5); j <= ci(Math.max(a[1], a[3]) + .5); j++) for (let c = ci(Math.min(a[0], a[2]) - .5); c <= ci(Math.max(a[0], a[2]) + .5); c++) cel[j * NC + c].push(n);
    x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]);
  }
  if (tipo !== 'predio') for (let j = ci(z0); j <= ci(z1); j++) for (let c = ci(x0); c <= ci(x1); c++) celP[j * NC + c].push(o);
  return o;
}
export function caixa(x, z, a, cx, cz, h, tipo, y0 = 0) { // cx, cz: meios tamanhos; a: rotação em torno de y
  const s = Math.sin(a), c = Math.cos(a), b = chao(x, z), p = [];
  for (const [u, v] of [[-cx, -cz], [cx, -cz], [cx, cz], [-cx, cz]]) p.push(x + u * c + v * s, z - u * s + v * c);
  return obstaculo(p, b + y0 - (y0 ? 0 : 1), b + h, tipo);
}
export function piso(x, z, y) { // altura onde se pousa os pés
  let h = chao(x, z); for (const o of celP[ci(z) * NC + ci(x)]) if (o.y1 > h && o.y1 <= y + .45 && dentro(o.p, x, z)) h = o.y1; return h;
}
export function empurra(q, r, alt) { // afasta um círculo das paredes; q tem x, y, z
  for (let v = 0; v < 3; v++) {
    let m = 1e9, mx = 0, mz = 0;
    for (const n of cel[ci(q.z) * NC + ci(q.x)]) {
      const a = arestas[n], o = a[4]; if (q.y >= o.y1 - .4 || q.y + alt <= o.y0) continue;
      const dx = a[2] - a[0], dz = a[3] - a[1], t = lim(((q.x - a[0]) * dx + (q.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = q.x - a[0] - dx * t, ez = q.z - a[1] - dz * t, d = Math.hypot(ex, ez);
      if (d < r && d < m && d > 1e-6) { m = d; mx = ex / d * (r - d); mz = ez / d * (r - d); }
    }
    if (m > 1e8) return; q.x += mx; q.z += mz;
  }
}
let selo = 0; const RR = { t: 0, o: null, nx: 0, ny: 0, nz: 0 };
export function raio(x, y, z, dx, dy, dz, max, passo = 1.2) { // primeiro obstáculo ou chão; null se livre
  let t = max, hit = null, nx = 0, ny = 1, nz = 0; selo++;
  let i = Math.floor((x + M.R) / C), j = Math.floor((z + M.R) / C); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(C / dx), az = Math.abs(C / dz);
  let tx = dx ? ((i + (dx > 0)) * C - M.R - x) / dx : 1e9, tz = dz ? ((j + (dz > 0)) * C - M.R - z) / dz : 1e9, tc = 0;
  while (tc < t && i >= 0 && j >= 0 && i < NC && j < NC) {
    for (const n of cel[j * NC + i]) {
      const a = arestas[n]; if (a[5] === selo) continue; a[5] = selo;
      const ex = a[2] - a[0], ez = a[3] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const wx = a[0] - x, wz = a[1] - z, s = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den; if (s < 0 || s >= t || u < 0 || u > 1) continue;
      const o = a[4], h = y + dy * s;
      if (h >= o.y0 && h <= o.y1) { t = s; hit = o; const l = Math.hypot(ex, ez) || 1; nx = ez / l; nz = -ex / l; ny = 0; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } }
      else if (dy < 0 && h > o.y1 && o.tipo !== 'predio') { const w = (o.y1 - y) / dy; if (w > 0 && w < t && dentro(o.p, x + dx * w, z + dz * w)) { t = w; hit = o; nx = nz = 0; ny = 1; } }
    }
    if (tx < tz) { tc = tx; tx += ax; i += si; } else { tc = tz; tz += az; j += sj; }
  }
  for (let s = passo, a = 0; ; s += passo) { const e = Math.min(s, t), h = y + dy * e - chao(x + dx * e, z + dz * e); if (h < 0) { let lo = a, hi = e; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; y + dy * m < chao(x + dx * m, z + dz * m) ? hi = m : lo = m; } t = hi; hit = 'chao'; nx = nz = 0; ny = 1; break; } if (s >= t) break; a = e; }
  if (!hit) return null; RR.t = t; RR.o = hit; RR.nx = nx; RR.ny = ny; RR.nz = nz; return RR;
}
export function livre(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1; return !raio(a[0], a[1], a[2], dx / d, dy / d, dz / d, d - .05, 5); }

// ---------- Arena ----------
export const ARENA = [-110, -119, -28, -119, -28, -70, 14, -60, 20, -66, 42, -66, 42, -20, 50, 0, 50, 24, 46, 46, 32, 62, 30, 92, -112, 92, -121, 60, -121, -20, -108, -34, -108, -70, -112, -84];
export const POSTOS = { A: { x: 2.2, z: -14, r: 6.5, nome: 'Pátio' }, B: { x: -84, z: 33, r: 7.5, nome: 'Largo' } };
export const BASES = { nortada: { x: -41, z: -98, a: Math.PI }, mare: { x: -22, z: 86, a: 0 } };
for (const [f, , p] of M.predios) { // base a meio da encosta do prédio
  let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i += 2) { const h = chao(p[i], p[i + 1]); a = Math.min(a, h); b = Math.max(b, h); }
  const o = obstaculo(p, a - 2, a + (b - a) * .6 + f * 3 + .9, 'predio'); o.base = a + (b - a) * .6; o.pisos = f;
}
const predios = obst.slice(); const distAr = (a, x, z) => { const dx = a[2] - a[0], dz = a[3] - a[1], t = lim(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const cx = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; }, perto = (b, x, z, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;
for (const o of predios) o.cx = cx(o.p);
const emPredio = (x, z) => predios.some(o => perto(o.cx, x, z, 0) && dentro(o.p, x, z));
const juntoPredio = (x, z, r) => { if (emPredio(x, z)) return true; for (let j = ci(z - r); j <= ci(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) for (const n of cel[j * NC + i]) if (arestas[n][4].tipo === 'predio' && distAr(arestas[n], x, z) < r) return true; return false; };
const distSeg = (p, x, z) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = lim(((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return m; };
export const objetos = { carros: [], arvores: [], ecopontos: [], caixas: [], muros: [], bancos: [], candeeiros: [], tapumes: [], placas: [], floreiras: [] };
const rnd = sorteio(2780);
// Tapumes de obra a fechar as ruas nas bordas da arena
for (let i = 0; i < ARENA.length; i += 2) {
  const k = (i + 2) % ARENA.length, x0 = ARENA[i], z0 = ARENA[i + 1], dx = ARENA[k] - x0, dz = ARENA[k + 1] - z0, L = Math.hypot(dx, dz), n = Math.ceil(L / 2.4);
  for (let q = 0; q < n; q++) {
    const at = t => [x0 + dx * t, z0 + dz * t], a = at(q / n), b = at((q + 1) / n), m = at((q + .5) / n); if (emPredio(...a) && emPredio(...m) && emPredio(...b)) continue;
    const an = Math.atan2(-dz, dx); objetos.tapumes.push({ x: m[0], z: m[1], a: an, l: L / n }); const o = caixa(m[0], m[1], an, L / n / 2 + .02, .06, 2.5, 'tapume'); o.y1 += 30; o.real = o.y1 - 30;
  }
}
const ocupado = []; const cabe = (x, z, r) => !ocupado.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r) && dentro(ARENA, x, z) && !juntoPredio(x, z, r);
for (const b of Object.values(BASES)) ocupado.push([b.x, b.z, 7]); for (const p of Object.values(POSTOS)) ocupado.push([p.x, p.z, 4]);
const poeCarro = (x, z, a) => { const t = rnd() < .18 ? 1 : 0; objetos.carros.push({ x, z, a, t, cor: rnd() }); const h = t ? 1.95 : 1.42; caixa(x, z, a, .9, 2.12, t ? 1.95 : .92, 'carro'); if (!t) { const o = caixa(x + Math.sin(a) * -.15, z + Math.cos(a) * -.15, a, .74, 1.05, h, 'carro', .5); } ocupado.push([x, z, 2.6]); };
const poeCaixa = (x, z, a, s = .6, y = 0) => { objetos.caixas.push({ x, z, a, s, y }); caixa(x, z, a, s, s, y + s * 2, 'madeira', y); ocupado.push([x, z, s + .5]); };
const poeMuro = (x, z, a) => { objetos.muros.push({ x, z, a }); caixa(x, z, a, 1.5, .28, 1.0, 'betao'); ocupado.push([x, z, 1.6]); };
const poeEco = (x, z, a) => { objetos.ecopontos.push({ x, z, a }); caixa(x, z, a, 2.1, .62, 1.75, 'metal'); ocupado.push([x, z, 2.3]); };
const poeFlor = (x, z, a) => { objetos.floreiras.push({ x, z, a }); caixa(x, z, a, 1.1, .5, .8, 'betao'); ocupado.push([x, z, 1.4]); };
// Abrigos colocados à mão nos dois postos, na avenida e nas ruas laterais
[[-2, -20, .1], [5.4, -9.5, .1], [-4.4, -6.5, .3], [6.5, -26.5, .5], [-1.2, 15, .1], [-94, 27.2, .1], [-92.7, 27.4, .2], [-74, 41.5, .15], [-104, 40, .5], [-55, 21, .2], [-53.6, 21.3, .3], [-12, 27.2, .1], [-98, -22, .2], [26.2, 8, .3], [-88, -106, .4], [-90, -64, .2]].forEach(c => poeCaixa(...c));
poeCaixa(-2, -20, .4, .45, 1.2); poeCaixa(-94, 27.2, .5, .45, 1.2); poeCaixa(-55, 21, .5, .4, 1.2);
[[-38, -72, .1], [-34, -28, .05], [-45.5, -10, 1.6], [-36.5, 6, .1], [-43, 24, 1.5], [-29.5, 40, 1.6], [-37, 50, .1], [-68, 27, 1.5], [-111, 8, .2], [-89, -40, .1], [6, -55, 1.55], [31, -56, 1.5], [30, 28, .5], [-6, 72, .4], [-60, 80, .1], [-102, 66, .8], [-47, -90, .1], [-78, -110, 1.5]].forEach(m => poeMuro(...m));
[[-50.6, -52, 1.57], [-2, 27.4, .03], [-66, 45.0 - 20.6, .03], [35, -8, 1.4], [-103, 27, 1.57], [-28.6, -12, 1.57], [-76, -60, 1.57]].forEach(e => poeEco(...e));
[[-5, -30, 0], [.5, -30, 0], [9.5, -16, 1.57], [-29.2, 10, 1.57], [-29.2, 16, 1.57], [-52, 0, 1.57], [-20, 71.5, .3]].forEach(f => poeFlor(...f));
[[-80, 24.2, 1.6], [-73, 32.6, 0], [-88, 42.6, 1.55], [-99, 34, .1], [-3.2, 6.5, .1], [6.2, 8, 0]].forEach(c => cabe(c[0], c[1], 1) && poeCarro(...c));
// Carros estacionados ao longo das ruas
export const ruas = M.ruas.map(([l, nome, p]) => ({ l, nome, p, cx: cx(p) }));
for (const r of ruas) for (let i = 0; i + 3 < r.p.length; i += 2) {
  const dx = r.p[i + 2] - r.p[i], dz = r.p[i + 3] - r.p[i + 1], L = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (L < 9 || r.nome.startsWith('Rotunda')) continue;
  for (let s = 5; s < L - 5; s += 6.2) for (const la of [1, -1]) {
    if (rnd() > .42) continue; const o = r.l / 2 + .55, x = r.p[i] + dx / L * s - dz / L * o * la, z = r.p[i + 1] + dz / L * s + dx / L * o * la;
    if (cabe(x, z, 1.7) && !ruas.some(q => distSeg(q.p, x, z) < q.l / 2 - (q === r ? 0 : .2) && q !== r)) poeCarro(x, z, a + (la > 0 ? 0 : Math.PI));
  }
}
const poeArv = (x, z, t, e) => { objetos.arvores.push({ x, z, t, e, a: rnd() * 6.28 }); if (dentro(ARENA, x, z)) { const r = .2; obstaculo([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], chao(x, z) - 1, chao(x, z) + 4, 'arvore'); ocupado.push([x, z, 1.2]); } };
const naRua = (x, z, f = .8) => ruas.some(q => perto(q.cx, x, z, 6) && distSeg(q.p, x, z) < q.l / 2 + f);
for (let z = -56; z < 58; z += 11) { const x = -37.8 + (z + 56) * .0405; if (cabe(x, z, .8) && !naRua(x, z, -.3)) poeArv(x, z, 0, .95 + rnd() * .25); }
for (let k = 0, n = 0; k < 6000 && n < 230; k++) { // árvores nos jardins e passeios, mais densas dentro da arena
  const d = n < 62, x = d ? -120 + rnd() * 168 : (rnd() - .5) * 500, z = d ? -118 + rnd() * 210 : (rnd() - .5) * 500; if (naRua(x, z, 1.4) || juntoPredio(x, z, 2.6)) { continue; }
  if (d ? !cabe(x, z, 2.2) || M.passeios.some(p => distSeg(p[1], x, z) < 1.5) : dentro(ARENA, x, z)) continue; poeArv(x, z, rnd() < .3 ? 1 : rnd() < .5 ? 2 : 0, .8 + rnd() * .5); n++;
}
for (const r of ruas) { let s0 = 8, lado = 1; for (let i = 0; i + 3 < r.p.length; i += 2) { const dx = r.p[i + 2] - r.p[i], dz = r.p[i + 3] - r.p[i + 1], L = Math.hypot(dx, dz); for (; s0 < L; s0 += 26) { lado = -lado; const o = r.l / 2 + 1.7, x = r.p[i] + dx / L * s0 - dz / L * o * lado, z = r.p[i + 1] + dz / L * s0 + dx / L * o * lado; if (!emPredio(x, z) && !naRua(x, z, .3) && (!dentro(ARENA, x, z) || cabe(x, z, .4))) { objetos.candeeiros.push({ x, z, a: Math.atan2(dz * lado, -dx * lado) }); if (dentro(ARENA, x, z)) caixa(x, z, 0, .09, .09, 6, 'metal'); } } s0 -= L; } }
for (const [x, z, a, n] of [[-29.6, -56.8, .1, 'Rua Doutor António Patrício Gouveia'], [-47.6, -66, 1.57, 'Avenida Doutor Francisco de Sá Carneiro'], [-26.8, 62.6, 1.57, 'Avenida Doutor Francisco de Sá Carneiro'], [-52, 71, .1, 'Rua Mateus Fernandes'], [37.5, 42, .6, 'Rua Alfredo de Sousa'], [-119, -16, 1, 'Rua Mateus Fernandes']]) { objetos.placas.push({ x, z, a, n }); caixa(x, z, a, .7, .05, 2.5, 'metal', 1.7); }

// ---------- Caminhos dos bots: grelha de 1 m e A* ----------
const X0 = -124, Z0 = -122, NX = 178, NZ = 217, solo = new Uint8Array(NX * NZ), custo = new Float32Array(NX * NZ);
export const nav = { X0, Z0, NX, NZ, solo };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i, z = Z0 + j, y = chao(x, z); if (!dentro(ARENA, x, z) || emPredio(x, z)) continue; let d = 9;
  for (const n of cel[ci(z) * NC + ci(x)]) { const a = arestas[n]; if (a[4].y1 < y + .4 || a[4].y0 > y + 1.7) continue; d = Math.min(d, distAr(a, x, z)); }
  if (d < .58 || celP[ci(z) * NC + ci(x)].some(o => o.y0 < y + 1.7 && o.y1 > y + .4 && dentro(o.p, x, z))) continue; solo[j * NX + i] = 1; custo[j * NX + i] = d < 1.1 ? .7 : 0;
}
{ // só fica o que se alcança a partir da base
  const f = [cela(BASES.nortada.x, BASES.nortada.z)]; solo[f[0]] = 2; while (f.length) { const c = f.pop(); for (const d of [1, -1, NX, -NX]) if (solo[c + d] === 1) { solo[c + d] = 2; f.push(c + d); } } for (let i = 0; i < solo.length; i++) solo[i] = solo[i] === 2 ? 1 : 0;
}
export function cela(x, z) { const i = lim(Math.round(x - X0), 1, NX - 2), j = lim(Math.round(z - Z0), 1, NZ - 2), k = j * NX + i; if (solo[k]) return k; for (let r = 1; r < 12; r++) { let m = -1, md = 1e9; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const a = i + u, b = j + v; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1 || !solo[b * NX + a]) continue; const d = u * u + v * v; if (d < md) { md = d; m = b * NX + a; } } if (m >= 0) return m; } return k; }
export const centro = k => [X0 + k % NX, Z0 + (k / NX | 0)];
export function linhaNav(a, b) { const [x0, z0] = centro(a), [x1, z1] = centro(b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2.5); for (let i = 1; i < n; i++) if (!solo[Math.round(z0 + (z1 - z0) * i / n - Z0) * NX + Math.round(x0 + (x1 - x0) * i / n - X0)]) return false; return true; }
const gs = new Float32Array(NX * NZ), de = new Int32Array(NX * NZ), sel = new Int32Array(NX * NZ), fec = new Int32Array(NX * NZ); let vez = 0;
const VIZ = [[1, 1], [-1, 1], [NX, 1], [-NX, 1], [NX + 1, 1.41], [NX - 1, 1.41], [-NX + 1, 1.41], [-NX - 1, 1.41]];
export function caminho(x0, z0, x1, z1, medo) { // medo(k): custo extra, para os bots não irem todos pelo mesmo lado
  const a = cela(x0, z0), b = cela(x1, z1), [bx, bz] = centro(b), hk = [], hv = []; vez++;
  const poe = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = i - 1 >> 1; if (hv[p] <= v) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const tira = () => { const r = hk[0], k = hk.pop(), v = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; } return r; };
  gs[a] = 0; de[a] = -1; sel[a] = vez; poe(a, 0); let ok = a === b;
  while (hk.length) { const k = tira(); if (k === b) { ok = true; break; } if (fec[k] === vez) continue; fec[k] = vez; for (const [d, w] of VIZ) { const n = k + d; if (!solo[n]) continue; if (w > 1) { const u = d > 0 ? NX : -NX; if (!solo[k + u] || !solo[k + d - u]) continue; } const g = Math.fround(gs[k] + w + custo[n] + (medo ? medo(n) : 0)); if (sel[n] === vez && gs[n] <= g) continue; sel[n] = vez; gs[n] = g; de[n] = k; const [x, z] = centro(n); poe(n, g + Math.hypot(x - bx, z - bz)); } }
  if (!ok) return null; const l = []; for (let k = b; k >= 0; k = de[k]) l.push(k); l.reverse();
  const r = []; let i = 0; while (i < l.length - 1) { let j = Math.min(l.length - 1, i + 22); while (j > i + 1 && !linhaNav(l[i], l[j])) j--; r.push(centro(l[j])); i = j; } return r.length ? r : [centro(b)];
}
// Sítios para guardar um posto: a 5-17 m, com vista para o centro
export const guardas = {};
for (const k in POSTOS) { const p = POSTOS[k], y = chao(p.x, p.z) + 1, l = []; for (let c = 0; c < solo.length; c++) if (solo[c]) { const [x, z] = centro(c), d = Math.hypot(x - p.x, z - p.z); if (d > 5 && d < 24 && custo[c] && livre([x, chao(x, z) + 1.5, z], [p.x, y, p.z])) l.push([x, z]); } guardas[k] = l; }
export function ruaPerto(x, z) { let m = 14, n = ''; for (const r of ruas) if (r.nome && perto(r.cx, x, z, 20)) { const d = distSeg(r.p, x, z) - r.l / 2; if (d < m) { m = d; n = r.nome; } } return n; }
