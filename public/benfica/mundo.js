// O mundo: lê dados/mundo.bin (feito a partir do OpenStreetMap) e constrói Benfica.
import { T, U, Q, patch, Geo, rnd, clamp, tex, canvas, solta, soltaTela } from './base.js';
import * as P from './pinturas.js';
import { salasTex, SALA, SALA_P } from './salas.js';
import { REFL } from './reflexo.js';
import { preparaEstadio, estadio, est } from './estadio.js';
import { centros } from './centro.js';
export const M = {}; // dados e consultas
const CEL = 20;

export async function carregar(prog) {
  const [res, img] = await Promise.all([fetch('dados/mundo.bin'), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'dados/luz.jpg'; })]);
  if (!res.ok) throw new Error('mapa ' + res.status);
  M.lojas = await (await fetch('lojas.json')).json();
  const total = 6.3e6, rd = res.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; prog(Math.min(.98, n / total)); }
  let blob = new Blob(parts); const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] === 31 && head[1] === 139) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  const buf = await blob.arrayBuffer(), jl = new Uint32Array(buf, 0, 1)[0], D = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), o = 4 + jl;
  Object.assign(M, D); M.buf = buf; M.off = o;
  M.H = new Uint16Array(buf, o + D.alt, D.nx * D.nz); M.mt = new Uint8Array(buf, o + D.mat, 4 * D.HX * D.HZ);
  preparaEstadio(); relevo();
  const f = k => new Float32Array(buf, o + D[k][1], D[k][0] * (k === 'trees' ? 4 : k === 'lamps' ? 5 : 3));
  M.treeA = f('trees'); M.lampA = f('lamps'); M.carA = f('cars');
  const t = new T.Texture(img); t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; U.uLuz.value = t; M.luzImg = img;
}
// Ondulação dos jardins e matas: o relevo real vem de uma malha larga, que ao perto parece lisa.
// Só mexe onde há verde a mais de 14 m de ruas, prédios e tabuleiros, para nada ficar enterrado.
function relevo() {
  const w = M.HX, n = M.HZ, D = new Float32Array(w * n), verde = m => m === 2 || m === 3 || m === 9; // células de 2 m
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const a = 2 * j * 2 * M.HX + 2 * i, b = a + 2 * M.HX; D[j * w + i] = verde(M.mt[a]) && verde(M.mt[a + 1]) && verde(M.mt[b]) && verde(M.mt[b + 1]) ? 1e6 : 0; }
  const tapa = (x0, z0, x1, z1) => { for (let j = Math.max(0, (z0 + M.HZ) / 2 | 0); j <= Math.min(n - 1, (z1 + M.HZ) / 2 | 0); j++) for (let i = Math.max(0, (x0 + M.HX) / 2 | 0); i <= Math.min(w - 1, (x1 + M.HX) / 2 | 0); i++) D[j * w + i] = 0; };
  for (const b of M.bld) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const q = b[6][0]; for (let k = 0; k < q.length; k += 2) { x0 = Math.min(x0, q[k] / 16); x1 = Math.max(x1, q[k] / 16); z0 = Math.min(z0, q[k + 1] / 16); z1 = Math.max(z1, q[k + 1] / 16); } tapa(x0 - 1, z0 - 1, x1 + 1, z1 + 1); }
  for (const [, hw, , p] of M.decks) for (let k = 0; k + 4 < p.length; k += 4) { const s = Math.ceil(Math.hypot(p[k + 4] - p[k], p[k + 5] - p[k + 1]) / 4); for (let q = 0; q <= s; q++) { const x = p[k] + (p[k + 4] - p[k]) * q / s, z = p[k + 1] + (p[k + 5] - p[k + 1]) * q / s; tapa(x - hw, z - hw, x + hw, z + hw); } }
  for (const [x, z] of M.portals) tapa(x - 8, z - 8, x + 8, z + 8);
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (i) D[k] = Math.min(D[k], D[k - 1] + 2); if (j) { D[k] = Math.min(D[k], D[k - w] + 2); if (i) D[k] = Math.min(D[k], D[k - w - 1] + 2.83); if (i < w - 1) D[k] = Math.min(D[k], D[k - w + 1] + 2.83); } }
  for (let j = n - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; if (i < w - 1) D[k] = Math.min(D[k], D[k + 1] + 2); if (j < n - 1) { D[k] = Math.min(D[k], D[k + w] + 2); if (i) D[k] = Math.min(D[k], D[k + w - 1] + 2.83); if (i < w - 1) D[k] = Math.min(D[k], D[k + w + 1] + 2.83); } }
  M.ondas = 0; for (let j = 1; j < M.nz - 1; j++) for (let i = 1; i < M.nx - 1; i++) {
    const x = i * M.G - M.HX, z = j * M.G - M.HZ, d = D[Math.min(n - 1, j * M.G / 2) * w + Math.min(w - 1, i * M.G / 2)]; if (d <= 14.5) continue; const k = Math.min(1, (d - 14.5) / 22), y = (Math.sin(x * .093 + Math.sin(z * .041) * 1.7) * Math.cos(z * .107 - x * .023) + .55 * Math.sin(x * .19 + z * .153)) * 1.7 * k * (2 - k);
    M.H[j * M.nx + i] = Math.max(0, M.H[j * M.nx + i] + y * 400); if (Math.abs(y) > .4) M.ondas++;
  }
}
const h = (j, i) => M.H[j * M.nx + i] / 400 + 60;
export function terra(x, z) {
  const fx = clamp((x + M.HX) / M.G, 0, M.nx - 1.001), fz = clamp((z + M.HZ) / M.G, 0, M.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, b = h(j, i + 1), c = h(j + 1, i);
  if (u + v <= 1) { const a = h(j, i); return a + (b - a) * u + (c - a) * v; } const d = h(j + 1, i + 1); return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const material = (x, z) => { const i = x + M.HX | 0, j = z + M.HZ | 0; return i < 0 || j < 0 || i >= 2 * M.HX || j >= 2 * M.HZ ? 2 : M.mt[j * 2 * M.HX + i]; };
const ALT = [0, .12, .12, .08, 0, .12, .12, .02, -.05, .1, .12, .125];
export const planos = []; // salas e bancadas: (x, z, y, out) => true quando mandam na altura do chão
export const chaoRua = (x, z) => terra(x, z) + ALT[material(x, z)];
const key = (x, z) => (Math.floor(x / CEL) + 500) * 1000 + Math.floor(z / CEL) + 500;
const hash = (map, x0, z0, x1, z1, v) => { for (let i = Math.floor(Math.min(x0, x1) / CEL); i <= Math.floor(Math.max(x0, x1) / CEL); i++) for (let j = Math.floor(Math.min(z0, z1) / CEL); j <= Math.floor(Math.max(z0, z1) / CEL); j++) { const k = (i + 500) * 1000 + j + 500; let a = map.get(k); if (!a) map.set(k, a = []); a.push(v); } };
const deckH = new Map(), wallH = new Map();
export const S_ = { y: 0, deck: false, mat: 0 };
// Altura da superfície em (x,z), escolhendo tabuleiro ou chão conforme a altura de quem pergunta.
export function piso(x, z, y = 1e9, out = S_) {
  const m = material(x, z); out.y = terra(x, z) + ALT[m]; out.deck = false; out.mat = m;
  const a = deckH.get(key(x, z)); if (a) for (const s of a) {
    const px = x - s.x, pz = z - s.z, t = (px * s.dx + pz * s.dz) / s.l; if (t < -.03 || t > 1.03) continue; const d = Math.abs(px * s.dz - pz * s.dx); if (d > s.hw + .1) continue;
    const q = s.y0 + (s.y1 - s.y0) * clamp(t, 0, 1); if (q <= y + 1.3 && q > out.y - .3) { out.y = q; out.deck = true; out.mat = s.rail ? 7 : 0; }
  }
  for (const f of planos) if (f(x, z, y, out)) return out;
  if (!out.deck && m === 0) { const l = lombaH.get(key(x, z)); if (l) for (const s of l) { const px = x - s.x, pz = z - s.z, t = Math.abs(px * s.dx + pz * s.dz); if (t < 1.9 && Math.abs(px * s.dz - pz * s.dx) < s.hw) { const q = Math.min(1, (1.9 - t) / 1.15); out.y += .1 * q * q * (3 - 2 * q); } } }
  return out;
}
// Lombas redutoras de velocidade: altura no piso e malha pintada.
const lombaH = new Map(); export const lombas = [];
export function lomba(x, z, dx, dz, hw) { const s = { x, z, dx, dz, hw }, r = hw + 2; lombas.push(s); hash(lombaH, x - r, z - r, x + r, z + r, s); }
export function pintaLombas(scene) {
  const G = new Geo(); for (const s of lombas) { const n = Math.max(2, Math.round(s.hw)), P_ = (t, w) => { const x = s.x + s.dx * t - s.dz * w, z = s.z + s.dz * t + s.dx * w; return [x, piso(x, z).y + .014, z]; };
    for (let a = 0; a < 8; a++) for (let b = 0; b < n; b++) { const t0 = -1.88 + a * .47, t1 = t0 + .47, w0 = -s.hw + .06 + b * (2 * s.hw - .12) / n, w1 = w0 + (2 * s.hw - .12) / n, m = (t0 + t1) / 2, inc = Math.abs(m) > .75 ? -Math.sign(m) * .13 : 0, u = q => (q + s.hw) / 1, v = t => (t + 1.88) / 3.76; G.quad(P_(t0, w0), P_(t0, w1), P_(t1, w1), P_(t1, w0), [-s.dx * inc, 1, -s.dz * inc], [[u(w0), v(t0)], [u(w1), v(t0)], [u(w1), v(t1)], [u(w0), v(t1)]]); } }
  if (!lombas.length) return; const t = tex(canvas(128, 256, g => { g.fillStyle = '#55524f'; g.fillRect(0, 0, 128, 256); const r = rnd(9); for (let i = 0; i < 1800; i++) { const l = 60 + r() * 50 | 0; g.fillStyle = `rgb(${l},${l - 2},${l - 5})`; g.fillRect(r() * 128, r() * 256, 2, 2); } g.fillStyle = '#d9d6cc'; for (const [a, b] of [[4, 84], [252, 172]]) { g.beginPath(); g.moveTo(26, a); g.lineTo(102, a); g.lineTo(64, b); g.fill(); } }), { rep: 1 });
  const m = new T.Mesh(G.build(), patch(new T.MeshStandardMaterial({ map: t, roughness: .85, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), 'lomba', { fc: 'diffuseColor.rgb*=(1.-.5*luz().r)*(1.-.42*uWet);', fr: 'roughnessFactor=mix(roughnessFactor,.34,uWet);' })); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
export const paredes = (x, z) => wallH.get(key(x, z));
export function parede(x0, z0, x1, z1, y0, y1) { const w = [x0, z0, x1, z1, y0, y1]; hash(wallH, x0, z0, x1, z1, w); return w; }
export function tiraParede(w) { for (let i = Math.floor(Math.min(w[0], w[2]) / CEL); i <= Math.floor(Math.max(w[0], w[2]) / CEL); i++) for (let j = Math.floor(Math.min(w[1], w[3]) / CEL); j <= Math.floor(Math.max(w[1], w[3]) / CEL); j++) { const a = wallH.get((i + 500) * 1000 + j + 500), k = a ? a.indexOf(w) : -1; if (k >= 0) a.splice(k, 1); } }
export function poeParede(w) { hash(wallH, w[0], w[1], w[2], w[3], w); }

export function furar(x, z, y, r) {
  const l = paredes(x, z); if (!l) return; for (const w of l.slice()) {
    if (y > w[5] - .3 || y + 1.2 < w[4]) continue; const dx = w[2] - w[0], dz = w[3] - w[1], L = Math.hypot(dx, dz) || 1, u = ((x - w[0]) * dx + (z - w[1]) * dz) / L, t = clamp(u, 0, L); if (Math.hypot(x - w[0] - dx * t / L, z - w[1] - dz * t / L) >= r) continue;
    for (const [k, a] of wallH) { const i = a.indexOf(w); if (i >= 0) { a.splice(i, 1); if (!a.length) wallH.delete(k); } } const P = q => [w[0] + dx * q / L, w[1] + dz * q / L], g = r + .7; if (u - g > .3) parede(...P(0), ...P(u - g), w[4], w[5]); if (u + g < L - .3) parede(...P(u + g), ...P(L), w[4], w[5]);
  }
}

// Onde há uma porta aberta, o material com recorte abre o vão na fachada e tira o terreno de dentro da sala.
const VAO = 'if(uPh.w>.5){vec2 pq=vW.xz-uPo.xy;if(abs(dot(pq,uPo.zw))<uPh.x&&abs(dot(pq,vec2(-uPo.w,uPo.z)))<.3&&vW.y>uPh.y&&vW.y<uPh.z)discard;if(uSb.z>1.&&vW.y>uPh.y){pq=vW.xz-uSa.xy;if(vW.y<uSb.z&&abs(dot(pq,uSa.zw))<uSb.x&&abs(dot(pq,vec2(-uSa.w,uSa.z)))<uSb.y)discard;pq=vW.xz-uSc.xy;if(vW.y<uPh.z&&abs(dot(pq,uSc.zw))<uSd.x&&abs(dot(pq,vec2(-uSc.w,uSc.z)))<uSd.y-.5)discard;}}\n', FORA = 'if(uPh.w>.5){vec2 pq=vW.xz-uSa.xy;if(abs(dot(pq,uSa.zw))<uSb.x&&abs(dot(pq,vec2(-uSa.w,uSa.z)))<uSb.y)discard;pq=vW.xz-uSc.xy;if(abs(dot(pq,uSc.zw))<uSd.x&&abs(dot(pq,vec2(-uSc.w,uSc.z)))<uSd.y)discard;}\n', VU = 'uniform vec4 uPo,uPh,uSa,uSb,uSc;uniform vec2 uSd;';
const comVao = (o, c) => ({ ...o, fp: VU + o.fp, fc: c + o.fc });
export function recorta(x, z, on, r = 12) { for (const m of M.recorte) { m.userData.base ??= m.material; const s = m.geometry.boundingSphere; m.material = on && Math.hypot(s.center.x - x, s.center.z - z) < s.radius + r ? (m.material === M.cmat || m.userData.base === M.cmat ? M.cvao : M.fvao) : m.userData.base; } }
export async function construir(scene, tick) {
  const gs = groundShader(), chao = patch(new T.MeshStandardMaterial({ roughness: 1 }), 'chao', gs); M.recorte = []; M.cmat = chao; M.cvao = patch(new T.MeshStandardMaterial({ roughness: 1 }), 'chaoVao', comVao(gs, FORA));
  const marca = patch(new T.MeshStandardMaterial({ color: 0xdedbd0, roughness: .7, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, depthWrite: false }), 'marca', { fc: 'float ms=vn(vW.xz*3.)*.6+vn(vW.xz*17.)*.5;diffuseColor.a=smoothstep(.16,.46,ms)*.88;', fr: 'roughnessFactor=mix(roughnessFactor,.25,uWet);' });
  await tick('A pavimentar as ruas', .05);
  let k = 0; for (const c of M.chunks) { chunk(scene, c, chao, marca); if (++k % 24 === 0) await tick('A pavimentar as ruas', .05 + .3 * k / M.chunks.length); }
  // chão distante para o horizonte não acabar no vazio
  const far = new T.Mesh(new T.RingGeometry(1200, 9000, 48, 1).rotateX(-Math.PI / 2), patch(new T.MeshStandardMaterial({ color: 0x6d7355, roughness: 1 }), 'longe', { fe: '' })); far.position.y = 72; scene.add(far);
  await tick('A levantar os viadutos', .38); viadutos(scene);
  await tick('A construir os prédios', .45); await predios(scene, tick);
  await tick('A assentar os carris', .82); carris(scene);
}
// Cada loja verdadeira fica na montra mais perto da sua posição no mapa; as que sobram mantêm um nome genérico.
function lojasDaRua(scene, sinais) {
  const par = [], S = M.sinais, usadas = new Set(), L = M.lojas.rua; S.forEach((s, i) => L.forEach((l, j) => { const d = Math.hypot(s[0].x - l[2], s[0].z - l[3]); if (d < 32) par.push([d, i, j]); })); par.sort((a, b) => a[0] - b[0]); const reais = [];
  for (const [, i, j] of par) { const p = S[i][0]; if (p.loja || usadas.has(j)) continue; usadas.add(j); p.loja = { nome: L[j][0], g: L[j][1] }; reais.push(S[i]); } for (const s of S) if (!s[0].loja) sinais.quad(...s[1], s[2], s[3]); M.reais = reais.length;
  const N = 384; for (let k = 0; k < reais.length; k += N) { const l = reais.slice(k, k + N), G = new Geo(); l.forEach((s, i) => { const h = 42 / 2048, u = i % 8 / 8, v = 1 - (Math.floor(i / 8) + 1) * h; G.quad(...s[1], s[2], [[u, v], [u + .125, v], [u + .125, v + h], [u, v + h]]); });
    const m = new T.Mesh(G.build(), patch(new T.MeshStandardMaterial({ map: soltaTela(P.nomesTex(l.map(s => s[0].loja), M.leve ? 1024 : 2048)), roughness: .5, side: T.DoubleSide }), 'letreiro', { fe: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.95;' })); m.frustumCulled = false; scene.add(m); }
}
function chunk(scene, c, chao, marca) {
  const [i, j, nv, ov, om, ni, oi, nq, oq] = c, x0 = -M.HX + i * M.CH, z0 = -M.HZ + j * M.CH;
  const dec = (o, n, s) => { const b = new Uint8Array(M.buf, M.off + o, n * s * 2), a = new Uint16Array(n * s), N = n * s; for (let q = 0; q < s; q++) { let p = 0; for (let k = 0; k < n; k++) { const f = q * n + k; p = p + (b[f] | b[N + f] << 8) & 65535; a[k * s + q] = p; } } return a; };
  const V = dec(ov, nv, 2), I = dec(oi, ni, 1), mt = new Uint8Array(M.buf, M.off + om, nv), pos = [], mat = [], ix = [], hh = (x, z) => terra(Math.min(M.HX, x), Math.min(M.HZ, z));
  for (let v = 0; v < nv; v++) { const x = x0 + V[2 * v] / 250, z = z0 + V[2 * v + 1] / 250; pos.push(x, hh(x, z) + ALT[mt[v]], z); mat.push(mt[v]); }
  const E = new Map(), low = m => m === 0 || m === 4;
  for (let t = 0; t < ni; t += 3) {
    const a = I[t], b = I[t + 1], d = I[t + 2]; ix.push(a, b, d); if (!low(mt[a])) continue;
    for (const [p, q, r] of [[a, b, d], [b, d, a], [d, a, b]]) { const A = V[2 * p] * 65536 + V[2 * p + 1], B = V[2 * q] * 65536 + V[2 * q + 1], kk = A < B ? A + '_' + B : B + '_' + A; if (E.has(kk)) E.set(kk, null); else E.set(kk, [p, q, r]); }
  }
  const lim = M.CH * 250; let n = nv;
  for (const e of E.values()) {
    if (!e) continue; const [p, q, r] = e, ax = V[2 * p], az = V[2 * p + 1], bx = V[2 * q], bz = V[2 * q + 1];
    if (ax === bx && (ax === 0 || ax >= lim) || az === bz && (az === 0 || az >= lim)) continue;
    const X0 = pos[3 * p], Z0 = pos[3 * p + 2], X1 = pos[3 * q], Z1 = pos[3 * q + 2]; let nx = Z1 - Z0, nz = X0 - X1; const l = Math.hypot(nx, nz); if (l < .05) continue; nx /= l; nz /= l;
    if ((pos[3 * r] - X0) * nx + (pos[3 * r + 2] - Z0) * nz > 0) { nx = -nx; nz = -nz; }
    const mo = material((X0 + X1) / 2 + nx * .6, (Z0 + Z1) / 2 + nz * .6); if (mo === 3 || mo === 7 || mo === 8 || low(mo)) continue;
    const y0 = pos[3 * p + 1], y1 = pos[3 * q + 1], T_ = .14, W = .17;
    pos.push(X0, y0 - .03, Z0, X1, y1 - .03, Z1, X0 + nx * .02, y0 + T_, Z0 + nz * .02, X1 + nx * .02, y1 + T_, Z1 + nz * .02, X0 + nx * W, y0 + T_, Z0 + nz * W, X1 + nx * W, y1 + T_, Z1 + nz * W); mat.push(11, 11, 11, 11, 11, 11);
    // orientação: a face vertical olha para a estrada, a de cima para o céu
    const s = (X1 - X0) * nz - (Z1 - Z0) * nx > 0;
    const Fq = (a, b, c, d) => s ? ix.push(n + a, n + c, n + b, n + b, n + c, n + d) : ix.push(n + a, n + b, n + c, n + b, n + d, n + c);
    Fq(0, 1, 2, 3); Fq(2, 3, 4, 5); n += 6;
    // valeta do lado da estrada e, nos passeios de calçada, uma faixa de basalto por dentro do lancil
    const tira = (d0, d1, h, m) => { pos.push(X0 + nx * d0, y0 + h, Z0 + nz * d0, X1 + nx * d0, y1 + h, Z1 + nz * d0, X0 + nx * d1, y0 + h, Z0 + nz * d1, X1 + nx * d1, y1 + h, Z1 + nz * d1); mat.push(m, m, m, m); Fq(0, 1, 2, 3); n += 4; };
    tira(-.32, .02, .008, 13); if (mo === 1) tira(W, W + .34, T_ - .008, 12);
  }
  const g = new T.BufferGeometry(), nor = new Float32Array(pos.length); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(mat, 1));
  for (let v = 0; v < n; v++) { const x = pos[3 * v], z = pos[3 * v + 2], a = hh(x - 7, z) - hh(x + 7, z), b = hh(x, z - 7) - hh(x, z + 7), l = Math.hypot(a, 14, b); nor[3 * v] = a / l; nor[3 * v + 1] = 14 / l; nor[3 * v + 2] = b / l; }
  g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(new T.Uint32BufferAttribute(ix, 1)); g.computeBoundingSphere();
  const m = new T.Mesh(g, chao); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); M.recorte.push(m);
  if (nq) {
    const q = dec(oq, nq, 2), p = [], w = [], nn = []; for (let v = 0; v < nq; v++) { const x = x0 + (q[2 * v] - 500) / 250, z = z0 + (q[2 * v + 1] - 500) / 250; p.push(x, terra(x, z) + .022, z); nn.push(nor[1] * 0, 1, 0); if (v % 4 === 0) w.push(v, v + 2, v + 1, v, v + 3, v + 2); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); G.setIndex(new T.Uint32BufferAttribute(w, 1)); G.computeBoundingSphere(); const mm = new T.Mesh(G, marca); mm.receiveShadow = true; mm.renderOrder = 1; (M.marcas ??= []).push(mm); mm.matrixAutoUpdate = false; marca.side = T.DoubleSide; scene.add(mm);
  }
}
function groundShader() {
  return {
    uniforms: { uG: { value: P.groundTex() }, uN: { value: P.relevoTex() } }, vp: 'attribute float aM;varying float vM;', vb: 'vM=aM;',
    fp: `uniform mediump sampler2DArray uG,uN;varying float vM;float gH,gP,gR;vec2 gN;${REFL(M.leve ? 4 : 8)}`,
    fc: `float m=floor(vM+.5);vec2 p=vW.xz;float sc=m>12.5?.6:m>11.5?.5:m<.5?.42:m<1.5?.5:m<2.5?.45:m<3.5?.3:m<4.5?.4:m<5.5?.4:m<6.5?.3:m<7.5?.55:.35;
vec4 a=texture(uG,vec3(p*sc,m)),b=texture(uG,vec3(mat2(.8,.6,-.6,.8)*p*sc*.37+3.7,m));float mx=smoothstep(.35,.65,vn(p*.31));
vec4 na=texture(uN,vec3(p*sc,m));gN=na.xy*2.-1.;gR=na.z;
if(m>1.5&&m<3.5||m>8.5&&m<9.5||m<.5||m>3.5&&m<4.5){a=mix(a,b,mx*.75);vec4 nb=texture(uN,vec3(mat2(.8,.6,-.6,.8)*p*sc*.37+3.7,m));vec2 q=nb.xy*2.-1.;gN=mix(gN,vec2(.8*q.x+.6*q.y,-.6*q.x+.8*q.y),mx*.75);gR=mix(gR,nb.z,mx*.75);}gH=a.a;vec3 c=a.rgb;float d=length(vViewPosition);
float big=vn(p*.06)*.6+vn(p*.23)*.4;
if(m<.5||m>3.5&&m<4.5){c*=1.02+.42*big;float crk=abs(vn(p*.8)-.5)+abs(vn(p*2.7+9.)-.5)*.35;c*=mix(.62,1.,smoothstep(.0,.022,crk));c*=1.-.14*smoothstep(.62,.8,vn(p*.9+31.));}
else if(m>1.5&&m<2.5){c*=.82+.3*big;c=mix(c,vec3(.27,.25,.11),smoothstep(.45,.95,vn(p*.11+7.))*.3);}
else if(m>4.5&&m<5.5)c*=.88+.2*step(.5,fract(p.x*.11));
else c*=.8+.32*big;
if(m>10.5&&m<11.5){vec2 k=abs(dFdx(p))+abs(dFdy(p));float s=dot(p,vec2(.7071)),t=dot(p,vec2(.7071,-.7071)),j=min(abs(fract(s*.9)-.5),abs(fract(t*.9)-.5));c=vec3(.56,.54,.49)*(.74+.42*vn(p*2.3))*(.9+.2*vn(p*31.));c*=mix(1.,.55,smoothstep(.02+max(k.x,k.y),.0,j)*(1.-smoothstep(12.,40.,d)));gH=.5;}
if(m>.5&&m<1.5){c*=1.06-.16*smoothstep(.55,.85,vn(p*.7+3.));float go=h21(floor(p*2.2));vec2 gf=fract(p*2.2)-.5;c*=1.-.45*step(.93,go)*smoothstep(.1,.05,length(gf+.3*(go-.96)*8.));}
if(m>5.5&&m<6.5)c*=vec3(1.04,1.,.94);
if(m>7.5&&m<8.5)c=vec3(.03,.12,.15);
vec3 lz=luz();c*=1.-.5*lz.r;c*=1.-.22*lz.b;
gP=0.;if(m<1.5||m>3.5&&m<4.5||m>5.5&&m<6.5||m>10.5){gP=smoothstep(.56,.68,vn(p*.17+3.)*.65+vn(p*.9)*.35)*uWet;c*=1.-.42*uWet;}else c*=1.-.25*uWet;
diffuseColor.rgb=c;`,
    fr: `float m1=floor(vM+.5);roughnessFactor=gR;if(m1<1.5||m1>3.5&&m1<4.5||m1>5.5)roughnessFactor=mix(roughnessFactor,gR*.42,uWet);roughnessFactor=mix(roughnessFactor,.03,gP);`,
    fn: `if(vM<10.5||vM>11.5)normal=normalize(normal+mat3(viewMatrix)*vec3(gN.x,0.,gN.y)*(1.-gP)*(1.-.45*uWet)*(vM<.5?1.7:1.25));
if(gP>.1&&uRain>.05){vec2 q=vW.xz*2.5;vec2 c0=floor(q);float t=fract(uTime*1.3+h21(c0));vec2 o=fract(q)-.5-.3*(vec2(h21(c0+3.),h21(c0+7.))-.5);float r=length(o);float w=sin((r-t*.5)*50.)*smoothstep(.08,.0,abs(r-t*.5))*(1.-t);normal=normalize(normal+.22*uRain*w*mat3(viewMatrix)*vec3(o.x,0.,o.y)/max(r,.02));}`,
    fo: `{float m2=floor(vM+.5),kr=0.,ro=.3;if(m2<1.5||m2>3.5&&m2<4.5||m2>5.5&&m2<6.5||m2>10.5){kr=uWet*.8;ro=mix(.42,.0,gP);kr=max(kr,gP);}else if(m2>7.5&&m2<8.5){kr=1.;ro=.04;}
if(kr>.01){vec3 nw=inverseTransformDirection(normal,viewMatrix);vec4 rf=refl(vW,nw-uRp.xyz,ro);float F=fresn(vW,nw)*(1.-ro*.7);gl_FragColor.rgb=max(gl_FragColor.rgb+rf.a*kr*(rf.rgb*F-reflectedLight.indirectSpecular*.9),gl_FragColor.rgb*.25);}}`,
  };
}
export function viadutos(scene) {
  const G = new Geo({ aD: 4 }), segs = [], rt = []; M.decks.forEach((d, id) => {
    const [cls, hw, ow, p] = d, n = p.length / 4, pt = []; for (let k = 0; k < n; k++) { let y = p[4 * k + 2]; pt.push([p[4 * k], y, p[4 * k + 1], p[4 * k + 3]]); }
    const off = pt.map((q, k) => { const a = pt[Math.max(0, k - 1)], b = pt[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; });
    pt.forEach((q, k) => { const e = k === 0 || k === n - 1; for (const s of [-1, 0, 1]) { const g = terra(q[0] + off[k][0] * hw * s, q[2] + off[k][1] * hw * s); if (!q[3] || g - q[1] < 1) q[1] = Math.max(q[1], g + .03 + (id % 7) * .003); } });
    let s = 0; for (let k = 0; k < n - 1; k++) {
      const a = pt[k], b = pt[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < .05) continue;
      const sg = { x: a[0], z: a[2], dx: dx / l, dz: dz / l, l, y0: a[1], y1: b[1], hw, rail: cls === 20, id }; segs.push(sg);
      const r = hw + 1; hash(deckH, Math.min(a[0], b[0]) - r, Math.min(a[2], b[2]) - r, Math.max(a[0], b[0]) + r, Math.max(a[2], b[2]) + r, sg); rt.push([d, id, a, b, off[k], off[k + 1], s, s + l, hw, cls, ow]); s += l;
    }
  });
  // guarda corpo: só onde do outro lado não há outro tabuleiro nem chão à mesma altura
  const livre = (x, z, y, id) => { const a = deckH.get(key(x, z)); if (a) for (const s of a) { if (s.id === id) continue; const px = x - s.x, pz = z - s.z, t = (px * s.dx + pz * s.dz) / s.l; if (t < -.15 || t > 1.15) continue; if (Math.abs(px * s.dz - pz * s.dx) < s.hw + .2 && Math.abs(s.y0 + (s.y1 - s.y0) * t - y) < 1.6) return false; } return y - terra(x, z) > .55; };
  for (const [d, id, a, b, oa, ob, s0, s1, hw, cls, ow] of rt) {
    const L = (q, o, w, y) => [q[0] + o[0] * w, y, q[2] + o[1] * w], rail = cls === 20, kind = rail ? 7 : 0, e = { aD: [kind, hw, ow ? 1 : 0, cls] };
    G.quad(L(a, oa, -hw, a[1]), L(b, ob, -hw, b[1]), L(b, ob, hw, b[1]), L(a, oa, hw, a[1]), [0, 1, 0], [[-hw, s0], [-hw, s1], [hw, s1], [hw, s0]], e);
    for (const sd of [-1, 1]) {
      const na = [oa[0] * sd, 0, oa[1] * sd], w = hw + .28, br = a[3] && b[3], ga = br ? a[1] - 1.15 : Math.min(a[1], terra(a[0] + oa[0] * w * sd, a[2] + oa[1] * w * sd)) - .4, gb = br ? b[1] - 1.15 : Math.min(b[1], terra(b[0] + ob[0] * w * sd, b[2] + ob[1] * w * sd)) - .4, c = { aD: [20, hw, 0, cls] };
      const gd = !rail && [0, .25, .5, .75, 1].every(t => [.3, 1.1].every(w => livre(a[0] + (b[0] - a[0]) * t + (oa[0] + (ob[0] - oa[0]) * t) * sd * (hw + w), a[2] + (b[2] - a[2]) * t + (oa[1] + (ob[1] - oa[1]) * t) * sd * (hw + w), a[1] + (b[1] - a[1]) * t, id))), hp = gd ? .82 : .02;
      G.quad(L(a, oa, w * sd, ga), L(b, ob, w * sd, gb), L(b, ob, w * sd, b[1] + hp), L(a, oa, w * sd, a[1] + hp), na, [[s0, ga], [s1, gb], [s1, b[1]], [s0, a[1]]], c);
      G.quad(L(a, oa, hw * sd, a[1] + hp), L(b, ob, hw * sd, b[1] + hp), L(b, ob, w * sd, b[1] + hp), L(a, oa, w * sd, a[1] + hp), [0, 1, 0], undefined, c);
      if (gd) { G.quad(L(a, oa, hw * sd, a[1]), L(b, ob, hw * sd, b[1]), L(b, ob, hw * sd, b[1] + hp), L(a, oa, hw * sd, a[1] + hp), [-na[0], 0, -na[2]], [[s0, 0], [s1, 0], [s1, hp], [s0, hp]], c); const A = L(a, oa, (hw + .1) * sd, 0), B = L(b, ob, (hw + .1) * sd, 0); parede(A[0], A[2], B[0], B[2], Math.min(a[1], b[1]) - .8, Math.max(a[1], b[1]) + 1.2); }
      // muro das rampas também trava quem vem por baixo
      if (!br && !rail && Math.max(a[1] - ga, b[1] - gb) > 1.6) { const A = L(a, oa, w * sd, 0), B = L(b, ob, w * sd, 0); parede(A[0], A[2], B[0], B[2], ga, Math.min(a[1], b[1]) - .9); }
    }
    if (a[3] && b[3]) G.quad(L(a, oa, -hw - .28, a[1] - 1.15), L(b, ob, -hw - .28, b[1] - 1.15), L(b, ob, hw + .28, b[1] - 1.15), L(a, oa, hw + .28, a[1] - 1.15), [0, -1, 0], undefined, { aD: [20, hw, 0, cls] });
    if (a[3] && Math.floor(s0 / 22) !== Math.floor(s1 / 22)) { const g = terra(a[0], a[2]), mm = material(a[0], a[2]); if (a[1] - g > 3.4 && mm !== 0 && mm !== 7 && piso(a[0], a[2], a[1] - 2.4).y < g + 1) { G.box(a[0], g - .5, a[2], Math.atan2(-oa[1], oa[0]), Math.min(hw * .6, 3), a[1] - g - .7, .55, { aD: [20, hw, 0, cls] }); const c = Math.min(hw * .6, 3); parede(a[0] - oa[0] * c, a[2] - oa[1] * c, a[0] + oa[0] * c, a[2] + oa[1] * c, g - 1, a[1] - 2); } }
  }
  const m = patch(new T.MeshStandardMaterial({ roughness: .9 }), 'viaduto', {
    uniforms: { uG: { value: P.groundTex() }, uN: { value: P.relevoTex() } }, vp: 'attribute vec4 aD;varying vec4 vD;varying vec2 vU;', vb: 'vD=aD;vU=uv;', fp: `uniform mediump sampler2DArray uG,uN;varying vec4 vD;varying vec2 vU;float gH,gP;vec3 gN;`,
    fc: `float k=floor(vD.x+.5);vec3 c;gP=0.;gN=vec3(.5,.5,.9);if(k<1.||k>6.5&&k<7.5){vec4 a=texture(uG,vec3(vW.xz*(k<1.?.42:.55),k));gH=a.a;c=a.rgb*(.74+.36*vn(vW.xz*.2));gN=texture(uN,vec3(vW.xz*(k<1.?.42:.55),k)).xyz;
if(k<1.){float hw=vD.y,w=.065,ln=0.,mb=length(fwidth(vU))*.7;float n=floor(hw*2./3.2);if(vD.w<4.5){if(vD.z>.5&&n>1.5){float q=(vU.x+hw)/(hw*2./n);float dd=abs(q-floor(q+.5))*(hw*2./n);if(floor(q+.5)>.5&&floor(q+.5)<n-.5&&mod(vU.y,7.5)<3.)ln=smoothstep(w+mb,w-mb*.2,dd);}else if(vD.z<.5&&hw>2.9)ln=smoothstep(w+mb,w-mb*.2,abs(vU.x))*step(mod(vU.y,5.5),2.5);if(vD.w<1.5)ln=max(ln,smoothstep(w+mb,w,abs(abs(vU.x)-hw+.3)));}c=mix(c,vec3(.72,.71,.66),ln*.85);gP=smoothstep(.56,.68,vn(vW.xz*.17+3.))*uWet;c*=1.-.42*uWet;}}
else{gH=.5;c=vec3(.5,.49,.46)*(.78+.3*vn(vU*vec2(.6,2.)))*(1.-.25*smoothstep(.45,.8,vn(vec2(vU.x*1.7,vU.y*.15))));c*=1.-.3*step(.96,fract(vU.x/3.));}diffuseColor.rgb=c;`,
    fr: 'if(vD.x<1.)roughnessFactor=mix(gN.z*mix(1.,.42,uWet),.03,gP);', fn: 'vec2 gn=gN.xy*2.-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(gn.x,0.,gn.y)*(1.-gP)*1.5);',
  });
  const mesh = new T.Mesh(G.build(), m); m.side = T.DoubleSide; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  // bocas de túnel fechadas: o mapa acaba ali debaixo de terra
  const B = new Geo(), N = new Geo(); for (const [x, z, ex, ez, w] of M.portals) { const a = Math.atan2(ex - x, ez - z), y = terra(x, z) - .6, c = Math.cos(a), s = Math.sin(a), W = w / 2 + 1.6; for (const k of [-1, 1]) B.box(x + c * k * (W - .5), y, z - s * k * (W - .5), a, .6, 6.4, 3); B.box(x, y + 5.6, z, a, W + .2, 1.2, 3); N.box(x - s * 1.5, y, z - c * 1.5, a, W - 1, 5.6, .2); parede(x - c * W, z + s * W, x + c * W, z - s * W, y - 2, y + 7); }
  if (M.portals.length) { const p = new T.Mesh(B.build(), patch(new T.MeshStandardMaterial({ color: 0x8c8a83, roughness: .9 }), 'portal')); p.castShadow = true; scene.add(p, new T.Mesh(N.build(), new T.MeshBasicMaterial({ color: 0x060607 }))); }
}
const CORES = [[.90, .83, .66], [.92, .89, .82], [.88, .72, .46], [.82, .62, .52], [.90, .77, .60], [.76, .78, .75], [.94, .92, .88], [.84, .58, .40], [.70, .76, .81], [.92, .84, .55], [.86, .66, .61], [.78, .80, .68]];
const rua = (x, z, nx, nz) => { for (const d of [2.5, 4.5, 7, 9.5]) { const m = material(x + nx * d, z + nz * d); if (m === 0) return true; } return false; };
async function predios(scene, tick) {
  const fs = facadeShader(), mat = patch(new T.MeshStandardMaterial({ roughness: .92, side: T.FrontSide }), 'fachada', fs), pe = []; M.fvao = patch(new T.MeshStandardMaterial({ roughness: .92, side: T.FrontSide }), 'fachadaVao', comVao(fs, VAO)); M.portas = []; M.sinais = []; M.nsoco = 0; const CC = 440, groups = new Map(), sinais = new Geo(); M.bal = new Map(); M.bboxes = [];
  const get = (x, z) => { const k = Math.floor((x + 2000) / CC) * 100 + Math.floor((z + 2000) / CC); let g = groups.get(k); if (!g) groups.set(k, g = new Geo({ aD: 4, aC: 3 })); return g; };
  let bi = 0; for (const b of M.bld) {
    if (++bi % 900 === 0) await tick('A construir os prédios', .45 + .35 * bi / M.bld.length);
    const [ht, st, tile, sp, z0, z1, rings, rr, nm] = b, r = rnd(bi * 7919), ex = rings[0], cx = ex[0] / 16, cz = ex[1] / 16, G = get(cx, cz), seed = (bi * 37) % 251; if (b === est.anexo) continue; if (sp === 1) { estadio(scene); M.bboxes.push(b.box = [0, 0, 0, 0]); continue; }
    let c = CORES[r() * CORES.length | 0]; const v = .92 + r() * .1; c = c.map(q => q * v); if (st === 4) c = [.78, .78, .76]; if (st === 5) c = [.93, .9, .84]; if (sp === 3 || st === 6) c = [.95, .94, .9]; if (st === 8) c = c.map(q => q * .85);
    const top = z1 * .5 + z0 * .5 + ht, base = z0 - .6, gf = st === 0 || st === 1 && ht > 9 ? 3.7 : 3, fl = Math.max(1, Math.round((ht - gf) / 3) + 1);
    const lay = st === 0 ? (r() < .55 ? 0 : r() < .8 ? 0 : 1) : st === 1 ? (r() < .28 ? 2 : r() < .55 ? 0 : 3) : st === 2 ? 4 : st === 3 ? 5 : st === 4 ? 6 : st === 5 ? 7 : st === 6 ? 11 : 10, comercio = (st === 0 || st === 1) && ht > 8;
    if (lay === 2) c = [1, 1, 1];
    // Porta de rua com moldura, e degraus até à cota do passeio.
    // A soleira de uma loja segue o passeio, sem fugir muito da montra.
    const degrau = (ax, az, dx, dz, nx, nz, t, g) => clamp(chaoRua(ax + dx * t + nx * .5, az + dz * t + nz * .5) + .06, g - .5, g + .5);
    let tem = 0, reserva = null; const pedra = [.74, .71, .64], porta = (ax, az, dx, dz, nx, nz, l, nb, com, novo) => { const m = com ? Math.max(1, Math.round(l / 6.6)) : 1; for (let q = 0; q < m; q += 2) { const u = com ? (q + .25) * l / m : nb > 1 ? Math.max(1, nb >> 1) * l / nb : Math.min(l / 2, 1.2), x = ax + dx * u / l, z = az + dz * u / l, y = chaoRua(x + nx * .5, z + nz * .5) + .16, k = (bi + q) % 4, p = novo(u, 'casa', y, { hw: .55, h: 2.2, k }), X = dx / l * .7, Z = dz / l * .7, o = .045, e = { aD: [14, seed, 1, 3], aC: [1, 1, 1] }, U = (k & 1) * 1, V = k > 1 ? 0 : 1; G.quad([x - X + nx * o, y, z - Z + nz * o], [x + X + nx * o, y, z + Z + nz * o], [x + X + nx * o, y + 2.35, z + Z + nz * o], [x - X + nx * o, y + 2.35, z - Z + nz * o], [nx, 0, nz], [[U, V], [U + 1, V], [U + 1, V + 1], [U, V + 1]], e); const a = Math.atan2(-dz, dx); G.box(x + nx * .16, y - .5, z + nz * .16, a, .8, .5, .2, { aD: [10, seed, 1, 1], aC: pedra }); G.box(x + nx * .16, y + 2.35, z + nz * .16, a, .85, .09, .2, { aD: [10, seed, 2, 2], aC: pedra }); p.v = 1; } };
    // Soco de pedra que acompanha o terreno, interrompido nas portas, e sombra na base.
    const soco = (ax, az, dx, dz, nx, nz, l, vaos, H) => { let u0 = 0; const e = { aD: [10, seed, 1.4, 1.9], aC: pedra.map(q => q * .92) }, tr = (a, b) => { if (b - a < .15) return; const n = Math.ceil((b - a) / 7); for (let i = 0; i < n; i++) { const p = [a + (b - a) * i / n, a + (b - a) * (i + 1) / n].map(u => { const x = ax + dx * u / l, z = az + dz * u / l; return [x, z, chaoRua(x + nx * .3, z + nz * .3)]; }), [A, B] = p, P = (q, o, h) => [q[0] + nx * o, q[2] + h, q[1] + nz * o]; G.quad(P(A, .06, -.5), P(B, .06, -.5), P(B, .06, H), P(A, .06, H), [nx, 0, nz], [[0, 0], [1, 0], [1, .1], [0, .1]], e); G.quad(P(A, .06, H), P(B, .06, H), P(B, 0, H), P(A, 0, H), [0, 1, 0], [[0, 0], [1, 0], [1, .1], [0, .1]], e); M.nsoco++; pe.push(A[0], A[2], A[1], B[0], B[2], B[1], nx, nz); } }; for (const [a, b] of vaos.sort((a, b) => a[0] - b[0])) { tr(u0, a); u0 = b; } tr(u0, l); };
    const f0 = z0 + .1; b.box = [1e9, 1e9, -1e9, -1e9]; M.bboxes.push(b.box);
    rings.forEach((R, ri) => {
      const n = R.length / 2; let A = 0; for (let k = 0; k < n; k++) { const q = (k + 1) % n; A += R[2 * k] * R[2 * q + 1] - R[2 * q] * R[2 * k + 1]; } const inv = ri ? A > 0 : A < 0;
      for (let k = 0; k < n; k++) {
        let a = inv ? n - 1 - k : k, d = inv ? (a - 1 + n) % n : (a + 1) % n; const ax = R[2 * a] / 16, az = R[2 * a + 1] / 16, bx = R[2 * d] / 16, bz = R[2 * d + 1] / 16, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < .1) continue;
        const nx = dz / l, nz = -dx / l; if (!ri) { b.box[0] = Math.min(b.box[0], ax); b.box[1] = Math.min(b.box[1], az); b.box[2] = Math.max(b.box[2], ax); b.box[3] = Math.max(b.box[3], az); }
        if (st === 7) { continue; } parede(ax, az, bx, bz, base, top);
        let solo = f0; const mx = (ax + bx) / 2, mz = (az + bz) / 2, fr = rua(mx, mz, nx, nz), cego = l < 2.3 || comercio && !fr && l < 13 && (k * 7 + bi) % 3 === 0, bay = st === 3 || st === 4 ? 6.4 : 3.3, nb = Math.max(1, Math.round(l / bay)), La = cego ? 10 : lay;
        const W = (y0, y1, v0, v1, L, U_ = nb, ta = 0, tb = 1) => { const Ax = ax + dx * ta, Az = az + dz * ta, Bx = ax + dx * tb, Bz = az + dz * tb; const e = { aD: [L, seed, y0 - solo, y1 - solo], aC: c }; G.quad([Ax, y0, Az], [Bx, y0, Bz], [Bx, y1, Bz], [Ax, y1, Az], [nx, 0, nz], [[0, v0], [U_, v0], [U_, v1], [0, v1]], e); const q = G.x.aD.a, z = q.length; q[z - 14] = q[z - 10] = y0 - solo; q[z - 6] = q[z - 2] = y1 - solo; };
        if (st === 0 || st === 1 || st === 5 || st === 2 || st === 3) {
          // Rés do chão em módulos, cada um à cota da rua no seu sítio; os pisos de cima ficam alinhados.
          const fh = fl > 1 ? Math.max(2.4, (top - f0 - gf) / (fl - 1)) : 3, nm = cego ? 1 : comercio ? Math.max(1, Math.round(l / 6.6)) : Math.min(nb, Math.ceil(l / 7)), md = [...Array(nm).keys()].map(q => { const a = comercio || cego ? q / nm : Math.round(q * nb / nm) / nb, b = comercio || cego ? (q + 1) / nm : Math.round((q + 1) * nb / nm) / nb, t = (a + b) / 2; return { a, b, g: chaoRua(ax + dx * t + nx * .5, az + dz * t + nz * .5), u: comercio ? 2 : Math.round((b - a) * nb) }; }), gM = Math.max(...md.map(m => m.g)), kn = Math.max(0, Math.ceil((gM + 2.5 - f0 - gf) / fh)), g1 = Math.min(top, f0 + gf + kn * fh), f1 = Math.max(0, fl - 1 - kn), loja = comercio && fr && !cego && l > 5 && ((bi * 13 + k) % 10 < (st === 0 ? 6 : 7));
          for (const m of md) { m.g = Math.min(m.g, Math.max(f0, g1 - 1.2)); const h1 = m.h = g1 - m.g > gf + .9 ? m.g + gf : g1; solo = m.g; W(Math.min(base, m.g - 1.2), m.g, 0, .02, 10, m.u, m.a, m.b); W(m.g, h1, loja ? 1 : 0, loja ? 2 : 1, cego ? 10 : comercio ? (loja ? 8 : 9) : lay, m.u, m.a, m.b); if (g1 - h1 > .05) { const v = Math.round((g1 - h1) / fh); W(h1, g1, 0, Math.max(1, v), v && !cego ? La : 10, comercio ? Math.max(1, Math.round((m.b - m.a) * nb)) : m.u, m.a, m.b); } }
          if (top > g1 + .2) W(g1, top, 0, Math.max(1, f1), La);
          const vaos = []; if (!cego && !ri && !centros.some(q => dentro(rings[0], q.cx, q.cz))) { const novo = (u, tipo, y, extra) => { const x = ax + dx * u / l, z = az + dz * u / l, p = { x, z, nx, nz, tipo, y, bi, R: rings, ...extra }; M.portas.push(p); vaos.push([u - p.hw - .2, u + p.hw + .2]); tem++; return p; }; if (loja) { const m = Math.max(1, Math.round(l / 6.6)); for (let q = 0; q < m; q++) novo((q + .8086) * l / m, 'loja', degrau(ax, az, dx, dz, nx, nz, (q + .8086) / m, md[q].g), { hw: Math.min(.95, l / m * .14), h: 2.3, nome: (bi * 5 + k * 3 + q * 7) % 16, sin: q }); } else if (l > 3.4 && (fr || material(mx + nx * 1.5, mz + nz * 1.5) === 1)) porta(ax, az, dx, dz, nx, nz, l, nb, comercio, novo); else if (l > 3.4 && (!reserva || l > reserva[6])) reserva = [ax, az, dx, dz, nx, nz, l, nb, comercio, novo]; }
          if (fr || material(mx + nx * 1.2, mz + nz * 1.2) === 1) soco(ax, az, dx, dz, nx, nz, l, vaos, loja ? .14 : .42);
          if (loja) { const m = Math.max(1, Math.round(l / 6.6)), wd = Math.min(3.6, l / m * .6); for (let q = 0; q < m; q++) { const t = (q + .36) / m, x = ax + dx * t + nx * .12, z = az + dz * t + nz * .12, i = (bi * 5 + k * 3 + q * 7) % 16, u = (i % 2) * .5, w = 1 - ((i >> 1) + 1) * .125, lr = dx * nz - dz * nx < 0 ? -1 : 1, X = lr * dx / l * wd / 2, Z = lr * dz / l * wd / 2, y = md[q].g + (md[q].h - md[q].g) * .775; M.sinais.push([M.portas[M.portas.length - m + q], [[x - X, y, z - Z], [x + X, y, z + Z], [x + X, y + .62, z + Z], [x - X, y + .62, z - Z]], [nx, 0, nz], [[u, w], [u + .5, w], [u + .5, w + .125], [u, w + .125]]]); } }
          if (comercio && !cego && l > 5.5 && (fr || (k + bi) % 2)) { const kk = Math.floor((mx + 2000) / 110) * 100 + Math.floor((mz + 2000) / 110); let B = M.bal.get(kk); if (!B) M.bal.set(kk, B = []); if (f1) B.push([ax, az, dx, dz, nx, nz, nb, g1, (top - g1) / f1, f1, bi, c, lay]); }
        } else W(base, top, 0, st === 8 ? .1 : Math.max(1, Math.round(ht / 6)), st === 8 ? 10 : La);
      }
    });
    if (!tem && reserva && ht < 14) porta(...reserva);
    // cobertura
    const pts = []; for (let k = 0; k < ex.length; k += 2) pts.push(new T.Vector2(ex[k] / 16, ex[k + 1] / 16)); const holes = rings.slice(1).map(R => { const q = []; for (let k = 0; k < R.length; k += 2) q.push(new T.Vector2(R[k] / 16, R[k + 1] / 16)); return q; });
    const all = pts.concat(...holes), fs = T.ShapeUtils.triangulateShape(pts, holes), s0 = G.c, rl = tile || st === 8 ? 12 : 13, ty = top - (st === 7 || tile ? .02 : .35);
    if (!tile) { for (const p of all) G.v(p.x, ty, p.y, 0, 1, 0, p.x / 6, p.y / 6, { aD: [rl, seed, 60, 60], aC: c }); for (const f of fs) { const [a, d, e] = f.map(q => all[q]), w = (d.x - a.x) * (e.y - a.y) - (d.y - a.y) * (e.x - a.x) > 0; G.i.push(s0 + f[0], s0 + f[w ? 2 : 1], s0 + f[w ? 1 : 2]); } if (st === 7) for (const f of fs) { const [a, d, e] = f.map(q => all[q]), w = (d.x - a.x) * (e.y - a.y) - (d.y - a.y) * (e.x - a.x) > 0; G.i.push(s0 + f[0], s0 + f[w ? 1 : 2], s0 + f[w ? 2 : 1]); } }
    if (tile && rr) telhado(G, rr, top, seed);
    const e = { aD: [10, seed, 20, 20], aC: c }; if (st === 0 && ht > 11) { const x = (b.box[0] + b.box[2]) / 2, z = (b.box[1] + b.box[3]) / 2; if (dentro(ex, x, z)) { G.box(x, ty, z, seed, 1.7, 2.6, 2.2, e); G.box(x + 1, ty + 2.6, z, seed, .5, .9, .5, e); } }
    if (sp === 2) for (const [x, z] of [[b.box[0], b.box[1]], [b.box[2], b.box[1]], [b.box[0], b.box[3]], [b.box[2], b.box[3]]]) { G.box(x, base, z, 0, .9, ht + 2.4, .9, { aD: [11, seed, 2, 2], aC: [.95, .93, .86] }); for (const q of [-1, 1]) for (const w of [-1, 1]) G.box(x + q * .65, base + ht + 2.4, z + w * .65, 0, .24, .5, .24, e); }
    if (sp === 3) { const [x, z] = [ex[0] / 16, ex[1] / 16]; G.box(x, base, z, .3, 2, ht + 8, 2, { aD: [10, seed, 9, 9], aC: c }); const y = base + ht + 8, q = [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]]; for (let k = 0; k < 4; k++) { const a = q[k], d = q[(k + 1) % 4]; G.quad([x + a[0], y, z + a[1]], [x + d[0], y, z + d[1]], [x, y + 4, z], [x, y + 4, z], [(a[0] + d[0]) / 5, .5, (a[1] + d[1]) / 5], [[0, 0], [1, 0], [.5, 1], [.5, 1]], { aD: [12, seed, 60, 60], aC: c }); } }
  }
  for (const G of groups.values()) { if (!G.c) continue; const m = new T.Mesh(solta(G.build()), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); M.recorte.push(m); }
  lojasDaRua(scene, sinais); sombraPe(scene, pe); M.fmat = mat; const s = new T.Mesh(sinais.build(), patch(new T.MeshStandardMaterial({ map: P.signTex(), roughness: .5, side: T.DoubleSide }), 'letreiro', { fe: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.95;' })); s.frustumCulled = false; scene.add(s);
}
// Sombra suave onde a parede encontra o chão.
function sombraPe(scene, l) {
  const p = [], u = [], ix = []; let n = 0; for (let i = 0; i < l.length; i += 8) { const [x0, y0, z0, x1, y1, z1, nx, nz] = l.slice(i, i + 8), D = .95; p.push(x0 + nx * .05, y0 + .02, z0 + nz * .05, x1 + nx * .05, y1 + .02, z1 + nz * .05, x0 + nx * D, chaoRua(x0 + nx * D, z0 + nz * D) + .02, z0 + nz * D, x1 + nx * D, chaoRua(x1 + nx * D, z1 + nz * D) + .02, z1 + nz * D); u.push(1, 1, 0, 0); ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); n += 4; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('k', new T.Float32BufferAttribute(u, 1)); g.setIndex(new T.Uint32BufferAttribute(ix, 1));
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'attribute float k;varying float q;void main(){q=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float q;void main(){gl_FragColor=vec4(0.,0.,0.,.5*q*q);}' })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
}
export const dentro = (R, x, z) => { let c = false; for (let i = 0, n = R.length / 2, j = n - 1; i < n; j = i++) { const xi = R[2 * i] / 16, zi = R[2 * i + 1] / 16, xj = R[2 * j] / 16, zj = R[2 * j + 1] / 16; if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
function telhado(G, rr, y, seed) {
  let p = [0, 1, 2, 3].map(k => [rr[2 * k] / 16, rr[2 * k + 1] / 16]); const L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]); if (L(p[0], p[1]) < L(p[1], p[2])) p = [p[1], p[2], p[3], p[0]];
  const c = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], la = L(p[0], p[1]), lb = L(p[1], p[2]), u = [(p[1][0] - p[0][0]) / la, (p[1][1] - p[0][1]) / la], v = [(p[2][0] - p[1][0]) / lb, (p[2][1] - p[1][1]) / lb], a = la / 2 + .45, b = lb / 2 + .45, H = b * .46, rl = Math.max(0, a - b), Pt = (s, t, h) => [c[0] + u[0] * s + v[0] * t, y + h, c[1] + u[1] * s + v[1] * t], sl = Math.hypot(b, H) / 5, e = { aD: [12, seed, 60, 60], aC: [1, 1, 1] };
  for (const s of [1, -1]) { G.quad(Pt(-a, b * s, -.05), Pt(a, b * s, -.05), Pt(rl, 0, H), Pt(-rl, 0, H), nm(v, s, H, b), [[0, 0], [a / 2.5, 0], [(a + rl) / 5, sl], [(a - rl) / 5, sl]], e); G.quad(Pt(a * s, -b, -.05), Pt(a * s, b, -.05), Pt(rl * s, 0, H), Pt(rl * s, 0, H), nm(u, s, H, a - rl), [[0, 0], [b / 2.5, 0], [b / 5, sl], [b / 5, sl]], e); }
  const w = { aD: [10, seed, 20, 20], aC: [.9, .88, .82] }; for (const [q, r] of [[[-a, -b], [a, -b]], [[a, -b], [a, b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]]]) { const A = Pt(...q, -.05), B = Pt(...r, -.05), n = [(q[0] + r[0]) * u[0] + (q[1] + r[1]) * v[0], 0, (q[0] + r[0]) * u[1] + (q[1] + r[1]) * v[1]], l = Math.hypot(n[0], n[2]) || 1; G.quad([A[0], A[1] - .22, A[2]], [B[0], B[1] - .22, B[2]], B, A, [n[0] / l, 0, n[2] / l], undefined, w); }
}
const nm = (d, s, H, b) => { const l = Math.hypot(H, b); return [d[0] * s * H / l, b / l, d[1] * s * H / l]; };
function facadeShader() {
  return {
    uniforms: { uF: { value: P.facadeTex() }, uG: { value: P.groundTex() }, uN: { value: P.relevoTex() }, uS: { value: salasTex() } }, vp: 'attribute vec4 aD;attribute vec3 aC;varying vec4 vD;varying vec3 vC;varying vec2 vU;varying vec3 vNw;', vb: 'vD=aD;vC=aC;vU=uv;vNw=normal;',
    fp: `uniform mediump sampler2DArray uF,uG,uN;vec3 gN;varying vec4 vD;varying vec3 vC;varying vec2 vU;varying vec3 vNw;float gG;vec3 gE;float gD;${SALA_P}`,
    fc: `vec2 gx=dFdx(vU),gy=dFdy(vU);float L=floor(vD.x+.5),sd=floor(vD.y+.5);vec4 a=texture(uF,vec3(vU.x*.5,vU.y*.5,L));gG=0.;gE=vec3(0.);gD=length(vViewPosition);
float pl=smoothstep(.62,.95,a.a);vec3 c=a.rgb*mix(vec3(1.),vC,pl);
vec2 du=vU*vec2(.83,.71)+vec2(sd*.37,sd*.61);gN=vec3(0.,0.,.9);float dl=smoothstep(90.,45.,gD);
if(L>11.5&&L<12.5){vec2 q=vU*1.25;c=mix(c,texture(uG,vec3(q,15.)).rgb*(.8+.4*h21(vec2(sd,3.))),.9);vec4 n=texture(uN,vec3(q,15.));gN=vec3((n.xy*2.-1.)*1.5,n.z);}
else if(a.a>.3){vec4 n=texture(uN,vec3(du,14.));float rb=texture(uG,vec3(du,14.)).g*1.27;c*=mix(1.,rb,dl);gN=vec3((n.xy*2.-1.)*2.4*dl,n.z);}
float hb=vD.z;float gr=vn(vec2(vU.x*2.3+sd,vU.y*.35))*.55+vn(vec2(vU.x*.7,vU.y*.6)+sd)*.45;if(L<11.5)c*=.86+.2*gr;
c*=mix(.74,1.,smoothstep(0.,2.6,hb));
if(L<11.5&&a.a<.3){gG=1.-smoothstep(.12,.3,a.a);vec2 cell=floor(vU),f=fract(vU);float s1=h21(cell+sd),s2=h21(cell*1.7+sd+11.);
vec3 N=normalize(vNw),Tn=normalize(vec3(-N.z,0.,N.x)),V=normalize(vW-cameraPosition);vec3 rd=vec3(dot(V,Tn)/3.2,V.y/3.,-dot(V,N)/4.);
vec3 ro=vec3(f,0.);vec3 iv=1./(abs(rd)+1e-4);vec3 t3=(step(vec3(0.),rd)-ro)/(rd+sign(rd)*1e-4);float t=min(t3.x,min(t3.y,(1.)/(max(rd.z,1e-3))));vec3 hp=ro+rd*t;
if(L>7.5&&L<8.5){vec3 wc=mix(vec3(.55,.47,.36),vec3(.42,.47,.5),s2);float zf=clamp(hp.z,0.,1.);vec3 rm=wc*(t3.y<=t+1e-4?(rd.y>0.?1.1:.45):t3.x<=t+1e-4?.72:.9);
if(zf>.96)rm=mix(rm,vec3(.2,.13,.09),step(.5,s1)*step(abs(hp.x-.5),.28)*step(hp.y,.62));
float cur=step(.45,s2)*(step(f.x,.3)+step(.72,f.x));rm=mix(rm,vec3(.62,.58,.5),min(cur,1.)*.8);
float on=step(1.-.46*smoothstep(.05,.5,uNight),s1)*step(.02,uNight);if(L>7.5&&L<8.5)on=step(.12,s1)*step(.02,uNight);if(L>4.5&&L<5.5)on=step(.7,s1)*step(.02,uNight);
vec3 lc=mix(vec3(1.,.66,.34),vec3(.92,.95,1.),step(.74,s2));gE=rm*lc*on*(1.25-.55*zf)*gG*1.25;c=mix(c,rm*.055,gG);}else{${SALA}}}
diffuseColor.rgb=c*(1.-.16*uWet*step(L,9.5));`,
    fr: 'roughnessFactor=mix(gN.z*(1.-.3*uWet),.06,gG);', fm: 'metalnessFactor=0.;',
    fn: `{vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float dt=ux.x*uy.y-uy.x*ux.y;vec3 tu=(px*uy.y-py*ux.y)*sign(dt),tv=(py*ux.x-px*uy.x)*sign(dt);normal=normalize(normal+(gN.x*tu/max(length(tu),1e-6)+gN.y*tv/max(length(tv),1e-6))*(1.-gG));}
if(gD<60.&&(vD.x<11.5||vD.x>12.5)){float hh=dot(texture(uF,vec3(vU*.5,floor(vD.x+.5))).rgb,vec3(.33))*(1.-gG);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-(vD.x>11.5?.12:.05)*(1.-smoothstep(20.,60.,gD))*sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2));}`,
    fe: 'totalEmissiveRadiance+=gE+diffuseColor.rgb*uLamp*luz().g*uNight*3.2*exp(-max(vD.z-2.,0.)*.2);',
    fo: '\n#ifdef USE_FOG\nif(gG>.01){vec3 I=normalize(vW-cameraPosition),Nn=normalize(vNw),Rr=reflect(I,Nn);float fr=.07+.8*pow(1.-max(dot(-I,Nn),0.),3.5);float az=atan(Rr.x,Rr.z),hr=.1+.2*vn(vec2(floor(az*7.),3.))+.05*vn(vec2(az*40.,1.));float hz=smoothstep(-.01,.015,Rr.y-hr);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor*vec3(.5,.45,.39),fogColor*1.08,hz),fr*gG);}\n#endif\ngl_FragColor.rgb+=gG*.10*uGlow*pow(max(dot(reflect(normalize(vW-cameraPosition),normalize(vNw)),uSun),0.),24.)*6.;',
  };
}
// Varandas em volume, criadas só perto da câmara.
const balOn = new Map(); let balMat;
export function varandas(scene, x, z, R) {
  if (!balMat) balMat = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), 'varanda');
  const ci = Math.floor((x + 2000) / 110), cj = Math.floor((z + 2000) / 110), n = Math.ceil(R / 110); let feito = 0;
  for (const [k, m] of balOn) { const i = k / 100 | 0, j = k % 100; if (Math.abs(i - ci) > n + 1 || Math.abs(j - cj) > n + 1) { if (m) { scene.remove(m); m.geometry.dispose(); } balOn.delete(k); } }
  for (let d = 0; d <= n; d++) for (let i = ci - d; i <= ci + d; i++) for (let j = cj - d; j <= cj + d; j++) {
    if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== d) continue; const k = i * 100 + j; if (balOn.has(k)) continue; const L = M.bal.get(k); if (!L) { balOn.set(k, null); continue; } if (feito++) return;
    const G = new Geo({ color: 3 });
    for (const [ax, az, dx, dz, nx, nz, nb, y0, fh, fl, bi, c, lay] of L) {
      const r = rnd(bi), l = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), est = bi % 4, per = 2 + bi % 2, bw = l / nb, cc = est === 0 ? [.93, .92, .88] : c.map(q => q * (est === 1 ? .82 : 1)), slab = [.86, .84, .78], vid = est === 2;
      if (lay !== 1 && lay !== 0 && r() < .4) continue;
      for (let b = bi % per; b < nb; b += per) { const wd = (est === 3 && b + 1 < nb ? 2 : 1) * bw, t = (b * bw + wd / 2) / l, D = lay === 3 || lay === 2 ? .38 : .62, px = ax + dx * t + nx * D, pz = az + dz * t + nz * D; if (wd > bw && b + 1 >= nb) continue;
        for (let f = 0; f < fl; f++) { const y = y0 + f * fh; G.box(px, y - .1, pz, a, wd / 2 - .1, .16, D, { color: slab }, true);
          if (lay === 2 || lay === 3) { for (let q = 0; q <= 8; q++) { const u = (q / 8 - .5) * (wd - .3); G.box(px + dx / l * u + nx * (D - .05), y + .06, pz + dz / l * u + nz * (D - .05), a, .012, .95, .012, { color: [.1, .11, .1] }); } G.box(px + nx * (D - .05), y + 1, pz + nz * (D - .05), a, wd / 2 - .12, .05, .03, { color: [.1, .11, .1] }); }
          else { const q = vid ? [.5, .58, .6] : cc; G.box(px + nx * (D - .05), y + .06, pz + nz * (D - .05), a, wd / 2 - .1, .95, .05, { color: q }); for (const s of [-1, 1]) G.box(px + dx / l * s * (wd / 2 - .15), y + .06, pz + dz / l * s * (wd / 2 - .15), a, .05, .95, D - .02, { color: q }); if (r() < .16) for (let w = 0; w < 4; w++) G.box(px + dx / l * (w * .42 - .7) + nx * (D + .06), y + .35, pz + dz / l * (w * .42 - .7) + nz * (D + .06), a, .16, .62, .012, { color: [[.8, .2, .2], [.9, .9, .92], [.25, .4, .65], [.95, .8, .3]][r() * 4 | 0] }); }
          if (r() < .1) G.box(ax + dx * ((b + .5) * bw + bw * .75) / l + nx * .2, y + 1.1, az + dz * ((b + .5) * bw + bw * .75) / l + nz * .2, a, .4, .55, .18, { color: [.88, .88, .86] }); } }
    }
    if (!G.c) { balOn.set(k, null); continue; } const m = new T.Mesh(G.build(), balMat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); balOn.set(k, m);
  }
}
function carris(scene) {
  const B = new Geo(), S = new Geo(); M.trilhos = [];
  for (const p of M.rails) { const n = p.length / 3, pts = []; for (let k = 0; k < n; k++) { const x = p[3 * k], z = p[3 * k + 1]; pts.push([x, Math.max(p[3 * k + 2], piso(x, z, p[3 * k + 2] + .5).y), z]); } let s = 0; if (n > 60) M.trilhos.push(pts);
    const of = pts.map((q, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; }), L = (k, w, y) => [pts[k][0] + of[k][0] * w, pts[k][1] + y, pts[k][2] + of[k][1] * w];
    for (let k = 0; k < n - 1; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][2] - pts[k][2]); B.quad(L(k, -1.3, .07), L(k + 1, -1.3, .07), L(k + 1, 1.3, .07), L(k, 1.3, .07), [0, 1, 0], [[0, s / .62], [0, (s + l) / .62], [1, (s + l) / .62], [1, s / .62]]); for (const q of [-.83, .83]) { S.quad(L(k, q - .035, .22), L(k + 1, q - .035, .22), L(k + 1, q + .035, .22), L(k, q + .035, .22), [0, 1, 0]); for (const e of [-1, 1]) S.quad(L(k, q + .035 * e, .05), L(k + 1, q + .035 * e, .05), L(k + 1, q + .035 * e, .22), L(k, q + .035 * e, .22), [of[k][0] * e, 0, of[k][1] * e]); } s += l; } }
  const t = tex(canvas(256, 64, g => { g.fillStyle = '#6a6258'; g.fillRect(0, 0, 256, 64); const r = rnd(4); for (let i = 0; i < 700; i++) { const l = 70 + r() * 80 | 0; g.fillStyle = `rgb(${l},${l - 6},${l - 14})`; g.fillRect(r() * 256, r() * 64, 5, 4); } g.fillStyle = '#a39d91'; g.fillRect(8, 18, 240, 28); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(8, 44, 240, 4); }), { rep: 1 });
  const a = new T.Mesh(B.build(), patch(new T.MeshStandardMaterial({ map: t, roughness: .95, side: T.DoubleSide }), 'travessa')), b = new T.Mesh(S.build(), patch(new T.MeshStandardMaterial({ color: 0x9a938a, metalness: .9, roughness: .35, side: T.DoubleSide }), 'carril')); a.receiveShadow = b.receiveShadow = true; scene.add(a, b);
}
