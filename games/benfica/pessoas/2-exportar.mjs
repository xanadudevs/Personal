// Junta as pessoas num só ficheiro binário, com duas versões de cada uma: ao perto e ao longe.
// Uso: node 2-exportar.mjs <pasta de 1-corpos.py> <public/benfica> ; precisa de meshoptimizer (npm) em NODE_PATH ou na pasta indicada em MESHOPT
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const [, , DE, PARA] = process.argv, { MeshoptSimplifier: S } = await import(pathToFileURL(path.join(process.env.MESHOPT, 'meshoptimizer/meshopt_simplifier.module.js'))); await S.ready; S.useExperimentalFeatures = true;
const nomes = Object.keys(JSON.parse(fs.readFileSync(new URL('./pessoas.json', import.meta.url)))), META = [], BUF = []; let off = 0;
// triângulos por material: pele, roupa, sapatos, cabelo, olhos
const ALVO = { tu: [[6500, 5996, 1500, 3536, 172], [900, 1300, 260, 900, 60]], outro: [[3200, 3600, 700, 2400, 172], [520, 1050, 200, 760, 40]] };
for (const n of nomes) {
  const j = JSON.parse(fs.readFileSync(`${DE}/${n}.json`)), nv = j.pos.length / 3, P = new Float32Array(j.pos), A = new Float32Array(nv * 5); for (let i = 0; i < nv; i++) { A.set(j.nor.slice(3 * i, 3 * i + 3), 5 * i); A.set(j.uv.slice(2 * i, 2 * i + 2), 5 * i + 3); }
  const corta = (idx, alvos) => alvos.flatMap((q, m) => { const t = []; for (let i = 0; i < idx.length; i += 3) if (j.mat[idx[i]] === m) t.push(idx[i], idx[i + 1], idx[i + 2]); if (t.length <= q * 3) return t; return [...S.simplifyWithAttributes(new Uint32Array(t), P, 3, A, 5, [.25, .25, .25, .6, .6], null, q * 3, .06)[0]]; });
  const [a0, a1] = ALVO[n] || ALVO.outro, I0 = corta(j.tri, a0), I1 = corta(I0, a1), mapa = new Map(), usa = i => { let k = mapa.get(i); if (k === undefined) mapa.set(i, k = mapa.size); return k; }, J1 = I1.map(usa), J0 = I0.map(usa), N = mapa.size;
  const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const i of mapa.keys()) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[3 * i + k]); mx[k] = Math.max(mx[k], P[3 * i + k]); }
  const b = Buffer.alloc(N * 24 + (J0.length + J1.length) * 2 + ((J0.length + J1.length) % 2 ? 2 : 0)); let o = 0; for (const i of mapa.keys()) { for (let k = 0; k < 3; k++) b.writeUInt16LE(Math.round((P[3 * i + k] - mn[k]) / (mx[k] - mn[k]) * 65535), o + 2 * k); b.writeUInt16LE(j.mat[i], o + 6); for (let k = 0; k < 3; k++) b.writeInt8(Math.round(j.nor[3 * i + k] * 127), o + 8 + k); for (let k = 0; k < 2; k++) b.writeUInt16LE(Math.round(Math.min(1, Math.max(0, j.uv[2 * i + k])) * 65535), o + 12 + 2 * k); let s = 0; for (let k = 0; k < 3; k++) { b.writeUInt8(j.osso[3 * i + k], o + 16 + k); const w = k === 2 ? 255 - s : Math.min(255 - s, Math.round(j.peso[3 * i + k] * 255)); s += w; b.writeUInt8(w, o + 20 + k); } o += 24; }
  for (const i of [...J0, ...J1]) { b.writeUInt16LE(i, o); o += 2; }
  META.push({ nome: n, nv: N, off, n0: J0.length, n1: J1.length, mn, mx, juntas: j.juntas, sola: j.sola, tinta: j.tinta, mulher: j.mulher }); BUF.push(b); off += b.length; console.log(n, N, 'vértices', J0.length / 3, 'e', J1.length / 3, 'triângulos', b.length >> 10, 'KB');
}
let h = Buffer.from(JSON.stringify(META)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); fs.writeFileSync(`${PARA}/pessoas.bin`, Buffer.concat([n, h, ...BUF]));
