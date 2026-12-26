/* menus, passe, golo, repetição, fim de jogo e taça. Uso: node fluxo.js d|l|p (computador, telemóvel deitado, ao alto) */
const OUT=process.env.ONZE_IMG||require('os').tmpdir();
const W=process.argv[2];const mob=W!=='d';const vp={d:{width:1100,height:620},l:{width:844,height:390},p:{width:390,height:844}}[W];
require('./abrir.js')(async p=>{let n=0;const s=()=>p.screenshot({path:OUT+`/c${W}${++n}.png`}),J=f=>p.evaluate(f);
const tap=q=>mob?p.tap(q):p.click(q);await p.waitForTimeout(800);await s();
await tap('[data-do="escolha:1"]');await p.waitForTimeout(300);await s();await tap('[data-do=jogar]');await p.waitForTimeout(900);await J(()=>{ONZE.m.t=9});await p.waitForFunction(()=>ONZE.m.st==='set'&&ONZE.mode==='jogo',null,{timeout:40000});await p.waitForTimeout(1500);
// passe real
if(!mob){await J(()=>ONZE.setPiece({k:'ko',side:0}));await p.waitForTimeout(500);await p.keyboard.down('KeyS');await p.waitForTimeout(150);await p.keyboard.up('KeyS');await p.waitForTimeout(1200);console.log('passe',await J(()=>[ONZE.m.st,ONZE.m.stat[0].pas].join()))}
else{await J(()=>ONZE.setPiece({k:'ko',side:0}));await p.waitForTimeout(500);await p.tap('#botoes [data-k=pass]');await p.waitForTimeout(1200);console.log('toque',await J(()=>[ONZE.m.hum[0].cur,ONZE.m.st,ONZE.m.stat[0].pas,ONZE.m.stat[0].sh].join()))}
await J(()=>{const M=ONZE.m;for(let i=0;i<240;i++){ONZE.step(1/60);M.ev.length=0}M.csnap=1});await p.waitForTimeout(700);await s();
// remate
await J(()=>{const M=ONZE.m;const q=M.pl[0][9];M.st='live';M.phase='play';M.gkH=null;M.pl.flat().forEach(p=>{if(p.side&&p.i){p.x=60}});q.x=91;q.y=38;q.face=Math.PI/2;q.lock=q.cd=0;M.own=q;M.hum[0].cur=9;M.ball.x=91.6;M.ball.y=38;M.ball.z=0;M.pl[1][0].x=103;M.pl[1][0].y=39;M.csnap=1});
if(!mob){await p.keyboard.down('ArrowUp');await p.keyboard.down('KeyD');await p.waitForTimeout(300);await p.keyboard.up('KeyD');await p.keyboard.up('ArrowUp')}else await J(()=>{const M=ONZE.m;M.ball.x=103;M.ball.y=33;M.ball.vx=16;M.ball.vy=0;M.ball.vz=0;M.last=M.pl[0][9];M.own=null});
await p.waitForTimeout(500);await s();console.log('remate',await J(()=>[ONZE.m.st,ONZE.m.score,ONZE.m.stat[0].sh].join('|')));
if(await J(()=>ONZE.m.st!=='goal'))await J(()=>{const M=ONZE.m;M.st='live';M.phase='play';M.gkH=null;M.own=null;M.pl[1][0].y=44;Object.assign(M.ball,{x:103,y:33,z:.3,vx:16,vy:0,vz:0});M.last=M.pl[0][9]});
await p.waitForTimeout(3000);await s();await p.waitForFunction(()=>ONZE.m.rp,null,{timeout:60000}).catch(()=>console.log('sem rep'));await p.waitForTimeout(2500);await s();
await J(()=>{const M=ONZE.m;ONZE.m.min=89.99;ONZE.m.half=2});await p.waitForFunction(()=>!ONZE.m.rp,null,{timeout:60000}).catch(()=>{});await J(()=>{const M=ONZE.m;setTimeout(()=>{M.st='live';M.phase='play';M.min=95},1500)});await p.waitForSelector('.st',{timeout:30000});await p.waitForTimeout(300);await s();
await tap('[data-do=inicio]');await p.waitForTimeout(300);await tap('[data-do=taca]');await p.waitForTimeout(300);await tap('[data-do=sorteio]');await p.waitForTimeout(300);await s();await tap('[data-do=inicio]');await tap('[data-do=comandos]');await p.waitForTimeout(200);await s();
console.log('overflow',await J(()=>document.documentElement.scrollWidth-innerWidth))},{viewport:vp,hasTouch:mob,isMobile:mob})
