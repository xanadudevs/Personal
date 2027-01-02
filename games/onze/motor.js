/* ---------- Onze 04: a simulação ----------
   Campo: x 0..105, y 0..68 (y cresce para a câmara). A equipa 0 ataca para x=105. "u/v" são as mesmas coordenadas vistas por cada equipa.
   Nada aqui toca no ecrã: o desenho vem do motor do Desafio Europeu e os menus estão em ecra.js. */
const hyp=Math.hypot,angOf=(dx,dy)=>Math.atan2(dx,dy),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,k)=>a+(b-a)*k;
const gauss=()=>{let s=0;for(let i=0;i<4;i++)s+=Math.random();return(s-2)*1.2};
const DIFF=[['Principiante',.05],['Amador',.28],['Normal',.5],['Profissional',.75],['Lenda',1]];
const uOf=(s,x)=>s?105-x:x,vOf=(s,y)=>s?68-y:y,pls=s=>match.pl[s].filter(p=>!p.off),everyone=()=>pls(0).concat(pls(1));
const live=()=>match.st==='live';

/* ---------- equipas ---------- */
/* atributos 1..20 a partir da nota real, da posição e de um desvio fixo por nome */
const BIAS={GR:{fin:-12,pas:-4,dri:-8,des:-10,cab:-8,vel:-4,res:0,for:0,ref:1},DF:{fin:-5,pas:-1.5,dri:-3,des:1.5,cab:1,vel:-.5,res:0,for:1.2,ref:-12},MC:{fin:-1.5,pas:1.2,dri:.5,des:-1,cab:-2,vel:0,res:1.5,for:-.5,ref:-12},AV:{fin:1.2,pas:-1,dri:1,des:-6,cab:0,vel:1.3,res:0,for:0,ref:-12}};
function attrs(name,pos,sk){const h=hsh(name),a={};Object.keys(BIAS.GR).forEach((k,i)=>a[k]=clamp(sk/5+BIAS[pos][k]+((h>>(i*3))%7-3)*.55,2,20));const f=FLAIR[name];if(f)a.dri=Math.max(a.dri,14+f[0]*6);return a}
const TEAMS=[...CLUBS.map((c,i)=>({n:c[0],k:c[1],c1:c[2],c2:c[3],r:c[4],st:STADIUMS[i]})),...EURO.map(e=>({n:e[0],k:e[0].replace(/^(FC|AC|AS|SL) /,'').slice(0,3).toUpperCase(),c1:e[1],c2:e[2],r:e[3],st:EURO_ST[e[0]]||'Estádio'}))];
const ROSTER={};
function roster(t){if(ROSTER[t.n])return ROSTER[t.n];const L=realListN(t.n),off=REAL_OFF[t.n]||0;let out;
  if(L)out=L.map(x=>({name:x.n,pos:x.pos,sk:clamp(Math.round(x.r+off*.5),55,95)}));
  else{/* sem plantel conhecido: nomes inventados, sempre os mesmos */out=[];let h=hsh(t.n);const nx=n=>{h=(h*1103515245+12345)>>>0;return(h>>>8)%n};[['GR',2],['DF',7],['MC',7],['AV',5]].forEach(([p,n])=>{for(let i=0;i<n;i++){let nm;do nm=FIRST[nx(FIRST.length)]+' '+LAST[nx(LAST.length)];while(out.some(q=>q.name===nm));out.push({name:nm,pos:p,sk:clamp(t.r+3-i*1.5+nx(4)-1|0,55,92)})}})}
  out.forEach(p=>p.a=attrs(p.name,p.pos,p.sk));return ROSTER[t.n]=out}
const slotsOf=f=>[{u:.5,v:.04},...FORMS[f].map(([u,v])=>({u,v}))];
function eleven(t,f){const L=roster(t).slice().sort((a,b)=>b.sk-a.sk),used=new Set();return slotsOf(f).map((s,i)=>{const r=roleOf(s,i),x=L.find(p=>p.pos===r&&!used.has(p))||L.find(p=>p.pos!=='GR'&&!used.has(p));used.add(x);return x})}
function power(t){const x=eleven(t,'4-3-3'),m=(f,k)=>{const L=x.filter(f);return Math.round(L.reduce((s,p)=>s+k.reduce((q,z)=>q+p.a[z],0)/k.length,0)/L.length*5)};
  return{Ataque:m(p=>p.pos==='AV',['fin','dri']),Meio:m(p=>p.pos==='MC',['pas','dri']),Defesa:m(p=>p.pos==='DF',['des','cab']),Velocidade:m(p=>p.pos!=='GR',['vel'])}}
function dress(p,x,k){p.src=x;p.nm=x.name;p.a=x.a;p.sk=x.sk;p.tr=trOf(x.name,p.i===0);p.cel=p.tr.cel;p.sta=100;p.no=k;p.yc=0;p.off=p.hidden=false;const F=flairOf(p.nm,p.sk,p.role);p.dr=F[0];p.mvs=F[1]}
const NUM=[1,4,5,3,2,6,8,10,7,9,11];

/* ---------- jogo novo ---------- */
/* quem joga veste o que escolheu (alt: 1 é o alternativo) e é o adversário que muda se as cores se confundirem.
   Com dois jogadores manda o primeiro: o segundo só fica com o seu se não se confundir. Sem ninguém a jogar, a regra é a do motor */
function vestir(K,hum,alt){if(!hum.length)return kits(K[0],K[1]);const f=hum[0].side,a=K[f],b=K[1-f],H=kitsOf(a)[alt[0]?1:0],L=kitsOf(b);if(hum[1]&&alt[1])L.reverse();L.push(plainKit('#f4f4f4','#16171a'),plainKit('#16171a','#f4f4f4'));
  const list=d=>d.p&&'vhf'.includes(d.p[0]),maj=d=>list(d)?[d.b,d.p[2]]:[d.b],far=d=>{let q=cdist(kitTone(H),kitTone(d));for(const x of maj(H))for(const y of maj(d))q=Math.min(q,cdist(x,y));return q},A=L.find(d=>far(d)>125)||L.slice().sort((x,y)=>far(y)-far(x))[0];
  const cor=(k,d)=>Object.assign(d.id===k.n+'0'?[k[0],k[1]]:[d.b,list(d)?d.p[2]:cdist(d.b,d.t)>90?d.t:d.n],{d,n:k.n}),o=[];o[f]=cor(a,H);o[1-f]=cor(b,A);
  /* guarda-redes e árbitro: as cores mais longe das duas equipas */
  const U=[kitTone(H),kitTone(A),H.b,A.b],gr=(...u)=>['#21c26a','#ffd21f','#ff7a1a','#8a4bd6','#2ac3e6','#e84f9c','#2b2f36'].map(c=>[Math.min(...u.map(v=>cdist(c,v))),c]).sort((p,q)=>q[0]-p[0])[0][1];o[0].g=gr(...U);o[1].g=gr(...U,o[0].g);
  o[0].ref=['#2bc255','#e3283f','#18b8ae','#f2dc3a','#8f63d8','#1b1c20'].find(c=>Math.min(...U.map(v=>cdist(c,v)))>95)||'#1b1c20';return o}
/* o: {teams:[t0,t1], humans:[{side,in}], diff, half (segundos por parte), wx, cup} */
function newMatch(o){
  const T0=o.teams,k=vestir(T0.map(t=>namedKit(t.c1,t.c2,t.n)),o.humans||[],o.alt||[0,0]),form=o.form||['4-4-2','4-3-3'];
  match={o,st:'intro',phase:'intro',t:0,min:0,half:1,score:[0,0],goals:[],pl:[0,1].map(s=>mkTeam(slotsOf(form[s]),s)),refs:[mkEnt(2,0,52.5,28,'REF'),mkEnt(2,1,30,-1.2,'LIN'),mkEnt(2,2,75,69.2,'LIN')],
    ball:{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,spin:0,cv:0},col:k,form:form.slice(),ment:[0,0],meta:{names:[T0[0].n,T0[1].n],kits:k,inf:{banc:1,luz:3},venue:T0[0].st},wx:o.wx,mud:[Array(11).fill(0),Array(11).fill(0)],hype:[.3,.3],
    own:null,last:null,passTo:null,poss:0,pred:[],chase:[null,null],hum:(o.humans||[]).map(h=>({side:h.side,in:h.in,cur:9,ch:null,buf:null,lock:0,pt:0})),stat:[0,1].map(()=>({sh:0,on:0,pos:0,pas:0,ok:0,fl:0,co:0,yc:0,rc:0,sv:0})),rec:[],recT:0,subs:[0,0],tk:[{},{}],rt:{},fed:null,tn:o.treino?{k:o.treino,n:0,g:0,t:0,out:null}:null,ev:[],first:Math.random()<.5?0:1,D:o.humans&&o.humans.length?DIFF[o.diff][1]:.7};
  for(const s of[0,1]){const xi=eleven(T0[s],form[s]);match.pl[s].forEach((p,i)=>dress(p,xi[i],NUM[i]));match.pl[s].slice().sort((a,b)=>b.sk-a.sk)[0].cap=true}
  match.bench=[0,1].map(s=>roster(T0[s]).filter(x=>!match.pl[s].some(p=>p.src===x)).sort((a,b)=>b.sk-a.sk).slice(0,9));
  setPiece({k:'ko',side:match.first},true);match.st='intro';match.phase='intro';match.t=0;return match}
/* nota de cada jogador: parte de 6 e mexe com o que faz */
const card0=p=>match.rt[p.side+p.nm]||(match.rt[p.side+p.nm]={nm:p.nm,side:p.side,i:p.i,r:6,g:0,as:0,sv:0});
const rate=(p,v,k)=>{if(!p)return;const c=card0(p);c.r+=v;if(k)c[k]++};
function ratings(){const M=match;everyone().forEach(card0);const w=M.so?M.so.sc:M.score,d=Math.sign(w[0]-w[1]),L=Object.values(M.rt).map(c=>({...c,n:clamp(Math.round((c.r+(c.side?-d:d)*.25)*10)/10,3,10)}));return{all:L,best:L.slice().sort((a,b)=>b.n-a.n||b.r-a.r)[0]}}
const emit=(k,d)=>match.ev.push({k,...d});
const humanOf=s=>match.hum.find(h=>h.side===s);
/* nível de quem não é comandado: o do adversário é a dificuldade; os teus colegas jogam sempre bem */
const lvlOf=s=>humanOf(s)?.6:match.D;

