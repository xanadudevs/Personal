// Nortada: comando de consola (disposição normal dos browsers). Lê os botões e os manípulos; o jogo decide o que fazer.
export const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VER: 8, MENU: 9, L3: 10, R3: 11, CIMA: 12, BAIXO: 13, ESQ: 14, DIR: 15 };
const antes = []; let ultimo = null, repete = 0;
export const estado = { ligado: false, usado: false, mx: 0, my: 0, ox: 0, oy: 0, b: [], novo: [], largou: [], nav: '' };
const zona = (x, y, z = .16) => { const d = Math.hypot(x, y); if (d < z) return [0, 0]; const k = Math.min(1, (d - z) / (1 - z)) / d; return [x * k, y * k]; }; // folga ao centro, para o manípulo gasto não andar sozinho
export function le(dt) {
  const e = estado, l = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected && g.mapping === 'standard') : [];
  const mexe = g => g.buttons.some(b => b.pressed) || g.axes.slice(0, 4).some(a => Math.abs(a) > .35), g = l.find(mexe) || l.find(g => g.index === ultimo) || l[0];
  if (!g) { if (e.ligado) { e.largou = e.b.map(Boolean); e.b = []; e.novo = []; e.mx = e.my = e.ox = e.oy = 0; e.nav = ''; antes.length = 0; } else e.largou = []; const caiu = e.ligado; e.ligado = e.usado = false; return caiu; }
  ultimo = g.index; e.ligado = true; if (mexe(g)) e.usado = true; e.b = g.buttons.map((b, i) => i === B.RT || i === B.LT ? b.value > .35 || b.pressed && !b.value : b.pressed); e.novo = e.b.map((v, i) => v && !antes[i]); e.largou = e.b.map((v, i) => !v && !!antes[i]); e.b.forEach((v, i) => { antes[i] = v; });
  [e.mx, e.my] = zona(g.axes[0] || 0, g.axes[1] || 0); [e.ox, e.oy] = zona(g.axes[2] || 0, g.axes[3] || 0, .12);
  // Direção para os menus, com repetição enquanto se segura
  const d = e.b[B.CIMA] || e.my < -.6 ? 'cima' : e.b[B.BAIXO] || e.my > .6 ? 'baixo' : e.b[B.ESQ] || e.mx < -.6 ? 'esq' : e.b[B.DIR] || e.mx > .6 ? 'dir' : ''; if (d !== e.dir) { e.dir = e.nav = d; repete = .42; } else { repete -= dt; if (d && repete <= 0) { e.nav = d; repete = .13; } else e.nav = ''; }
  return false;
}
// Passa o foco para o botão mais perto nessa direção, dentro da janela que está aberta
export function navega(raiz, dir) {
  const l = [...raiz.querySelectorAll('button, summary, input, a[href], [tabindex="0"]')].filter(e => !e.disabled && e.offsetWidth), a = document.activeElement; if (!l.length) return; if (!l.includes(a)) { const p = raiz.querySelector('.ir:not([hidden])') || l[0]; p.focus({ focusVisible: true }); p.scrollIntoView({ block: 'nearest' }); return; }
  if (a.type === 'range' && (dir === 'esq' || dir === 'dir')) { a[dir === 'dir' ? 'stepUp' : 'stepDown'](Math.max(1, Math.round((a.max - a.min) / a.step / 20))); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (a.scrollHeight > a.clientHeight + 4 && a.tabIndex === 0 && a.tagName === 'DIV' && (dir === 'cima' && a.scrollTop > 0 || dir === 'baixo' && a.scrollTop + a.clientHeight < a.scrollHeight - 2)) { a.scrollTop += dir === 'baixo' ? 90 : -90; return; }
  const r = a.getBoundingClientRect(), v = dir === 'cima' || dir === 'baixo', s = dir === 'cima' || dir === 'esq' ? -1 : 1; let m = null, md = 1e9;
  for (const e of l) { if (e === a) continue; const q = e.getBoundingClientRect(), frente = s > 0 ? (v ? q.top - r.bottom : q.left - r.right) : (v ? r.top - q.bottom : r.left - q.right); if (frente < -6) continue; const lado = v ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom), centro = v ? Math.abs(q.left - r.left) : Math.abs(q.top - r.top); if (!v && lado > 0) continue; const d = Math.max(0, frente) + lado * 3 + centro * .05; if (d < md) { md = d; m = e; } }
  if (m) { m.focus({ focusVisible: true }); m.scrollIntoView({ block: 'nearest' }); }
}
