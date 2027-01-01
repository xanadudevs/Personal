// Estrada gasta: remendos, fendas tapadas com alcatrão, tampas, sarjetas, óleo e trilhos dos pneus, alinhados com cada rua.
import { T, patch, rnd, canvas, tex, lerp, Geo } from './base.js';
import { piso, material } from './mundo.js';
import { N, em } from './rede.js';
// Folha com oito desenhos, quatro por linha: remendo, vala, fenda comprida, fenda atravessada, pele gretada, tampa, sarjeta, óleo.
const S = 256;
function folha() {
  const r = rnd(77), c = canvas(S * 4, S * 2, () => {}), g = c.getContext('2d'), em_ = (i, f) => { g.save(); g.translate(i % 4 * S, (i >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); };
  const grao = (x, y, w, h, n, a, b) => { for (let i = 0; i < n; i++) { const l = lerp(a, b, r()) | 0; g.fillStyle = `rgba(${l},${l},${l + 2},.55)`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2); } };
  const risco = (pts, w, cor) => { g.strokeStyle = cor; g.lineCap = g.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { g.lineWidth = w * (.55 + r() * .8); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } };
  const caminho = (x0, y0, x1, y1, n, d) => { let o = 0; return Array.from({ length: n + 1 }, (_, i) => { o = o * .8 + (r() - .5) * d; const t = i / n, k = Math.sin(t * Math.PI) > .02 ? 1 : .3; return [lerp(x0, x1, t) + (y1 === y0 ? 0 : o * k), lerp(y0, y1, t) + (y1 === y0 ? o * k : 0)]; }); };
  const caixa = (m, tom) => { g.beginPath(); const P = []; for (const [a, b] of [[[m, m], [S - m, m]], [[S - m, m], [S - m, S - m]], [[S - m, S - m], [m, S - m]], [[m, S - m], [m, m]]]) for (let i = 0; i < 9; i++) P.push([lerp(a[0], b[0], i / 9) + (r() - .5) * 3, lerp(a[1], b[1], i / 9) + (r() - .5) * 3]); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = `rgba(${tom},${tom},${tom + 2},.86)`; g.fill(); g.save(); g.clip(); grao(0, 0, S, S, 2600, tom - 14, tom + 34); g.restore(); risco([...P, P[0]], 6, 'rgba(26,26,28,.8)'); };
  em_(0, () => caixa(14, 74)); em_(1, () => caixa(20, 92));
  em_(2, () => { risco(caminho(S / 2, -4, S / 2, S + 4, 26, 26), 11, 'rgba(14,14,16,.9)'); });
  em_(3, () => { risco(caminho(0, S / 2, S, S / 2, 26, 22), 12, 'rgba(14,14,16,.9)'); risco(caminho(S * .3, S * .5, S * .42, S, 9, 20), 7, 'rgba(14,14,16,.75)'); });
  em_(4, () => { const P = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) P.push([(i + .2 + r() * .6) * S / 8, (j + .2 + r() * .6) * S / 8]); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) { if (i + a > 7 || j + b > 7 || a + b === 2 && r() < .6) continue; const d = Math.hypot(i - 3.5, j - 3.5) / 4.6, k = Math.max(0, 1 - d * d); if (k > .05) risco([P[j * 8 + i], P[(j + b) * 8 + i + a]], 2.6, `rgba(16,16,17,${.85 * k})`); } });
  em_(5, () => { const m = S / 2; g.fillStyle = 'rgba(28,28,30,.95)'; g.beginPath(); g.arc(m, m, 122, 0, 7); g.fill(); g.fillStyle = '#5a5856'; g.beginPath(); g.arc(m, m, 108, 0, 7); g.fill(); g.strokeStyle = '#2b2a2a'; g.lineWidth = 5; for (const q of [100, 62]) { g.beginPath(); g.arc(m, m, q, 0, 7); g.stroke(); } g.fillStyle = '#34322f'; for (let j = -8; j < 9; j++) for (let i = -8; i < 9; i++) { const x = i * 12 + (j & 1) * 6, y = j * 11; if (Math.hypot(x, y) < 92 && Math.abs(Math.hypot(x, y) - 62) > 8) g.fillRect(m + x - 3.5, m + y - 3, 7, 6); } });
  em_(6, () => { g.fillStyle = 'rgba(70,68,65,.96)'; g.fillRect(6, 6, S - 12, S - 12); g.fillStyle = '#0c0c0d'; for (let i = 0; i < 9; i++) g.fillRect(24 + i * 24, 26, 12, S - 52); });
  em_(7, () => { for (let i = 0; i < 9; i++) { const x = S / 2 + (r() - .5) * 90, y = S / 2 + (r() - .5) * 120, q = 18 + r() * 50, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, 'rgba(12,11,12,.5)'); k.addColorStop(.6, 'rgba(14,13,14,.25)'); k.addColorStop(1, 'rgba(14,13,14,0)'); g.fillStyle = k; g.fillRect(0, 0, S, S); } });
  return tex(c);
}
const CEL = 180;
export function gastar(scene, nivel) {
  const B = new Map(), conta = new Array(9).fill(0); let fora = 0;
  // Um desenho assente no piso, cortado em troços para acompanhar as subidas.
  const poe = (e, s, o, comp, larg, k, vira = false) => {
    const n = Math.max(1, Math.ceil(comp / (k === 8 ? 4 : 2))), F = [], q = [0, 0, 0, 0, 0]; if (s - comp / 2 < .5 || s + comp / 2 > e.L - .5) return false;
    for (let i = 0; i <= n; i++) { em(e, s - comp / 2 + comp * i / n, q); const l = [-1, 1].map(d => { const w = o + d * larg / 2, x = q[0] - q[4] * w, z = q[2] + q[3] * w; return [x, 0, z]; }); for (const p of l) { if (material(p[0], p[2]) !== 0) { fora++; return false; } const h = piso(p[0], p[2], q[1] + .5); if (h.deck) return false; p[1] = h.y + .012; } F.push(l); }
    const X = F[0][0][0], Z = F[0][0][2], c = Math.floor(X / CEL) + ',' + Math.floor(Z / CEL); let G = B.get(c); if (!G) B.set(c, G = new Geo()); const u0 = k < 8 ? k % 4 / 4 + .004 : 0, u1 = k < 8 ? k % 4 / 4 + .246 : 0, v0 = 1 - (k >> 2) / 2 - .008, v1 = v0 - .484;
    const U = (a, b) => k === 8 ? [2 + a, b] : vira ? [lerp(u0, u1, b), lerp(v0, v1, a)] : [lerp(u0, u1, a), lerp(v0, v1, b)];
    for (let i = 0; i < n; i++) G.quad(F[i][0], F[i][1], F[i + 1][1], F[i + 1][0], [0, 1, 0], [U(0, i / n), U(1, i / n), U(1, (i + 1) / n), U(0, (i + 1) / n)]); conta[k]++; return true;
  };
  for (const e of N.E) {
    if (e.cls > 7 || e.deck || e.hw < 2) continue; const r = rnd(e.i * 31 + 5), h = Math.min(e.hw - .5, 5);
    for (let s = 3 + r() * 6; s < e.L - 3; s += 3 + r() * 6) {
      const t = r(), o = (r() * 2 - 1) * h * .75;
      if (t < .2) poe(e, s, o, 1.4 + r() * 3.2, 1.1 + r() * 1.3, 0); else if (t < .29) poe(e, s, o, 5 + r() * 9, .6 + r() * .35, 1);
      else if (t < .53) poe(e, s, o, 4 + r() * 5, 1 + r() * .7, 2); else if (t < .67) poe(e, s, 0, 1.1, Math.min(8, h * 1.9), 3); else if (t < .8) poe(e, s, o, 1.8 + r() * 2, 1.3 + r(), 4); else if (t < .89) poe(e, s, o * .7, .74, .74, 5); else poe(e, s, o * .6, 1.6 + r() * 1.6, 1.1 + r() * .5, 7);
    }
    for (let s = 8 + r() * 14; s < e.L - 5; s += 26 + r() * 20) for (const d of [-1, 1]) { const q = em(e, s); let w = 1; while (w < e.hw + 3 && material(q[0] - q[4] * w * d, q[2] + q[3] * w * d) === 0) w += .1; if (w > 1.8 && w < e.hw + 2.9) poe(e, s, (w - .5) * d, .62, .36, 6, true); }
    if (e.cls < 7) { const v = e.ow ? [0] : [-1, 1], m = e.ow ? 0 : Math.min(1.75, e.hw / 2); for (let s = 4.2; s < e.L - 4; s += 8) for (const d of v) poe(e, s, d * m, 8, 2.2, 8); }
  }
  const m = patch(new T.MeshStandardMaterial({ map: folha(), roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'gasta', {
    fc: 'float gd=length(vViewPosition),tr=step(1.5,vMapUv.x);if(tr>.5){float x=abs(vMapUv.x-2.5)*2.2,b=smoothstep(.34,.1,abs(x-.74));diffuseColor=vec4(vec3(.035),b*(.1+.22*vn(vW.xz*vec2(.35)))*(.7+.5*vn(vW.xz*2.1)));}else diffuseColor.a*=.82+.18*vn(vW.xz*1.7);diffuseColor.a*=smoothstep(95.,50.,gd);if(diffuseColor.a<.01)discard;diffuseColor.rgb*=(1.-.5*luz().r)*(1.-.42*uWet);',
    fr: 'roughnessFactor=mix(tr>.5?.62:dot(diffuseColor.rgb,vec3(.33))<.02?.5:.88,.25,uWet);' });
  const L = []; for (const G of B.values()) { const g = G.build(); g.computeBoundingSphere(); const o = new T.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = .5; scene.add(o); L.push(o); }
  return { conta, fora, m, L, perto(x, z) { for (const o of L) { const s = o.geometry.boundingSphere; o.visible = Math.hypot(s.center.x - x, s.center.z - z) < s.radius + 100; } } };
}