/* ---------- bola ---------- */
const GRAV=9.8,AIR=.11,roll=v=>1+.3*v;
function phys(b,dt){
  if(b.z>.002||b.vz>.01){b.vz-=GRAV*dt;const k=1-AIR*dt;b.vx*=k;b.vy*=k;if(b.cv){const c=Math.cos(b.cv*dt),s=Math.sin(b.cv*dt),x=b.vx*c-b.vy*s;b.vy=b.vx*s+b.vy*c;b.vx=x;b.cv*=1-.5*dt}
    b.z+=b.vz*dt;if(b.z<=0){b.z=0;if(b.vz<-1.5){b.vz*=-.52;b.vx*=.8;b.vy*=.8;b.cv*=.4;b.bn=1}else b.vz=0}}
  else{b.z=b.vz=0;const v=hyp(b.vx,b.vy);if(v>.01){const n=Math.max(0,v-roll(v)*(match.wx&&match.wx.wet>.5&&match.wx.k!=='snow'?.8:match.wx&&match.wx.k==='snow'?1.35:1)*dt)/v;b.vx*=n;b.vy*=n}}
  b.x+=b.vx*dt;b.y+=b.vy*dt}
/* velocidade à saída do pé para chegar a d metros ainda com vEnd */
function rollSpeed(d,vEnd){let v=vEnd;for(let s=0;s<d;s+=.5)v+=roll(v)/Math.max(v,2)*.5;return v}
/* balão: velocidade horizontal que cobre d metros em T segundos */
const airSpeed=(d,T)=>d*AIR/(1-Math.exp(-AIR*T));
function predict(){const M=match,b={...M.ball},P=M.pred;P.length=0;for(let i=0;i<70;i++){P.push([b.x,b.y,b.z,i*.05]);phys(b,.025);phys(b,.025)}}
/* primeiro ponto onde o jogador chega à bola */
function meet(p){const v=vmax(p)*.93;for(const q of match.pred){if(q[2]>(p.i===0?2.5:1.95))continue;const d=hyp(q[0]-p.x,q[1]-p.y)-.45;if(d<=0||d/v+.12<=q[3])return q}return match.pred[match.pred.length-1]}

/* ---------- corpo ---------- */
const tired=p=>.84+.16*clamp(p.sta/75,0,1),vmax=p=>(6.5+p.a.vel*.105)*tired(p)*(humanOf(p.side)?1:.87+.14*match.D),RUN=5.1;
function mv(p,dt,wx,wy,acc){const ax=wx-p.vx,ay=wy-p.vy,a=hyp(ax,ay),l=(acc||17)*dt;if(a>l){p.vx+=ax/a*l;p.vy+=ay/a*l}else{p.vx=wx;p.vy=wy}}
function go(p,dt,x,y,v,look){const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy),s=d<.25?0:Math.min(v,d*2.6);mv(p,dt,d?dx/d*s:0,d?dy/d*s:0,s>RUN?14:11);const sp=hyp(p.vx,p.vy),b=match.ball;turn(p,dt,look!=null?look:sp>2.6?angOf(p.vx,p.vy):angOf(b.x-p.x,b.y-p.y))}
function turn(p,dt,a,w){const d=wrap(a-p.face),m=(w||10)*dt;p.face+=clamp(d,-m,m)}
/* nome por que o guarda-redes do motor a conhece */
function faceTo(p,dt,a){turn(p,dt,a,8)}
function integrate(p,dt){p.x+=p.vx*dt;p.y+=p.vy*dt;p.x=clamp(p.x,-2.5,107.5);p.y=clamp(p.y,-2,70);
  const sp=hyp(p.vx,p.vy);if(sp>3){/* correr a fundo gasta mais; andar recupera */p.sta=Math.max(8,p.sta-dt*(1.05-p.a.res*.025)*(270/match.o.half)*(sp>6.2?FUNDO:TROTE)*clamp(p.sta/50,.3,1))}else p.sta=Math.min(100,p.sta+dt*.12*180/match.o.half)}
const FUNDO=.95,TROTE=.13;
function apart(){const L=everyone();for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const p=L[i],q=L[j],dx=q.x-p.x,dy=q.y-p.y;if(Math.abs(dx)>.8||Math.abs(dy)>.8)continue;const d=hyp(dx,dy)||.01;if(d<.72){/* o corpo de quem tem a bola protege-a */const w=match.own===p?.25:match.own===q?.75:.5,k=(.72-d)/d;p.x-=dx*k*w;p.y-=dy*k*w;q.x+=dx*k*(1-w);q.y+=dy*k*(1-w)}}}
const clean=p=>Object.assign(p,{vx:0,vy:0,kick:0,cele:0,celOn:false,celT:0,sad:0,dive:0,ddir:0,slide:0,jump:0,down:0,gd:null,gst:0,gc:0,gr:0,gu:0,dh:0,wu:0,hoh:0,pose:null,tk:0,tt:0,trap:0,lock:0,cd:0,tc:0,osp:false,runT:0,wave:0,burst:0});

/* ---------- tocar na bola ---------- */
function touch(p){const M=match;if(M.last&&M.last.side!==p.side)everyone().forEach(q=>q.osp=false);M.last=p}
/* foras de jogo contam-se no momento do passe */
function markOff(p){const M=match,s=p.side;everyone().forEach(q=>q.osp=false);if(M.set&&['throw','corner','gk'].includes(M.set.k))return;const L=offLine(s),bu=uOf(s,M.ball.x);for(const q of pls(s))if(q!==p&&uOf(s,q.x)>Math.max(52.5,bu,L)+.25)q.osp=true}
function offLine(s){const U=pls(1-s).map(q=>uOf(s,q.x)).sort((a,b)=>b-a);return U[1]??105}
function strike(p,vx,vy,vz,kick){const M=match,b=M.ball;b.vx=vx;b.vy=vy;b.vz=vz;if(vz>0)b.z=Math.max(b.z,.05);M.own=null;touch(p);p.cd=.38;p.kick=kick;p.trap=0;if(M.gkH===p){M.gkH=null;p.gd=null;p.gc=0}p.hoh=0;if(M.st==='set'){M.st='live';M.phase='play';M.set.done=1;emit('restart')}M.predT=0;sfx('kick',clamp(hyp(vx,vy)/26,.25,1.1))}
/* erro angular do gesto: técnica, pressão, corpo virado para outro lado */
function wobble(p,skill,dir){const pr=pls(1-p.side).reduce((m,q)=>Math.min(m,hyp(q.x-p.x,q.y-p.y)),9),off=Math.abs(wrap(dir-p.face));return(1.75-skill/20)*(1+(pr<1.6?.55:0)+hyp(p.vx,p.vy)*.035+(off>1.2?(off-1.2)*.55:0)+(p.sta<35?.25:0))*(humanOf(p.side)?.8:1.7-.9*match.D)}
/* quanto um adversário tapa a linha a->b (0 livre) */
function lane(s,x0,y0,x1,y1,lead){const dx=x1-x0,dy=y1-y0,l=hyp(dx,dy)||1;let w=0;for(const q of pls(1-s)){const f=((q.x-x0)*dx+(q.y-y0)*dy)/l;if(f<.8||f>l+(lead||0))continue;const e=Math.abs((q.x-x0)*dy-(q.y-y0)*dx)/l,r=.9+f*.14;if(e<r)w+=1-e/r}return w}
const nearOpp=(p)=>pls(1-p.side).reduce((m,q)=>Math.min(m,hyp(q.x-p.x,q.y-p.y)),99);
function pickMate(p,ang,k,pow,free){const s=p.side;let best=null,bc=1e9;for(const q of pls(s)){if(q===p||q.down>0)continue;const x=q.x+q.vx*.45,y=q.y+q.vy*.45,dx=x-p.x,dy=y-p.y,d=hyp(dx,dy),da=Math.abs(wrap(angOf(dx,dy)-ang));if(d<2.5||da>(free?3.2:k==='long'?.95:1.15))continue;
    let c=da*da*(k==='long'?46:34)+lane(s,p.x,p.y,x,y)*(k==='long'?1:3.2)+(q.i===0?9:0);
    if(k==='long')c+=Math.abs(d-(16+pow*36))*.42;else if(k==='thru')c+=Math.abs(d-(11+pow*20))*.16+(uOf(s,q.x)<uOf(s,p.x)-3?6:0)+(uOf(s,q.x)>offLine(s)+.3?5:0);else c+=Math.max(0,d-9)*.22+(d<5?2.5:0)-pow*Math.min(d,26)*.16;
    if(c<bc){bc=c;best=q}}return best}
function passTo(p,q,o={}){const M=match,b=M.ball,thr=M.st==='set'&&M.set.k==='throw';let tx,ty,T;const d0=hyp(q.x-b.x,q.y-b.y),s=p.side;
  if(o.k==='thru'){/* bola no espaço, à frente de quem corre */const l=clamp(6+d0*.24+(o.pow||0)*7,6,17);let ax=(o.dx||0)*.7+(s?-1:1),ay=(o.dy||0)*.8;const n=hyp(ax,ay)||1;tx=q.x+q.vx*.35+ax/n*l;ty=q.y+q.vy*.35+ay/n*l;tx=clamp(tx,4,101);ty=clamp(ty,3,65);q.runT=2.2;q.rx=tx;q.ry=ty}
  else{T=d0/15+.1;tx=q.x+q.vx*T*.85;ty=q.y+q.vy*T*.85;tx=clamp(tx,1,104);ty=clamp(ty,1,67)}
  const d=hyp(tx-b.x,ty-b.y),dir=angOf(tx-b.x,ty-b.y),e=gauss()*.028*wobble(p,p.a.pas,dir)*(thr?.4:1),a=dir+e;markOff(p);
  if(thr){const t=.55+d*.03,v=airSpeed(d,t);strike(p,Math.sin(a)*v,Math.cos(a)*v,(.4-b.z+4.9*t*t)/t,0)}
  else if(o.k==='thru'&&(o.lob||lane(s,b.x,b.y,tx,ty)>1.3&&d>16)){const t=.75+d*.028,v=airSpeed(d,t)*(1+gauss()*.02);strike(p,Math.sin(a)*v,Math.cos(a)*v,4.9*t,.33)}
  else{const v=Math.min(27,rollSpeed(d,o.k==='thru'?3.2:o.pow>.6?8.5:6.4))*(1+gauss()*.03);strike(p,Math.sin(a)*v,Math.cos(a)*v,0,d>18?.33:.27)}
  M.passTo=q;M.pt=0;M.shot=null;M.stat[s].pas++;M.pas=p;if(M.hum.length)hand(s,q)}
