// Oficinas e bombas nos sítios verdadeiros: totem no passeio, lugar pintado na estrada e o que lá se faz.
import * as T from './three.js';
import { patch, Geo, tex, canvas, soltaTela } from './base.js';
import { M, piso } from './mundo.js';
import * as R from './rede.js';
export const lista = []; let C, atual = null, espera = 0;
export function iniciar(scene, ctx) {
  C = ctx; const G = new Geo({ color: 3 }), S = new Geo(), K = new Geo();
  for (const [nome, k, x, z] of M.lojas.oficinas) {
    const r = R.perto(x, z, null, 75, e => e.cls < 7 && !e.priv && !e.deck && !e.link && e.L > 16 && e.hw > 2); if (!r) continue; const e = r.e, s = Math.min(e.L - 7, Math.max(7, r.s)), q = R.em(e, s), l = (x - q[0]) * -q[4] + (z - q[2]) * q[3] > 0 ? 1 : -1, d = e.ow || l, o = R.faixa(e, d, l * d > 0 ? .95 : .05), px = q[0] - q[4] * o, pz = q[2] + q[3] * o; if (lista.some(a => Math.hypot(a.p[0] - px, a.p[2] - pz) < 40)) continue;
    const a = Math.atan2(q[3] * d, q[4] * d), y = piso(px, pz, q[1] + .5).y, i = lista.length, w = l * (e.hw + 1.15), tx = q[0] - q[4] * w, tz = q[2] + q[3] * w, ty = piso(tx, tz, q[1] + 1).y; lista.push({ nome, k, p: [px, y, pz], a });
    const cor = k === 'b' ? [.1, .34, .2] : [.62, .2, .05]; G.box(tx, ty - .2, tz, a, .09, 4.1, .09, { color: [.2, .22, .24] }); G.box(tx, ty + 2.6, tz, a, .78, 1.3, .1, { color: cor }, true);
    const c = Math.cos(a), n = Math.sin(a), v = 1 - (i + 1) / 32; for (const f of [1, -1]) S.quad(...[[-.74, 2.64], [.74, 2.64], [.74, 3.86], [-.74, 3.86]].map(([u, h]) => [tx + f * u * c + f * n * .11, ty + h, tz - f * u * n + f * c * .11]), [f * n, 0, f * c], [[i % 4 / 4, 1 - (Math.floor(i / 4) + 1) / 8], [(i % 4 + 1) / 4, 1 - (Math.floor(i / 4) + 1) / 8], [(i % 4 + 1) / 4, 1 - Math.floor(i / 4) / 8], [i % 4 / 4, 1 - Math.floor(i / 4) / 8]]);
    const P = (u, t) => { const X = px + c * u + n * t, Z = pz - n * u + c * t; return [X, piso(X, Z, y + .5).y + .018, Z]; }, tr = (u0, t0, u1, t1) => { const N = Math.max(1, Math.round(Math.abs(t1 - t0) / 1.2)); for (let j = 0; j < N; j++) { const A = t0 + (t1 - t0) * j / N, B = t0 + (t1 - t0) * (j + 1) / N; K.quad(P(u0, A), P(u1, A), P(u1, B), P(u0, B), [0, 1, 0]); } };
    for (const u of [-1.2, 1.08]) tr(u, -3, u + .12, 3); for (const t of [-3, 2.88]) tr(-1.2, t, 1.2, t + .12); for (let j = -2; j < 3; j++) tr(-.35, j * 1 - .12, .35, j * 1 + .12);
  }
  const mk = (g, m) => { const o = new T.Mesh(g.build(), m); o.frustumCulled = false; scene.add(o); return o; }; mk(G, patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2 }), 'totem')).castShadow = true;
  const t = soltaTela(tex(canvas(1024, 1024, g => lista.forEach((o, i) => { const x = i % 4 * 256, y = Math.floor(i / 4) * 128; g.fillStyle = o.k === 'b' ? '#1c6b41' : '#d8611a'; g.fillRect(x, y, 256, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px "Barlow Condensed",sans-serif'; g.fillText(o.k === 'b' ? 'BOMBA' : 'OFICINA', x + 128, y + 34); let s = 48; do g.font = `700 ${s -= 2}px "Barlow Condensed",sans-serif`; while (g.measureText(o.nome).width > 236); g.fillText(o.nome, x + 128, y + 84); }))));
  mk(S, patch(new T.MeshStandardMaterial({ map: t, roughness: .5 }), 'placaOf', { fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(.08+uNight*.9);' })); mk(K, patch(new T.MeshStandardMaterial({ color: 0xe8742a, roughness: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: T.DoubleSide }), 'lugarOf', { fr: 'roughnessFactor=mix(roughnessFactor,.3,uWet);' })).receiveShadow = true;
}
export const perto = (x, z, k) => lista.filter(o => !k || o.k === k).sort((a, b) => Math.hypot(a.p[0] - x, a.p[2] - z) - Math.hypot(b.p[0] - x, b.p[2] - z))[0];
export function passo(dt, J) {
  const o = J.pe ? null : perto(J.x, J.z), d = o ? Math.hypot(o.p[0] - J.x, o.p[2] - J.z) : 99; if (atual && (d > 9 || o !== atual)) atual = null; espera = d < 4.2 && J.v < .5 && Math.abs(o.p[1] - J.y) < 2 ? espera + dt : 0; if (espera > .35 && atual !== o) { atual = o; balcao(o, J); }
}
export const preco = d => d < .03 ? 0 : Math.round(10 + d * 60);
function balcao(o, J, t) {
  const p = preco(J.dano), n = Math.round(J.dano * 100), fim = ['Seguir viagem', () => C.fecha()], sem = () => balcao(o, J, 'Parece que não tem dinheiro que chegue.'), paga = (v, f) => () => C.paga(v) ? f() : sem();
  if (o.k === 'b') return C.mostra(o.nome, t || (n > 2 ? `Boas! O carro tem ${n}% de estragos.` : (J.suj || 0) > .3 ? 'Boas! Esse carro andou no campo, não?' : 'Boas! O carro está como novo.'), [...(n > 2 ? [['Ver óleo, água e pneus, 8 €', paga(8, () => { J.dano = Math.max(0, J.dano - .3); C.som(); balcao(o, J, J.dano > .03 ? 'Isto ajuda, mas a chapa é com uma oficina.' : 'Está pronto a andar.'); })]] : []), ...((J.suj || 0) > .06 ? [['Lavar o carro, 5 €', paga(5, () => { C.lava(); balcao(o, J, 'Está a levar um banho. Fica a brilhar!'); })]] : []), ['Café e sandes, 3 €', paga(3, () => { C.come(); balcao(o, J, 'Bom proveito!'); })], fim]);
  C.mostra(o.nome, t || (p ? `O carro tem ${n}% de estragos. Arranja-se já.` : 'Esse carro está impecável. Quer mudar a cor?'), [...(p ? [[`Reparar tudo, ${p} €`, paga(p, () => { J.dano = 0; C.som(); balcao(o, J, 'Como novo! Nem se nota.'); })]] : []), ['Pintar de outra cor, 25 €', () => C.mostra(o.nome, 'Que cor vai ser?', [...C.cores.filter(c => c[1] !== J.cor).slice(0, 5).map(([a, c]) => [a, paga(25, () => { C.pinta(c); C.som(); balcao(o, J, 'Ficou uma beleza.'); })]), ['Afinal não', () => balcao(o, J)]])], fim]);
}
