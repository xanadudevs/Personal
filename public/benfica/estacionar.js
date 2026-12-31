// Estacionar: escolhe um lugar verdadeiro entre carros parados, pinta-o no chão e dá pontos pela precisão.
import * as T from './three.js';
import { wrapA, clamp } from './base.js';
import { piso } from './mundo.js';
import { TIPOS } from './carro.js';
import * as R from './rede.js';
const meio = a => Math.abs(wrapA(a * 2)) / 2; // tanto faz a frente para um lado ou para o outro
const comp = c => (TIPOS[c.tipo] || TIPOS.sedan).L;
// Vizinhos de um carro parado: à frente e atrás (em fila) ou aos lados (em espinha).
function vizinhos(c, l) {
  const s = Math.sin(c.a), k = Math.cos(c.a), v = {}; for (const o of l) { if (o === c || Math.abs(o.x - c.x) > 9 || Math.abs(o.z - c.z) > 9 || meio(o.a - c.a) > .2) continue; const X = o.x - c.x, Z = o.z - c.z, f = X * s + Z * k, d = X * k - Z * s; if (Math.abs(d) < .8) { if (f > 0 && !(v.f < f)) { v.f = f; v.cf = o; } if (f < 0 && !(v.t < -f)) { v.t = -f; v.ct = o; } } else if (Math.abs(f) < 1.2 && Math.abs(d) < 3.6) { if (d > 0) v.e = Math.min(v.e ?? 9, d); else v.d = Math.min(v.d ?? 9, -d); } } return v;
}
export function escolhe(estac, x, z, L) {
  const l = []; for (const c of estac) {
    const D = Math.hypot(c.x - x, c.z - z); if (c.meu || D < 90 || D > 650) continue; const v = vizinhos(c, estac), fila = v.f && v.t, lado = v.e && v.d && !v.f && !v.t; if (!fila && !lado) continue;
    let folga = 6.4; if (fila) { folga = v.f + v.t - comp(v.cf) / 2 - comp(v.ct) / 2; if (folga < L + 1.1) continue; } else if (v.e + v.d < 4.6) continue;
    const r = R.perto(c.x, c.z, null, 9, e => e.cls > 0 && e.cls < 7 && !e.priv && !e.deck && !e.link); if (!r) continue; const m = fila ? (v.f - comp(v.cf) / 2 - v.t + comp(v.ct) / 2) / 2 : 0; l.push({ c, x: c.x + Math.sin(c.a) * m, z: c.z + Math.cos(c.a) * m, a: c.a, fila: !!fila, folga, rua: r.e.nome || 'uma rua aqui perto', D });
  }
  l.sort((a, b) => Math.abs(a.D - 260) - Math.abs(b.D - 260)); return l[Math.random() * Math.min(12, l.length) | 0] || null;
}
let marca = null; const cores = [new T.Color(1.5, .55, .1), new T.Color(.25, 1.5, .45)];
export function pinta(scene, v) {
  if (marca) { scene.remove(marca); marca.geometry.dispose(); marca = null; } if (!v) return; const s = Math.sin(v.a), c = Math.cos(v.a), p = [], P = (u, t) => { const X = v.x + c * u + s * t, Z = v.z - s * u + c * t; return [X, piso(X, Z).y + .035, Z]; }, q = (u0, t0, u1, t1) => { const n = Math.max(1, Math.round((t1 - t0) / .8)); for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n; p.push(...P(u0, a), ...P(u0, b), ...P(u1, a), ...P(u1, a), ...P(u0, b), ...P(u1, b)); } }, H = Math.min(3.2, (v.folga - .3) / 2);
  for (const k of [-1.12, 1]) q(k, -H, k + .12, H); for (const t of [-H, H - .12]) q(-1.12, t, 1.12, t + .12); for (const [a, b, d, e] of [[.24, -.9, .42, .9], [-.42, .72, .24, .9], [-.42, -.05, .24, .13], [-.42, .13, -.24, .72]]) q(a, b, d, e);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); marca = new T.Mesh(g, new T.MeshBasicMaterial({ color: cores[0].clone(), transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); marca.frustumCulled = false; scene.add(marca);
}
// Onde está o carro em relação ao lugar: metros ao lado, metros à frente ou atrás, graus torto.
export function mede(v, J) { const s = Math.sin(v.a), c = Math.cos(v.a), X = J.x - v.x, Z = J.z - v.z, l = Math.abs(X * c - Z * s), f = Math.abs(X * s + Z * c), g = meio(J.a - v.a) * 57.3, bom = l < .75 && f < Math.max(.7, (v.folga - 4.4) / 2) && g < 14; if (marca) { marca.material.color.copy(cores[bom ? 1 : 0]); marca.material.opacity = .6 + .3 * Math.sin(performance.now() * .005); } return { l, f, g, bom }; }
export const pontos = (m, toques, t) => Math.round(clamp(100 - Math.max(0, m.l - .08) * 60 - Math.max(0, m.f - .2) * 22 - Math.max(0, m.g - 1) * 2.2 - toques * 12 - Math.max(0, t - 30) * .5, 5, 100));
export const nota = p => p >= 90 ? 'Perfeito, nem um examinador fazia melhor' : p >= 70 ? 'Bem estacionado' : p >= 45 ? 'Serve, mas ficou torto' : 'Cabe, e é tudo';