function longBall(p,ang,pow){const M=match,b=M.ball,s=p.side,u=uOf(s,b.x),v=vOf(s,b.y),cross=u>74&&Math.abs(v-34)>11||M.st==='set'&&M.set.k==='corner';let q,tx,ty,zE=.2;
  if(cross){/* cruzamento: quem está melhor na área, ao primeiro ou ao segundo poste */const near=pow<.45;q=pls(s).filter(q=>q!==p&&q.i&&uOf(s,q.x)>82&&!q.down).map(q=>{const qv=vOf(s,q.y),sd=Math.sign(v-34);return[Math.abs(qv-34-(near?sd*3:-sd*4))+Math.abs(uOf(s,q.x)-96)*.5+Math.random()*2.5-q.a.cab*.18,q]}).sort((a,b)=>a[0]-b[0])[0]?.[1]}
  if(q){[tx,ty]=[q.x+q.vx*.5,q.y+q.vy*.5];if(uOf(s,tx)>99.5)tx=s?5.5:99.5;zE=1.75}
  else{q=pickMate(p,ang,'long',pow);if(q){tx=clamp(q.x+q.vx*1.1,3,102);ty=clamp(q.y+q.vy*1.1,2,66);zE=.9}else{const d=16+pow*36;tx=clamp(p.x+Math.sin(ang)*d,3,102);ty=clamp(p.y+Math.cos(ang)*d,2,66)}}
  const d=hyp(tx-b.x,ty-b.y),dir=angOf(tx-b.x,ty-b.y),w=wobble(p,p.a.pas,dir),T=(cross?.7:.95)+d*(cross?.026:.029),a=dir+gauss()*.03*w,vv=airSpeed(d,T)*(1+gauss()*.028*w);markOff(p);
  strike(p,Math.sin(a)*vv,Math.cos(a)*vv,(zE-b.z+4.9*T*T)/T,.4);M.passTo=q||null;M.pt=0;M.shot=null;M.stat[s].pas++;M.pas=p;if(q)hand(s,q)}
/* remate: a força manda na velocidade e na altura; a direção escolhe o lado */
function shoot(p,pow,iy,o={}){const M=match,b=M.ball,s=p.side,gx=GOALX(s),gk=M.pl[1-s][0],fk=M.st==='set',pen=fk&&M.set.k==='pen',d=Math.abs(gx-b.x),D=hyp(gx-b.x,34-b.y);
  let ty=Math.abs(iy)>.25?34+clamp(iy,-1,1)*2.95:34+(gk.y>34+(b.y-34)*.05?-1:1)*2.5,tz=o.chip?2:o.head?.4+pow*1.7:.18+2.3*Math.pow(pow,1.45);
  let sp=o.chip?13+D*.28:o.head?15+pow*5:o.fin?18+pow*8:20.5+pow*12.5;if(fk&&!pen){sp=Math.min(sp,17+pow*8+D*.05);tz=Math.max(tz,1.2+pow*1.2);if(M.wall.length){/* a velocidade com que o arco passa rente à barreira; força a mais bate nela */const v=Math.sqrt(45*Math.max(5,D-9.2)/Math.max(.9,2.25-9.2/D*tz));sp=Math.min(sp+3,v*(.8+.3*pow))}}if(pow>.88&&!o.chip)tz+=(pow-.88)*7*(D/18);
  const ang0=angOf(gx-b.x,ty-b.y),w=wobble(p,o.head?p.a.cab:p.a.fin,ang0)*(o.fin?.72:1)*(o.first?1.25:1)*(pen?.55:1),a=ang0+gauss()*.05*w*(.75+pow*.5);tz+=gauss()*.33*w*(.4+D/26)*(pen?.5:1);
  const T=Math.max(.12,-Math.log(1-Math.min(.9,D*AIR/sp))/AIR);let vz=(Math.max(.1,tz)-b.z+4.9*T*T)/T;if(tz<.55&&!fk&&!o.head)vz=Math.max(.3,vz*.8);if(o.head)vz=(tz-b.z+4.9*T*T)/T;
  if(!o.head)b.z=Math.max(b.z,.05);strike(p,Math.sin(a)*sp,Math.cos(a)*sp,vz,o.head?0:.5);
  b.cv=0;if((o.fin||fk&&!pen)&&!o.chip){/* efeito: sai aberto e fecha para o poste */const sd=Math.sign(ty-34)||1,c=(o.fin?.24:.2)*sd*(s?-1:1);b.cv=c;const r=-c*T*.5,c1=Math.cos(r),s1=Math.sin(r),x=b.vx*c1-b.vy*s1;b.vy=b.vx*s1+b.vy*c1;b.vx=x}
  const by=M.pas&&M.pas!==p&&M.pas.side===s?M.pas:M.fed&&M.fed.p===p?M.fed.by:null;M.shot={s,p,t:0,sp,pen,as:pen||fk?null:by};M.passTo=null;M.pas=null;M.stat[s].sh++;M.hype[s]=.8;keeperReact(gk,p,pen);emit('shot',{p})}

/* ---------- guarda-redes ---------- */
/* lê o voo verdadeiro da bola até ao plano onde está e decide se lá chega */
function keeperReact(gk,by,pen){const M=match,b={...M.ball};if(!gk||gk.gd||gk.down>0)return;let t=0;const x0=Math.sign(gk.x-b.x);if(Math.abs(gk.x-b.x)<.5)return;while(t<2.5&&Math.sign(gk.x+x0*-.25-b.x)===x0){phys(b,.0125);t+=.0125}
  if(t>=2.5)return;const yb=b.y,zb=Math.max(.14,b.z),s=1-gk.side,gx=GOALX(s);/* vai à baliza? */const g={...b};let q=0;while(q<1.5&&Math.abs(g.x-gx)>.3&&Math.sign(gx-g.x)===x0){phys(g,.0125);q+=.0125}const on=Math.abs(g.y-34)<3.9&&g.z<2.7;
  M.shot&&(M.shot.on=Math.abs(g.y-34)<3.6&&g.z<2.42);
  const L=lvlOf(gk.side),ref=gk.a.ref/20,re=pen?0:clamp(.36-.12*ref-.07*L+R(-.03,.06),.08,t*.7),av=t-re,A=Math.abs(yb-gk.y),sd=Math.sign(yb-gk.y)||1;gk.vx=gk.vy=0;gk.face=angOf(M.ball.x-gk.x,M.ball.y-gk.y);
  if(pen){const h=humanOf(gk.side),side=h?Math.sign(Math.round(h.in.y)):pick([-1,-1,1,1,0]);const right=side===(Math.abs(yb-34)<.9?0:Math.sign(yb-34));
    if(side===0){gkCatch(gk,gk.y,clamp(zb,.4,1.4),Math.max(.15,t-.1),.1);gk.sv=right?.6:.35;return}gkDive(gk,right?mix(gk.y+side*2.5,yb,.72+.2*ref):gk.y+side*2.6,right?clamp(zb+gauss()*.3,.3,2.1):R(.4,1.3),Math.max(.3,t-.08),.02);gk.sv=.42;return}
  if(!on){gk.gd={st:'watch',t:0,T:.5,delay:.05,sd};return}
  const mx=.5+Math.max(0,av)*(4.2+2.4*ref+.9*L);
  if(A<.62&&zb<1.85&&av>.08){gkCatch(gk,yb,zb,Math.max(.1,av*.9),re);gk.sv=.6;return}
  const err=gauss()*(.16+.42*A/3)*(1.45-ref*.55-.2*L),reach=Math.min(A,mx,3.7);gkDive(gk,gk.y+sd*reach+(A<=mx?err:0),clamp(zb+gauss()*.12,.25,2.35),Math.max(.16,av),re);gk.sv=.37}
/* as luvas encontram mesmo a bola? */
function keeperTouch(gk,dt){const M=match,b=M.ball;if(M.own||M.gkH||gk.off||gk.cd>0||b.z>2.75)return;const g=gk.gd,sp=hyp(b.vx,b.vy);
  if(g&&(g.st==='dive'||g.st==='catch'||g.st==='fall'&&g.f<.3)&&g.t>g.delay*.7){const H=gkHands(gk),d=hyp((H[0]-b.x)*.75,H[1]-b.y,H[2]-b.z-.1);if(d<(gk.sv||.45)+sp*dt*.6){const soft=g.st==='catch'?.9:.42,ok=sp<17?.97:Math.random()<soft-(sp-20)*.03;M.stat[gk.side].sv++;rate(gk,.35,'sv');touch(gk);M.hype[gk.side]=.6;
      if(ok)grab(gk);else{const out=Math.sign(b.y-gk.y)||1;if(Math.abs(b.y-34)>.9&&Math.random()<.75){/* desvia para canto */const vy=R(9,13),gx=GOALX(1-gk.side),dy=Math.abs(b.y-34);b.vy=Math.sign(b.y-34)*vy;/* passa ao lado do poste e sai pela linha de fundo */b.vx=(gx-b.x)/Math.max(.12,(4.6-dy)/vy)*.8;b.vx=clamp(b.vx,-6,6);b.vz=R(2,4)}else{b.vx*=-R(.12,.3);b.vy=out*R(4,9)+b.vy*.2;b.vz=R(1,4.5)}b.cv=0;gk.cd=.5;sfx('kick',.6);M.predT=0;emit('save',{p:gk})}if(M.shot)M.shot.sv=1}return}
  if(!g&&hyp(b.x-gk.x,b.y-gk.y)<1&&b.z<2.5&&inBox(gk.side,b.x,b.y)&&!(gk.down>0)&&!(M.last&&M.last.side===gk.side&&M.last!==gk&&M.pas)){gkCatch(gk,b.y,clamp(b.z,.2,1.9),.12,0);gk.sv=.6;touch(gk);grab(gk)}}
function grab(gk){const M=match,b=M.ball;M.gkH=gk;M.own=null;M.passTo=null;M.shot=null;b.vx=b.vy=b.vz=b.cv=0;M.gkT=0;M.pas=null;sfx('kick',.3);emit('hold',{p:gk})}
const inBox=(s,x,y)=>uOf(s,x)<16.5&&uOf(s,x)>-.2&&Math.abs(y-34)<20.16;
function keeperMove(p,dt){const M=match,b=M.ball,s=p.side,bu=uOf(s,b.x),bv=vOf(s,b.y),h=humanOf(s);if(p.gd)return;
  const o=M.own,opp=o&&o.side!==s;let rush=false;
  if(opp&&bu<24){const cov=pls(s).some(q=>q.i&&uOf(s,q.x)<bu-.5&&hyp(q.x-b.x,q.y-b.y)<4.5&&Math.abs(vOf(s,q.y)-bv)<3);rush=!cov&&bu<15&&Math.abs(bv-34)<15;if(h&&h.in.held.thru)rush=true}
  if(!o&&!M.gkH){const c=M.chase;if(c[s]&&c[s].p===p&&inBox(s,c[s].x,c[s].y)&&c[s].t<(c[1-s]?c[1-s].t:9)+.05){go(p,dt,c[s].x,c[s].y,6.6);return}}
  if(rush){const d=hyp(b.x-p.x,b.y-p.y);p.gst=d<4?1:0;go(p,dt,b.x+(s?.5:-.5),b.y,d<3?4.6:6);if(d<1.35&&p.tc<=0&&o){p.tc=.7;if(Math.random()<.5+(p.a.ref-o.a.dri)*.02){M.own=null;touch(p);gkCatch(p,b.y,.3,.12,0);grab(p);M.stat[s].sv++;rate(p,.35,'sv')}else{p.lock=.5;if(Math.random()<.12)foul(p,o,false)}}return}
  /* no arco entre a bola e a baliza */const d=hyp(bu,bv-34)||1,out=clamp(d*.11,.7,bu>55?7:3.6),[x,y]=W2(s,.3+bu/d*out,34+(bv-34)/d*out*(d<20?.95:.6));p.gst=opp&&bu<32?1:Math.max(0,(p.gst||0)-dt*2);go(p,dt,x,y,bu<30?4.6:3,angOf(b.x-p.x,b.y-p.y))}

