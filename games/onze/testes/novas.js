/* botão Novidades no menu de entrada. Uso: node novas.js d|l|p */
const fs=require('fs'),path=require('path'),OUT=process.env.ONZE_IMG||require('os').tmpdir(),W=process.argv[2]||'d',mob=W!=='d',o={d:{},l:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},p:{viewport:{width:360,height:740},hasTouch:true,isMobile:true}}[W];
process.exitCode=1;
require('./abrir.js')(async p=>{let mal=0;const tap=q=>mob?p.tap(q):p.click(q),ok=(n,v,x='')=>{console.log(v?'ok   ':'FALHA',n,x);if(!v)mal=1};await p.waitForTimeout(400);
ok('menu inteiro à vista',await p.evaluate(()=>[...document.querySelectorAll('.capa nav button,.capa h1')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth})));await p.screenshot({path:`${OUT}/n${W}1.png`});
await tap('[data-do=novidades]');await p.waitForSelector('.novas');await p.screenshot({path:`${OUT}/n${W}2.png`});
const datas=await p.$$eval('.novas h3',L=>L.map(x=>x.textContent)),M=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],rondas=[...new Set([...fs.readFileSync(path.join(__dirname,'../DIARIO.md'),'utf8').matchAll(/^### \d{4}-(\d\d)-(\d\d)/gm)].map(m=>`${+m[2]} de ${M[m[1]-1]}`))];
ok('todas as rondas do diário estão nas novidades',rondas.length>4&&rondas.every(r=>datas.some(d=>d.startsWith(r))),datas.join(', '));
ok('uma só coluna, por ordem',await p.$$eval('.novas section',L=>L.every((x,i)=>!i||x.getBoundingClientRect().top>=L[i-1].getBoundingClientRect().bottom)));
ok('cabe no ecrã',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('menu').scrollWidth<=innerWidth));
await p.evaluate(()=>{const m=document.getElementById('menu');m.scrollTop=m.scrollHeight;const f=m.querySelector('.folha');f.scrollTop=f.scrollHeight});ok('lê-se até ao fim',await p.evaluate(()=>{const u=[...document.querySelectorAll('.novas li')].pop().getBoundingClientRect(),b=document.querySelector('.novas .acao').getBoundingClientRect();return u.bottom<=b.top+1&&b.bottom<=innerHeight+1}));await p.screenshot({path:`${OUT}/n${W}3.png`});
await tap('.novas [data-do=inicio]');ok('Voltar leva ao menu',await p.isVisible('.capa'));if(!mal)process.exitCode=0},o);
