// Pistola: apontar por cima do ombro, tiro com ricochete, carregador e alvos. Arma inventada, sem marca.
import * as T from './three.js';
import { Geo, patch, clamp } from './base.js';
import * as W from './mundo.js';
import { modelos } from './gente.js';
export const arma = { on: 0, mira: 0, balas: 12, rec: 0, esp: 0, coice: 0, tiros: 0, certos: 0, vida: 100, sem: 9 }; const MAX = 12;
let m, clarao, riscos, marcas, alvos, C, nM = 0; const v = new T.Vector3(), d = new T.Vector3(), o = new T.Vector3(), q = new T.Quaternion(), M4 = new T.Matrix4(), mao = new T.Vector3();
export const lista = [];
export function inicia(scene, ctx) {
  C = ctx; const g = new Geo({ color: 3 }), b = (x, y, z, w, h, l, c) => g.box(x, y, z, 0, w / 2, h, l / 2, { color: c }, true), P = [.045, .047, .05], K = [.09, .092, .1];
  b(0, .012, .055, .026, .032, .185, K); b(0, -.006, .05, .022, .02, .15, P); b(0, -.105, -.012, .025, .105, .042, P); b(0, .044, .138, .005, .008, .008, P); b(0, .044, -.028, .014, .008, .008, P); b(0, -.034, .045, .006, .004, .05, P); b(0, -.034, .068, .006, .03, .005, P); b(0, .018, .146, .012, .012, .004, [.01, .01, .01]);
  m = new T.Mesh(g.build(), patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .6 }), 'pistola')); m.visible = false; m.castShadow = true; m.frustumCulled = false; scene.add(m);
  clarao = new T.Mesh(new T.OctahedronGeometry(.075), new T.MeshBasicMaterial({ color: new T.Color(9, 5, 1.6), toneMapped: false, transparent: true, opacity: .9 })); clarao.visible = false; scene.add(clarao);
  riscos = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(48), 3)), new T.LineBasicMaterial({ color: new T.Color(4, 3, 1.4), transparent: true, opacity: .65, toneMapped: false })); riscos.frustumCulled = false; riscos.t = new Array(8).fill(0); riscos.i = 0; scene.add(riscos);
  marcas = new T.InstancedMesh(new T.CircleGeometry(.03, 7), new T.MeshBasicMaterial({ color: 0x0b0b0c, polygonOffset: true, polygonOffsetFactor: -4 }), 60); marcas.count = 0; marcas.frustumCulled = false; scene.add(marcas);
  const a = new Geo({ color: 3 }), cor = [[.9, .88, .82], [.75, .1, .06], [.9, .88, .82], [.75, .1, .06]]; a.box(0, 0, 0, 0, .03, 1.05, .03, { color: [.25, .2, .15] }, true); const ag = a.build(), partes = [ag]; [.36, .27, .18, .09].forEach((r, i) => { const c = new T.CylinderGeometry(r, r, .03 + i * .006, 22).rotateX(Math.PI / 2).translate(0, 1.38, 0), n = c.attributes.position.count; c.setAttribute('color', new T.Float32BufferAttribute(new Array(n).fill(cor[i]).flat(), 3)); partes.push(c); });
  alvos = partes.map(p => { const k = new T.InstancedMesh(p, patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), 'alvo'), 12); k.count = 0; k.castShadow = true; k.frustumCulled = false; scene.add(k); return k; });
}
export function saca(p) { if (!arma.on && (p.sent || p.bus || C.abrigado())) return C.aviso('Aqui dentro não.'); arma.on = arma.on ? 0 : 1; C.som.bip(arma.on ? 210 : 160, .05); if (!arma.on) p.ges = ''; arma.mira = 0; }
export function guarda(p) { if (arma.on) { arma.on = 0; if (p.ges === 'arma') p.ges = ''; } }
export function poeAlvos(l) { lista.length = 0; for (const [x, z, a] of l) lista.push({ x, z, y: W.piso(x, z).y, a, q: 0, t: 0 }); }
const caixa = (c, x, y, z) => { if (y < c.y || y > c.y + (c.L ? 3.1 : 1.5)) return false; const s = Math.sin(c.a), k = Math.cos(c.a), u = (x - c.x) * s + (z - c.z) * k, w = (x - c.x) * k - (z - c.z) * s; return Math.abs(u) < (c.L ? 5.8 : 2.2) && Math.abs(w) < (c.L ? 1.25 : .92); };
// Segue a bala passo a passo: pessoas, alvos, carros, paredes e chão.
export function raio(o, d, max, ig) {
  const pes = C.pessoas(), car = C.carros(o, d, max); let ux = o.x, uz = o.z;
  for (let t = .3; t < max; t += .12) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    for (const p of pes) if (p !== ig && !p.caido && (p.x - x) ** 2 + (p.z - z) ** 2 < .075 && y > p.y && y < p.y + 1.78) return { t, x, y, z, p };
    for (const a of lista) if (!a.q && Math.hypot(a.x - x, a.z - z, a.y + 1.38 - y) < .38) return { t, x, y, z, a };
    for (const c of car) if (c !== ig && caixa(c, x, y, z)) return { t, x, y, z, c };
    const l = W.paredes(x, z); if (l) for (const w of l) { if (y > w[5] || y < w[4]) continue; const ex = w[2] - w[0], ez = w[3] - w[1], s0 = (ux - w[0]) * ez - (uz - w[1]) * ex, s1 = (x - w[0]) * ez - (z - w[1]) * ex; if (s0 * s1 > 0) continue; const f = ((x - w[0]) * ex + (z - w[1]) * ez) / (ex * ex + ez * ez || 1); if (f >= 0 && f <= 1) { const L = Math.hypot(ex, ez) || 1, s = Math.sign(s0) || 1; return { t, x, y, z, w, n: [ez / L * s, 0, -ex / L * s] }; } }
    ux = x; uz = z; if (y < W.piso(x, z, y + 1).y) return { t, x, y, z, n: [0, 1, 0] };
  }
  return { t: max, x: o.x + d.x * max, y: o.y + d.y * max, z: o.z + d.z * max, nada: 1 };
}
export function risca(a, b) { const i = riscos.i = (riscos.i + 1) % 8, p = riscos.geometry.attributes.position; p.setXYZ(2 * i, a.x, a.y, a.z); p.setXYZ(2 * i + 1, b.x, b.y, b.z); p.needsUpdate = true; riscos.t[i] = .06; }
const marca = h => { const i = nM++ % 60; v.set(...h.n); M4.compose(o.set(h.x + h.n[0] * .02, h.y + h.n[1] * .02, h.z + h.n[2] * .02), q.setFromUnitVectors(new T.Vector3(0, 0, 1), v), new T.Vector3(1, 1, 1)); marcas.setMatrixAt(i, M4); marcas.count = Math.min(60, nM); marcas.instanceMatrix.needsUpdate = true; };
export function dispara(cam, p) {
  if (!arma.on || arma.esp > 0 || arma.rec > 0) return null; if (!arma.balas) { arma.rec = 1.5; C.som.bip(130, .06); return null; }
  arma.balas--; arma.tiros++; arma.esp = .2; arma.sem = 0; arma.mira = Math.max(arma.mira, .9); cam.getWorldDirection(d); const ab = (arma.zoom ? .0025 : .011) + clamp((p.v || 0) * .004, 0, .02); d.x += (Math.random() - .5) * ab; d.y += (Math.random() - .5) * ab; d.z += (Math.random() - .5) * ab; d.normalize(); o.copy(cam.position); const av = Math.max(0, (p.x - o.x) * d.x + (p.z - o.z) * d.z + .2); o.addScaledVector(d, av); const h = raio(o, d, 130, p);
  p.a = Math.atan2(d.x, d.z); const s = Math.sin(p.a), c = Math.cos(p.a); mao.set(p.x + s * .74 + c * -.03, p.y + 1.46, p.z + c * .74 + s * .03); risca(mao, h); clarao.position.copy(mao); clarao.scale.setScalar(.7 + Math.random() * .8); clarao.visible = true; clarao.t = .045; arma.coice = 1; C.som.tiro(1); if (!h.nada) { C.po(h.x, h.y, h.z); if (h.n) marca(h); }
  if (h.a) { h.a.q = .01; arma.certos++; C.som.bip(1250, .16); } if (!arma.balas) arma.rec = 1.5; C.tiro(h); return h;
}
export function passo(dt, p, cam, mirar) {
  arma.esp = Math.max(0, arma.esp - dt); arma.sem += dt; arma.coice *= Math.exp(-dt * 11); if (arma.rec) { arma.rec = Math.max(0, arma.rec - dt); if (!arma.rec) { arma.balas = MAX; C.som.bip(300, .06); } } arma.zoom = arma.on && mirar; arma.mira = arma.zoom ? .5 : Math.max(0, arma.mira - dt); if (arma.on && C.abrigado()) guarda(p);
  if (arma.on) p.ges = 'arma'; else if (p.ges === 'arma') p.ges = ''; if (clarao.t !== undefined && (clarao.t -= dt) < 0) clarao.visible = false; let viva = 0; riscos.t.forEach((t, i) => { if (t > 0 && (riscos.t[i] -= dt) <= 0) { const P = riscos.geometry.attributes.position; P.setXYZ(2 * i, 0, -99, 0); P.setXYZ(2 * i + 1, 0, -99, 0); P.needsUpdate = true; } if (riscos.t[i] > 0) viva = 1; }); riscos.visible = !!viva;
  arma.vida = Math.min(100, arma.vida + (arma.dor > 0 ? 0 : dt * 9)); arma.dor = Math.max(0, (arma.dor || 0) - dt);
  for (const a of lista) if (a.q && a.q < 1) a.q = Math.min(1, a.q + dt * 4); alvos.forEach(k => { k.count = lista.length; lista.forEach((a, i) => { const e = new T.Euler(-a.q * 1.5, a.a, 0, 'YXZ'); k.setMatrixAt(i, M4.compose(o.set(a.x, a.y, a.z), q.setFromEuler(e), v.set(1, 1, 1))); }); if (k.count) k.instanceMatrix.needsUpdate = true; });
}
// Segura-se à mão direita, com os ossos já calculados.
export function naMao(p, cam) {
  m.visible = !!arma.on && !p.sent && (p.pz?.g || 0) > .5; if (!m.visible || !p.osso) return; const O = p.osso, J = modelos()[0].juntas, r = J[12], a = J[11], P = [0, 1, 2].map(i => r[i] + (r[i] - a[i]) * .3), h = [0, 4, 8].map(i => O[i] * P[0] + O[i + 1] * P[1] + O[i + 2] * P[2] + O[i + 3]), s = Math.sin(p.a), c = Math.cos(p.a); cam.getWorldDirection(d); const pit = Math.asin(clamp(d.y, -1, 1)) + arma.coice * .22;
  m.position.set(p.x + c * h[0] + s * h[2], p.y + h[1] + .045 + arma.coice * .015, p.z - s * h[0] + c * h[2]); m.rotation.set(-pit, p.a, 0, 'YXZ');
}