/* ---------- disputa ---------- */
function tackle(e,o,aggr){const M=match,b=M.ball;if(e.tc>0||e.lock>0||e.down>0||o.i===0&&M.gkH===o)return;const db=hyp(b.x-e.x,b.y-e.y);if(db>1.15)return;e.tc=.5;
  const dirx=Math.sin(o.face),diry=Math.cos(o.face),beh=((o.x-e.x)*dirx+(o.y-e.y)*diry)/(hyp(o.x-e.x,o.y-e.y)||1),open=clamp(hyp(b.x-o.x,b.y-o.y)-.55,0,1);
  const pr=.36+(e.a.des-o.a.dri)*.022+open*.42-(beh>.3?beh*.34:0)-(o.tk?.3:0)-(o.special?.06:0)+aggr;e.kick=.2;
  if(Math.random()<pr){M.own=null;touch(e);rate(e,.1);rate(o,-.05);o.cd=.55;o.lock=.22;sfx('kick',.35);if(Math.random()<.5){own(e);e.tc=0}else{const lin=Math.abs(b.y-34)>25&&Math.random()<.65,/* junto à linha, o corte sai para lançamento */a=lin?angOf(R(-.7,.7),Math.sign(b.y-34)):angOf(b.x-o.x,b.y-o.y)+R(-1.1,1.1);b.vx=Math.sin(a)*R(4,9);b.vy=Math.cos(a)*R(4,9);M.predT=0}}
  else{e.lock=.3;e.vx*=.4;e.vy*=.4;if(beh>.35&&Math.random()<.13)foul(e,o,false)}}
function slide(e,dx,dy){if(e.slide>0||e.lock>0||e.down>0||e.i===0)return;const n=hyp(dx,dy)||1,v=Math.max(7.4,hyp(e.vx,e.vy)+1);e.slide=.95;e.lock=.95;e.sl=0;e.vx=dx/n*v;e.vy=dy/n*v;e.face=angOf(dx,dy)}
function slideStep(e,dt){const M=match,b=M.ball,o=M.own;const k=1-dt*1.5;e.vx*=k;e.vy*=k;if(e.sl||e.slide<.3)return;const fx=e.x+Math.sin(e.face)*.75,fy=e.y+Math.cos(e.face)*.75,db=hyp(b.x-fx,b.y-fy);
  if(o&&o.side!==e.side&&M.gkH!==o){const dm=hyp(o.x-fx,o.y-fy);if(db<.85||dm<.62){e.sl=1;const beh=Math.sin(e.face)*Math.sin(o.face)+Math.cos(e.face)*Math.cos(o.face);const pf=(beh>.45?.72:.2)-(db<dm-.15?.18:-.15)-(e.a.des-12)*.012;
      if(Math.random()<pf){foul(e,o,true);return}M.own=null;touch(e);rate(e,.15);b.vx=Math.sin(e.face)*R(5,9);b.vy=Math.cos(e.face)*R(5,9);b.vz=R(0,1.5);o.cd=.7;if(Math.random()<.45){o.down=.8;o.lock=1}M.predT=0;sfx('kick',.5)}}
  else if(!o&&db<.9&&b.z<.6){e.sl=1;touch(e);b.vx=Math.sin(e.face)*9;b.vy=Math.cos(e.face)*9;M.passTo=null;M.shot=null;M.predT=0;sfx('kick',.5)}}
function foul(e,o,sl){const M=match;if(M.st!=='live')return;const s=o.side;M.stat[e.side].fl++;o.down=sl?1.5:.9;o.lock=o.down;M.own=null;M.ball.vx*=.3;M.ball.vy*=.3;sfx('whistle');
  const pen=inBox(e.side,o.x,o.y);let card=null;const lastMan=uOf(s,o.x)>70&&pls(e.side).filter(q=>uOf(s,q.x)>uOf(s,o.x)).length<2;const r=Math.random();if(sl&&lastMan&&!pen&&r<.6)card='r';else if(sl&&r<.42||pen&&r<.4||r<.08)card='y';
  if(card==='y'){e.yc++;M.stat[e.side].yc++;if(e.yc>1)card='yr'}if(card==='r'||card==='yr'){M.stat[e.side].rc++;M.sendOff=e}rate(e,card==='y'?-.4:card?-1.5:-.12);
  emit('foul',{p:e,o,card,pen});dead({k:pen?'pen':'fk',side:s,x:pen?W2(s,94,34)[0]:o.x,y:pen?34:o.y},1.7)}

/* ---------- posse ---------- */
function own(p){const M=match;if(M.own!==p){if(M.pas&&M.pas!==p)rate(M.pas,M.pas.side===p.side?.03:-.05);M.fed=M.pas&&M.pas!==p&&M.pas.side===p.side?{p,by:M.pas}:null;if(M.passTo===p&&M.pas)M.stat[p.side].ok++;M.own=p;M.heldT=0;M.pas=null;p.ph0=0;p.aiT=lvlOf(p.side)>.8?.1:R(.12,.32);p.aiD=null}touch(p);M.passTo=null;M.shot=null;M.poss=p.side;M.ball.cv=0;if(p.i)hand(p.side,p)}
/* a bola anda à frente do pé: perto em drible curto, longe em corrida */
function dribble(o,dt){match.heldT+=dt;const b=match.ball,sp=hyp(o.vx,o.vy),h=o.face,big=o.sprint?1:0;o.ph0=(o.ph0||0)+dt*(o.sprint?1.75:2.2);const w=.5-.5*Math.cos(o.ph0*6.283),amp=(o.special?.08:big?.5+sp*.07:.12+sp*.035)*(1.25-o.a.dri*.02),d=.45+sp*.012+amp*w,tx=o.x+Math.sin(h)*d,ty=o.y+Math.cos(h)*d,k=1-Math.exp(-dt*15),x=b.x,y=b.y;
  b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k;b.vx=(b.x-x)/dt;b.vy=(b.y-y)/dt;b.z=Math.max(0,b.z-dt*4);b.vz=0;b.spin+=hyp(b.vx,b.vy)*dt*5}
function trick(p){if(p.tk||p.lock>0||match.own!==p)return;const m={p:1,c:2,e:3,r:4,k:5,n:6,h:7,f:8}[pick([...(p.mvs||'f')])]||1;p.tk=m;p.tt=0;p.ts=Math.random()<.5?-1:1}

/* bola solta: domina, corta, cabeceia ou remata de primeira */
function contact(dt){const M=match,b=M.ball;if(M.own||M.gkH)return;/* a barreira salta, mas não chega à altura da barra */const over=M.shot&&M.shot.t<1&&b.z>2.02&&M.wall||[];const L=everyone().filter(p=>p.cd<=0&&!over.includes(p)&&!(p.down>0)&&!(p.slide>0)&&!(p.i===0&&(p.gd||inBox(p.side,p.x,p.y)&&!(M.pas&&M.last&&M.last.side===p.side)))).map(p=>[hyp(p.x-b.x,p.y-b.y),p]).filter(q=>q[0]<1.15).sort((a,b)=>a[0]-b[0]);if(!L.length)return;
  const bs=hyp(b.vx,b.vy);
  if(b.z>1.3){if(b.z>2.55)return;/* pelo ar: ganha quem salta melhor */const C=L.filter(q=>q[0]<.95&&!(q[1].lock>0));if(!C.length||b.vz>5)return;const p=C.map(([d,p])=>[p.a.cab*.09+(p.tr.t-1.7)*2-d+Math.random()*1.1+(M.passTo===p?.35:0),p]).sort((a,b)=>b[0]-a[0])[0][1];header(p);return}
  for(const[d,p]of L){if(d>(M.passTo===p?.85:.68)+(bs>14?.12:0)||p.lock>0)continue;
    if(p.osp){offside(p);return}
    const rel=hyp(b.vx-p.vx,b.vy-p.vy),h=ctl(p),bf=h&&h.buf;
    if(bf&&bf.k!=='pass0'){h.buf=null;own(p);M.first=1;act(p,bf.k,bf.pow,h,true);return}
    if(M.passTo!==p&&(rel>19||M.shot&&M.shot.s!==p.side&&rel>12)){/* bate no corpo */if(d>.5||Math.random()<.45){p.cd=.3;continue}touch(p);p.cd=.4;/* às vezes a bola só desvia e segue para fora */const de=M.shot&&Math.random()<.5,a=de?angOf(b.vx,b.vy)+pick([-1,1])*R(.25,.8):angOf(-b.vx,-b.vy)+R(-1.3,1.3),v=bs*(de?R(.5,.75):R(.15,.4));b.vx=Math.sin(a)*v;b.vy=Math.cos(a)*v;b.vz=R(.5,4);b.cv=0;M.passTo=null;M.shot=null;M.predT=0;sfx('kick',.5);return}
    /* passe de outro: cortar exige estar bem no caminho */
    if(M.passTo&&M.passTo.side!==p.side&&d>.4&&Math.random()<.45){p.cd=.3;continue}
    if(M.passTo&&M.passTo.side!==p.side&&!h&&Math.abs(b.y-34)>13&&Math.random()<.4){/* corte de recurso, para a linha */const y=Math.sign(b.y-34),a=angOf(R(-.8,.8),y),w=R(9,15);touch(p);p.cd=.4;p.kick=.2;b.vx=Math.sin(a)*w;b.vy=Math.cos(a)*w;b.vz=R(0,3);b.cv=0;M.passTo=null;M.pas=null;M.shot=null;M.predT=0;sfx('kick',.4);return}
    if(rel>11&&Math.random()<(rel-9)*.03*(1.6-p.a.dri/16)){/* domínio comprido */touch(p);p.cd=.25;b.vx=b.vx*.18+p.vx*.8+R(-2,2);b.vy=b.vy*.18+p.vy*.8+R(-2,2);b.vz=R(0,1.4);M.predT=0;M.passTo=p;M.pas=null;sfx('kick',.25);return}
    if(b.z>.45||rel>9)p.trap=.4;own(p);sfx('kick',.2);return}}
