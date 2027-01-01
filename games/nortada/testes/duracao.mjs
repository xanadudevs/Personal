// A partida completa e a curta acabam onde devem e trocam de lado a meio: node games/nortada/testes/duracao.mjs
import { novoJogo } from '../../../public/nortada/regras.js';
let maus = 0; const ok = (c, t) => { if (!c) maus++; console.log(c ? 'ok   ' : 'FALHA', t); };
for (const [curta, meta, meio] of [[false, 7, 6], [true, 4, 3]]) for (const quem of ['mare', 'nortada', 'alterna']) { // quem ganha: sempre a mesma equipa de pessoas, ou uma ronda a cada
  const trocas = [], J = novoJogo({ humano: false, curta, ouvir: e => { if (e === 'troca') trocas.push(J.ronda); } }), ini = { mare: J.gente[0], nortada: J.gente[5] }; let n = 0;
  for (let i = 0; i < 60 * 600 && !J.acabou; i++) { if (J.fase === 'vivo') { const g = quem === 'alterna' ? ini[J.ronda % 2 ? 'mare' : 'nortada'] : ini[quem]; for (const p of J.gente) if (p.eq !== g.eq) { p.vivo = false; p.vida = 0; } n = J.ronda; } J.passo(1 / 60); }
  const [a, b] = [J.pontos.mare, J.pontos.nortada], certo = quem === 'alterna' ? J.fim === 'empate' && a === meio && b === meio : Math.max(a, b) === meta && Math.min(a, b) === 0 && J.fim === ini[quem].eq;
  ok(J.acabou && certo && String(trocas) === String(meio + 1), `${curta ? 'curta' : 'completa'}, ganha ${quem}: ${a}-${b} em ${n} rondas, troca à ${trocas}.ª`); }
process.exitCode = maus ? 1 : 0;
