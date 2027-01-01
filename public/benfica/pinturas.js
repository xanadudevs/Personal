// Texturas pintadas em tela: chão, fachadas, letreiros, folhas.
import { T, rnd, canvas, tex, arrayTex, juntaCamadas, camadas } from './base.js';
const S = 512; let K = 1; // K: 2 no computador (chão a 1024), 1 no telemóvel
// Materiais fotografados (Poly Haven, CC0): cor e, à parte, relevo (vermelho e verde) com aspereza (azul).
const FOTO = { estrada: 0, relva: 2, terra: 3, parque: 4, lajes: 6, mata: 9, recreio: 10, reboco: 14, telha: 15 }, fotos = {};
export async function carregaFotos(leve, url = n => new URL(n, import.meta.url).href) {
  K = leve ? 1 : 2; const s = S * K, le = async f => { const r = await fetch(url(f)); if (!r.ok) throw new Error(f); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const c = canvas(s, s, g => g.drawImage(b, 0, 0, s, s)); b.close(); return c; };
  await Promise.all(Object.keys(FOTO).map(async n => { try { const [c, r] = await Promise.all(['c', 'n'].map(k => le(`./pbr/${n}_${k}${leve ? '_p' : ''}.webp`))); fotos[FOTO[n]] = { c, r }; } catch (e) { console.warn('material por carregar', n, e.message); } }));
  return Object.keys(fotos).length;
}
function speck(g, r, n, cols, a, b, sz = S) { for (let i = 0; i < n; i++) { g.fillStyle = cols[r() * cols.length | 0]; const s = a + (b - a) * r(); const x = r() * sz, y = r() * sz; for (const dx of [0, -sz]) for (const dy of [0, -sz]) if (x + dx + s > 0 && y + dy + s > 0) g.fillRect(x + dx, y + dy, s, s); } }
const pair = f => { const n = S * K, h = canvas(n, n, g => { g.scale(K, K); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); }); const c = canvas(n, n, g => g.scale(K, K)); f(c.getContext('2d'), h.getContext('2d')); return [c, h]; };
let gT, nT;
// Relevo e aspereza de todas as camadas. As fotografadas trazem os seus; as desenhadas (calçada, lancil, relvado) tiram-nos da própria altura.
const ASP = { 1: [.5, .92], 5: [.85, .97], 7: [.8, .97], 8: [.05, .05], 11: [.62, .82], 12: [.42, .92], 13: [.7, .9] }, FORCA = { 1: 5, 5: 2.5, 7: 5, 8: 0, 11: 1.5, 12: 5, 13: 2 };
function relevos(d, L, n) {
  const N = n * n * 4, o = new Uint8Array(N * L.length);
  L.forEach((_, l) => {
    const f = fotos[l], q = l * N; if (f) { o.set(juntaCamadas([[f.r]], n), q); return; }
    const [lo, hi] = ASP[l] || [.9, .9], k = (FORCA[l] ?? 0) / K * .5, m = n - 1, h = (x, y) => d[q + ((y & m) * n + (x & m)) * 4 + 3] / 255;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = (h(x - 1, y) - h(x + 1, y)) * k, gy = (h(x, y - 1) - h(x, y + 1)) * k, z = 1 / Math.hypot(gx, gy, 1), p = q + (y * n + x) * 4, a = h(x, y); o[p] = 127.5 + 127.5 * gx * z; o[p + 1] = 127.5 + 127.5 * gy * z; o[p + 2] = 255 * (hi + (lo - hi) * Math.max(0, Math.min(1, (a - .3) / .6))); o[p + 3] = 255; }
  });
  return o;
}
export const relevoTex = () => { groundTex(); return nT; };
const larga = t => { t.onUpdate = () => { t.image = { data: null, width: t.image.width, height: t.image.height, depth: t.image.depth }; t.onUpdate = null; }; return t; }; // depois de ir para a placa gráfica, a cópia em memória sai
export function groundTex() {
  if (gT) return gT;
  const r = rnd(5), L = [];
  // 0 asfalto
  L.push(pair((g, h) => { g.fillStyle = '#5b5b5d'; g.fillRect(0, 0, S, S); speck(g, r, 26000, ['#4a4a4d', '#6b6a69', '#77756f', '#525256', '#3f3f42', '#87847c'], 1, 3.4); speck(h, r, 26000, ['#5a5a5a', '#a8a8a8', '#8c8c8c', '#6a6a6a'], 1, 3.6); }));
  // 1 calçada portuguesa: cubos de calcário com fiadas de basalto
  L.push(pair((g, h) => {
    g.fillStyle = '#8d8779'; g.fillRect(0, 0, S, S); h.fillStyle = '#303030'; h.fillRect(0, 0, S, S); const n = 32, c = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dark = (Math.abs(((i + Math.round(4 * Math.sin(j / n * Math.PI * 2))) % 16 + 16) % 16 - 8) < 1) && j % 1 === 0, l = dark ? 58 + r() * 22 : 186 + r() * 42, w = c - 1.6 - r() * 2.2, x = i * c + r() * 1.4 + .5, y = j * c + r() * 1.4 + .5;
      g.fillStyle = dark ? `rgb(${l},${l},${l + 5})` : `rgb(${l},${l - 5},${l - 18 - r() * 10})`; g.beginPath(); g.roundRect(x, y, w, w, 2.5); g.fill(); const q = 150 + r() * 90 | 0; h.fillStyle = `rgb(${q},${q},${q})`; h.beginPath(); h.roundRect(x, y, w, w, 3); h.fill();
    }
  }));
  const blades = (base, cols, n, len) => pair((g, h) => { g.fillStyle = base; g.fillRect(0, 0, S, S); g.lineWidth = 1.5; h.lineWidth = 1.6; for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = r() * 6.3, l = len * (.5 + r()), k = 70 + r() * 170 | 0; g.strokeStyle = cols[r() * cols.length | 0]; h.strokeStyle = `rgb(${k},${k},${k})`; for (const q of [g, h]) for (const dx of [0, S, -S]) for (const dy of [0, S, -S]) if (x + dx > -20 && x + dx < S + 20 && y + dy > -20 && y + dy < S + 20) { q.beginPath(); q.moveTo(x + dx, y + dy); q.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); q.stroke(); } } });
  L.push(blades('#4f6230', ['#5f7638', '#6f8442', '#4a5f2b', '#85904f', '#3d5024', '#97965c'], 9000, 11)); // 2 relva
  L.push(pair((g, h) => { g.fillStyle = '#9a8157'; g.fillRect(0, 0, S, S); speck(g, r, 16000, ['#8b7149', '#a99066', '#b59d74', '#7d6541', '#7b7a48', '#8a8a55'], 1, 6); speck(h, r, 15000, ['#606060', '#a0a0a0', '#c0c0c0'], 1, 6); })); // 3 terra
  L.push(pair((g, h) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, S, S); speck(g, r, 24000, ['#5a5a5c', '#7b7a78', '#86847e', '#626265'], 1, 3.4); speck(h, r, 24000, ['#5a5a5a', '#a8a8a8', '#8c8c8c'], 1, 3.6); })); // 4 parque
  L.push(blades('#3f7a35', ['#4a8a3e', '#3c7431', '#57964a', '#34682b'], 9000, 6)); // 5 campo
  L.push(pair((g, h) => { // 6 pátios: lajetas de betão gastas
    g.fillStyle = '#a49f94'; g.fillRect(0, 0, S, S); const n = 8, c = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const l = 150 + r() * 26; g.fillStyle = `rgb(${l},${l - 4},${l - 13})`; g.fillRect(i * c + 1, j * c + 1, c - 2, c - 2); h.fillStyle = '#aaaaaa'; h.fillRect(i * c + 1.5, j * c + 1.5, c - 3, c - 3); }
    speck(g, r, 9000, ['rgba(70,66,58,.25)', 'rgba(210,205,190,.3)'], 1, 4); speck(h, r, 6000, ['#909090', '#b8b8b8'], 1, 3);
  }));
  L.push(pair((g, h) => { g.fillStyle = '#5d564d'; g.fillRect(0, 0, S, S); h.fillStyle = '#202020'; h.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, s = 5 + r() * 10, l = 85 + r() * 85 | 0, k = 90 + r() * 160 | 0; g.fillStyle = `rgb(${l},${l - 7},${l - 16})`; h.fillStyle = `rgb(${k},${k},${k})`; for (const q of [g, h]) { q.beginPath(); q.ellipse(x, y, s / 2, s / 2.8, r() * 3, 0, 7); q.fill(); } } })); // 7 balastro
  L.push(pair(g => { g.fillStyle = '#2d6f86'; g.fillRect(0, 0, S, S); })); // 8 água
  L.push(pair((g, h) => { g.fillStyle = '#5c4b32'; g.fillRect(0, 0, S, S); speck(g, r, 12000, ['#6e5a3b', '#4b3d28', '#7d6843', '#5a5e30', '#4c5a2b', '#8a7449'], 1, 7); speck(h, r, 12000, ['#505050', '#b0b0b0', '#d0d0d0'], 1, 7); })); // 9 mata
  L.push(pair((g, h) => { g.fillStyle = '#a8553d'; g.fillRect(0, 0, S, S); speck(g, r, 20000, ['#994a35', '#b76349', '#8d4331'], 1, 3); speck(h, r, 20000, ['#606060', '#a0a0a0'], 1, 3); })); // 10 recreio
  L.push(pair((g, h) => { g.fillStyle = '#b9b3a4'; g.fillRect(0, 0, S, S); speck(g, r, 14000, ['#a9a395', '#c8c2b3', '#9b9587'], 1, 3); h.fillStyle = '#aaaaaa'; h.fillRect(0, 0, S, S); g.fillStyle = 'rgba(60,56,48,.75)'; for (let i = 0; i < 2; i++) g.fillRect(i * 256, 0, 4, S); })); // 11 lancil
  // 12 faixa de basalto ao longo do lancil, 13 valeta
  L.push(pair((g, h) => { g.fillStyle = '#2a2a2b'; g.fillRect(0, 0, S, S); h.fillStyle = '#303030'; h.fillRect(0, 0, S, S); const n = 32, c = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const l = 62 + r() * 34, w = c - 1.8 - r() * 2, x = i * c + r() * 1.4 + .5, y = j * c + r() * 1.4 + .5, q = 150 + r() * 90 | 0; g.fillStyle = `rgb(${l},${l},${l + 4})`; g.beginPath(); g.roundRect(x, y, w, w, 2.5); g.fill(); h.fillStyle = `rgb(${q},${q},${q})`; h.beginPath(); h.roundRect(x, y, w, w, 3); h.fill(); } }));
  L.push(pair((g, h) => { g.fillStyle = '#77736a'; g.fillRect(0, 0, S, S); speck(g, r, 22000, ['#6b675f', '#858177', '#5c5952', '#8d897e'], 1, 3); speck(h, r, 9000, ['#6a6a6a', '#9a9a9a'], 1, 3); }));
  // 14 reboco, 15 telha: só relevo e pormenor, usados pelas fachadas
  L.push(pair(g => { g.fillStyle = '#e8e6e2'; g.fillRect(0, 0, S, S); }), pair(g => { g.fillStyle = '#b06244'; g.fillRect(0, 0, S, S); }));
  for (const l in fotos) { const c = fotos[l].c; L[l] = [c, c]; }
  const n = S * K, d = juntaCamadas(L, n); nT = larga(camadas(relevos(d, L, n), n, L.length, true)); for (const l in fotos) delete fotos[l]; return gT = larga(camadas(d, n, L.length));
}
// Fachadas: cada camada são 2 vãos × 2 pisos. Alfa: 1 = reboco que recebe a cor, 0,5 = cor própria, 0 = vidro.
const W = 256;
function facade(f, bg = '#ffffff') {
  const m = canvas(S, S, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); }), c = canvas(S, S), g = c.getContext('2d'), a = m.getContext('2d'), r = rnd(31);
  g.fillStyle = bg; g.fillRect(0, 0, S, S); speck(g, r, 9000, ['rgba(120,110,95,.05)', 'rgba(255,255,255,.07)', 'rgba(60,55,45,.035)'], 1, 3);
  const P = {
    g, a, r,
    rect(x, y, w, h, col, k = .5) { g.fillStyle = col; g.fillRect(x, y, w, h); a.fillStyle = `rgb(${k * 255 | 0},${k * 255 | 0},${k * 255 | 0})`; a.fillRect(x, y, w, h); },
    win(x, y, w, h, o = {}) {
      const { frame = '#e9e7e0', shut = 0, n = 2, sill = true, stone, bars = 0 } = o;
      if (stone) P.rect(x - 14, y - 14, w + 28, h + 24, stone);
      g.fillStyle = 'rgba(40,34,26,.28)'; g.fillRect(x - 5, y - 6, w + 10, h + 8); // vão
      P.rect(x, y, w, h, frame); const t = 6, cw = (w - t) / n;
      for (let i = 0; i < n; i++) { P.rect(x + t + i * cw, y + t, cw - t, h - 2 * t, '#1c2429', 0); }
      if (bars) P.rect(x, y + h * .33, w, 5, frame);
      if (shut > 0) { const sh = h * shut; P.rect(x + 2, y + 2, w - 4, sh, '#d9d6cb'); g.fillStyle = 'rgba(70,65,55,.35)'; for (let q = 0; q < sh; q += 6) g.fillRect(x + 2, y + 2 + q, w - 4, 1.6); }
      g.fillStyle = 'rgba(20,16,10,.38)'; g.fillRect(x, y, w, 7); g.fillStyle = 'rgba(20,16,10,.2)'; g.fillRect(x, y, 5, h);
      if (sill) { P.rect(x - 8, y + h, w + 16, 8, '#cfc9ba'); g.fillStyle = 'rgba(50,42,30,.3)'; g.fillRect(x - 6, y + h + 8, w + 12, 6); g.fillStyle = 'rgba(70,60,45,.09)'; g.fillRect(x, y + h + 14, 7, 50); g.fillRect(x + w - 9, y + h + 14, 6, 40); }
    },
  };
  f(P); return [c, m];
}
export function facadeTex() {
  const L = [], sh = [.0, .45, .2, .75], alu = '#b9bab6', cell = f => P => { for (let k = 0; k < 4; k++) f(P, (k & 1) * W, (k >> 1) * W, k); };
  const lines = (P, a = .22) => { P.g.fillStyle = `rgba(90,80,62,${a})`; P.g.fillRect(0, 0, S, 5); P.g.fillRect(0, W, S, 5); };
  L.push(facade(P => { lines(P); cell((P, x, y, k) => P.win(x + 58, y + 62, 140, 112, { shut: sh[k], frame: k % 3 ? '#efeee8' : alu }))(P); })); // 0 prédio, janelas com estore
  L.push(facade(P => { lines(P); cell((P, x, y, k) => { P.win(x + 34, y + 40, 188, 196, { shut: sh[3 - k] * .6, n: 3, frame: alu, sill: false }); })(P); })); // 1 porta de sacada
  L.push(facade(P => { // 2 azulejo
    const g = P.g; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = i * 16, y = j * 16; g.fillStyle = '#eef0ee'; g.fillRect(x, y, 16, 16); g.strokeStyle = '#7f9bb5'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 1.57); g.arc(x + 16, y + 16, 7, 3.14, 4.71); g.stroke(); g.fillStyle = '#a9bdcd'; g.beginPath(); g.arc(x + 8, y + 8, 2.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,100,110,.35)'; g.lineWidth = 1; g.strokeRect(x, y, 16, 16); }
    cell((P, x, y, k) => P.win(x + 80, y + 44, 96, 176, { stone: '#d9d2bf', bars: 1, shut: k == 2 ? .3 : 0 }))(P);
  }));
  L.push(facade(P => cell((P, x, y, k) => P.win(x + 82, y + 50, 92, 164, { stone: '#d8d1be', bars: 1, frame: k & 1 ? '#f2efe7' : '#5b3a2a' }))(P))); // 3 reboco antigo
  L.push(facade(P => cell((P, x, y, k) => { P.win(x + 70, y + 66, 116, 116, { stone: '#e4dfd2', shut: k == 1 ? .5 : 0, frame: '#f6f4ee' }); if (k & 1) { P.rect(x + 34, y + 64, 30, 122, '#4b6a55'); P.rect(x + 192, y + 64, 30, 122, '#4b6a55'); } })(P))); // 4 moradia
  L.push(facade(P => { P.rect(0, 0, S, S, '#1b262c', 0); for (let i = 0; i < 9; i++) P.rect(i * 64 - 3, 0, 6, S, '#8f979b'); for (let j = 0; j < 5; j++) P.rect(0, j * 128 - 3, S, j % 2 ? 5 : 34, j % 2 ? '#8f979b' : '#59636a'); })); // 5 vidro
  L.push(facade(P => { const g = P.g; for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? 'rgba(60,60,60,.16)' : 'rgba(255,255,255,.18)'; g.fillRect(i * 8, 0, 4, S); } P.win(40, 40, 432, 70, { n: 6, frame: '#80868a', sill: false }); })); // 6 armazém
  L.push(facade(P => { lines(P); cell((P, x, y) => { P.win(x + 16, y + 70, 224, 110, { n: 3, frame: '#dfe3e2' }); })(P); P.rect(0, 200, S, 34, '#c96b45'); P.rect(0, 456, S, 34, '#c96b45'); })); // 7 escola
  L.push(facade(P => { // 8 lojas
    for (let j = 0; j < 2; j++) { const y = j * W; P.rect(0, y, S, W, '#c9c3b3'); P.rect(12, y + 62, 300, 178, '#3b3d3e'); P.rect(20, y + 70, 180, 162, '#1d262b', 0); P.rect(208, y + 70, 96, 170, '#1d262b', 0); P.rect(328, y + 62, 172, 194, j ? '#8d9296' : '#4d5054'); if (j) { P.g.fillStyle = 'rgba(40,40,40,.4)'; for (let q = 0; q < 190; q += 8) P.g.fillRect(328, y + 62 + q, 172, 2); } else P.rect(338, y + 72, 152, 174, '#1d262b', 0); P.g.fillStyle = 'rgba(0,0,0,.3)'; P.g.fillRect(12, y + 62, 300, 8); }
  }));
  L.push(facade(P => { for (let j = 0; j < 2; j++) { const y = j * W; P.win(300, y + 74, 130, 104, { shut: .6 }); } })); // 9 rés do chão habitado
  L.push(facade(() => { })); // 10 empena cega
  L.push(facade(P => { const g = P.g; g.strokeStyle = 'rgba(100,90,70,.3)'; g.lineWidth = 2; for (let j = 0; j < 12; j++) for (let i = 0; i < 7; i++) g.strokeRect(i * 85 + (j % 2) * 42 - 42, j * 42.7, 85, 42.7); P.win(88, 90, 80, 300, { stone: '#d2c9b2', bars: 1 }); })); // 11 cantaria
  L.push(facade(P => { const g = P.g; for (let j = 0; j < 16; j++) for (let i = 0; i < 20; i++) { const l = 150 + P.r() * 60, x = i * 25.6, y = j * 32; g.fillStyle = `rgb(${l + 34},${l * .56 | 0},${l * .38 | 0})`; g.fillRect(x, y, 25.6, 32); const q = g.createLinearGradient(x, 0, x + 25.6, 0); q.addColorStop(0, 'rgba(40,10,0,.55)'); q.addColorStop(.35, 'rgba(255,220,190,.16)'); q.addColorStop(1, 'rgba(40,10,0,.3)'); g.fillStyle = q; g.fillRect(x, y, 25.6, 32); g.fillStyle = 'rgba(40,12,4,.4)'; g.fillRect(x, y + 28, 25.6, 4); } P.a.fillStyle = '#808080'; P.a.fillRect(0, 0, S, S); })); // 12 telha
  L.push(facade(P => { const g = P.g; g.fillStyle = '#a89f92'; g.fillRect(0, 0, S, S); speck(g, P.r, 14000, ['#978e81', '#b8b0a3', '#8a8176'], 1, 5); g.fillStyle = 'rgba(70,62,54,.3)'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 3, S); P.a.fillStyle = '#808080'; P.a.fillRect(0, 0, S, S); })); // 13 cobertura plana
  L.push(facade(P => { for (let k = 0; k < 4; k++) { const x = (k & 1) * W, y = (k >> 1) * W; P.rect(x, y, W, W, '#d8d1be'); P.g.fillStyle = 'rgba(60,50,36,.4)'; P.g.fillRect(x + 22, y + 11, W - 44, W); pintaPorta(P.g, x + 27, y + 16, W - 54, W - 16, k); P.g.fillStyle = 'rgba(0,0,0,.35)'; P.g.fillRect(x + 27, y + 16, W - 54, 5); } })); // 14 portas da rua
  return arrayTex(L, S);
}
// Portas de entrada: quatro modelos, pintados na mesma folha para a porta da rua e para a que abre.
export function pintaPorta(g, x, y, w, h, k) {
  const cor = ['#6b4022', '#24493d', '#7a2b22', '#3c4650'][k], R = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(x + a * w, y + b * h, c * w, d * h); };
  R(0, 0, 1, 1, cor); for (let i = 0; i < 26; i++) R(i / 26, 0, .012, 1, i % 3 ? 'rgba(0,0,0,.05)' : 'rgba(255,240,210,.06)');
  const painel = (a, b, c, d) => { R(a, b, c, d, 'rgba(0,0,0,.42)'); R(a + .02, b + .008, c - .03, d - .012, cor); R(a + .05, b + .025, c - .1, d - .05, 'rgba(255,235,205,.13)'); }, vidro = (a, b, c, d) => { R(a, b, c, d, 'rgba(0,0,0,.5)'); R(a + .02, b + .01, c - .04, d - .02, '#26343b'); R(a + .06, b + .02, (c - .1) * .4, d - .04, 'rgba(190,215,225,.22)'); };
  if (k === 0) { vidro(.16, .07, .3, .36); vidro(.54, .07, .3, .36); painel(.12, .5, .34, .42); painel(.54, .5, .34, .42); } else if (k === 1) { for (const b of [.06, .37, .68]) { painel(.12, b, .34, .26); painel(.54, b, .34, .26); } } else if (k === 2) { vidro(.2, .06, .6, .2); painel(.14, .32, .72, .26); painel(.14, .64, .72, .29); } else { vidro(.14, .05, .72, .62); R(.14, .22, .72, .012, cor); R(.14, .4, .72, .012, cor); painel(.14, .73, .72, .21); }
  R(.86, .47, .05, .1, '#c9b06a'); R(.8, .5, .11, .014, '#e6d08c'); R(0, .965, 1, .035, 'rgba(210,205,190,.35)');
}
export const LOJAS = ['CAFÉ CENTRAL', 'PADARIA', 'FARMÁCIA', 'TALHO', 'FRUTARIA', 'CABELEIREIRO', 'PASTELARIA', 'PAPELARIA', 'SAPATEIRO', 'MERCEARIA', 'ÓTICA', 'FLORISTA', 'FERRAGENS', 'LAVANDARIA', 'CERVEJARIA', 'TABACARIA'];
export function signTex() {
  const col = [['#5a1f14', '#f6e7c8'], ['#d9a441', '#3a2208'], ['#ffffff', '#138a48'], ['#a3161d', '#fff'], ['#3f8a36', '#fff'], ['#23222b', '#f1b8cf'], ['#f3e3c4', '#7a3b16'], ['#23518f', '#fff'], ['#5b4632', '#fff'], ['#1f6a5a', '#ffe9b0'], ['#e9eef2', '#1d4f8c'], ['#f7dbe5', '#94275a'], ['#e0701c', '#1c1c1c'], ['#bfe1f2', '#174f77'], ['#1c1c1c', '#f2b632'], ['#8c1d2f', '#ffe2a8']];
  return tex(canvas(1024, 1024, g => LOJAS.forEach((t, i) => { const x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = col[i][0]; g.fillRect(x, y, 512, 128); g.strokeStyle = col[i][1]; g.lineWidth = 4; g.strokeRect(x + 10, y + 10, 492, 108); g.fillStyle = col[i][1]; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 74; do { g.font = `700 ${s -= 2}px "Barlow Condensed","Arial Narrow",sans-serif`; } while (g.measureText(t).width > 440); g.fillText(t, x + 256, y + 68); })));
}
const CORG = { c: ['#26262c', '#f5f1e8'], d: ['#c2491d', '#fff'], r: ['#5a1f14', '#f6e7c8'], k: ['#f3e3c4', '#7a3b16'], s: ['#1f6a3a', '#ffe9b0'], f: ['#fff', '#138a48'], e: ['#1d4f8c', '#fff'], b: ['#f7dbe5', '#94275a'], h: ['#23222b', '#f1b8cf'], l: ['#d9a441', '#3a2208'], x: ['#e0701c', '#1c1c1c'], j: ['#e9eef2', '#1d4f8c'], v: ['#23518f', '#fff'] };
export function nomesTex(l, S) { return tex(canvas(S, S, g => { g.scale(S / 2048, S / 2048); l.forEach((q, i) => { const w = 256, x = i % 8 * w, y = Math.floor(i / 8) * 42, c = CORG[q.g] || CORG.v; g.fillStyle = c[0]; g.fillRect(x, y, w, 42); g.fillStyle = c[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 36; do g.font = `700 ${s -= 2}px "Barlow Condensed","Arial Narrow",sans-serif`; while (g.measureText(q.nome).width > w * .9); g.fillText(q.nome, x + w / 2, y + 23); }); })); }
// Tufo de raminhos: cada folha tem nervura, um lado mais claro e brilho próprio.
export function leafTex(kind) {
  const r = rnd(9 + kind), H = [84, 90, 102, 96][kind], S = [44, 32, 38, 36][kind], hsl = (l, s = 1) => `hsl(${H + (r() - .5) * 22},${S * s}%,${l}%)`, lilas = l => `hsl(${256 + (r() - .5) * 18},${27 + r() * 11}%,${l + 32}%)`;
  return tex(canvas(512, 512, g => {
    const folha = (x, y, a, t, l) => {
      g.save(); g.translate(x, y); g.rotate(a);
      if (kind == 2) { g.lineWidth = 1.7; for (let i = 0; i < 9; i++) { g.strokeStyle = hsl(l + (r() - .5) * 9); g.beginPath(); g.moveTo(0, 0); const q = (i - 4) * .27; g.lineTo(Math.cos(q) * t * 1.5, Math.sin(q) * t * 1.5); g.stroke(); } }
      else { const fl = kind === 3 && r() < .72, w = t * [.44, .27, 0, fl ? .5 : .2][kind]; for (const s of [1, -1]) { g.fillStyle = fl ? lilas(l + s * 4) : hsl(l + s * 3.5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(t * .3, w * s * 1.3, t * .75, w * s, t, 0); g.fill(); } g.strokeStyle = hsl(l + 11, .8); g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(t * .92, 0); g.stroke(); }
      g.restore();
    };
    for (let c = 0; c < 3; c++) for (let i = 0; i < [30, 34, 34, 32][kind]; i++) { // três camadas, da sombra para a luz
      const a = r() * 6.283, d = Math.pow(r(), .6) * 165, b = a + (r() - .5) * 1.5, n = 7, q = 9; let x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d; const l = [18, 26, 34][c] + (r() - .5) * 5;
      g.strokeStyle = '#4c4028'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * n * q, y + Math.sin(b) * n * q); g.stroke();
      for (let k = 0; k <= n; k++) { const X = x + Math.cos(b) * k * q, Y = y + Math.sin(b) * k * q, t = [21, 19, 15, 17][kind] * (1.05 - k * .05) * (.85 + r() * .3); if (k == n) folha(X, Y, b, t, l); else folha(X, Y, b + (k % 2 ? 1 : -1) * (.75 + r() * .35), t, l + k * .5); }
    }
  }));
}
export function cascaTex(kind) { // plátano às manchas, oliveira gretada, pinheiro em placas
  const r = rnd(40 + kind); return tex(canvas(256, 256, g => {
    g.fillStyle = ['#cfcac0', '#b9b5ad', '#a89f98', '#b9b5ad'][kind]; g.fillRect(0, 0, 256, 256); const vezes = f => { for (const x of [-256, 0, 256]) for (const y of [-256, 0, 256]) { g.save(); g.translate(x, y); f(); g.restore(); } };
    if (kind == 0) for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, a = 8 + r() * 22, b = 10 + r() * 30, t = r() * .6, l = [62, 74, 88, 96][r() * 4 | 0]; vezes(() => { g.fillStyle = `hsl(${48 + (i % 5) * 6},14%,${l}%)`; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); }); }
    else for (let i = 0; i < [0, 260, 120, 260][kind]; i++) { const x = r() * 256, y = r() * 256, w = kind == 2 ? 9 + r() * 14 : 2 + r() * 5, h = kind == 2 ? 14 + r() * 26 : 20 + r() * 50, l = 55 + r() * 40; vezes(() => { g.fillStyle = `hsl(28,8%,${l}%)`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(20,14,10,.55)'; g.fillRect(x + w, y, 1.6 + kind, h); g.fillRect(x, y + h, w, 1 + kind); }); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,15,10' : '255,250,240'},.12)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 2 + r() * 7); }
  }), { rep: 1 });
}
export const dot = () => tex(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