function header(p){const M=match,b=M.ball,s=p.side,u=uOf(s,b.x),v=vOf(s,b.y),h=ctl(p),bf=h&&h.buf;if(p.osp){offside(p);return}
  if(b.z<1.7&&hyp(b.vx,b.vy)<13&&nearOpp(p)>2&&!bf&&u<82){/* peito */p.trap=.5;own(p);return}
  p.jump=.62;p.lock=.35;const D=hyp(105-u,34-v);let k=bf?bf.k:null;if(h)h.buf=null;
  if(!k)k=u>84&&Math.abs(v-34)<13&&M.last&&M.last.side===s?'shot':u<35?'clear':'pass';
  if(k==='shot'&&D<20){shoot(p,bf?bf.pow:R(.15,.6),h&&Math.abs(h.in.y)>.25?h.in.y:R(-1,1),{head:1});M.ball.z=Math.max(b.z,1.7);return}
  if(k==='pass'||k==='thru'){const q=pickMate(p,h&&hyp(h.in.x,h.in.y)>.3?angOf(h.in.x,h.in.y):s?-Math.PI/2:Math.PI/2,'pass',0,true);if(q){const d=hyp(q.x-b.x,q.y-b.y),T=.35+d*.045,a=angOf(q.x-b.x,q.y-b.y)+gauss()*.09,vv=airSpeed(Math.min(d,16),T);markOff(p);strike(p,Math.sin(a)*vv,Math.cos(a)*vv,(.3-b.z+4.9*T*T)/T,0);M.passTo=q;M.pas=p;M.shot=null;hand(s,q);return}}
  const a=(s?-Math.PI/2:Math.PI/2)+R(-.8,.8),vv=R(9,14);strike(p,Math.sin(a)*vv,Math.cos(a)*vv,R(3,6),0);M.passTo=null;M.shot=null}
function offside(p){const M=match;sfx('whistle');emit('offside',{p});p.osp=false;dead({k:'fk',side:1-p.side,x:p.x,y:p.y},1.3)}

/* ---------- comando humano ---------- */
const ctl=p=>{const h=humanOf(p.side);return h&&h.cur===p.i?h:null};
function hand(s,p){const h=humanOf(s);if(h&&p&&!p.off){h.cur=p.i;h.lock=.35}}
function act(p,k,pow,h,first){const M=match,I=h.in,mg=hyp(I.x,I.y),dx=mg>.3?I.x/mg:Math.sin(p.face),dy=mg>.3?I.y/mg:Math.cos(p.face),ang=angOf(dx,dy),set=M.st==='set'?M.set:null;
  if(set&&set.k==='pen')k='shot';if(set&&set.k==='throw'&&k==='shot')k='long';if(set&&set.k==='ko'&&k==='shot')k='pass';if(M.gkH===p&&k==='shot')k='long';
  if(k==='shot'){const u=uOf(p.side,p.x);if(u<48){longBall(p,ang,.8);return}shoot(p,pow,mg>.3?I.y/Math.max(mg,.7):0,{fin:I.held.sp,chip:I.held.sw,first});return}
  if(k==='long'){longBall(p,ang,pow);return}
  const q=pickMate(p,ang,k,pow)||(set||M.gkH===p?pickMate(p,ang,k,pow,true):null);
  if(!q){/* ninguém nessa direção: bola para o espaço */const v=11+pow*9;markOff(p);strike(p,dx*v,dy*v,0,.27);M.passTo=null;return}
  passTo(p,q,{k,pow,dx:mg>.3?dx:0,dy:mg>.3?dy:0,lob:I.held.sw});
  /* tabela: quem passa a correr arranca para o espaço à espera da devolução */
  if(k==='pass'&&I.held.sprint&&!set&&M.gkH!==p&&p.i){const s=p.side,u=uOf(s,p.x),tu=Math.min(100,Math.max(u+4,Math.min(u+16,offLine(s)+3))),tv=clamp(vOf(s,p.y),4,64);[p.rx,p.ry]=W2(s,tu,tv);p.runT=2.4}}
function command(h,dt){const M=match,I=h.in,s=h.side,b=M.ball;h.lock=Math.max(0,h.lock-dt);if(h.buf&&(h.buf.t-=dt)<=0)h.buf=null;
  let p=M.pl[s][h.cur];const gkBall=M.gkH&&M.gkH.side===s;if(gkBall){h.cur=0;p=M.gkH}else if(M.own&&M.own.side===s){h.cur=M.own.i;p=M.own}
  const mine=M.own===p||gkBall&&M.gkH===p||M.st==='set'&&M.set.p===p,att=M.own?M.own.side===s:gkBall||(M.passTo?M.passTo.side===s:M.st==='set'?M.set.side===s:false),loose=!M.own&&!M.gkH;
  /* trocar de jogador */
  if(!mine&&!(M.passTo&&M.passTo.side===s&&loose)){const score=q=>{const c=M.pred[8]||[b.x,b.y];return hyp(q.x-c[0],q.y-c[1])+(uOf(s,q.x)>uOf(s,c[0])+1?3.5:0)};const L=pls(s).filter(q=>q.i&&!(q.down>0)&&!(q.lock>.4)).sort((a,b)=>score(a)-score(b));
    if(I.hit.sw){const q=L.find(q=>q!==p);if(q){h.cur=q.i;h.lock=1.3}}else if(h.lock<=0&&L[0]&&(p.off||p.i===0||p.down>0||score(L[0])<score(p)-(I.held.pass?4:1.6)&&!I.held.pass)){h.cur=L[0].i;h.lock=.55}p=M.pl[s][h.cur]}
  /* carregar e largar os botões */
  const kick=att||loose;if(M.st==='live'||mine){for(const k of['pass','long','shot','thru'])if(I.hit[k]){if(mine||kick&&!(k==='pass'&&!att)){h.ch={k,t:0}}else if(k==='long'&&M.st==='live'){const mg=hyp(I.x,I.y);slide(p,mg>.3?I.x:b.x+b.vx*.25-p.x,mg>.3?I.y:b.y+b.vy*.25-p.y)}}}
  if(h.ch){const c=h.ch;c.t+=dt;const pow=clamp(c.t/(c.k==='shot'?.85:.8),0,1),max=c.k==='pass'?.3:1.05;h.pow=pow;if(!I.held[c.k]||c.t>max){h.ch=null;const own=M.own===p||M.gkH===p&&M.gkT>.35||M.st==='set'&&M.set.p===p;if(own)act(p,c.k,c.k==='pass'?pow*2:pow,h);else if(M.st==='live'&&(loose||att))h.buf={k:c.k,pow:c.k==='pass'?pow*2:pow,t:1.1}}}else h.pow=0;
  if(M.st!=='live'){if(mine&&hyp(I.x,I.y)>.3&&M.set.k!=='pen')p.face+=clamp(wrap(angOf(I.x,I.y)-p.face),-5*dt,5*dt);return}
  if(M.own===p&&I.hit.sp&&hyp(I.x,I.y)>.3)trick(p);
  if(p.lock>0||p.down>0||p.gd||p.i===0&&gkBall)return;
  let mg=hyp(I.x,I.y);const ball=M.own===p;p.special=ball&&I.held.sp&&!I.held.sprint;p.sprint=I.held.sprint&&mg>.3;
  if(!ball&&I.held.pass&&!att){/* pressão: vai direito à bola, pelo lado da baliza */const o=M.own;if(o){const lead=.18,gx=s?105:0,tx=b.x+o.vx*lead,ty=b.y+o.vy*lead,d=hyp(tx-p.x,ty-p.y);go(p,dt,tx+Math.sign(gx-tx)*Math.min(.5,d*.1),ty,I.held.sprint||d>4?vmax(p):vmax(p)*.88);tackle(p,o,.1)}else{const m=meet(p);go(p,dt,m[0],m[1],vmax(p))}return}
  if(!ball&&loose&&M.passTo===p){/* quem recebe vai ao encontro da bola; o comando só a corrige */const m=meet(p),far=m[3];if(mg<.3||M.pt<.5||far<.9){let x=m[0],y=m[1];go(p,dt,x,y,vmax(p)*(far>.5||hyp(x-p.x,y-p.y)>3?1:.8),far<.35?undefined:angOf(b.x-p.x,b.y-p.y));if(mg>.3&&hyp(b.x-p.x,b.y-p.y)<3)turn(p,dt,angOf(I.x,I.y),6);return}}
  if(!ball&&loose&&mg<.3&&M.chase[s]&&M.chase[s].p===p&&hyp(b.x-p.x,b.y-p.y)<5){const m=meet(p);go(p,dt,m[0],m[1],RUN);return}
  if(mg<.2){mv(p,dt,0,0,14);if(!ball)turn(p,dt,angOf(b.x-p.x,b.y-p.y),6);return}
  drive(p,dt,I.x/mg,I.y/mg,Math.min(1,mg),ball)}
/* corrida comandada: mudar de direção em corrida custa */
function drive(p,dt,dx,dy,mg,ball){const top=vmax(p)*(ball?.94:1)*(humanOf(p.side)?1.05:1),v=(p.special?3.1:p.sprint?top:Math.min(RUN+.4,top)*mg)*(p.burst>0?1.12:1)*(p.tk?.72:1),sp=hyp(p.vx,p.vy),da=sp>1?Math.abs(wrap(angOf(dx,dy)-angOf(p.vx,p.vy))):0;mv(p,dt,dx*v,dy*v,(ball?15:18)*(da>1.2&&p.sprint?.7:1)*(.8+p.a.dri*.012));turn(p,dt,angOf(dx,dy),p.sprint&&ball?6.5:10)}

/* ---------- inteligência ---------- */
/* lugar de cada um: o bloco desliza com a bola, estica a atacar e junta a defender */
function spot(p){const M=match,s=p.side,b=M.ball,bu=uOf(s,b.x),bv=vOf(s,b.y),att=(M.own?M.own.side:M.gkH?M.gkH.side:M.passTo?M.passTo.side:M.poss)===s,n=clamp((p.hu-15.5)/32,0,1),m=M.ment[s]*5;let u,v;
  if(att){u=mix(clamp(bu-27+m,16,58),clamp(bu+20+m,44,96),n);v=34+(p.hv-34)*(Math.abs(p.hv-34)>17?1.24:1.08)+(bv-34)*.14;/* os das alas abrem até à linha */const L=offLine(s);if(u>Math.max(L,bu)-.6)u=Math.max(52,Math.max(L,bu)-.8)}
  else{u=mix(clamp(bu-20+m,6.5,44),clamp(bu+11+m,30,64),n);v=34+(p.hv-34)*.74+(bv-34)*.34;if(bu<20)v=34+(v-34)*.72}
  return[u,v,att]}
