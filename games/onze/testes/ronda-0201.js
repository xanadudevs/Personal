/* equipamento e ecrã inteiro. Uso: node ronda-0201.js d|t|l|p (d: equipamento; t: ecrã inteiro; l e p: telemóvel) */
const OUT=process.env.ONZE_IMG||require('os').tmpdir(),W=process.argv[2]||'d',mob=W==='l'||W==='p',o={d:{},t:{},l:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},p:{viewport:{width:360,height:740},hasTouch:true,isMobile:true}}[W];
process.exitCode=1;
require('./abrir.js')(async p=>{let mal=0;const tap=q=>mob?p.tap(q):p.click(q),ok=(n,v,x='')=>{console.log(v?'ok   ':'FALHA',n,x);if(!v)mal=1},J=(f,a)=>p.evaluate(f,a),foto=n=>p.screenshot({path:`${OUT}/b${W}${n}.png`}),ate=(f,a)=>p.waitForFunction(f,a,{timeout:25000}),txt=q=>p.textContent(q),
 larg=n=>J(()=>{const R=[...document.querySelectorAll('#menu button')].map(b=>b.getBoundingClientRect());return document.documentElement.scrollWidth<=innerWidth&&document.getElementById('menu').scrollWidth<=innerWidth&&[...document.querySelectorAll('#menu button')].every(b=>b.scrollWidth<=b.clientWidth+1)&&[...document.querySelectorAll('.acao button')].every(b=>b.getBoundingClientRect().height<60)&&R.every((a,i)=>R.every((b,k)=>k<=i||a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))}).then(v=>ok('cabe no ecrã, sem botões sobrepostos: '+n,v));
const jogar=async()=>{await ate(()=>ONZE.mode==='jogo'&&ONZE.m.st==='intro');await J(()=>{ONZE.m.t=9});await ate(()=>ONZE.m.st==='set')},ids=()=>J(()=>ONZE.m.col.map(k=>k.d.id));
await p.waitForTimeout(300);
if(W!=='t'){/* FC Porto em casa contra o Benfica */
 await tap('[data-do="escolha:1"]');await larg('escolha');await foto(1);ok('começa no principal',/Principal/.test(await txt('[data-do="fato:0"]')));
 await tap('[data-do="fato:0"]');ok('muda para o alternativo',/Alternativo/.test(await txt('[data-do="fato:0"]')));await foto(2);
 await tap('[data-do=jogar]');await jogar();await p.waitForTimeout(500);const a=await ids();ok('joga com o alternativo',a[0]==='FC Porto1'&&a[1]==='Benfica0',a.join());await foto(3);
 await tap('#pausa');await tap('[data-do=sair]');await tap('[data-do="escolha:2"]');await larg('dois jogadores');await foto(4);ok('dois jogadores, dois equipamentos',await p.$$eval('.fato',L=>L.length)===2);await tap('[data-back]');
 await tap('[data-do=taca]');await larg('taça');await foto(5);await tap('[data-back]');await tap('[data-do=opcoes]');await larg('opções');await foto(6);ok('fica guardado',await J(()=>JSON.parse(localStorage.getItem('onze-cfg')).alt[0]===1)&&/Alternativo/.test(await txt('[data-do="fato:0"]')))}
if(W==='d'){/* todas as combinações de equipas, sem desenhar */
 const r=await J(()=>{const O=ONZE,T=O.TEAMS;O.G.ok=false;const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),D=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),I=()=>({x:0,y:0,held:{},hit:{}});
  /* a cor com que uma camisola se vê ao longe: nas listas é a mistura das duas */
  const L=d=>d.p&&'vhf'.includes(d.p[0]),mix=(a,b,k)=>hx(a).map((v,i)=>v*(1-k)+hx(b)[i]*k),tom=d=>L(d)?mix(d.b,d.p[2],.5):d.s!==d.b?mix(d.b,d.s,.25):hx(d.b),maj=d=>L(d)?[d.b,d.p[2]]:[d.b],perto=(a,b)=>Math.min(D(tom(a),tom(b)),...maj(a).flatMap(x=>maj(b).map(y=>D(hx(x),hx(y)))));
  const out={n:0,mal:[],igual:0,dif:0,min:999,par:'',antes:999,dois:0,segundo:0,injusto:[],gr:999},id=(t,alt)=>[t.n+alt,alt?t.c2+t.c1:t.c1+t.c2],resumo=c=>JSON.stringify(c.map(x=>[x[0],x[1],x.g,x.ref,x.d]));
  const faz=(i,k,hum,alt)=>{O.newMatch({teams:[T[i],T[k]],humans:hum.map(side=>({side,in:I()})),diff:1,half:180,wx:{k:'clear',wet:.1,mud:.1},alt});return O.m.col};
  for(let i=0;i<T.length;i++)for(let q=0;q<T.length;q++){if(q===i||(i+q)%3)continue;const s=faz(i,q,[],[0,0]),s0=resumo(s);out.antes=Math.min(out.antes,D(tom(s[0].d),tom(s[1].d)));
   for(const side of[0,1])for(const alt of[0,1]){const c=faz(i,q,[side],[alt,0]),d=D(tom(c[0].d),tom(c[1].d));out.n++;if(!id(T[side?q:i],alt).includes(c[side].d.id))out.mal.push(c[side].d.id);if(d<out.min){out.min=d;out.par=c[0].d.id+' '+c[1].d.id}
    for(const g of[c[0].g,c[1].g])for(const k of[0,1])out.gr=Math.min(out.gr,D(hx(g),hx(c[k].d.b)));if(!alt&&!side){out.igual++;if(resumo(c)!==s0)out.dif++}}
   const seu=faz(i,q,[1],[1,0])[1].d,c=faz(i,q,[0,1],[1,1]);out.dois++;if(c[1].d.id===seu.id)out.segundo++;else if(perto(c[0].d,seu)>125)out.injusto.push(c[0].d.id+' '+seu.id)}
  return out});
 ok('veste sempre o escolhido',!r.mal.length&&r.n>1000,`${r.n} jogos, falhas: ${r.mal.slice(0,3)}`);ok('em casa com o principal fica como estava',r.dif===0&&r.igual>300,`${r.igual} jogos, ${r.dif} diferentes`);ok('as cores não se confundem mais do que antes',r.min>=r.antes-.01,`mínimo ${r.min.toFixed(0)} (${r.par}), antes ${r.antes.toFixed(0)}`);ok('guarda-redes distinguem-se',r.gr>60,r.gr.toFixed(0));ok('o segundo jogador só muda se as cores se confundirem',!r.injusto.length&&r.segundo>0&&r.segundo<r.dois,`com o seu em ${r.segundo} de ${r.dois}`)}
