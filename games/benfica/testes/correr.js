// Testes do Volta a Benfica num browser sem ecrã. Uso: node correr.js [nome...]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '../../../public/benfica'), piloto = fs.readFileSync(path.join(__dirname, 'piloto.js'), 'utf8');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };
const etapa = k => ['semtransito', `const l=(SERV.volta.ini(),estado().serv.l),k=${k},s=estado().serv,r=R.rota(l[k-1].p[0],l[k-1].p[2],l[k].p[0],l[k].p[2]),a=r.p[0],b=r.p.find(q=>Math.hypot(q[0]-a[0],q[2]-a[2])>4);colocar(a[0],a[2],Math.atan2(b[0]-a[0],b[2]-a[2]));s.f=1;s.cr=0;s.i=k;ir(l[k]);poe({auto:piloto(13)});let t=0;while(t<200&&s.i===k&&estado().serv){simular(1/30);poe({alerta:0});t+=1/30}return[s.i>k,l[k].n+' em '+(t|0)+' s']`];
const T = {
  rotas: ['semtransito', `let n=0,mau=0;const P=M.marks;for(const a of P)for(const b of P)if(a!==b){n++;if(!R.rota(a[1],a[2],b[1],b[2]))mau++}return[mau===0,n+' rotas, '+mau+' sem caminho']`],
  faixas: ['semtransito', `let n=0,tot=0;for(const e of R.N.E){if(e.cls>7)continue;for(const d of e.ow?[e.ow]:[1,-1])for(let s=1;s<e.L-1;s+=2){const q=R.em(e,s),o=R.faixa(e,d,.5),x=q[0]-q[4]*o,z=q[2]+q[3]*o;tot++;const y=W.piso(x,z,q[1]+.4).y,l=W.paredes(x,z);if(l)for(const w of l){if(y>w[5]-.3||y+1.2<w[4])continue;const dx=w[2]-w[0],dz=w[3]-w[1],t=Math.max(0,Math.min(1,((x-w[0])*dx+(z-w[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-w[0]-dx*t,z-w[1]-dz*t)<.75){n++;break}}}}return[n<=5,tot+' pontos, '+n+' tapados']`],
  postais: ['semtransito', `const f=[];poe({auto:()=>[0,0,0]});for(const m of M.marks){SERV.volta.ini();document.getElementById('bD').click();const r=R.perto(m[1],m[2],null,300,e=>e.pr),q=R.em(r.e,r.s);colocar(q[0],q[2],0);for(let i=0;i<20;i++)simular(1/30);if(!G.postais.includes(m[0]))f.push(m[0]+' a '+(r.d|0)+' m')}return[!f.length,(M.marks.length-f.length)+' de '+M.marks.length+' da estrada; faltam: '+(f.join(', ')||'nenhum')]`],
  borda: ['semtransito', `let mau=0;poe({auto:()=>[0,1,0]});for(const [x,z] of [[1749,0],[-1750,300],[0,1302],[0,-1302],[1750,1290],[-1750,-1290]]){colocar(x,z,0);simular(1/30);const y=W.piso(J.x,J.z,J.y+.5).y;if(Math.abs(J.x)>1746||Math.abs(J.z)>1297||Math.abs(J.y-y)>.8)mau++}return[!mau,mau+' saídas do mapa']`],
  transito: ['', `poe({auto:()=>[0,0,1]});for(let i=0;i<1500;i++)simular(1/30);const a=estado().tran,p=a.filter(c=>c.par>10).length,c=a.filter((c,i)=>a.some((d,j)=>j>i&&Math.hypot(c.x-d.x,c.z-d.z)<2)).length,v=a.reduce((s,c)=>s+c.v,0)/a.length;return[a.length>8&&!p&&!c&&v>3,a.length+' carros a '+v.toFixed(1)+' m/s, '+p+' parados, '+c+' sobrepostos']`],
  policia: ['', `poe({auto:()=>[0,0,1],alerta:2.5});M.marks.forEach(m=>G.postais.push(m[0]));G.dinheiro=500;let t=0;while(t<90&&G.dinheiro===500){simular(1/30);t+=1/30}return[G.dinheiro<500,'multa aos '+(t|0)+' s']`],
  conduzir: ['semtransito', `const e=R.N.E.filter(e=>e.cls===0&&!e.deck&&e.L>150&&e.p.every(p=>Math.abs(p[0])<1500&&Math.abs(p[2])<1100)).sort((a,b)=>b.L-a.L)[0],q=R.em(e,5);colocar(q[0],q[2],Math.atan2(q[3],q[4]));poe({auto:()=>[0,1,0]});let a=0;while(J.v<27.8&&a<20){simular(1/60);a+=1/60}const s=[J.x,J.z];poe({auto:()=>[0,0,1]});let b=0;while(J.v>.3&&b<9){simular(1/60);b+=1/60}const d=Math.hypot(J.x-s[0],J.z-s[1]);return[a>4&&a<8&&d>30&&d<50,'0-100 em '+a.toFixed(1)+' s, 100-0 em '+d.toFixed(0)+' m']`],
  pe: ['semtransito', `poe({auto:()=>[0,0,0]});for(let i=0;i<30;i++)simular(1/30);sairEntrar();const f=J.pe;dispatchEvent(new KeyboardEvent('keydown',{key:'w'}));for(let i=0;i<90;i++)simular(1/30);dispatchEvent(new KeyboardEvent('keyup',{key:'w'}));const d=Math.hypot(Pe.x-J.x,Pe.z-J.z);Pe.x=J.x+Math.cos(J.a)*1.6;Pe.z=J.z-Math.sin(J.a)*1.6;sairEntrar();return[f&&d>2&&!J.pe,'andou '+d.toFixed(1)+' m e voltou ao carro']`],
  servicos: ['semtransito', `const o=[];for(const k of ['entrega','passageiro']){const d=G.dinheiro;SERV[k].ini();poe({auto:()=>[0,0,0]});for(let v=0;v<2;v++){const a=estado().alvo;colocar(a.p[0],a.p[2],0);for(let i=0;i<40&&estado().alvo===a;i++)simular(1/30)}o.push(!estado().serv&&G.dinheiro>d)}return[o.every(Boolean),'entrega '+o[0]+', boleia '+o[1]]`],
};
for (let k = 1; k < 8; k++) T['volta' + k] = etapa(k);
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'text/plain' }); r.end(d); }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/index.html?dbg&ja&q=0&h=12&`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const nomes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(T), fila = [...nomes]; let maus = 0;
  const um = async () => {
    for (let n; (n = fila.shift());) {
      const c = await b.newContext({ viewport: { width: 320, height: 200 } }), p = await c.newPage(), erros = []; p.setDefaultTimeout(120000); p.on('pageerror', e => erros.push(e.message)); let r;
      try { await p.addInitScript(() => { window.__pausa = 1; }); await p.goto(base + T[n][0]); await p.waitForFunction(() => document.getElementById('carrega').hidden); r = await p.evaluate(`${piloto};(()=>{${T[n][1]}})()`); } catch (e) { r = [false, e.message.split('\n')[0]]; }
      const ok = r[0] && !erros.length; if (!ok) maus++; console.log(ok ? 'ok   ' : 'FALHA', n, '-', r[1], erros.join(' ')); await c.close();
    }
  };
  await Promise.all([um(), um(), um(), um()]); await b.close(); srv.close(); console.log(maus ? `${maus} a falhar` : 'Tudo certo'); process.exitCode = maus ? 1 : 0;
})();
