// Trovoada: um clarão suave nas nuvens, às vezes com o raio à vista, e o trovão que chega depois, conforme a distância.
import { T } from './base.js';
const CALMO = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Trovoada {
  constructor(scene) {
    this.N = 64; this.g = new T.BufferGeometry(); this.g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.N * 18), 3));
    this.m = new T.Mesh(this.g, new T.MeshBasicMaterial({ color: new T.Color(5, 5.6, 7.5), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, fog: false })); this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); this.luz = 0; this.t = 99; this.espera = 4; this.sons = []; this.n = 0;
  }
  // Raio em degraus, com dois ou três ramos, virado para quem vê.
  risca(x, z, fx, fz, y) {
    const p = this.g.attributes.position.array.fill(0), d = Math.hypot(x - fx, z - fz), rx = (z - fz) / d, rz = -(x - fx) / d; let k = 0; const w = d * .0021;
    const ramo = (u, h, fim, n, e, inc) => { for (let i = 0; i < n && k < this.N; i++) { const U = u + inc * d * .02 + (Math.random() - .5) * d * .045, H = h - (h - fim) / (n - i), a = e * (1 - i / n * .5), b = e * (1 - (i + 1) / n * .5), P = (o, q) => [x + rx * o, q, z + rz * o]; p.set([...P(u - a, h), ...P(u + a, h), ...P(U + b, H), ...P(u - a, h), ...P(U + b, H), ...P(U - b, H)], k++ * 18); if (e === w && i > 2 && Math.random() < .28) ramo(U, H, H - (h - fim) * (.3 + Math.random() * .3), 6, e * .45, Math.random() < .5 ? 1 : -1); u = U; h = H; } };
    ramo(0, y + d * .62, y - 5, 18, w, 0); this.g.attributes.position.needsUpdate = true;
  }
  cai(foco, cam) { // quase sempre à frente de quem vê, para se dar por ele
    const a = Math.atan2(cam.x, cam.z) + (Math.random() - .5) * (Math.random() < .75 ? 1.1 : 6.28), d = 260 + Math.random() ** 1.5 * 1500; this.d = d; this.t = 0; this.n++; this.raio = d < 1300; this.f = 1 - d / 2600; if (this.raio) this.risca(foco.x + Math.sin(a) * d, foco.z + Math.cos(a) * d, foco.x, foco.z, foco.y || 0); this.sons.push([d / 340, d]);
  }
  // Um só clarão e um eco mais fraco: nunca pisca depressa.
  passo(dt, forca, foco, cam, troa) {
    if (forca > .7) { this.espera -= dt; if (this.espera <= 0) { this.espera = 7 + Math.random() * 13; this.cai(foco, cam); } } this.t += dt; const t = this.t, e = t < .07 ? t / .07 : Math.exp(-(t - .07) * 5), r = t > .42 ? .45 * Math.min(1, (t - .42) / .08) * Math.exp(-Math.max(0, t - .5) * 4.5) : 0;
    this.luz = t < 2.5 ? Math.max(e, r) * this.f * (CALMO ? .2 : 1) : 0; this.m.visible = !!this.raio && t < .55; this.m.material.opacity = Math.max(e, r * .8);
    for (let i = this.sons.length - 1; i >= 0; i--) if ((this.sons[i][0] -= dt) <= 0) troa(this.sons.splice(i, 1)[0][1]);
  }
}
