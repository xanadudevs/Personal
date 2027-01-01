/* escolher as teclas e recordes. Uso: node ronda-0101.js d|r|l|p (d: teclas; r: recordes no computador; l e p: telemóvel) */
const OUT=process.env.ONZE_IMG||require('os').tmpdir(),W=process.argv[2]||'d',mob=W==='l'||W==='p',o={d:{},r:{},l:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},p:{viewport:{width:360,height:740},hasTouch:true,isMobile:true}}[W];
process.exitCode=1;
require('./abrir.js')(async p=>{let mal=0;const tap=q=>mob?p.tap(q):p.click(q),ok=(n,v,x='')=>{console.log(v?'ok   ':'FALHA',n,x);if(!v)mal=1},J=(f,a)=>p.evaluate(f,a),foto=n=>p.screenshot({path:`${OUT}/a${W}${n}.png`}),ate=(f,a)=>p.waitForFunction(f,a,{timeout:25000}),txt=q=>p.textContent(q),larg=n=>J(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('menu').scrollWidth<=innerWidth&&[...document.querySelectorAll('.acao button')].every(b=>b.getBoundingClientRect().height<60)).then(v=>ok('cabe no ecrã: '+n,v));
const jogar=async()=>{await ate(()=>ONZE.mode==='jogo'&&ONZE.m.st==='intro');await J(()=>{ONZE.m.t=9});await ate(()=>ONZE.m.st==='set')},guard=k=>J(k=>JSON.parse(localStorage.getItem('onze-'+k)||'null'),k);
const acaba=(a,b,n)=>J(([a,b,n])=>{const M=ONZE.m,s=M.hum[0].side;M.score=s?[b,a]:[a,b];M.goals=Array.from({length:n},(_,i)=>({s,n:M.pl[s][9].nm,m:i+1}));M.st='live';M.phase='play';M.set=null;M.half=2;M.min=95},[a,b,n]).then(()=>p.waitForSelector('.mvp',{timeout:25000}));
await p.waitForTimeout(300);await foto(0);
/* teclas */
if(mob){await tap('[data-do=opcoes]');ok('no telemóvel não há teclas',!await p.$('[data-do^="teclas"]'));await tap('[data-back]')}
else if(W==='d'){await tap('[data-do=opcoes]');await tap('[data-do="teclas:opcoes"]');await larg('teclas');await foto(1);
 const muda=async(id,t)=>{await tap(`[data-do="tecla:${id}"]`);if(id==='shot')await foto(2);await p.keyboard.press(t)},ver=id=>txt(`[data-do="tecla:${id}"] kbd`);
 await muda('shot','f');ok('remate em F',await ver('shot')==='F');
 await muda('pass','f');ok('tecla repetida troca com a outra',await ver('pass')==='F'&&await ver('shot')==='S',await txt('[role=status]'));
 await muda('thru','Space');await p.waitForTimeout(150);ok('espaço não volta a abrir',await ver('thru')==='Espaço'&&await ver('sw')==='Q');
 await tap('[data-do="tecla:sp"]');await p.keyboard.press('p');ok('tecla da pausa recusada',/não pode/.test(await txt('.teclas [role=status]')));await p.keyboard.press('Escape');ok('Esc cancela',await ver('sp')==='C'&&!!await p.$('.teclas'));
 await p.focus('[data-do="tecla:left"]');await p.keyboard.press('Enter');await p.keyboard.press('ArrowRight');ok('esquerda e direita trocam',await ver('left')==='→'&&await ver('right')==='←');
 await tap('[data-do=modelo]');ok('modelo: volta às setas',/Setas/.test(await txt('[data-do=modelo]'))&&await ver('shot')==='D');
 await tap('[data-do=modelo]');ok('modelo WASD',/WASD/.test(await txt('[data-do=modelo]'))&&(await ver('up'))==='W'&&(await ver('shot'))==='K');await foto(3);
 await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');ok('as setas continuam nos menus',await J(()=>/^tecla:/.test(document.activeElement.dataset.do)));
 await p.reload();await p.waitForFunction(()=>document.getElementById('carga').hidden,null,{timeout:60000});await tap('[data-do=comandos]');const t=await txt('#menu');ok('ecrã Comandos atualizado',/W, A, S, D ou as setas/.test(t)&&/Shift \+ J/.test(t),t.slice(0,60));await foto(4);await larg('comandos');await tap('[data-back]');
 await tap('[data-do="escolha:1"]');await tap('[data-do=jogar]');await jogar();
 const le=async k=>{await p.keyboard.down(k);await p.waitForTimeout(250);const r=await J(()=>{const I=ONZE.m.hum[0].in;return[I.x,I.y,Object.keys(I.held).filter(q=>I.held[q]).join()].join()});await p.keyboard.up(k);await p.waitForTimeout(120);return r};
 const L=[];for(const k of['w','a','s','d','ArrowLeft','j','k','Shift'])L.push(await le(k));ok('no jogo mandam as teclas novas',L.join(' ')==='0,-1, -1,0, 0,1, 1,0, -1,0, 0,0,pass 0,0,shot 0,0,sprint',L.join(' '));
 await p.keyboard.press('Escape');await tap('[data-do=ajuda]');await tap('[data-do="teclas:ajuda"]');await tap('[data-do=modelo]');await tap('.acao [data-back]');await tap('[data-back]');ok('da pausa e de volta',!!await p.$('[data-do=seguir]'));await tap('[data-do=seguir]');const s=await le('s');ok('mudar a meio do jogo',s==='0,0,pass',s);
 await p.keyboard.press('Escape');await tap('[data-do=sair]')}
/* recordes */
if(W!=='d'){
await tap('[data-do=recordes]');ok('sem jogos, explica',/Ainda não há/.test(await txt('.recs')));await tap('[data-back]');
await tap('[data-do="escolha:1"]');await tap('[data-do=jogar]');await jogar();await acaba(2,0,1);ok('primeiro jogo não anuncia recorde',!/Novo recorde/.test(await txt('#menu')));
await tap('[data-do=outra]');await jogar();await acaba(5,1,3);const f=await txt('#menu');ok('anuncia o recorde',/maior vitória e mais golos de um jogador/.test(f));await foto(5);await larg('fim do jogo');
await tap('[data-do=outra]');await jogar();await acaba(0,1,0);await tap('.acao [data-do=inicio]');
const r=await guard('recordes');ok('contas certas',r.j===3&&r.v===2&&r.d===1&&r.gm===7&&r.gs===2&&r.vit.a===5&&r.vit.b===1&&r.gol.g===3&&r.seq===0&&r.mseq===2,JSON.stringify(r));
/* ganhar mesmo a final da taça e a última jornada do campeonato */
await tap('[data-do=taca]');await tap('[data-do=sorteio]');await J(()=>{const c=JSON.parse(localStorage.getItem('onze-taca')),d=c.draw[0];c.r=2;c.draw=[d,[d[0],d[2],d[4],d[6]],[d[0],d[4]]];c.res=[['1–0','1–0','1–0','1–0'],['1–0','1–0']];localStorage.setItem('onze-taca',JSON.stringify(c))});
await tap('[data-do=inicio]');await tap('[data-do=taca]');await tap('[data-do=jogotaca]');await jogar();await acaba(3,0,1);ok('taça contada',(await guard('recordes')).tac===1&&(await guard('taca')).win===1);await tap('.acao [data-do=taca]');await tap('[data-do=inicio]');
await tap('[data-do=liga]');await tap('[data-do=sortliga]');await J(()=>{const c=JSON.parse(localStorage.getItem('onze-liga'));c.r=6;c.res=c.fix.slice(0,6).map(R=>R.map(f=>f[0]===c.me?[3,0]:f[1]===c.me?[0,3]:[1,1]));localStorage.setItem('onze-liga',JSON.stringify(c))});
await tap('.acao [data-do=inicio]');await tap('[data-do=liga]');await tap('[data-do=jogoliga]');await jogar();await acaba(1,0,1);ok('campeonato contado',(await guard('recordes')).camp===1);
await p.reload();await p.waitForFunction(()=>document.getElementById('carga').hidden,null,{timeout:60000});await tap('[data-do=recordes]');await foto(6);await larg('recordes');ok('singular e plural',/4 vitórias, 0 empates, 1 derrota</.test(await p.innerHTML('.recs')));
}
if(!mal)process.exitCode=0},o);