function roam2(p,dt){const M=match,s=p.side,b=M.ball;let[u,v,att]=spot(p);
  if(att){/* desmarcações: arrancam da linha, a tempo */
    if(p.runT>0){p.runT-=dt;go(p,dt,p.rx,p.ry,vmax(p));return}
    const o=M.own;if(o&&o!==p&&p.role!=='DF'&&uOf(s,b.x)>38&&Math.random()<dt*(p.role==='AV'?.42:.16)*(.6+lvlOf(s)*.7)&&uOf(s,p.x)<offLine(s)){const tu=Math.min(100,uOf(s,p.x)+R(12,20)),tv=clamp(34+(vOf(s,p.y)-34)*R(.3,1),8,60);[p.rx,p.ry]=W2(s,tu,tv);p.runT=R(1.2,2)}
    /* apoio curto a quem está apertado */
    if(o&&o!==p&&p.i&&nearOpp(o)<3&&hyp(o.x-p.x,o.y-p.y)<16){const ou=uOf(s,o.x);u=mix(u,ou+(p.hu>40?7:-6),.4)}}
  else{/* marcação à zona: aproxima-se do adversário que entra no seu espaço */
    const[zx,zy]=W2(s,u,v);let w=null,wd=p.role==='DF'?11:7.5;for(const q of pls(1-s)){if(!q.i||q===M.own)continue;const d=hyp(q.x-zx,q.y-zy);if(d<wd){wd=d;w=q}}if(w){const wu=uOf(s,w.x),wv=vOf(s,w.y),k=p.role==='DF'?.72:.45;u=mix(u,Math.max(4,wu-1.6),k*(wu<u+9?1:.4));v=mix(v,wv+(34-wv)*.07,k)}}
  const[x,y]=W2(s,u,clamp(v,2,66)),d=hyp(x-p.x,y-p.y);go(p,dt,x,y,d>14?vmax(p):d>5?RUN+.5:d*1.1+.5)}
function think(p,dt){/* com a bola nos pés */
  const M=match,s=p.side,L=lvlOf(s),u=uOf(s,p.x),v=vOf(s,p.y),D=hyp(105-u,34-v),press=nearOpp(p);p.aiT-=dt;
  if(p.aiT<=0){p.aiT=mix(.42,.17,L)*R(.8,1.3);
    /* remate */const blk=lane(s,p.x,p.y,GOALX(s),34,0),an=Math.abs(v-34)/Math.max(1,105-u);let ps=D<10?.97:D<15?.85:D<20?.6:D<25?.3:D<30?.08:0;ps*=clamp(1.35-an*.55,.05,1)*clamp(1-blk*.22,.3,1)*(humanOf(1-s)?.45+.55*L:1);
    if(Math.random()<ps){const gk=M.pl[1-s][0],far=(gk.y>34?-1:1);shoot(p,clamp(R(.3,.62)+(D-14)*.012,.2,.8),(Math.random()<.35+.5*L?far:-far)*R(.55,1),{fin:D<20&&D>9&&Math.random()<.35,chip:uOf(s,gk.x)<98&&D<20&&Math.random()<.18*L});return}
    /* cruzamento */if(u>80&&Math.abs(v-34)>13&&pls(s).filter(q=>q.i&&uOf(s,q.x)>86&&Math.abs(q.y-34)<13).length&&Math.random()<.4){longBall(p,p.face,R(.2,.9));return}
    /* passe: linha livre, progressão, colega solto */
    let best=null,bs=-9;for(const q of pls(s)){if(q===p||q.down>0)continue;const d=hyp(q.x-p.x,q.y-p.y);if(d<4||d>38)continue;const ln=lane(s,p.x,p.y,q.x+q.vx*.5,q.y+q.vy*.5),du=uOf(s,q.x)-u,op=Math.min(8,nearOpp(q)),off=uOf(s,q.x)>Math.max(offLine(s),u,52.5)+.2;let c=.6-ln*1.7+clamp(du,-14,16)*.06+op*.12-d*.016-(q.i===0?1.2:0)-(off?5:0)+R(-.35,.35)*(1.4-L);if(uOf(s,q.x)>86&&Math.abs(q.y-34)<12&&ln<.4)c+=1.1;if(q===M.fromP)c-=.35;if(c>bs){bs=c;best=q}}
    /* rutura para quem arranca */if(u>40)for(const q of pls(s)){if(q===p||q.role==='DF'||!(q.runT>.3))continue;if(uOf(s,q.x)>offLine(s)+.1)continue;const[tx,ty]=[q.x+(s?-9:9),q.y],r=pls(1-s).reduce((m,e)=>Math.min(m,hyp(e.x-tx,e.y-ty)/7-(e.i?0:.2)),9);if(r>.85&&lane(s,p.x,p.y,tx,ty)<.7&&Math.random()<.35+.45*L){M.fromP=p;passTo(p,q,{k:'thru',pow:R(.1,.5)});return}}
    const want=(press<1.8?.7:press<3?1.5:2.3)+(M.heldT<.7?.5:0)-(M.heldT>3?.6:0);if(best&&bs>want-(u<25?.35:0)){M.fromP=p;const d=hyp(best.x-p.x,best.y-p.y);if(d>27||lane(s,p.x,p.y,best.x,best.y)>1&&d>14)longBall(p,angOf(best.x-p.x,best.y-p.y),clamp((d-16)/36,0,1));else passTo(p,best,{k:'pass',pow:d>18?.7:.2});return}
    if(u<24&&press<2&&Math.abs(v-34)>9&&Math.random()<.4){/* alívio para fora */const y=Math.sign(p.y-34),a=angOf((s?-1:1)*R(-.25,.9),y),w=R(13,19);markOff(p);strike(p,Math.sin(a)*w,Math.cos(a)*w,R(1,5),.33);M.passTo=null;return}
    if(u<20&&press<2.4&&Math.random()<.5){longBall(p,(s?-1:1)*Math.PI/2+R(-.5,.5),.9);return}
    if(press<2.6&&Math.random()<p.dr*.35*(.4+L))trick(p);
    /* direção: o corredor mais livre rumo à baliza */
    const wide=Math.abs(p.hv-34)>17&&u<84,[gx,gy]=W2(s,wide?96:105,wide?34+(p.hv-34)*1.24:34+(v-34)*.15),base=angOf(gx-p.x,gy-p.y);let bq=1e9;for(let k=-5;k<=5;k++){const a=base+k*.3,cx=Math.sin(a),cy=Math.cos(a);let q=Math.abs(k)*.2+Math.abs(wrap(a-p.face))*.12;for(const e of pls(1-s)){const dx=e.x-p.x,dy=e.y-p.y,f=dx*cx+dy*cy,l=Math.abs(dx*cy-dy*cx);if(f>-.4&&f<7&&(e.i||f<3))q+=Math.max(0,2-l)*(1.3-f*.15)}const ey=p.y+cy*4,ex=p.x+cx*4;if(ey<1.5||ey>66.5)q+=4;if(ex<1||ex>104)q+=3;if(q<bq){bq=q;p.aiD=a}}p.sprint=bq<.55&&press>3||u>70&&press>2.2&&bq<.9}
  if(p.aiD==null)p.aiD=p.face;p.special=false;drive(p,dt,Math.sin(p.aiD),Math.cos(p.aiD),1,true)}
function brain(p,dt){const M=match,s=p.side,b=M.ball,o=M.own,h=humanOf(s);if(p.lock>0||p.down>0)return;if(p.i===0&&o!==p){keeperMove(p,dt);return}
  if(o===p){think(p,dt);return}
  if(!o&&!M.gkH){if(M.passTo===p){const m=meet(p);go(p,dt,m[0],m[1],vmax(p)*(hyp(m[0]-p.x,m[1]-p.y)>2?1:.7),m[3]>.3?angOf(b.x-p.x,b.y-p.y):undefined);return}const c=M.chase[s];if(c&&c.p===p&&!(M.passTo&&(M.passTo.side===s||M.pt<mix(.7,.3,lvlOf(s))))){go(p,dt,c.x,c.y,vmax(p));return}roam2(p,dt);return}
  if(o&&o.side!==s){/* o mais próximo pressiona, o segundo cobre */const c=M.chase[s],L=lvlOf(s);if(c&&(c.p===p||c.p2===p)){const second=c.p2===p,cur=h&&M.pl[s][h.cur],call=h&&h.in.held.shot,far=uOf(s,b.x)>(h?70:mix(74,95,L));
      if(!far||call){const gx=GOALX(1-s),dg=hyp(gx-b.x,34-b.y)||1,hold=second&&!call?5.5:h&&!call?(cur===p||cur&&hyp(cur.x-b.x,cur.y-b.y)<4?3:1.1):.35,tx=b.x+o.vx*.22+(gx-b.x)/dg*hold,ty=b.y+o.vy*.22+(34-b.y)/dg*hold;go(p,dt,tx,ty,vmax(p)*(hyp(tx-p.x,ty-p.y)>3?1:.86));
        if(hold<1.2&&Math.random()<dt*(h?3.5+(call?4:0):.35+4.6*L))tackle(p,o,h?-.02:-.24+.32*L);if(!h&&hold<1&&L>.2&&p.role!=='AV'&&Math.random()<dt*.09&&hyp(b.x-p.x,b.y-p.y)<2.6&&!inBox(s,b.x,b.y))slide(p,b.x+o.vx*.25-p.x,b.y+o.vy*.25-p.y);return}}}
  roam2(p,dt)}
function chase(){const M=match,b=M.ball;for(const s of[0,1]){const L=pls(s).filter(p=>!(p.down>0)&&!(p.lock>.5)&&p.cd<.3&&(p.i||!M.own)).map(p=>{if(M.own){const gs=uOf(s,p.x)<uOf(s,b.x)?0:2.5;return{p,t:(hyp(p.x-b.x,p.y-b.y)+gs)/7,x:b.x,y:b.y}}const m=meet(p);return{p,t:Math.max(m[3],0)+hyp(m[0]-p.x,m[1]-p.y)*.01+(p.i?0:.05),x:m[0],y:m[1]}}).sort((a,b)=>a.t-b.t);M.chase[s]=L[0]?{...L[0],p2:L.find((q,i)=>i&&q.p.i)?.p}:null}}