if(W==='t'){const fs=()=>J(()=>!!document.fullscreenElement);
 await tap('[data-do=opcoes]');await larg('opções');await tap('[data-do=cheio]');await ate(()=>document.fullscreenElement&&/Ligado/.test(document.querySelector('[data-do=cheio]').textContent));ok('liga nas opções',await fs());await foto(1);
 await p.keyboard.press('Escape');await ate(()=>!document.fullscreenElement);ok('Esc nos menus sai',/Desligado/.test(await txt('[data-do=cheio]')));
 await tap('[data-do=cheio]');await ate(()=>!!document.fullscreenElement);await tap('[data-back]');await tap('[data-do="escolha:1"]');await tap('[data-do=jogar]');await jogar();ok('mantém-se no jogo',await fs());
 const tela=await J(()=>{const c=document.getElementById('gl').getBoundingClientRect();return Math.abs(c.width-innerWidth)<2&&Math.abs(c.height-innerHeight)<2});ok('o campo ocupa o ecrã todo',tela);
 await J(()=>document.exitFullscreen());await p.waitForSelector('[data-do=seguir]');ok('sair a meio do jogo põe em pausa',/Desligado/.test(await txt('[data-do=cheio]')));await foto(2);
 await tap('[data-do=cheio]');await ate(()=>document.fullscreenElement&&/Ligado/.test(document.querySelector('[data-do=cheio]').textContent));await tap('[data-do=seguir]');ok('liga na pausa e continua',await fs());await p.keyboard.press('p');await p.waitForSelector('[data-do=cheio]');await tap('[data-do=cheio]');await ate(()=>!document.fullscreenElement);ok('desliga no botão',/Desligado/.test(await txt('[data-do=cheio]')));
 await J(()=>{Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false,configurable:true})});await tap('[data-do=sair]');await tap('[data-do=opcoes]');ok('onde não dá, não aparece',!await p.$('[data-do=cheio]'))}
if(!mal)process.exitCode=0},o);
