/* escolher as teclas. Uso: node ronda-0101.js d|l|p */
const OUT=process.env.ONZE_IMG||require('os').tmpdir(),W=process.argv[2]||'d',mob=W!=='d',o={d:{},l:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},p:{viewport:{width:360,height:740},hasTouch:true,isMobile:true}}[W];
process.exitCode=1;
require('./abrir.js')(async p=>{let mal=0;const tap=q=>mob?p.tap(q):p.click(q),ok=(n,v,x='')=>{console.log(v?'ok   ':'FALHA',n,x);if(!v)mal=1},J=(f,a)=>p.evaluate(f,a),foto=n=>p.screenshot({path:`${OUT}/a${W}${n}.png`}),ate=(f,a)=>p.waitForFunction(f,a,{timeout:25000}),txt=q=>p.textContent(q),larg=n=>J(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('menu').scrollWidth<=innerWidth&&[...document.querySelectorAll('.acao button')].every(b=>b.getBoundingClientRect().height<60)).then(v=>ok('cabe no ecrã: '+n,v));
const jogar=async()=>{await ate(()=>ONZE.mode==='jogo'&&ONZE.m.st==='intro');await J(()=>{ONZE.m.t=9});await ate(()=>ONZE.m.st==='set')};
await p.waitForTimeout(300);await foto(0);
/* teclas */
if(mob){await tap('[data-do=opcoes]');ok('no telemóvel não há teclas',!await p.$('[data-do^="teclas"]'));await tap('[data-back]')}
else{await tap('[data-do=opcoes]');await tap('[data-do="teclas:opcoes"]');await larg('teclas');await foto(1);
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
if(!mal)process.exitCode=0},o);