/* ---------- bolas paradas ---------- */
function dead(set,wait){const M=match;M.st='dead';M.phase='restart';M.t=0;M.wait=wait;M.next=set;M.own=null;M.passTo=null;M.shot=null;M.hum.forEach(h=>{h.ch=h.buf=null})}
function setPiece(S0,inst){const M=match,s=S0.side,b=M.ball;if(M.sendOff){const e=M.sendOff;M.sendOff=null;e.off=e.hidden=true}
  cpuSub(S0.k);M.set=S0;M.st='set';M.phase=S0.k==='ko'?'kickoff':'play';M.t=0;M.own=null;M.gkH=null;M.passTo=null;M.shot=null;M.pas=null;M.poss=s;M.inNet=false;M.gcam=0;M.ce=null;M.scorer=null;M.hum.forEach(h=>{h.ch=h.buf=null});everyone().forEach(clean);
  const A=pls(s),B=pls(1-s),at=(p,u,v,f)=>{[p.x,p.y]=W2(p.side,u,v);p.face=f??angOf(S0.x-p.x,S0.y-p.y)},by=k=>A.filter(p=>p.i).sort((a,b)=>b.a[k]-a.a[k]),/* quem a equipa escolheu para marcar */esc0=k=>A.find(q=>q.i&&q.nm===M.tk[s][k]);if(S0.k==='ko'){S0.x=52.5;S0.y=34}if(S0.k==='gk'){[S0.x,S0.y]=W2(s,5.5,34+(S0.y>34?1:-1)*(s?-1:1)*5)}
  Object.assign(b,{x:S0.x,y:S0.y,z:0,vx:0,vy:0,vz:0,cv:0});let p;
  /* toda a gente no seu lugar, com a bola onde vai recomeçar */
  for(const q of everyone()){if(S0.k==='ko'){let u=q.i?Math.min(q.hu*.62+4,47):3.5,v=q.hv;if(q.side!==s&&hyp(u-52.5,v-34)<10.5)u=Math.min(u,41);at(q,u,v)}else if(q.i===0)at(q,1.2,34);else{const[u,v]=spot(q);at(q,u,v)}}
  if(S0.k==='ko'){const f=by('fin').filter(q=>q.role==='AV').concat(by('pas'));p=f[0];const q=f.find(q=>q!==p);at(p,51.7,34);at(q,49,40)}
  else if(S0.k==='gk'){p=M.pl[s][0];at(p,4.2,vOf(s,S0.y))}
  else if(S0.k==='throw'){p=A.filter(q=>q.i).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y))[0];p.x=b.x;p.y=b.y<34?-.35:68.35;p.face=b.y<34?0:Math.PI;const L=A.filter(q=>q.i&&q!==p).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y)),bu=uOf(s,b.x),bv=vOf(s,b.y),iv=bv<34?1:-1;[[7,5],[-6,7],[1,13]].forEach(([du,dv],i)=>L[i]&&at(L[i],clamp(bu+du,4,100),bv+iv*dv));p.hoh=1}
  else if(S0.k==='corner'){p=esc0('corner')||by('pas').filter(q=>q.role!=='DF')[0]||by('pas')[0];p.x=b.x+(s?-.7:.7);p.y=b.y+(b.y<34?-.7:.7);p.face=angOf(W2(s,94,34)[0]-p.x,34-p.y);const sd=vOf(s,b.y)<34?-1:1,L=by('cab').filter(q=>q!==p);[[97.5,34+sd*4],[95,34-sd*1.5],[96.5,34-sd*6],[92,34+sd*2],[90,34-sd*5],[84,34+sd*3],[86,34+sd*17]].forEach(([u,v],i)=>L[i]&&at(L[i],u+R(-.8,.8),v+R(-.8,.8)));const D=B.filter(q=>q.i).sort((a,c)=>c.a.cab-a.a.cab);D.slice(0,8).forEach((q,i)=>{const m=L[i%6];if(m&&i<6){const[mu,mv0]=[uOf(1-s,m.x),vOf(1-s,m.y)];at(q,Math.max(1,mu-1.1),mv0+R(-.6,.6))}else at(q,i===6?1:10,34+(i===6?3:-4))})}
  else if(S0.k==='fk'||S0.k==='pen'){const D=hyp(105-uOf(s,b.x),34-vOf(s,b.y)),shot=S0.k==='pen'||D<30;p=uOf(s,b.x)<18?M.pl[s][0]:(S0.k==='pen'||uOf(s,b.x)>55)&&esc0(S0.k)||by(shot?'fin':'pas')[0];const[gx,gy]=[GOALX(s),34],l=hyp(gx-b.x,gy-b.y)||1,nx=(gx-b.x)/l,ny=(gy-b.y)/l;
    if(S0.k==='pen'){for(const q of everyone())if(q!==p&&q.i){const u=uOf(s,q.x);if(u>86||hyp(q.x-b.x,q.y-b.y)<9.5)[q.x]=W2(s,R(80,86.5),34),q.y=clamp(q.y,14,54);if(hyp(q.x-b.x,q.y-b.y)<9.6)[q.x]=W2(s,R(80,84.5),34)}at(M.pl[1-s][0],.35,34)}
    else{if(D<30){/* barreira */const W0=B.filter(q=>q.i).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y)).slice(0,D<24?4:3),sd=Math.sign(b.y-34)||1;W0.forEach((q,i)=>{q.x=b.x+nx*9.2-ny*(i-1.2)*.62;q.y=b.y+ny*9.2+nx*(i-1.2)*.62;q.face=angOf(-nx,-ny);q.wall=1})}for(const q of B)if(!q.wall&&hyp(q.x-b.x,q.y-b.y)<9.2){q.x-=nx*-9;q.y=clamp(q.y+(q.y>34?4:-4),2,66)}}
    p.x=b.x-nx*(shot?1.6:.8);p.y=b.y-ny*(shot?1.6:.8);p.face=angOf(nx,ny)}
  S0.p=p;p.vx=p.vy=0;M.wall=everyone().filter(q=>q.wall);M.wall.forEach(q=>q.wall=0);const h=humanOf(s);if(h){h.cur=p.i;h.lock=.5}const h2=humanOf(1-s);if(h2){const q=B.filter(q=>q.i&&!M.wall.includes(q)).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y))[0];if(q)h2.cur=q.i}
  M.predT=0;emit('set',{set:S0});if(S0.k==='corner')M.stat[s].co++}
function setStep(dt){const M=match,S0=M.set,p=S0.p,b=M.ball,s=S0.side,h=humanOf(s);
  if(S0.k==='throw'){p.hoh=1;b.x=p.x+Math.sin(p.face)*.1;b.y=p.y+Math.cos(p.face)*.1;b.z=2.15}
  for(const q of everyone()){if(q===p){q.vx*=.8;q.vy*=.8;continue}if(q.i===0||S0.k==='pen'||S0.k==='ko'||S0.k==='corner'||M.wall.includes(q)){mv(q,dt,0,0);turn(q,dt,angOf(b.x-q.x,b.y-q.y),5);continue}
    const c=ctl(q);if(c&&hyp(c.in.x,c.in.y)>.3){q.sprint=c.in.held.sprint;drive(q,dt,c.in.x,c.in.y,1,false)}else{const ox=q.x,oy=q.y;roam2(q,dt);if(S0.k==='throw'&&hyp(q.x-b.x,q.y-b.y)<14&&q.side===s)mv(q,dt,0,0,40)}
    if(q.side!==s){const d=hyp(q.x-b.x,q.y-b.y),r=S0.k==='throw'?3:9.2;if(d<r){q.x+=(q.x-b.x)/(d||1)*(r-d)*.2;q.y+=(q.y-b.y)/(d||1)*(r-d)*.2}}}
  M.hum.forEach(h=>command(h,dt));if(M.st!=='set')return;
  if(h?M.t>14&&!M.tn:M.t>(S0.k==='pen'?1.8:S0.k==='ko'?1.1:1.5)){/* o computador marca (e tu, se te esqueceres) */const D=hyp(105-uOf(s,b.x),34-vOf(s,b.y)),fwd=s?-Math.PI/2:Math.PI/2;
    if(S0.k==='pen')shoot(p,R(.25,.6),pick([-1,1])*R(.75,1));else if(S0.k==='corner')longBall(p,p.face,Math.random());else if(S0.k==='fk'&&D<27&&Math.abs(vOf(s,b.y)-34)<18)shoot(p,R(.4,.7),pick([-1,1])*R(.6,1),{fin:1});
    else if(S0.k==='gk'&&Math.random()<.55||S0.k==='fk'&&D<48&&D>27&&Math.random()<.6)longBall(p,fwd+R(-.5,.5),R(.5,1));else{const q=pickMate(p,S0.k==='throw'?p.face:S0.k==='ko'?-fwd:fwd,'pass',.2,true);q?passTo(p,q,{k:'pass',pow:.2}):longBall(p,fwd,.6)}}}

/* ---------- regras ---------- */
function frameHit(x0,y0,z0){/* postes e barra */const M=match,b=M.ball;for(const gx of[0,105]){if((x0-gx)*(b.x-gx)>0)continue;const dx=b.x-x0;if(Math.abs(dx)<1e-6)continue;const k=(gx-x0)/dx,y=y0+(b.y-y0)*k,z=z0+(b.z-z0)*k+.11,post=Math.abs(Math.abs(y-34)-3.66)<.17&&z<2.55,bar=Math.abs(z-2.5)<.16&&Math.abs(y-34)<3.7;
    if(post||bar){b.x=gx+Math.sign(x0-gx)*.12;b.vx*=-R(.45,.7);if(post)b.vy=b.vy*.6+R(-3,3);if(bar)b.vz=(z>2.5?1:-1)*R(1,4);b.cv=0;sfx('post');M.hype[0]=M.hype[1]=.9;M.shk=1;M.predT=0;if(M.shot)M.shot.post=1;emit('post');return true}
    if(Math.abs(y-34)<3.6&&z<2.45)return gx===105?'g0':'g1'}}
function bounds(){const M=match,b=M.ball,L=M.last?M.last.side:0;if(b.y<-.15||b.y>68.15){emit('out');dead({k:'throw',side:1-L,x:clamp(b.x,1,104),y:b.y<0?0:68},.9);return}
  if(b.x<-.2||b.x>105.2){const s=b.x<0?1:0;/* s ataca esta baliza */if(L===s){emit('wide');dead({k:'gk',side:1-s,x:0,y:b.y},1.5)}else dead({k:'corner',side:s,x:s?.3:104.7,y:b.y<34?.3:67.7},1.3);if(M.shot&&L===s)M.hype[s]=.75}}
function goal(s){const M=match,own0=M.last&&M.last.side!==s&&!M.shot,p=own0?M.last:M.shot?M.shot.p:M.last&&M.last.side===s?M.last:pls(s)[9]||pls(s)[1];if(M.so){M.so.res=1;return}
  M.score[s]++;if(M.shot&&!M.shot.ct)M.stat[s].on++;const as=!own0&&M.shot&&M.shot.as||null;rate(p,own0?-1:1.2,own0?'':'g');rate(as,.7,'as');pls(1-s).forEach(q=>rate(q,q.i?q.role==='DF'?-.15:-.05:-.3));M.goals.push({as:as&&as.nm,s,n:p.nm,m:Math.min(halfEnd(),Math.floor(M.min)+1),og:own0});M.st='goal';M.phase='goal';M.t=0;M.inNet=true;M.ce={side:s};M.own=null;M.passTo=null;const sc=own0?pls(s).slice(1).sort((a,b)=>hyp(a.x-M.ball.x,a.y-M.ball.y)-hyp(b.x-M.ball.x,b.y-M.ball.y))[0]:p;M.scorer=sc;sc.celOn=true;sc.celT=0;M.hype[s]=1;M.hype[1-s]=.15;sfx('roar',1.2);M.shot=null;emit('goal',{p,s,own:own0})}
