// Treino de tiro, sem ecrã: node games/nortada/testes/treino.mjs
import { novoJogo } from '../../../public/nortada/regras.js'; import * as W from '../../../public/nortada/mundo.js'; let maus = 0; const ok = (c, t) => { if (!c) maus++; console.log(c ? 'ok   ' : 'FALHA', t); };
for (const dif of [0, 1, 2]) for (const [x, z, a] of [[-37, 40, 0], [-41, -98, Math.PI], [2, -14, 1.5], [-84, 33, 3]]) {
  const J = novoJogo({ modo: 'treino', dif }), e = J.eu; Object.assign(e, { x, z, a, y: W.chao(x, z) }); let nasceu = 0, longe = 0, tapado = 0, fora = 0, t = 0, mexe = 0; const ult = new Map();
  for (let i = 0; i < 60 * 30; i++) { J.passo(1 / 60); let n = 0; for (const p of J.gente) if (p.alvo && p.vivo) { n++; if (p.lado) mexe++; if (ult.get(p) !== p.nasce) { ult.set(p, p.nasce); nasceu++; } const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < 5 || d > 46) longe++; if (!W.dentro(W.ARENA, p.x, p.z)) fora++; if (i % 20 === 0 && !W.livre([e.x, J.olho(e), e.z], [p.x, p.y + 1.6, p.z])) tapado++; } t += n; }
  ok(nasceu > 10 && !longe && !fora && !tapado && t / 1800 > 3 && (dif || !mexe) && e.vivo && J.t === 60, `dificuldade ${dif}, em ${x},${z}: ${nasceu} alvos, ${(t / 1800).toFixed(1)} à vista, ${longe + fora + tapado} mal postos`); }
{ const J = novoJogo({ modo: 'treino', equipa: 'nortada' }); J.eu.tiros = 1; for (let i = 0; i < 60 * 62; i++) J.passo(1 / 60); ok(J.fim === 'treino' && J.t < 0 && J.gente.length === 6, 'acaba ao fim de um minuto'); ok(!J.ordena(J.eu, 'A'), 'sem ordens no treino'); }
process.exitCode = maus ? 1 : 0;
