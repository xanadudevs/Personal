// Árvores, candeeiros, semáforos, paragens e ecopontos que vão abaixo quando se bate com força suficiente.
import { T, U, clamp, tex, canvas } from './base.js';
import { M, terra, paredes } from './mundo.js';
import { Grupo, corMat } from './objetos.js';
const Y = new T.Vector3(0, 1, 0), q0 = new T.Quaternion(), q1 = new T.Quaternion(), ex = new T.Vector3(), p0 = new T.Vector3(), s0 = new T.Vector3(), m0 = new T.Matrix4(), PRETO = new T.Color(0, 0, 0);
export const MAX = 36;
export class Quedas {
  constructor(scene, ren, arv, cand, mob) {
    this.mob = mob; this.ren = ren; this.arv = arv; this.cand = cand; this.l = []; this.obst = []; this.muda = true; const g = (o, mat, n) => new Grupo(scene, o.m.geometry, mat || o.m.material, n, { sombra: 1 });
    this.t = arv.t.map(([a, b]) => [g(a, null, MAX), g(b, null, MAX)]); const apagado = corMat('posteCaido', { apagado: 1 }); this.p = cand.g.map(o => g(o, apagado, MAX));
    const f = new T.PlaneGeometry(.15, .1); this.folhas = new T.InstancedMesh(f, new T.MeshLambertMaterial({ color: 0x6b8c3c, side: T.DoubleSide }), 170); this.folhas.frustumCulled = false; this.folhas.count = 0; scene.add(this.folhas); this.f = [];
  }
  // Velocidade de embate (m/s) a partir da qual cede; as árvores grandes aguentam mais.
  limite(q) { return q.mob ? { sem: 5, bus: 7.5, eco: 3.6 }[q.mob] : q.arv ? [7.5, 7.5, 9, 7.5][q.k] * (.7 + .3 * q.s) : q.k ? 6.5 : 5; }
  derruba(q, dx, dz, v) {
    if (q.mob) return this.tomba(q, dx, dz, v); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = q.arv ? this.arv.y[q.i] : this.cand.y[q.i], H = q.arv ? [8, 9, 12, 8][q.k] * q.s : [6.4, 10.4][q.k], [fim, ux, uz] = this.lado(q, dx, dz, y, H), o = { ...q, y, H, dx: ux, dz: uz, a: 0, w: clamp(v * .05, .25, 1.1), t: 0, fim, quieto: false }; if (this.l.length >= MAX) this.levanta(this.l[0]);
    if (q.arv) { this.arv.fora.add(q.i); this.solta(o, 34, .5); } else { this.cand.fora.add(q.i); this.apaga(q.i); } this.l.push(o); this.muda = true; this.obstaculos(); return o;
  }
  // Os abrigos só tombam para a frente ou para trás; os ecopontos e os semáforos, para onde o carro os leva.
  tomba(q, dx, dz, v) {
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let L = [this.pouso(q, dx, dz, q.y, q.H), dx, dz]; if (q.mob === 'sem') L = this.lado(q, dx, dz, q.y, q.H);
    if (q.mob === 'bus') { const s = Math.sin(q.ang), c = Math.cos(q.ang), m = dx * s + dz * c < 0 ? -1 : 1; L = [this.pouso(q, s * m, c * m, q.y, q.H), s * m, c * m]; }
    const o = { ...q, base: q, dx: L[1], dz: L[2], a: 0, w: clamp(v * .09, .5, 1.7), t: 0, fim: L[0], quieto: false }; if (this.l.length >= MAX) this.levanta(this.l[0]); q.caido = 1; if (q.luz) q.luz.caido = 1; this.l.push(o); this.muda = true; this.obstaculos(); return o;
  }
  // Cai para a frente do embate mas um pouco ao lado do carro, e para onde houver espaço.
  lado(q, dx, dz, y, H) {
    const m = Math.random() < .5 ? -1 : 1; let b; for (const g of [.6, -.6, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const c = Math.cos(g * m), s = Math.sin(g * m), ux = dx * c + dz * s, uz = dz * c - dx * s, f = this.pouso(q, ux, uz, y, H); if (!b || f > b[0] + .15) b = [f, ux, uz]; if (f > 1.25) break; } return b;
  }
  // Ângulo em que fica: deitado no chão, amparado pela copa ou encostado a uma parede.
  pouso(q, dx, dz, y, H) {
    const R = q.arv ? [1.5, 1.2, 1.7, 1.5][q.k] * q.s : q.mob ? 0 : .12, inc = Math.atan2(terra(q.x + dx * H * .8, q.z + dz * H * .8) - y, H * .8); let a = Math.PI / 2 - inc - Math.asin(clamp(R / (H * .75), 0, .5));
    for (let d = .5; d < H; d += .25) { const l = paredes(q.x + dx * d, q.z + dz * d); if (!l) continue; let h = 0; for (const w of l) { if (w[4] > y + H) continue; const ax = w[2] - w[0], az = w[3] - w[1], t = clamp(((q.x + dx * d - w[0]) * ax + (q.z + dz * d - w[1]) * az) / (ax * ax + az * az || 1), 0, 1); if (Math.hypot(q.x + dx * d - w[0] - ax * t, q.z + dz * d - w[1] - az * t) < .2) h = Math.max(h, w[5] - y); } if (h < .4) continue; const e = Math.max(.3, d - R * .6), n = Math.hypot(e, h) > H ? Math.asin(clamp(e / H, 0, 1)) : Math.atan2(e, h); a = Math.min(a, n); break; }
    return clamp(a, .12, 1.75);
  }
  passo(dt, foco) {
    for (const o of this.l) {
      o.t += dt; if (o.quieto) continue; this.muda = true; o.w += 14.7 / o.H * Math.sin(Math.max(.04, o.a)) * dt; o.a += o.w * dt;
      if (o.a >= o.fim) { o.a = o.fim; if (!o.bateu) { o.bateu = 1; this.caiu?.(o); if (o.arv) this.solta(o, 60, .95); } o.w *= -(o.arv ? .22 : .14); if (Math.abs(o.w) < .06) { o.w = 0; o.quieto = true; } }
    }
    for (let i = this.l.length - 1; i >= 0; i--) { const o = this.l[i]; if (o.t > 45 && Math.hypot(o.x - foco.x, o.z - foco.z) > 330) this.levanta(o); } // longe da vista, a junta de freguesia repõe
    for (let i = this.f.length - 1; i >= 0; i--) { const f = this.f[i]; f.t += dt; const k = Math.exp(-dt * 1.6); f.vx *= k; f.vz *= k; f.vy = Math.max(-1.3, f.vy - 5 * dt); if (f.y > f.c) { f.x += (f.vx + Math.sin(f.t * 5 + f.r) * .6) * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += dt * 4; } if (f.t > 9) this.f.splice(i, 1); }
  }
  obstaculos() { this.obst.length = 0; for (const o of this.l) for (let d = .5; d < Math.max(1, o.H * .95 * Math.sin(o.fim)); d += 2.2) this.obst.push({ x: o.x + o.dx * d, z: o.z + o.dz * d, y: o.y, a: 0, v: 0, pau: 1 }); }
  levanta(o) { this.l.splice(this.l.indexOf(o), 1); if (o.mob) { o.base.caido = 0; if (o.luz) o.luz.caido = 0; this.mob.poe(o, m0.compose(p0.set(o.x, o.y, o.z), q0.setFromAxisAngle(Y, o.ang), s0.setScalar(1))); this.volta?.(o); this.obstaculos(); return; } (o.arv ? this.arv : this.cand).fora.delete(o.i); if (!o.arv) this.acende(o.i); this.volta?.(o); this.muda = true; this.obstaculos(); }
  solta(o, n, k) { for (let i = 0; i < n && this.f.length < 170; i++) { const h = o.H * (.45 + Math.random() * .5), r = Math.random() * 6.28, s = Math.sin(o.a), c = Math.cos(o.a), R = Math.random() * 2; const x = o.x + o.dx * h * s + Math.cos(r) * R, z = o.z + o.dz * h * s + Math.sin(r) * R; this.f.push({ x, y: o.y + h * c + .4 + Math.random(), z, vx: o.dx * 2 * k + (Math.random() - .5) * 4, vy: Math.random() * 2.5 * k, vz: o.dz * 2 * k + (Math.random() - .5) * 4, t: Math.random() * 2, r, c: terra(x, z) + .12 }); } }
  // Trava quem passa por cima do que está caído: 0 se nada, senão a altura do tronco.
  sobre(x, z, y) { let m = 0; for (const o of this.l) { if (!o.quieto || o.a < 1.05 || Math.abs(o.y - y) > 2.5) continue; const u = clamp((x - o.x) * o.dx + (z - o.z) * o.dz, 0, o.H * .95); if (Math.hypot(x - o.x - o.dx * u, z - o.z - o.dz * u) < (o.arv ? 1.05 : o.mob && o.mob !== 'sem' ? 1.2 : .8)) m = Math.max(m, o.arv || o.mob === 'bus' ? .3 : o.mob === 'eco' ? .4 : .1); } return m; }
  desenha() {
    if (this.muda) { this.muda = false; for (const g of [...this.t.flat(), ...this.p]) g.zero(); for (const o of this.l) { if (o.mob) { const s = Math.sin(o.a), k = o.w2 * (1 - Math.cos(o.a)); q0.setFromAxisAngle(ex.set(o.dz, 0, -o.dx), o.a).multiply(q1.setFromAxisAngle(Y, o.ang)); this.mob.poe(o, m0.compose(p0.set(o.x + o.dx * k, o.y + o.w2 * s, o.z + o.dz * k), q0, s0.setScalar(1))); continue; } q0.setFromAxisAngle(ex.set(o.dz, 0, -o.dx), o.a).multiply(q1.setFromAxisAngle(Y, o.ang)); m0.compose(p0.set(o.x, o.y + (o.arv ? 0 : .09 * Math.sin(o.a)), o.z), q0, s0.setScalar(o.s)); for (const g of o.arv ? this.t[o.k] : [this.p[o.k]]) { if (g.n >= g.max) continue; g.m.setMatrixAt(g.n, m0); if (o.arv && g === this.t[o.k][1]) g.m.setColorAt(g.n, o.cor); g.n++; } } for (const g of [...this.t.flat(), ...this.p]) g.fim(); }
    const n = this.folhas; if (this.f.length || n.count) { this.f.forEach((f, i) => { q0.setFromAxisAngle(ex.set(Math.sin(f.r), .5, Math.cos(f.r)).normalize(), f.r); n.setMatrixAt(i, m0.compose(p0.set(f.x, f.y, f.z), q0, s0.setScalar(f.t > 8 ? 9 - f.t : 1))); }); n.count = this.f.length; n.instanceMatrix.needsUpdate = true; }
  }
  // Um candeeiro caído apaga-se, e a sua mancha de luz sai do mapa de iluminação.
  apaga(i) { const p = this.cand.pts.geometry.attributes.position; this.cand.guarda ??= new Map(); this.cand.guarda.set(i, [p.getX(i), p.getY(i), p.getZ(i)]); p.setXYZ(i, 0, -999, 0); p.needsUpdate = true; this.mancha(i); }
  acende(i) { const p = this.cand.pts.geometry.attributes.position, g = this.cand.guarda.get(i); p.setXYZ(i, ...g); p.needsUpdate = true; this.cand.guarda.delete(i); this.mancha(i); }
  mancha(i) {
    const t = U.uLuz.value, im = t?.image; if (!im?.width) return; const A = M.lampA, b = A[5 * i + 3], s = b ? 2.2 : 1.5, W = 2 * U.uWorld.value.x, k = im.width / W, X = (A[5 * i] + Math.sin(A[5 * i + 2]) * s + W / 2) * k, Z = (A[5 * i + 1] + Math.cos(A[5 * i + 2]) * s + U.uWorld.value.y) * k, R = Math.ceil((b ? 24 : 17) * k), x = clamp(Math.round(X - R), 0, im.width - 2 * R), z = clamp(Math.round(Z - R), 0, im.height - 2 * R);
    const c = canvas(2 * R, 2 * R, g => { g.drawImage(im, x, z, 2 * R, 2 * R, 0, 0, 2 * R, 2 * R); const d = g.getImageData(0, 0, 2 * R, 2 * R), D = d.data; for (const [n] of this.cand.guarda) { const bb = A[5 * n + 3], ss = bb ? 2.2 : 1.5, nx = (A[5 * n] + Math.sin(A[5 * n + 2]) * ss + W / 2) * k - x, nz = (A[5 * n + 1] + Math.cos(A[5 * n + 2]) * ss + U.uWorld.value.y) * k - z, r = (bb ? 24 : 17) * k; if (Math.abs(nx - R) > 2 * r || Math.abs(nz - R) > 2 * r) continue; for (let v = 0; v < 2 * R; v++) for (let u = 0; u < 2 * R; u++) { const e = Math.hypot(u - nx, v - nz) / r; if (e < 1) D[(v * 2 * R + u) * 4 + 1] *= e * e * (3 - 2 * e); } } g.putImageData(d, 0, 0); });
    const n = tex(c, { lin: 1 }); n.colorSpace = t.colorSpace; n.format = t.format; n.flipY = t.flipY; this.ren.copyTextureToTexture(n, t, null, new T.Vector2(x, t.flipY ? im.height - z - 2 * R : z)); n.dispose();
  }
}