function celebrate(dt){const M=match,s=M.ce.side,sc=M.scorer,cx=s?6:99,cy=sc.y<34?4:64;netBall(dt);
  for(const p of everyone()){if(p.gd){gkStep(p,dt);continue}if(p.side===s){p.cele=p.i||M.t>1?1:0;if(p===sc){const run=M.t<2.6&&hyp(cx-p.x,cy-p.y)>1;if(run)go(p,dt,cx,cy,6.5);else{mv(p,dt,0,0);p.celT+=dt;turn(p,dt,s?.7:-.7,4)}}else if(p.i&&M.t>.4)go(p,dt,sc.x+Math.cos(p.i*1.3)*1.7,sc.y+Math.sin(p.i*1.3)*1.7,6);else mv(p,dt,0,0)}else{p.sad=1;go(p,dt,mix(p.x,52.5,.02),p.y,1.4)}integrate(p,dt)}apart()}
function netBall(dt){const M=match,b=M.ball,s=b.x>52?0:1,g=s?0:105,d=s?-1:1;phys(b,dt);if(Math.abs(b.y-34)<4.2&&(b.x-g)*d>0){const dp=(b.x-g)*d,mxd=1.2+.9*(1-clamp(b.z/2.44,0,1));if(dp>mxd-.15){b.x=g+d*(mxd-.15);b.vx*=-.12;b.vy*=.4}if(Math.abs(b.y-34)>3.5){b.y=34+Math.sign(b.y-34)*3.5;b.vy*=-.15}if(b.z>2.25){b.z=2.25;b.vz=Math.min(0,b.vz)}}b.spin+=hyp(b.vx,b.vy)*dt*3}

/* ---------- desempate por penáltis ---------- */
function shootout(){const M=match;M.so={n:[0,0],sc:[0,0],turn:0,log:[[],[]],i:0};emit('so');nextPen()}
function nextPen(){const M=match,S=M.so,s=S.turn;S.res=null;S.t=0;setPiece({k:'pen',side:s,x:W2(s,94,34)[0],y:34});const L=pls(s).filter(p=>p.i).sort((a,b)=>(b.nm===M.tk[s].pen)-(a.nm===M.tk[s].pen)||b.a.fin-a.a.fin),p=L[S.n[s]%L.length],o=M.set.p;if(p!==o){[p.x,p.y,p.face,o.x,o.y]=[o.x,o.y,o.face,p.x,p.y];M.set.p=p;const h=humanOf(s);if(h)h.cur=p.i}}
function soStep(dt){const M=match,S=M.so;if(M.st==='set')return;S.t+=dt;if(S.res==null&&(M.gkH||M.st==='dead'||S.t>2.6||M.shot==null&&S.t>.6))S.res=0;if(S.res!=null&&!S.end){S.end=S.t+1.3;const s=S.turn;S.n[s]++;S.sc[s]+=S.res;S.log[s].push(S.res);if(S.res){sfx('roar',1);M.hype[s]=1}emit('pen',{ok:S.res,s,p:M.set.p})}
  if(S.end&&S.t>S.end){S.end=0;const[a,b]=S.sc,[x,y]=S.n,la=Math.max(0,5-x),lb=Math.max(0,5-y),done=x>=5&&y>=5?x===y&&a!==b:a>b+lb||b>a+la;if(done){finish();return}S.turn=1-S.turn;nextPen()}}
function finish(){const M=match;M.st='end';M.phase='end';M.t=0;sfx('whistle');emit('end')}

/* ---------- um passo de jogo ---------- */
const halfEnd=()=>[45,90,105,120][match.half-1];
const breakAt=min=>{const M=match;M.half++;M.min=min;M.st='half';M.phase='play';M.t=0;sfx('whistle');emit('half')};
function clock(dt){const M=match;if(M.tn)return;M.min+=dt*45/M.o.half;const end=halfEnd();if(M.min>=end){const b=M.ball,s=M.own?M.own.side:M.poss,hot=uOf(s,b.x)>74&&(M.own||M.passTo||M.shot);if(M.min>end+4||!hot&&M.min>end+.6){const tie=M.o.cup&&M.score[0]===M.score[1];if(M.half===1||M.half===3||M.half===2&&tie)breakAt(end);else if(tie){sfx('whistle');shootout()}else finish()}}}
function secondHalf(){const M=match;everyone().forEach(p=>p.sta=Math.min(100,p.sta+(M.half===2?12:8)));setPiece({k:'ko',side:M.half===3?M.first:1-M.first})}
function step(dt){const M=match;M.t+=dt;
  for(const p of everyone()){for(const k of['kick','cd','tc','lock','trap','down','burst'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);if(p.jump>0)p.jump=Math.max(0,p.jump-dt*1.5);if(p.slide>0){slideStep(p,dt);p.slide=Math.max(0,p.slide-dt*1.15)}if(p.tk){p.tt+=dt/.62;if(p.tt>=1){p.tk=0;p.tt=0;p.burst=.7}}}
  if(M.st==='set')setStep(dt);
  else if(M.st==='live'){M.pt=(M.pt||0)+dt;if(M.shot)M.shot.t+=dt;const b=M.ball;M.predT=(M.predT||0)-dt;if(M.predT<=0){M.predT=.08;predict();chase()}
    if(!M.so){M.hum.forEach(h=>command(h,dt));if(!live()){apart();return}for(const p of everyone()){const h=ctl(p);if(h&&(p.i||M.own===p||M.gkH===p))continue;brain(p,dt);if(!live())break}}
    else everyone().forEach(p=>mv(p,dt,0,0));
    if(live()&&M.gkH){const g=M.gkH,hd=gkHands(g);b.x=hd[0];b.y=hd[1];b.z=hd[2];M.gkT+=dt;const st=g.gd&&g.gd.st==='catch';if(st&&(g.gd.h||0)>(humanOf(g.side)?6:.9)&&!M.so){const f=g.side?-Math.PI/2:Math.PI/2,q=Math.random()<.6&&pickMate(g,f,'pass',.3);q&&nearOpp(q)>5?passTo(g,q,{k:'pass',pow:.4}):longBall(g,f+R(-.4,.4),R(.5,1))}}
    else if(live()&&M.own)dribble(M.own,dt);else if(M.so&&M.so.res)netBall(dt);else if(live()){const n=Math.max(1,Math.ceil(hyp(b.vx,b.vy)*dt/.25));let g;for(let i=0;i<n&&!g&&live();i++){const X=b.x,Y=b.y,Z=b.z;phys(b,dt/n);g=frameHit(X,Y,Z);for(const s of[0,1])keeperTouch(M.pl[s][0],dt/n);if(!M.gkH&&!g&&!M.so)contact(dt/n);if(M.own||M.gkH)break}b.spin+=hyp(b.vx,b.vy)*dt*4;if(b.bn){b.bn=0;sfx('kick',.12)}
      if(g==='g0'||g==='g1')goal(g==='g0'?0:1)}
    if(M.shot&&M.shot.sv&&!M.shot.ct){M.shot.ct=1;M.stat[M.shot.s].on++}
    if(live()&&!M.gkH&&!M.so)bounds();if(live()&&!M.so){clock(dt);if(M.own||M.gkH)M.stat[(M.own||M.gkH).side].pos+=dt}}
  else if(M.st==='goal'){if(M.so){netBall(dt)}else celebrate(dt)}
  else if(M.st==='dead'){if(!M.so&&M.t>M.wait){M.wait=1e9;emit('cut',{set:M.next})}phys(M.ball,dt);const b=M.ball;if(Math.abs(b.x-52.5)>58||Math.abs(b.y-34)>38){b.vx*=.5;b.vy*=.5;b.x=clamp(b.x,-5,110);b.y=clamp(b.y,-4,72)}for(const p of everyone())if(!(p.lock>0))mv(p,dt,p.vx*.5,p.vy*.5,6)}
  if(M.so)soStep(dt);if(!match)return;
  if(M.st!=='goal'||M.so){for(const p of everyone()){if(p.gd)gkStep(p,dt);else integrate(p,dt)}apart()}
  refs(dt);for(const s of[0,1]){const u=uOf(s,M.ball.x),t=M.st==='goal'?(M.ce&&M.ce.side===s?1:.15):(M.own?M.own.side:M.poss)===s&&u>75?.6:.27;M.hype[s]+=(t-M.hype[s])*dt*(M.hype[s]>t?.35:1.2)}}
function refs(dt){const M=match,b=M.ball,[r,a,c]=M.refs,tx=clamp(b.x-9,8,97),ty=clamp(b.y+(b.y>34?-9:9),6,62);go(r,dt,tx,ty,6);r.x+=r.vx*dt;r.y+=r.vy*dt;const l0=105-offLine(1),l1=offLine(0);for(const[q,x,y]of[[a,Math.min(l0,b.x,52.5),-1.3],[c,Math.max(l1,b.x,52.5),69.3]]){go(q,dt,clamp(x,0,105),y,6.5,y<0?0:Math.PI);q.x+=q.vx*dt;q.y=y;q.vy=0}}
/* o computador troca o mais cansado, ou quem já tem amarelo, na segunda parte, até três, numa paragem calma */
function cpuSub(k){const M=match;if(M.so||M.tn||M.min<58||!['throw','gk','ko'].includes(k))return;M.subT=M.subT||[0,0];
  for(const s of[0,1]){if(humanOf(s)||M.subs[s]>2||M.min<M.subT[s])continue;const L=pls(s).filter(p=>p.i).sort((a,b)=>a.sta-a.yc*12-b.sta+b.yc*12);for(const p of L){const x=M.bench[s].find(x=>x.pos===p.role);if(!x)continue;const out=p.nm;if(substitute(s,p.i,x)){M.subT[s]=M.min+7;emit('sub',{s,in:x.name,out})}break}}}
/* substituições e tática, a partir da pausa */
function substitute(s,i,x){const M=match,p=M.pl[s][i];if(M.subs[s]>=5||p.off)return false;M.subs[s]++;M.bench[s]=M.bench[s].filter(q=>q!==x);const no=20+M.subs[s]*2+(hsh(x.name)%2),yc=0;dress(p,x,no);p.cap=false;p.yc=yc;return true}
/* antes do jogo mexe-se à vontade, sem gastar substituições */
function setEleven(s,xi){const M=match,L=roster(M.o.teams[s]);M.pl[s].forEach((p,i)=>{const c=p.cap;dress(p,xi[i],NUM[i]);p.cap=c});M.pl[s].forEach(p=>p.cap=false);M.pl[s].slice().sort((a,b)=>b.sk-a.sk)[0].cap=true;M.bench[s]=L.filter(x=>!xi.includes(x)).sort((a,b)=>b.sk-a.sk).slice(0,9)}
function setForm(s,f){const M=match,S0=slotsOf(f);M.form[s]=f;M.pl[s].forEach((p,i)=>{p.hu=clamp(S0[i].v*105,2,60);p.hv=S0[i].u*68;p.role=roleOf(S0[i],i)})}
