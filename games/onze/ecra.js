/* ---------- Onze 04: ecrã, comandos e menus ---------- */
const store={get(k,d){try{return JSON.parse(localStorage.getItem('onze-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('onze-'+k,JSON.stringify(v))}catch(e){}}};
const CFG={diff:1,half:180,cam:0,rep:true,wx:'noite',side:0,home:21,away:22,alt:[0,0],...store.get('cfg',{})},saveCfg=()=>store.set('cfg',CFG);
SOUND=store.get('som',true);VIEW='tv';
const WXS={noite:['Noite',{k:'clear',day:false,wet:.1,mud:.1}],dia:['Dia de sol',{k:'clear',day:true,wet:.05,mud:.12}],chuva:['Chuva',{k:'rain',day:false,wet:.75,mud:.4}],neve:['Neve',{k:'snow',day:true,wet:.35,mud:.3}]};
const HALVES=[[120,'4 min'],[180,'6 min'],[300,'10 min'],[450,'15 min']],CAMS=['Normal','Longe','Próxima'];
let mode='menu',paused=false,acc=0,cupGame=false,flow=null;

/* ---------- comandos ---------- */
const mkIn=()=>({x:0,y:0,held:{},hit:{}}),BT=['pass','long','shot','thru','sprint','sw','sp'];
const SETAS={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
/* teclas: nome, a de origem e as que também servem. TC guarda só as que o jogador mudou */
const TL={up:['Cima','ArrowUp'],down:['Baixo','ArrowDown'],left:['Esquerda','ArrowLeft'],right:['Direita','ArrowRight'],pass:['Passe e pressão','KeyS'],shot:['Remate','KeyD'],long:['Bola longa e carrinho','KeyA'],thru:['Passe em rutura','KeyW'],sprint:['Correr','KeyE','ShiftLeft','ShiftRight'],sw:['Trocar de jogador','KeyQ','Space'],sp:['Finta','KeyC']};
const WASD={up:['KeyW','W'],left:['KeyA','A'],down:['KeyS','S'],right:['KeyD','D'],pass:['KeyJ','J'],shot:['KeyK','K'],long:['KeyL','L'],thru:['KeyI','I'],sprint:['ShiftLeft','Shift'],sp:['KeyE','E']};
const TNOME={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Espaço',ShiftLeft:'Shift',ShiftRight:'Shift direito'},tnome=(c,k)=>TNOME[c]||(k&&k.trim().length===1?k.toUpperCase():c.replace(/^Key|^Digit/,''));
let TC=store.get('teclas',{}),KEYS={},DIRK={};
const tec=id=>TC[id]||[TL[id][1],tnome(TL[id][1])],dirId=id=>'Arrow'+id[0].toUpperCase()+id.slice(1);
function ligaTeclas(){KEYS={};DIRK={};const poe=(c,id)=>{if(KEYS[c]||DIRK[c])return;const d=SETAS[dirId(id)];if(d)DIRK[c]=d;else KEYS[c]=id};for(const id in TL)poe(tec(id)[0],id);
  /* as setas continuam a servir para andar; as outras teclas extra só enquanto a ação estiver como veio */
  for(const id in TL)if(SETAS[dirId(id)])poe(TL[id][1],id);else if(!TC[id])TL[id].slice(2).forEach(c=>poe(c,id))}ligaTeclas();
function mudaTecla(id,c,k){const era=tec(id),o=Object.keys(TL).find(x=>x!==id&&tec(x)[0]===c);if(o)TC[o]=era;TC[id]=[c,tnome(c,k)];for(const x in TC)if(TC[x][0]===TL[x][1])delete TC[x];store.set('teclas',TC);kd.clear();kq.clear();ligaTeclas();return o}
const teclasDe=id=>[...new Set([tec(id)[1],...Object.keys(KEYS).filter(c=>KEYS[c]===id&&c!==tec(id)[0]).map(c=>c==='ShiftRight'?'Shift':tnome(c))])].join(' ou '),DIRS=['up','left','down','right'],
 andar=()=>DIRS.some(d=>TC[d])?DIRS.map(d=>tec(d)[1]).join(', ')+(Object.keys(SETAS).every(c=>DIRK[c])?' ou as setas':''):'as setas';
/* kq e tch.q guardam o que foi carregado desde a última leitura: um toque mais curto que um quadro também conta */
const kd=new Set(),kq=new Set(),tch={on:false,x:0,y:0,b:{},q:{}},INP=[mkIn(),mkIn()];let lastPad=[];
addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input,select'))return;if(mode==='jogo'){if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();e.preventDefault();return}if(!paused&&(KEYS[e.code]||DIRK[e.code])){kd.add(e.code);if(!e.repeat)kq.add(e.code);e.preventDefault();return}}
  if(SETAS[e.code]&&menuMove(SETAS[e.code]))e.preventDefault()});
addEventListener('keyup',e=>kd.delete(e.code));addEventListener('blur',()=>{kd.clear();tch.b={};tch.x=tch.y=0;if(mode==='jogo'&&!paused&&!flow)togglePause()});
/* comando: a cruz do PlayStation está no botão 0 */
const PADB=[[0,'pass'],[1,'long'],[2,'shot'],[3,'thru'],[5,'sprint'],[7,'sprint'],[4,'sw'],[6,'sp']];
function readPads(){let L=[];try{L=[...(navigator.getGamepads?.()||[])].filter(p=>p&&p.connected&&p.axes.length>=2)}catch(e){}return L}
function gather(){const pads=readPads(),two=match&&match.hum.length===2,src=[[],[]];
  /* um jogador: tudo serve. Dois: teclado + comando, ou dois comandos */
  if(!two)src[0]=['k','t',...pads];else if(pads.length>=2){src[0]=[pads[0]];src[1]=[pads[1],'k']}else{src[0]=['k','t'];src[1]=pads.slice(0,1)}
  INP.forEach((I,i)=>{let x=0,y=0;const h={};for(const s of src[i]){if(s==='k'){for(const c of new Set([...kd,...kq])){if(DIRK[c]){x+=DIRK[c][0];y+=DIRK[c][1]}if(KEYS[c])h[KEYS[c]]=true}}
      else if(s==='t'){x+=tch.x;y+=tch.y;for(const k in tch.b)if(tch.b[k])h[k]=true;if(tch.far||tch.run)h.sprint=true;for(const k in tch.q)h[k]=true}
      else{const ax=s.axes[0],ay=s.axes[1],m=hyp(ax,ay);if(m>.25){x+=ax;y+=ay}const b=n=>s.buttons[n]&&s.buttons[n].pressed;x+=(b(15)?1:0)-(b(14)?1:0);y+=(b(13)?1:0)-(b(12)?1:0);for(const[n,k]of PADB)if(b(n))h[k]=true}}
    const m=hyp(x,y);if(m>1){x/=m;y/=m}I.x=x;I.y=y;for(const k of BT){if(h[k]&&!I.held[k])I.hit[k]=true;I.held[k]=!!h[k]}});kq.clear();tch.q={};
  /* botões do comando fora do jogo */
  pads.forEach((p,i)=>{const was=lastPad[i]||[],b=p.buttons.map(q=>q.pressed),hit=n=>b[n]&&!was[n];lastPad[i]=b;const ax=Math.round(p.axes[0]),ay=Math.round(p.axes[1]);if(hit(9)&&mode==='jogo')togglePause();else if(mode!=='jogo'||paused||flow){const d=hit(14)?[-1,0]:hit(15)?[1,0]:hit(12)?[0,-1]:hit(13)?[0,1]:(ax||ay)&&!was.ax?[ax,ay]:null;b.ax=!!(ax||ay);if(d)menuMove(d);if(hit(0)&&document.activeElement?.click&&document.activeElement!==document.body)document.activeElement.click();if(hit(1))document.querySelector('#menu [data-back]')?.click()}})}
/* correr no toque: um toque liga e desliga, manter carregado corre só enquanto carregas */
const runUI=()=>$('correr').classList.toggle('dn',!!(tch.run||tch.far));
{const b=$('correr');let t=0,was=false;b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){ }was=!!tch.run;t=performance.now();tch.run=true;runUI()});const up=()=>{if(!t)return;if(was||performance.now()-t>350)tch.run=false;t=0;runUI()};for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,up);b.addEventListener('contextmenu',e=>e.preventDefault())}
/* toque: manípulo onde pousar o polegar, à esquerda */
{const z=$('zona'),st=$('stick'),nb=$('nub');let id=null,ox=0,oy=0;const R0=52;const mvt=e=>{let dx=e.clientX-ox,dy=e.clientY-oy;const d=hyp(dx,dy);if(d>R0*1.5){ox+=dx*(1-R0*1.5/d);oy+=dy*(1-R0*1.5/d);dx=e.clientX-ox;dy=e.clientY-oy;st.style.transform=`translate(${ox}px,${oy}px)`}const m=Math.min(1,d/R0),k=d>7?m/d:0;tch.x=dx*k;tch.y=dy*k;tch.far=d>R0*1.25;runUI();nb.style.transform=`translate(${dx*Math.min(1,R0/(d||1))}px,${dy*Math.min(1,R0/(d||1))}px)`};
  z.addEventListener('pointerdown',e=>{if(id!=null)return;id=e.pointerId;try{z.setPointerCapture(id)}catch(_){ }ox=e.clientX;oy=e.clientY;st.style.transform=`translate(${ox}px,${oy}px)`;st.classList.add('on');mvt(e);e.preventDefault()});
  z.addEventListener('pointermove',e=>{if(e.pointerId===id)mvt(e)});const up=e=>{if(e.pointerId!==id)return;id=null;tch.x=tch.y=0;tch.far=tch.run=false;runUI();st.classList.remove('on');st.style.transform='';nb.style.transform=''};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);
  for(const b of document.querySelectorAll('#botoes [data-k]')){const k=b.dataset.k,on=v=>e=>{e.preventDefault();tch.b[k]=v;if(v)tch.q[k]=1;b.classList.toggle('dn',v)};b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId)}catch(_){ }on(true)(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,on(false));b.addEventListener('contextmenu',e=>e.preventDefault())}}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tch.on){tch.on=true;document.body.classList.add('toque')}},true);if(matchMedia('(pointer:coarse)').matches){tch.on=true;document.body.classList.add('toque')}

/* ---------- câmara ---------- */
/* parte do ecrã livre de botões, em coordenadas de -1 a 1 */
let safe={l:.92,r:.92,t:.86,b:.86},safeT=0;function safeArea(){if(safeT-->0)return safe;safeT=30;const e=$('botoes').getBoundingClientRect(),W=innerWidth,H=innerHeight;safe={l:.92,r:.92,t:.86,b:.86};if(e.width){if(W<H){safe.b=clamp((e.top-8)/H*2-1,.2,.86);const q=$('radar').getBoundingClientRect();if(q.height)safe.t=clamp(1-(q.bottom+6)/H*2,.4,.86)}else safe.r=clamp((e.left-14)/W*2-1,.3,.92)}return safe}
addEventListener('resize',()=>safeT=0);
/* roda e abre a câmara o que for preciso para caberem todos os pontos; g (0 a 1) é quanto isso conta */
function fit(P,L,fov,asp,pts,g){if(g<=0)return fov;const S=safeArea(),D=P.distanceTo(L),t0=Math.tan(fov*Math.PI/360);let t=t0;
  const one=(lo,hi,a,b,h)=>{/* a, b: margens do lado negativo e positivo */const H=Math.max(h,(hi-lo)/(a+b));return[H,clamp(0,hi-b*H,lo+a*H)]},X0=L.x,Y0=L.y,Z0=L.z;
  for(let n=0;n<4;n++){let fx=L.x-P.x,fy=L.y-P.y,fz=L.z-P.z;const l=Math.hypot(fx,fy,fz);fx/=l;fy/=l;fz/=l;const h=Math.hypot(fx,fz)||1,rx=-fz/h,rz=fx/h,ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy;let a=9,b=-9,c=9,d=-9;
    for(const q of pts){const x=q[0]-P.x,y=q[1]-P.y,z=q[2]-P.z,w=Math.max(1,x*fx+y*fy+z*fz),u=(x*rx+z*rz)/w,v=(x*ux+y*uy+z*uz)/w;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}
    const[H,cu]=one(a,b,S.l,S.r,t0*asp),[V,cv]=one(c,d,S.b,S.t,t0);t=Math.max(H/asp,V);const[,cu2]=one(a,b,S.l,S.r,t*asp),[,cv2]=one(c,d,S.b,S.t,t);
    L.set(P.x+(fx+rx*cu2+ux*cv2)*D,P.y+(fy+uy*cv2)*D,P.z+(fz+rz*cu2+uz*cv2)*D)}
  L.set(mix(X0,L.x,g),mix(Y0,L.y,g),mix(Z0,L.z,g));return Math.atan(mix(t0,t,g))*360/Math.PI}
const goalPts=d=>[[d*52.5,0,-3.9],[d*52.5,0,3.9],[d*52.5,2.6,-3.9],[d*52.5,2.6,3.9],[d*54.3,0,-3.9],[d*54.3,0,3.9]];
const CAMP=[{y:19,z:30,f:35},{y:26,z:34,f:38},{y:11.5,z:24,f:31}];
function camera(P,L,q){const M=match,b=q.b,pt=q.asp<1,sn=q.snap;
  if(M.rp){const R0=M.rp,sd=R0.s?-1:1,k=R0.cam,gx=sd*52.5;if(k===0){P.set(gx+sd*6.5,4.6,(R0.z0>0?-1:1)*5);L.set(q.bx,.8+(b.z||0)*.4,q.bz);return{fov:pt?56:36,kL:7,kP:3,zone:36}}const sz=R0.z0>0?1:-1;P.set(clamp(q.bx-sd*8,-46,46),2.6,clamp(q.bz+sz*9,-35,35));L.set(q.bx+sd*2.5,1+(b.z||0)*.3,q.bz);return{fov:pt?52:34,kL:6,kP:2.6,zone:26}}
  if(M.st==='goal'&&!M.so&&M.scorer&&M.t>1.1){/* o festejo, visto de junto à linha */const p=M.scorer,X=p.x-52.5,Z=p.y-34,d=M.ce.side?1:-1,z=Z<0?1:-1;if(!M.gcam){M.gcam=1;M.csnap=1;q.F.cut=1}P.set(clamp(X+d*5.5,-54,54),2.1,clamp(Z+z*5.5,-36,36));L.set(X,1.25,Z);return{fov:pt?46:34,kL:9,kP:sn||q.F.cut?60:3,zone:20,cut:q.F.cut&&(q.F.cut=0,1)}}
  if(M.st==='intro'){const t=M.t;P.set(-46+t*7,7+t*3.4,33-t*.6);L.set(t*3-4,1.5,-4);return{fov:pt?62:44,kL:40,kP:40,zone:70}}
  if(mode==='menu'){P.set(clamp(q.bx*.7,-34,34)-13,5.2,31);L.set(q.bx,1.4,q.bz*.8);return{fov:pt?40:25,kL:2,kP:1.2,zone:40}}
  const S0=M.set,C=CAMP[CFG.cam];if(M.st==='set'&&(S0.k==='pen'||S0.k==='fk'&&M.wall.length)||M.so&&S0){/* atrás de quem marca */const s=S0.side,gx=s?-52.5:52.5,X=S0.x-52.5,Z=S0.y-34,l=hyp(gx-X,Z)||1,nx=(gx-X)/l,nz=-Z/l;P.set(X-nx*8.5-nz*1.5,3.1,Z-nz*8.5+nx*1.5);L.set(X+nx*12,1.3,Z+nz*12);return{fov:pt?56:34,kL:8,kP:8,zone:36}}
  if(S0&&S0.k==='corner'&&(M.st==='set'||M.st==='live'&&M.passTo&&!M.own&&(b.z||0)>.4)){const gx=S0.side?-52.5:52.5,d=Math.sign(gx);L.set(gx-d*8,.6,S0.y<34?-9:9);P.set(gx-d*13,C.y,L.z+C.z+2);return{fov:fit(P,L,pt?58:C.f+3,q.asp,[...goalPts(d),[d*41.5,0,0]],1),kL:3.4,kP:4.5,zone:46}}
  const lead=M.own&&M.st==='live'?clamp(M.own.vx*.75,-5,5):clamp((b.vx||0)*.2,-5,5);const w=pt?30:41;L.set(clamp(q.bx+lead,-w,w),.4,clamp(q.bz*.86-2.5,-26,23));
  /* perto da área a baliza entra sempre no enquadramento, com a bola */
  const ax=Math.abs(q.bx),d=q.bx<0?-1:1,g=pt?sm01(15,27,ax):sm01(7,22,ax);P.set(sn?L.x:clamp(G.look.x,-w,w),C.y+(pt?5+g*5:0),C.z+Math.max(-9,L.z*.62)+(pt?g*2:0));
  const bp=[[q.bx-2,0,q.bz-1],[q.bx+2,0,q.bz-1],[q.bx,1.9,q.bz],[q.bx,0,q.bz+1.2]],fov=fit(P,L,fit(P,L,pt?C.f+17:q.asp<1.5?C.f+4:C.f,q.asp,bp,1),q.asp,[...goalPts(d),...bp],g);return{fov,kL:3.4,kP:4.5,zone:CFG.cam===2?34:46}}
G.cam3=(P,L,q)=>{const r=camera(P,L,q);if(r.cut){G.look.copy(L);G.cpos.copy(P)}return r};

/* seta por cima de quem comandas, anel nos pés, alvo do passe */
let MK=null;function markers(){const T=THREE;if(!MK){MK=[0,1].map(i=>{const col=i?0x2f7bff:0xff2438,c=new T.Mesh(new T.ConeGeometry(.2,.36,4),new T.MeshBasicMaterial({color:col,fog:false,toneMapped:false}));c.rotation.x=Math.PI;const r=new T.Mesh(new T.RingGeometry(.52,.64,36),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));r.rotation.x=-Math.PI/2;G.sc.add(c);G.sc.add(r);return{c,r}});const t=new T.Mesh(new T.RingGeometry(.35,.44,32),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false,toneMapped:false}));t.rotation.x=-Math.PI/2;G.sc.add(t);MK.t=t}
  const M=match,on=mode==='jogo'&&!M.rp&&['live','set','dead'].includes(M.st);MK.forEach((m,i)=>{const h=M.hum[i],p=h&&M.pl[h.side][h.cur];m.c.visible=m.r.visible=!!(on&&p&&!p.off);if(!m.c.visible)return;m.c.position.set(p.x-52.5,2.42*(p.tr.t/1.8)+.12*Math.sin(G.t*5),p.y-34);m.c.rotation.y=G.t*2;m.r.position.set(p.x-52.5,.04,p.y-34)});
  const q=M.passTo;MK.t.visible=!!(on&&q&&!M.own&&humanOf(q.side)&&M.st==='live');if(MK.t.visible){const e=meet(q);MK.t.position.set(e[0]-52.5,.045,e[1]-34)}}

/* ---------- repetição ---------- */
const RK=['x','y','vx','vy','face','kick','dive','ddir','gr','gu','dh','gst','gc','cz','jump','slide','down','hoh','trap','tk','tt','ts'];
function record(dt){const M=match;M.recT+=dt;if(M.recT<.033)return;M.recT=0;const f=[M.ball.x,M.ball.y,M.ball.z,M.ball.spin,M.inNet?1:0];for(const s of[0,1])for(const p of M.pl[s]){for(const k of RK)f.push(p[k]||0);f.push(p.hidden?1:0)}M.rec.push(f);if(M.rec.length>190)M.rec.shift()}
const cast=()=>match.pl.map(L=>L.map(p=>({i:p.i,side:p.side,role:p.role,nm:p.nm,dr:p.dr})));
function playClip(F,s,cam,pl){const M=match;M.rp={F,s,t:0,rate:.62,z0:F[F.length-1][1]-34,cam,view:{phase:'replay',col:M.col,refs:null,ball:{},pl}};M.phase='replay';M.csnap=1;replayStep(0);$('rep').hidden=false}
function startReplay(){const M=match,F=M.rec;if(F.length<50){M.rp=null;return kickAfterGoal()}M.rec=[];playClip(F,M.ce.side,RI(0,1),cast())}
/* cada golo fica guardado, com quem estava em campo, para rever no fim */
function saveClip(){const M=match,g=M.goals[M.goals.length-1];if(M.rec.length<50||!g||g.clip)return;g.clip=1;(M.clips=M.clips||[]).push({F:M.rec.map(f=>Float32Array.from(f)),s:M.ce.side,pl:cast(),t:`${shortName(g.n)}${g.og?' (p.b.)':''} ${g.m}'`,sc:M.score.join('–')})}
function nextClip(){const M=match,c=M.clips[++M.ver];if(c){playClip(c.F,c.s,0,c.pl);msg(c.sc,c.t,2.6);return}M.ver=null;M.rp=null;M.phase='end';M.csnap=1;$('rep').hidden=true;$('msg').className='';flow=()=>{};show(endHtml)}
function replayStep(dt){const M=match,R0=M.rp;R0.t+=dt*R0.rate*30;const n=R0.F.length-1,i=Math.floor(R0.t);if(i>=n){if(R0.cam===0&&!R0.two||R0.two){endReplay();return}R0.two=1;R0.cam=0;R0.t=Math.max(0,n-75);M.csnap=1;return}
  const a=R0.F[i],b=R0.F[i+1],k=R0.t-i,V=R0.view,m=j=>a[j]+(b[j]-a[j])*k;V.ball.x=m(0);V.ball.y=m(1);V.ball.z=m(2);V.ball.spin=m(3);V.ball.vx=(b[0]-a[0])*30;V.ball.vy=(b[1]-a[1])*30;V.inNet=!!a[4];let j=5;for(const s of[0,1])for(const p of V.pl[s]){for(const q of RK){if(q==='face'){p.face=a[j]+wrap(b[j]-a[j])*k}else if(q==='tk'||q==='ts'||q==='ddir')p[q]=a[j];else p[q]=m(j);j++}p.hidden=!!a[j++]}}
function endReplay(){const M=match;if(M.ver!=null)return nextClip();M.rp=null;M.phase='restart';$('rep').hidden=true;kickAfterGoal()}
const afterGoal=()=>{saveClip();CFG.rep?startReplay():kickAfterGoal()};
function kickAfterGoal(){const M=match;fade(()=>setPiece({k:'ko',side:1-M.ce.side}))}

/* ---------- faixas e textos ---------- */
let msgT=0;function msg(a,b,t=2.2,cls=''){$('msg').className='on '+cls;$('msg').innerHTML=`<b>${esc(a)}</b>${b?`<span>${esc(b)}</span>`:''}`;msgT=t}
let fd=null;function fade(fn){if(fd)return;const M=match;fd={t:0,fn,M};$('fade').classList.add('on')}
function fadeStep(dt){if(!fd)return;fd.t+=dt;if(fd.fn&&fd.t>.17){const f=fd;const g=f.fn;f.fn=null;if(match===f.M){g();if(match)match.csnap=1}$('fade').classList.remove('on')}if(fd.t>.36)fd=null}
const SETN={corner:'Canto',throw:'Lançamento',gk:'Pontapé de baliza',fk:'Livre',pen:'Penálti',ko:'Pontapé de saída'};
function drain(){const M=match;while(match===M&&M.ev.length){const e=M.ev.shift();if(e.k==='cut'){if(!M.tn)fade(()=>setPiece(e.set));continue}if(mode!=='jogo'){if(e.k==='end'||e.k==='half')attract();continue}
  if(e.k==='goal'){msg('Golo!',`${shortName(e.p.nm)}${e.own?' (p.b.)':''} ${M.tn?'':M.goals[M.goals.length-1].m+"'"}`,4.2,'golo');G.pyroT=2.9;hud(true)}
  else if(e.k==='foul'){const n=shortName(e.p.nm);msg(e.pen?'Penálti!':'Falta',e.card==='r'?`Vermelho direto para ${n}`:e.card==='yr'?`Segundo amarelo, ${n} está expulso`:e.card==='y'?`Amarelo para ${n}`:`de ${n}`,2,e.card==='y'?'am':e.card?'vm':'')}
  else if(e.k==='sub')msg(`Troca: ${M.meta.names[e.s]}`,`Entra ${shortName(e.in)}, sai ${shortName(e.out)}`,2.4);
  else if(e.k==='offside')msg('Fora de jogo',shortName(e.p.nm),1.6);else if(e.k==='post')msg('No ferro!','',1.4);else if(e.k==='save'&&M.shot)msg('Grande defesa!',shortName(e.p.nm),1.4)
  else if(e.k==='set'&&['corner','pen','fk'].includes(e.set.k)&&!M.so)msg(SETN[e.set.k],M.meta.names[e.set.side],1.3);else if(e.k==='so')msg('Desempate por penáltis','',2)
  else if(e.k==='pen')msg(e.ok?'Marcou!':'Falhou!',shortName(e.p.nm),1.2);else if(e.k==='half')halfTime();else if(e.k==='end')setTimeout(()=>match===M&&fullTime(),1400)}}

/* ---------- HUD ---------- */
const staCor=p=>p.sta<30?'vm':p.sta<50?'am':'';
let hudK='',radT=0;function hud(force){const M=match;if(!M)return;const live=mode==='jogo';document.body.classList.toggle('jogo',live);document.body.classList.toggle('cena',!!M.rp||M.st==='goal'&&!M.so);if(!live)return;
  const min=M.so?'Pen.':Math.floor(M.min)>halfEnd()?`${halfEnd()}+`:Math.floor(M.min)+"'",k=(M.tn?'t'+M.tn.n+'/'+M.tn.g:'')+M.score.join()+min+(M.so?M.so.log.join('|'):'');if(k!==hudK||force){hudK=k;$('plc').innerHTML=M.tn?`<i style="background:${M.col[0][0]}"></i><b>Golos</b><em>${M.tn.g}</em><span>de ${M.tn.n}</span>`:[0,1].map(s=>`<i style="background:${M.col[s][0]}"></i><b>${esc(M.o.teams[s].k)}</b><em>${M.so?M.so.sc[s]:M.score[s]}</em>`).join('')+`<span>${min}</span>`+(M.so?`<div class="pens">${[0,1].map(s=>`<p>${Array.from({length:Math.max(5,M.so.log[s].length)},(_,i)=>`<u class="${M.so.log[s][i]===1?'ok':M.so.log[s][i]===0?'no':''}"></u>`).join('')}</p>`).join('')}</div>`:'')}
  [0,1].forEach(i=>{const h=M.hum[i],e=$('jog'+i),p=h?M.pl[h.side][h.cur]:M.hum.length===1&&i===1?(M.own&&!humanOf(M.own.side)?M.own:null):null;e.hidden=!p||!!M.rp;if(!p||M.rp)return;const n=p.no+p.nm+p.yc;if(e.dataset.n!==n){e.dataset.n=n;e.querySelector('b').textContent=shortName(p.nm);e.querySelector('i').textContent=p.no;e.querySelector('.am').hidden=!p.yc}{const u=e.querySelector('.fol u');u.style.transform=`scaleX(${p.sta/100})`;u.className=staCor(p)}const pw=h&&(h.ch||h.buf)?h.buf?h.buf.pow:h.pow:0;e.querySelector('.for').classList.toggle('on',pw>0);e.querySelector('.for u').style.transform=`scaleX(${Math.min(1,pw)})`});
  if(tch.on&&M.hum[0]){const s=M.hum[0].side,a=M.own?M.own.side===s:M.gkH?M.gkH.side===s:M.passTo?M.passTo.side===s:M.st==='set'?M.set.side===s:true;if(hud.a!==a){hud.a=a;const T0=a?{pass:'Passe',long:'Longa',shot:'Remate',thru:'Rutura'}:{pass:'Pressão',long:'Carrinho',shot:'2.º homem',thru:'Guarda-redes'};for(const b of document.querySelectorAll('#botoes button'))if(T0[b.dataset.k])b.querySelector('span').textContent=T0[b.dataset.k]}}
  /* radar */if((radT-=1)>0)return;radT=4;const c=$('radar').getContext('2d'),w=280,h=182,X=x=>5+x/105*270,Y=y=>4+y/68*174;c.clearRect(0,0,w,h);c.fillStyle='rgba(12,30,14,.62)';c.fillRect(0,0,w,h);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.5;c.strokeRect(5,4,270,174);c.beginPath();c.moveTo(140,4);c.lineTo(140,178);c.moveTo(164,91);c.arc(140,91,24,0,7);c.stroke();c.strokeRect(5,40,42,103);c.strokeRect(233,40,42,103);
  const V=M.rp?M.rp.view:M;for(const s of[0,1])for(const p of V.pl[s]){if(p.hidden)continue;c.fillStyle=p.i?M.col[s][0]:M.col[s].g;c.beginPath();c.arc(X(p.x),Y(p.y),5,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=1.3;c.stroke();const h=M.hum.findIndex(h=>h.side===s&&h.cur===p.i);if(h>=0&&!M.rp){c.strokeStyle=h?'#2f7bff':'#ff2438';c.lineWidth=3;c.beginPath();c.arc(X(p.x),Y(p.y),8,0,7);c.stroke()}}c.fillStyle='#fff';c.strokeStyle='#000';c.lineWidth=1.5;c.beginPath();c.arc(X(V.ball.x),Y(V.ball.y),3.6,0,7);c.fill();c.stroke()}

/* ---------- dicas ---------- */
/* aparecem quando fazem falta e desaparecem de vez assim que usas o comando */
const TIPS=[['shot','remate','Remate','','□ / X','e larga: mais tempo, mais força'],['pass','passe','Passe','','✕ / A','para tocar no colega para onde apontas'],['sprint','correr','Correr','','R1','para acelerar no espaço livre'],['pass','pressao','Pressão','','✕ / A','e mantém para roubar a bola'],['sw','trocar','Trocar','','L1','para comandar outro jogador']];
let tipsOn=store.get('dicas',true),known=store.get('sabe',{}),tip=null,tipT=0;
function tips(dt){const M=match,el=$('dica'),h=M.hum[0];let want=null;if(tipsOn&&h&&!M.tn&&mode==='jogo'&&!paused&&!flow&&!M.rp&&M.st==='live'&&!M.so&&Object.keys(known).length<TIPS.length+1){const s=h.side,p=M.pl[s][h.cur],I=h.in,mine=M.own===p,opp=M.own&&M.own.side!==s;
    if(!known.mover){if(hyp(I.x,I.y)>.3)learn('mover');else want='mover'}
    else{const near=mine?Math.min(...M.pl[1-s].filter(q=>!q.off).map(q=>hyp(q.x-p.x,q.y-p.y))):0,u=uOf(s,p.x),can={remate:mine&&u>80&&Math.abs(p.y-34)<17,passe:mine,correr:mine&&near>4&&u<80,pressao:opp,trocar:opp&&known.pressao};for(const t of TIPS)if(can[t[1]]&&!known[t[1]]&&I.held[t[0]])learn(t[1]);want=(TIPS.find(t=>can[t[1]]&&!known[t[1]]&&(t[1]!=='passe'||known.correr||near<=4))||[])[1]||null}}
  tipT-=dt;if(want!==tip&&(tipT<=0||tip&&known[tip])){tip=want;tipT=1.4;if(tip){const pad=!tch.on&&readPads().length,t=TIPS.find(t=>t[1]===tip);el.innerHTML=t?`${tch.on?'Toca em':'Carrega em'} <b>${tch.on?t[2]:pad?t[4]:tec(t[0])[1]}</b> ${t[5]}`:tch.on?'Arrasta o polegar no <b>lado esquerdo</b> para te moveres':pad?'Move-te com o <b>manípulo esquerdo</b>':`Move-te com <b>${andar()}</b>`}}
  el.classList.toggle('on',!!tip&&msgT<=0&&mode==='jogo'&&!paused&&!flow&&!M.rp&&M.st==='live')}
const learn=k=>{known[k]=1;store.set('sabe',known)};

/* ---------- menus ---------- */
const M$=$('menu');let backTo=null;
function show(html,cls=''){M$.className='on '+cls;M$.innerHTML=html;const f=M$.querySelector('[autofocus],[data-f]')||M$.querySelector('button');if(f&&!tch.on)f.focus({preventScroll:true});M$.scrollTop=0}
function hide(){M$.className='';M$.innerHTML='';document.activeElement?.blur?.()}
function menuMove(d){if(!M$.classList.contains('on'))return false;const L=[...M$.querySelectorAll('button:not([disabled])')].filter(b=>b.offsetParent),a=document.activeElement;if(!L.length)return false;if(!L.includes(a)){L[0].focus();return true}const r=a.getBoundingClientRect(),ax=r.x+r.width/2,ay=r.y+r.height/2;let b=null,bd=1e9;for(const e of L){if(e===a)continue;const q=e.getBoundingClientRect(),x=q.x+q.width/2-ax,y=q.y+q.height/2-ay,f=x*d[0]+y*d[1],l=Math.abs(x*d[1])+Math.abs(y*d[0]);if(f<8)continue;const c=f+l*2;if(c<bd){bd=c;b=e}}if(b)b.focus();return true}
const ACT={};M$.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;const[k,...a]=b.dataset.do.split(':');unlock();ACT[k]&&ACT[k](...a)});
function unlock(){try{if(SOUND&&AC&&AC.state==='suspended')AC.resume()}catch(e){}}
const bt=(t,a,x='')=>`<button data-do="${a}" ${x}>${t}</button>`,sh=(t,z)=>shield(t.c1,t.c2,t.k,z);
function title(){mode='menu';cupGame=false;flow=null;paused=false;const c=store.get('taca',null),lg=store.get('liga',null);show(`<div class="capa"><h1>Onze <b>04</b></h1><nav>${bt('Jogo rápido','escolha:1','data-f')}${bt('Dois jogadores','escolha:2')}${bt('Treino','treino')}${bt(c&&!c.out&&!c.win?'Continuar a taça':'Taça','taca')}${bt(lg&&lg.r<7?'Continuar o campeonato':'Campeonato','liga')}${bt('Comandos','comandos')}${bt('Opções','opcoes')}${bt('Novidades','novidades')}</nav></div>`,'inicio')}
ACT.inicio=()=>{if(match&&mode==='jogo'){attract()}title()};
let nh=1;ACT.escolha=n=>{cupSel=false;nh=+n;pickTeams()};
const BARS=['Ataque','Meio','Defesa','Velocidade'],norm=v=>clamp((v-52)/43,.06,1);
function half(k){const t=TEAMS[CFG[k]],P=power(t),lum=hx(t.c1).reduce((a,v,i)=>a+v*[.3,.59,.11][i],0)>150;return`<section class="meia ${lum?'claro':''}" style="--c1:${t.c1};--c2:${t.c2}"><small>${nh===2?(k==='home'?'Jogador 1':'Jogador 2'):(k==='home')===(CFG.side===0)?'Tu':'Computador'}</small><div class="esc">${bt('‹',`eq:${k}:-1`,'aria-label="Equipa anterior"')}${sh(t,104)}${bt('›',`eq:${k}:1`,'aria-label="Equipa seguinte"')}</div><h2>${esc(t.n)}</h2><dl>${BARS.map(b=>`<dt>${b}</dt><dd><u style="width:${norm(P[b])*100}%"></u></dd>`).join('')}</dl></section>`}
function pickTeams(f){const opt=`<div class="opts">${nh===1?bt(`Jogas em <b>${CFG.side?'visitante':'casa'}</b>`,'lado')+fatoBtn(0,TEAMS[CFG[CFG.side?'away':'home']]):fatoBtn(0,TEAMS[CFG.home],' 1')+fatoBtn(1,TEAMS[CFG.away],' 2')}${optBtns()}</div>`;show(`<div class="duelo">${half('home')}${half('away')}</div><footer>${opt}<div class="acao">${bt('Voltar','inicio','class="sec" data-back')}${bt('Equipa','preparar:jogar','class="sec"')}${bt('Jogar','jogar','class="pri" data-f')}</div></footer>`,'equipas');if(f&&!tch.on)M$.querySelector(`[data-do="${f}"]`)?.focus()}
const repBtn=()=>bt(`Repetição dos golos <b>${CFG.rep?'Ligada':'Desligada'}</b>`,'op:rep');
const optBtns=()=>bt(`Nível <b>${DIFF[CFG.diff][0]}</b>`,'op:diff')+bt(`Duração <b>${HALVES.find(h=>h[0]===CFG.half)[1]}</b>`,'op:half')+bt(`Tempo <b>${WXS[CFG.wx][0]}</b>`,'op:wx')+bt(`Câmara <b>${CAMS[CFG.cam]}</b>`,'op:cam');
/* equipamento: a camisola desenhada é a que se vai vestir */
let camN=0;function camisa(t,i){const d=kitsOf(namedKit(t.c1,t.c2,t.n))[i],p=d.p||[],id='cam'+camN++,R0=(x,y,w,g)=>`<rect x="${x}" y="${y}" width="${w}" height="${g}" fill="${p[2]}"/>`,f='vf'.includes(p[0]||'-')?[10,16,22].map(x=>R0(x,0,3,34)).join(''):p[0]==='h'?[8,16,24].map(y=>R0(0,y,34,4)).join(''):p[0]==='b'?R0(13,0,8,34):'';
  return`<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><clipPath id="${id}"><path d="M9 4h16v27H9z"/></clipPath><path d="M9 4 2 10l4 7 3-2h16l3 2 4-7-7-6z" fill="${d.s}"/><path d="M9 4h16v27H9z" fill="${d.b}"/><g clip-path="url(#${id})">${f}</g><path d="M13 4q4 5 8 0" fill="${d.t}"/><path d="M13 4 9 4 2 10l4 7 3-2v16h16V15l3 2 4-7-7-6h-4q-4 5-8 0z" fill="none" stroke="#0007"/></svg>`}
const fatoBtn=(i,t,n='')=>bt(`${t?camisa(t,CFG.alt[i]):''}<span>Equipamento${n} <b>${CFG.alt[i]?'Alternativo':'Principal'}</b></span>`,'fato:'+i,'class="fato"');
ACT.fato=i=>{CFG.alt[i]=CFG.alt[i]?0:1;saveCfg();M$.classList.contains('equipas')?repick('fato:'+i):options('fato:'+i)};
/* o ecrã de escolha serve o jogo rápido e a taça */
let cupSel=false;const repick=f=>cupSel?cupPick(f):pickTeams(f);ACT.eq=(k,d)=>{const n=TEAMS.length;do CFG[k]=(CFG[k]+ +d+n)%n;while(CFG.home===CFG.away);saveCfg();repick(`eq:${k}:${d}`)};ACT.lado=()=>{CFG.side=1-CFG.side;saveCfg();pickTeams('lado')};
ACT.op=k=>{if(k==='rep')CFG.rep=!CFG.rep;if(k==='diff')CFG.diff=(CFG.diff+1)%DIFF.length;if(k==='half')CFG.half=HALVES[(HALVES.findIndex(h=>h[0]===CFG.half)+1)%HALVES.length][0];if(k==='wx'){const L=Object.keys(WXS);CFG.wx=L[(L.indexOf(CFG.wx)+1)%L.length]}if(k==='cam')CFG.cam=(CFG.cam+1)%CAMS.length;saveCfg();const u=M$.classList.contains('equipas')?()=>repick('op:'+k):M$.dataset.v==='treino'?()=>ACT.treino():M$.dataset.v==='pausa'?()=>pauseMenu('op:'+k):()=>options('op:'+k);u()};
function options(f){show(`<div class="folha"><h2>Opções</h2><div class="lista">${optBtns()}${fatoBtn(0)}${bt(`Som <b>${SOUND?'Ligado':'Desligado'}</b>`,'som')}${repBtn()}${bt(`Dicas <b>${tipsOn?'Ligadas':'Desligadas'}</b>`,'dicas')}${tch.on?'':bt(`Teclas <b>${tModo()}</b>`,'teclas:opcoes')}${cheioBtn()}</div>${bt('Voltar','inicio','class="sec" data-back')}</div>`);M$.dataset.v='opcoes';if(f)M$.querySelector(`[data-do="${f}"]`)?.focus()}
/* ecrã inteiro: só aparece onde o navegador deixa. Esc continua a ser a pausa; se o navegador o usar para sair, o jogo também pára */
const cheio=()=>!!document.fullscreenElement,cheioBtn=()=>document.fullscreenEnabled?bt(`Ecrã inteiro <b>${cheio()?'Ligado':'Desligado'}</b>`,'cheio'):'';
ACT.cheio=async()=>{try{if(cheio())await document.exitFullscreen();else{await document.documentElement.requestFullscreen({navigationUI:'hide'});await navigator.keyboard?.lock?.(['Escape'])}}catch(e){}};
document.addEventListener('fullscreenchange',()=>{const v=M$.classList.contains('on')&&M$.querySelector('[data-do=cheio]')?M$.dataset.v:'';if(v==='pausa')pauseMenu('cheio');else if(v==='opcoes')options('cheio');else if(!cheio()&&mode==='jogo'&&!paused&&!flow)togglePause()});
addEventListener('keydown',e=>{if(e.code==='Escape'&&mode!=='jogo'&&cheio()&&!tEsp)document.exitFullscreen().catch(()=>{})});
ACT.opcoes=()=>options();ACT.dicas=()=>{tipsOn=!tipsOn;store.set('dicas',tipsOn);if(tipsOn){known={};store.set('sabe',known)}options('dicas')};ACT.som=()=>{SOUND=!SOUND;store.set('som',SOUND);if(SOUND)crowdStart();else crowdStop();M$.dataset.v==='pausa'?pauseMenu('som'):options('som')};
const HELP=()=>[['Passe','Pressão: corre para a bola e desarma',teclasDe('pass'),'✕ / A'],['Remate','Chamar um segundo homem',teclasDe('shot'),'□ / X'],['Bola longa e cruzamento','Carrinho',teclasDe('long'),'○ / B'],['Passe em rutura','Guarda-redes sai',teclasDe('thru'),'△ / Y'],['Correr','Correr',teclasDe('sprint'),'R1'],['Tabela: passa a correr e quem passou arranca','',tec('sprint')[1]+' + '+tec('pass')[1],'R1 + ✕'],['Com o remate: chapéu','Trocar de jogador',teclasDe('sw'),'L1'],['Finta; com o remate: em efeito','',teclasDe('sp'),'L2']];
function help(b){show(`<div class="folha larga"><h2>Comandos</h2><div class="tab"><table><thead><tr><th>Com bola</th><th>Sem bola</th><th>Tecla</th><th>Comando</th></tr></thead><tbody>${HELP().map(r=>`<tr>${r.map((c,i)=>`<td>${i===2&&c?`<kbd>${esc(c)}</kbd>`:c}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>Move-te com ${esc(andar())}. Quanto mais tempo carregas, mais força leva o remate. Se carregares antes de a bola chegar, o jogador remata ou passa de primeira. Para correr mais depressa, mantém ${esc(teclasDe('sprint'))}. No telemóvel toca em Correr (outro toque para parar) ou puxa o manípulo até ao fim. Correr gasta a barra verde.</p><p>Para dois jogadores liga um comando de consola: um joga no teclado ou no ecrã e o outro no comando.</p><div class="acao">${tch.on?'':bt('Mudar as teclas','teclas:'+(b?'ajuda':'comandos'),'class="sec"')}${bt('Voltar',b||'inicio','class="sec" data-back data-f')}</div></div>`)}
/* escolher as teclas: tocar numa ação e carregar na tecla. Se já tiver dono, as duas trocam */
let tVolta='opcoes',tEsp=null,tMsg='';const TNAO=/^(Escape|Enter|NumpadEnter|Tab|KeyP|CapsLock|ContextMenu|(Control|Alt|Meta|OS)(Left|Right)|F\d+)$/;
const tModo=()=>{const n=Object.keys(TC);return!n.length?'Setas':JSON.stringify(n.sort().map(x=>TC[x][0]))===JSON.stringify(Object.keys(WASD).sort().map(x=>WASD[x][0]))&&n.every(x=>WASD[x])?'WASD':'À tua maneira'};
function teclasV(f){const g=(t,L)=>`<section><h3>${t}</h3><div class="lista">${L.map(id=>bt(`${TL[id][0]} ${tEsp===id?'<b>Carrega numa tecla</b>':`<kbd>${esc(teclasDe(id))}</kbd>`}`,'tecla:'+id,tEsp===id?'class="esp"':'')).join('')}</div></section>`;
  show(`<div class="folha larga teclas"><h2>Teclas</h2><p role="status">${tMsg?esc(tMsg):'Escolhe uma ação e carrega na tecla que queres. Esc cancela.'}</p><div class="tg">${g('Andar',['up','left','down','right'])}${g('Com a bola e a defender',['pass','shot','long','thru','sprint','sw','sp'])}</div><div class="acao">${bt(`Modelo: <b>${tModo()}</b>`,'modelo','class="sec"')}${bt('Voltar',tVolta,'class="pri" data-back')}</div></div>`);M$.dataset.v='teclas';M$.querySelector(`[data-do="${f||'tecla:up'}"]`)?.focus()}
ACT.teclas=v=>{tVolta=v||'opcoes';tEsp=null;tMsg='';teclasV()};ACT.tecla=id=>{tEsp=id;tMsg='';teclasV('tecla:'+id)};
ACT.modelo=()=>{TC=tModo()==='Setas'?JSON.parse(JSON.stringify(WASD)):{};store.set('teclas',TC);kd.clear();ligaTeclas();tEsp=null;tMsg='';teclasV('modelo')};
addEventListener('keydown',e=>{if(!tEsp)return;if(M$.dataset.v!=='teclas'||!M$.querySelector('.teclas')){tEsp=null;return}e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const id=tEsp;if(e.code==='Escape'){tEsp=null;tMsg='';return teclasV('tecla:'+id)}
  if(!e.code||TNAO.test(e.code)){tMsg='Essa tecla não pode ser usada. Escolhe outra.';return teclasV('tecla:'+id)}
  const o=mudaTecla(id,e.code,e.key);tEsp=null;tMsg=o?`${TL[id][0]} fica em ${tec(id)[1]}. ${TL[o][0]} passou para ${tec(o)[1]}.`:`${TL[id][0]} fica em ${tec(id)[1]}.`;teclasV('tecla:'+id);
  /* a tecla Espaço carrega no botão ao ser largada */addEventListener('keyup',u=>u.preventDefault(),{once:true,capture:true})},true);
/* o que mudou em cada ronda, a mais recente primeiro; cada novidade validada acrescenta aqui a sua linha */
const NOVAS=[
  ['2 de janeiro',[
    'Ecrã inteiro, nas Opções e na pausa.',
    'Escolhe o equipamento principal ou o alternativo. Se as cores se confundirem, é o adversário que muda.']],
  ['1 de janeiro',[
    'Escolhe as tuas teclas nas Opções, ou muda tudo de uma vez para andar com W, A, S e D.']],
  ['31 de dezembro',[
    'Lista de quem faz mais assistências, na taça e no campeonato.',
    'O cansaço conta: quem corre muito fica mais lento. A barra passa a amarelo e depois a vermelho; faz trocas na pausa.']],
  ['30 de dezembro',[
    'O adversário também faz substituições na segunda parte.',
    'Ver os golos: revê todos os golos no fim do jogo.',
    'Treino livre: só tu, os teus colegas e o guarda-redes.',
    'Esta lista de novidades, no menu de entrada.']],
  ['29 de dezembro',['Escolhe quem marca os livres, os cantos e os penáltis: na pausa, abre a equipa e toca num jogador.','Botão Equipa antes do jogo, para escolher a tática e o onze. Fica guardado para cada equipa.']],
  ['28 de dezembro',['Campeonato de oito equipas em sete jornadas, com classificação guardada.','Melhores marcadores da taça e do campeonato.','Mais cantos e lançamentos.']],
  ['27 de dezembro',['Relvado que reflete, feixes de luz e cores conforme o tempo.','Repetição dos golos, que podes desligar nas Opções ou na pausa.','Melhor em campo, notas e assistências no fim do jogo.','Treino de livres e penáltis.','Os livres diretos já passam a barreira.']],
  ['26 de dezembro',['Primeira versão do jogo.','A câmara mostra sempre a baliza perto da área.','Botão Correr no telemóvel.','Tabelas: passa com Correr ligado e quem passou arranca.','Prolongamento na taça, antes dos penáltis.','Dicas durante o jogo.']]];
ACT.novidades=()=>show(`<div class="folha novas"><h2>Novidades</h2>${NOVAS.map(([d,L])=>`<section><h3>${d}</h3><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></section>`).join('')}<div class="acao">${bt('Voltar','inicio','class="sec" data-back data-f')}</div></div>`);
ACT.comandos=()=>help();ACT.ajuda=()=>help('pausa');

/* ---------- começar, parar, acabar ---------- */
const wxNow=()=>{const w=WXS[CFG.wx][1];return{temp:14,wk:5,fr:1,label:WXS[CFG.wx][0],surf:'',...w}};
function start(o){hide();cupGame=!!o.cup;const run=()=>{newMatch({diff:CFG.diff,half:CFG.half,wx:wxNow(),alt:CFG.alt,...o});applyTeam();mode='jogo';flow=null;paused=false;if(init3D())applyWx(match.wx);crowdStart();sfx('roar',.5);match.csnap=1;msg(o.titulo||o.teams[0].n+' – '+o.teams[1].n,o.sub||o.teams[0].st,3.4);hudK='';hud.a=null;last=performance.now();if(prep){prep=false;match.pre=true;flow=()=>{};twho=0;tsel=null;teamSheet()}};$('fade').classList.add('on');setTimeout(()=>{run();$('fade').classList.remove('on')},260)}
let lastGame=null;ACT.jogar=()=>{if(nh===2&&!readPads().length){show(`<div class="folha"><h2>Falta um comando</h2><p>Para dois jogadores, liga um comando de consola por cabo ou Bluetooth e carrega num botão dele. O jogador 1 usa o teclado ou o ecrã.</p>${bt('Tentar de novo','jogar','class="pri" data-f')}${bt('Voltar','escolha:2','class="sec" data-back')}</div>`);return}
  const o={teams:[TEAMS[CFG.home],TEAMS[CFG.away]],humans:nh===2?[{side:0,in:INP[0]},{side:1,in:INP[1]}]:[{side:CFG.side,in:INP[0]}]};lastGame=o;start(o)};
/* um jogo entre computadores corre atrás do menu */
function attract(){let a=RI(0,TEAMS.length-1),b;do b=RI(0,TEAMS.length-1);while(b===a);mode='menu';newMatch({teams:[TEAMS[CFG.home],TEAMS[CFG.away]],humans:[],half:600,wx:wxNow()});setPiece({k:'ko',side:0});if(G.ok)applyWx(match.wx);match.csnap=1;hud(true)}
function togglePause(){if(flow||!match||match.st==='end'||mode!=='jogo')return;paused=!paused;if(paused)pauseMenu();else hide()}
function pauseMenu(f){const h=match.hum.length;show(`<div class="folha"><h2>Pausa</h2><div class="lista">${bt('Continuar','seguir','class="pri" data-f data-back')}${match.hum.map((q,i)=>bt(h>1?`Equipa: ${esc(match.meta.names[q.side])}`:'Equipa e substituições','equipa:'+i)).join('')}${bt(`Câmara <b>${CAMS[CFG.cam]}</b>`,'op:cam')}${repBtn()}${bt(`Som <b>${SOUND?'Ligado':'Desligado'}</b>`,'som')}${cheioBtn()}${bt('Comandos','ajuda')}${bt(cupGame?'Desistir da taça':match.tn?'Sair do treino':'Sair do jogo','sair','class="sec"')}</div></div>`);M$.dataset.v='pausa';if(f)M$.querySelector(`[data-do="${f}"]`)?.focus()}
ACT.seguir=()=>{if(flow)flow();else{paused=false;hide();last=performance.now()}};ACT.pausa=()=>flow==null?pauseMenu():halfTime();ACT.sair=()=>{if(cupGame){const c=store.get('taca',null);if(c){c.out=1;store.set('taca',c)}}crowdStop();attract();title()};
/* equipa: sistema, atitude e trocas */
/* o que se escolhe para cada equipa fica guardado no aparelho */
const eqOf=n=>store.get('eq',{})[n]||{},eqSet=(n,v)=>{const q=store.get('eq',{});q[n]={...q[n],...v};store.set('eq',q)};
const applyTeam=()=>{const M=match;M.hum.forEach(({side:s})=>{const n=M.o.teams[s],q=eqOf(n.n);M.tk[s]={...q.tk};if(M.tn)return;if(q.f&&FORMS[q.f])setForm(s,q.f);const L=roster(n),xi=(q.xi||[]).map(n=>L.find(x=>x.name===n)).filter(Boolean);setEleven(s,xi.length===11&&new Set(xi).size===11?xi:eleven(n,M.form[s]))});if(!M.tn)setPiece({k:'ko',side:M.first},true),M.ev.length=0,M.st=M.phase='intro',M.t=0};
/* preparar a equipa antes de começar */
let prep=false;ACT.preparar=k=>{prep=true;ACT[k]();if(!$('fade').classList.contains('on'))prep=false};
const saveTeam=s=>{const M=match;eqSet(M.o.teams[s].n,{f:M.form[s],xi:M.pl[s].map(p=>p.src.name)})};
ACT.pronto=()=>{const M=match;M.pre=false;flow=null;hide();applyTeam();match.csnap=1;last=performance.now()};
ACT.repor=()=>{const M=match,s=M.hum[twho].side,q=store.get('eq',{});delete q[M.o.teams[s].n];store.set('eq',q);tsel=null;M.tk[s]={};setForm(s,s?'4-3-3':'4-4-2');setEleven(s,eleven(M.o.teams[s],M.form[s]));teamSheet()};
const TKN={fk:'Livres',corner:'Cantos',pen:'Penáltis'};
ACT.marca=k=>{const M=match,s=M.hum[twho].side,nm=M.pl[s][tsel].nm;if(M.tk[s][k]===nm)delete M.tk[s][k];else M.tk[s][k]=nm;eqSet(M.o.teams[s].n,{tk:M.tk[s]});teamSheet()};
const tkBtns=(M,s)=>tsel?`<div class="linha">${Object.keys(TKN).map(k=>bt(`Marca ${TKN[k].toLowerCase()}`,'marca:'+k,M.tk[s][k]===M.pl[s][tsel].nm?'class="on"':'')).join('')}</div>`:'';
const tkTag=(M,s,p)=>Object.keys(TKN).filter(k=>M.tk[s][k]===p.nm).map(k=>`<q>${TKN[k][0]}</q>`).join('');
let tsel=null,twho=0;ACT.equipa=i=>{twho=+i;tsel=null;teamSheet()};
function teamSheet(){const M=match,s=M.hum[twho].side,was=M$.querySelector('.eqp'),y=M$.scrollTop,yf=was?was.scrollTop:0;show(`<div class="folha larga eqp"><h2>${esc(M.meta.names[s])}</h2>${M.pre&&M.hum.length>1?`<div class="linha">${M.hum.map((q,i)=>bt(esc(M.meta.names[q.side]),'equipa:'+i,i===twho?'class="on"':'')).join('')}</div>`:''}<div class="linha">${Object.keys(FORMS).map(f=>bt(f,'form:'+f,M.form[s]===f?'class="on"':'')).join('')}</div><div class="linha">${['Defender','Equilíbrio','Atacar'].map((t,i)=>bt(t,'ment:'+(i-1),M.ment[s]===i-1?'class="on"':'')).join('')}</div><p>${M.subs[s]>=5?'Já fizeste as cinco substituições.':tsel==null?M.pre?'Toca em dois titulares para trocarem de lugar, ou num titular e num suplente. Fica guardado para os próximos jogos.':'Toca num jogador para o trocar ou para ele marcar livres, cantos ou penáltis.':`Sai ${esc(shortName(M.pl[s][tsel].nm))}. Toca em quem entra.`}</p>${tkBtns(M,s)}<div class="plantel"><ol>${M.pl[s].map((p,i)=>`<li>${bt(`<i>${p.no}</i><b>${esc(shortName(p.nm))}${tkTag(M,s,p)}</b><small>${p.off?'Expulso':p.src.pos}</small><u class="${staCor(p)}" style="--v:${p.sta/100}"></u>`,'out:'+i,(tsel===i?'class="on" ':'')+(p.off?'disabled':''))}</li>`).join('')}</ol><ol>${M.bench[s].map((x,i)=>`<li>${bt(`<i>${x.sk}</i><b>${esc(shortName(x.name))}</b><small>${x.pos}</small>`,'in:'+i,tsel==null||M.subs[s]>=5?'disabled':'')}</li>`).join('')}</ol></div><div class="acao">${bt(M.pre?'Começar':'Voltar',M.pre?'pronto':'pausa',M.pre?'class="pri" data-back':'class="sec" data-back')}${M.pre?bt('Repor','repor','class="sec"'):''}</div></div>`);if(was){M$.scrollTop=y;M$.querySelector('.eqp').scrollTop=yf}}
ACT.form=f=>{const M=match,s=M.hum[twho].side;setForm(s,f);if(M.pre){tsel=null;setEleven(s,eleven(M.o.teams[s],f));saveTeam(s)}teamSheet()};ACT.ment=v=>{match.ment[match.hum[twho].side]=+v;teamSheet()};ACT.out=i=>{const M=match;i=+i;if(M.pre&&tsel!=null&&tsel!==i&&tsel&&i){/* dois titulares trocam de lugar */const s=M.hum[twho].side,xi=M.pl[s].map(p=>p.src);[xi[i],xi[tsel]]=[xi[tsel],xi[i]];setEleven(s,xi);saveTeam(s);tsel=null}else tsel=tsel===i?null:i;teamSheet()};ACT.in=i=>{const s=match.hum[twho].side;if(match.pre){const xi=match.pl[s].map(p=>p.src);xi[tsel]=match.bench[s][+i];setEleven(s,xi);saveTeam(s);tsel=null}else if(tsel!=null&&substitute(s,tsel,match.bench[s][+i]))tsel=null;teamSheet()};
function stats(mid=''){const M=match,S0=M.stat,tp=S0[0].pos+S0[1].pos||1,r=[['Remates',...S0.map(s=>s.sh)],['À baliza',...S0.map(s=>s.on)],['Posse',...S0.map(s=>Math.round(s.pos/tp*100)+'%')],['Passes certos',...S0.map(s=>s.pas?Math.round(s.ok/s.pas*100)+'%':'0%')],['Defesas',...S0.map(s=>s.sv)],['Cantos',...S0.map(s=>s.co)],['Faltas',...S0.map(s=>s.fl)],['Amarelos e vermelhos',...S0.map(s=>s.yc+' / '+s.rc)]];
  return`<div class="res"><div>${sh(M.o.teams[0],64)}<b>${esc(M.meta.names[0])}</b></div><strong>${M.score[0]} – ${M.score[1]}${M.so?`<small>${M.so.sc[0]}–${M.so.sc[1]} nos penáltis</small>`:M.half>2?'<small>após prolongamento</small>':''}</strong><div>${sh(M.o.teams[1],64)}<b>${esc(M.meta.names[1])}</b></div></div>${M.goals.length?`<div class="marc">${[0,1].map(s=>`<p>${M.goals.filter(g=>g.s===s).map(g=>`${esc(shortName(g.n))}${g.og?' (p.b.)':''} ${g.m}'${g.as?`<small>assistência de ${esc(shortName(g.as))}</small>`:''}`).join('<br>')}</p>`).join('')}</div>`:''}${mid}<table class="st">${r.map(([n,a,b])=>`<tr><td>${a}</td><th>${n}</th><td>${b}</td></tr>`).join('')}</table>`}
function halfTime(){flow=()=>{flow=null;hide();fade(secondHalf);last=performance.now()};const n=match.half;show(`<div class="folha">${n===3?'<h2>Empate: há prolongamento</h2>':''}${stats()}<div class="acao">${match.hum.map((q,i)=>bt('Equipa','equipa:'+i,'class="sec"')).join('')}${bt(n===3?'Jogar o prolongamento':n===4?'Últimos 15 minutos':'Segunda parte','seguir','class="pri" data-f')}</div></div>`)}
function fullTime(){const M=match;let nx='';flow=()=>{};if(cupGame){const c=store.get('taca'),s=M.hum[0].side,a=M.so?M.so.sc:M.score,won=a[s]>a[1-s];cupResult(c,won,M);nx=bt('Ver a taça','taca','class="pri" data-f')}else if(M.o.liga){ligaResult(store.get('liga'),M);nx=bt('Ver a classificação','liga','class="pri" data-f')}else nx=bt('Menu','inicio','class="sec" data-back')+bt('Outra vez','outra','class="pri" data-f');const b=ratings().best;endHtml=`<div class="folha">${stats(`<p class="mvp">Melhor em campo <b>${esc(shortName(b.nm))}</b> <em>${nota(b.n)}</em></p>`)}<div class="acao fim">${bt('Notas','notas','class="sec"')}${M.clips?bt(M.clips.length>1?'Ver os golos':'Ver o golo','golos','class="sec"'):''}${nx}</div></div>`;show(endHtml);crowdStop()}
/* notas dos jogadores, a partir do fim do jogo */
let endHtml='';const nota=n=>n.toFixed(1).replace('.',',');ACT.fim=()=>show(endHtml);
ACT.notas=()=>{const M=match,Q=ratings();show(`<div class="folha larga"><h2>Notas dos jogadores</h2><div class="notas">${[0,1].map(s=>`<table><caption>${esc(M.meta.names[s])}</caption>${Q.all.filter(c=>c.side===s).sort((a,b)=>b.n-a.n).map(c=>`<tr class="${c===Q.best||c.nm===Q.best.nm&&c.side===Q.best.side?'top':''}"><td>${esc(shortName(c.nm))}<small>${[c.g&&`${c.g} ${c.g>1?'golos':'golo'}`,c.as&&`${c.as} ${c.as>1?'assistências':'assistência'}`,c.sv&&`${c.sv} ${c.sv>1?'defesas':'defesa'}`].filter(Boolean).join(', ')}</small></td><td>${nota(c.n)}</td></tr>`).join('')}</table>`).join('')}</div><div class="acao">${bt('Voltar','fim','class="pri" data-back data-f')}</div></div>`)};
ACT.outra=()=>start(lastGame);
ACT.golos=()=>{match.ver=-1;flow=null;hide();nextClip()};

/* ---------- taça: oito equipas, três jogos ---------- */
const RN=['Quartos de final','Meia-final','Final'];
ACT.taca=()=>{if(mode==='jogo')attract();mode='menu';flow=null;let c=store.get('taca',null);if(!c||c.v!==1){prova='taca';cupPick();return}cupView(c)};
let prova='taca';function cupPick(f){const L=prova==='liga';cupSel=true;nh=1;const t=TEAMS[CFG.home];show(`<div class="duelo um">${half('home').replace(/<small>.*?<\/small>/,`<small>A tua equipa ${L?'no campeonato':'na taça'}</small>`)}</div><footer><div class="opts">${fatoBtn(0,t)}${optBtns()}</div><div class="acao">${bt('Voltar','inicio','class="sec" data-back')}${bt('Fazer o sorteio',L?'sortliga':'sorteio','class="pri" data-f')}</div></footer>`,'equipas');if(f)M$.querySelector(`[data-do="${f}"]`)?.focus()}
ACT.sorteio=()=>{const me=CFG.home,L=TEAMS.map((t,i)=>i).filter(i=>i!==me&&TEAMS[i].r>=74).sort(()=>Math.random()-.5).slice(0,7),d=[me,...L];store.set('taca',{v:1,me,r:0,draw:[d],res:[]});cupView(store.get('taca'))};
function cupResult(c,won,M){if(!c||c.out||c.win)return;const D=c.draw[c.r],W=[],R0=[];for(let i=0;i<D.length;i+=2){const a=D[i],b=D[i+1];if(a===c.me||b===c.me){const s=M.hum[0].side,ho=s===0?c.me:(a===c.me?b:a),sc=M.score.join('–')+(M.so?` (${M.so.sc.join('–')} g.p.)`:M.half>2?' (a.p.)':'');{const o=a===c.me?b:a;marcaJogo(c,M,s?[o,c.me]:[c.me,o])}W.push(won?c.me:a===c.me?b:a);R0.push(ho===a?sc:M.score.slice().reverse().join('–')+(M.so?` (${M.so.sc.slice().reverse().join('–')} g.p.)`:M.half>2?' (a.p.)':''))}else{const g=x=>Math.max(0,Math.round(gauss()*1.1+1.2+(x-79)*.09));let x=g(TEAMS[a].r),y=g(TEAMS[b].r);if(x===y)Math.random()<.5?x++:y++;marcaSim(c,a,x);marcaSim(c,b,y);W.push(x>y?a:b);R0.push(x+'–'+y)}}c.res[c.r]=R0;if(!won)c.out=1;else if(c.r===2)c.win=1;c.draw[c.r+1]=W;c.r++;store.set('taca',c)}
function cupView(c){const n=i=>i==null?'':`${sh(TEAMS[i],22)}<b class="${i===c.me?'eu':''}">${esc(TEAMS[i].n)}</b>`,col=[0,1,2].map(r=>{const D=c.draw[r]||[];return`<div><h3>${RN[r]}</h3>${Array.from({length:4>>r},(_,k)=>`<p><span>${n(D[k*2])}</span><em>${(c.res[r]||[])[k]||''}</em><span>${n(D[k*2+1])}</span></p>`).join('')}</div>`}).join(''),over=c.out||c.win;
  show(`<div class="folha larga"><h2>${c.win?`${esc(TEAMS[c.me].n)} ganhou a taça!`:c.out?'Ficaste pelo caminho':'Taça · '+RN[c.r]}</h2><div class="quadro">${col}</div>${marcView(c)}<div class="acao">${bt('Voltar','inicio','class="sec" data-back')}${over?bt('Nova taça','novataca','class="pri" data-f'):bt('Equipa','preparar:jogotaca','class="sec"')+bt('Jogar','jogotaca','class="pri" data-f')}</div></div>`)}
ACT.novataca=()=>{store.set('taca',null);prova='taca';cupPick()};ACT.jogotaca=()=>{const c=store.get('taca'),D=c.draw[c.r],i=D.indexOf(c.me),j=i^1,h=i<j;start({teams:[TEAMS[D[h?i:j]],TEAMS[D[h?j:i]]],humans:[{side:h?0:1,in:INP[0]}],cup:true,sub:RN[c.r]})};

/* melhores marcadores da taça e do campeonato */
function marca(c,t,nm,k='g'){const L=c.mk=c.mk||{},q=L[t+'|'+nm]=L[t+'|'+nm]||{t,nm,g:0};q[k]=(q[k]||0)+1}
/* nos jogos dos outros marcam os da frente, conforme a finalização */
function marcaSim(c,t,n){if(!n)return;const L=eleven(TEAMS[t],'4-3-3').slice(1).map((x,i)=>[Math.pow(x.a.fin/12,4)*(i>6?2.2:i>3?1:.25),x]),S0=L.reduce((a,q)=>a+q[0],0);while(n--){let r=Math.random()*S0,q=L[0];for(const z of L){q=z;if((r-=z[0])<=0)break}marca(c,t,q[1].name);assSim(c,t,q[1])}}
/* sete em cada dez golos têm assistência, quase sempre de quem passa bem */
function assSim(c,t,quem){if(Math.random()>.7)return;const L=eleven(TEAMS[t],'4-3-3').slice(1).map((x,i)=>[x===quem?0:Math.pow(x.a.pas/12,4)*(i>3?1:.35),x]),S0=L.reduce((a,q)=>a+q[0],0);let r=Math.random()*S0,q=L[0];for(const z of L){if(!z[0])continue;q=z;if((r-=z[0])<=0)break}marca(c,t,q[1].name,'a')}
const marcaJogo=(c,M,ids)=>M.goals.forEach(g=>{if(g.og)return;marca(c,ids[g.s],g.n);if(g.as)marca(c,ids[g.s],g.as,'a')});
const marcView=c=>{const h=marcL(c,'g','Melhores marcadores')+marcL(c,'a','Mais assistências');return h&&`<div class="gols">${h}</div>`};
const marcL=(c,k,tit,n=5)=>{const L=Object.values(c.mk||{}).filter(q=>q[k]).sort((a,b)=>b[k]-a[k]||a.nm.localeCompare(b.nm)).slice(0,n);return L.length?`<div class="gol"><h3>${tit}</h3><ol>${L.map(q=>`<li class="${q.t===c.me?'eu':''}"><span>${sh(TEAMS[q.t],20)}${esc(shortName(q.nm))}</span><em>${q[k]}</em></li>`).join('')}</ol></div>`:''};

/* ---------- campeonato: oito equipas, todos contra todos, sete jornadas ---------- */
const golos=r=>Math.max(0,Math.round(gauss()*1.1+1.2+(r-79)*.09));
ACT.liga=()=>{if(mode==='jogo')attract();mode='menu';flow=null;const c=store.get('liga',null);if(!c||c.v!==1){prova='liga';cupPick();return}ligaView(c)};
ACT.sortliga=()=>{const me=CFG.home,T=[me,...TEAMS.map((t,i)=>i).filter(i=>i!==me&&TEAMS[i].r>=74).sort(()=>Math.random()-.5).slice(0,7)],o=T.slice().sort(()=>Math.random()-.5),fix=[];
  /* a primeira equipa fica parada e as outras rodam: cada par joga uma vez */
  for(let r=0;r<7;r++){const L=[o[0],...o.slice(1).map((_,i)=>o[1+(i+r)%7])];fix.push([0,1,2,3].map(i=>(i||r)%2?[L[7-i],L[i]]:[L[i],L[7-i]]))}
  const c={v:1,me,T,r:0,fix,res:[]};store.set('liga',c);ligaView(c)};
ACT.novaliga=()=>{store.set('liga',null);prova='liga';cupPick()};
ACT.jogoliga=()=>{const c=store.get('liga'),f=c.fix[c.r].find(f=>f.includes(c.me));start({teams:f.map(i=>TEAMS[i]),humans:[{side:f[0]===c.me?0:1,in:INP[0]}],liga:true,sub:`Campeonato, ${c.r+1}.ª jornada`})};
function ligaResult(c,M){if(!c||c.r>6)return;c.res[c.r]=c.fix[c.r].map(f=>{if(f.includes(c.me)){marcaJogo(c,M,f);return M.score.slice()}const q=[golos(TEAMS[f[0]].r+1.5),golos(TEAMS[f[1]].r)];marcaSim(c,f[0],q[0]);marcaSim(c,f[1],q[1]);return q});c.r++;store.set('liga',c)}
function tabela(c){const t=Object.fromEntries(c.T.map(i=>[i,{i,j:0,v:0,e:0,d:0,gm:0,gs:0,p:0}]));c.res.forEach((R0,r)=>R0.forEach(([x,y],k)=>{for(const[i,a,b]of[[c.fix[r][k][0],x,y],[c.fix[r][k][1],y,x]]){const q=t[i];q.j++;q.gm+=a;q.gs+=b;a>b?(q.v++,q.p+=3):a===b?(q.e++,q.p++):q.d++}}));return Object.values(t).sort((a,b)=>b.p-a.p||(b.gm-b.gs)-(a.gm-a.gs)||b.gm-a.gm||TEAMS[a.i].n.localeCompare(TEAMS[b.i].n))}
function ligaView(c){const L=tabela(c),fim=c.r>6,pos=L.findIndex(q=>q.i===c.me)+1,jog=(r,R0)=>c.fix[r].map((f,k)=>`<li class="${f.includes(c.me)?'eu':''}"><span>${esc(TEAMS[f[0]].n)}</span><em>${R0?R0[k].join('–'):'–'}</em><span>${esc(TEAMS[f[1]].n)}</span></li>`).join('');
  show(`<div class="folha larga"><h2>${fim?pos===1?`${esc(TEAMS[c.me].n)} é campeão!`:`Acabaste em ${pos}.º lugar`:`Campeonato · ${c.r+1}.ª jornada`}</h2><div class="liga"><table><thead><tr><th></th><th>Equipa</th><th>J</th><th class="lx">V</th><th class="lx">E</th><th class="lx">D</th><th>Golos</th><th>Pts</th></tr></thead><tbody>${L.map((q,k)=>`<tr class="${q.i===c.me?'eu':''}"><td>${k+1}</td><td><span>${sh(TEAMS[q.i],20)}${esc(TEAMS[q.i].n)}</span></td><td>${q.j}</td><td class="lx">${q.v}</td><td class="lx">${q.e}</td><td class="lx">${q.d}</td><td>${q.gm}–${q.gs}</td><td>${q.p}</td></tr>`).join('')}</tbody></table><div class="lado">${marcView(c)}${fim?'':`<h3>Próxima jornada</h3><ul>${jog(c.r)}</ul>`}${c.r?`<h3>${fim?'Última jornada':'Resultados'}</h3><ul>${jog(c.r-1,c.res[c.r-1])}</ul>`:''}</div></div><div class="acao">${bt('Voltar','inicio','class="sec" data-back')}${fim?bt('Novo campeonato','novaliga','class="pri" data-f'):bt('Equipa','preparar:jogoliga','class="sec"')+bt('Jogar','jogoliga','class="pri" data-f')}</div></div>`)}
$('pausa').onclick=togglePause;

/* ---------- ciclo ---------- */
function skipScene(){const M=match,I=INP[0],J=INP[1],hit=BT.some(k=>I.hit[k]||J.hit[k])||skipScene.tap;skipScene.tap=0;if(!hit)return;if(M.rp){I.hit={};J.hit={};endReplay()}else if(M.st==='goal'&&!M.so&&M.t>1.4&&!fd){I.hit={};if(M.tn)return fade(trainNext);afterGoal()}else if(M.st==='intro'&&M.t>.4)M.t=9}
$('stage').addEventListener('pointerdown',()=>skipScene.tap=1);
const DT=1/60;let last=performance.now();
function tick(dt){const M=match;if(!M)return;gather();if(paused||flow||mode==='jogo'&&M$.classList.contains('on'))return;
  if(mode==='jogo')skipScene();if(M.rp){replayStep(dt);return}
  if(M.st==='intro'){M.t+=dt;if(M.t>4.6||mode==='menu')fade(()=>{if(M.tn)return trainNext();setPiece(M.set.k==='ko'?M.set:{k:'ko',side:M.first})});return}
  acc=Math.min(acc+dt,.1);while(acc>=DT&&match===M){acc-=DT;step(DT);if(!M.so&&(M.st==='live'||M.st==='goal'&&M.t<1))record(DT);INP.forEach(I=>I.hit={});drain();if(M.st==='half'||M.st==='end')break}
  if(match===M)trainStep(dt);
  if(match===M&&M.st==='goal'&&!M.so&&!M.tn&&M.t>(CFG.rep?5.6:4.4)&&!fd&&!M.rp){if(mode==='jogo')afterGoal();else kickAfterGoal()}}
/* ---------- treino: livres e penáltis, uns atrás dos outros ---------- */
/* treino livre: do meio-campo para a frente, sem adversários além do guarda-redes */
function trainFree(){const M=match,h=M.pl[0][9],x=R(55,62),y=R(20,48);M.pl[1].forEach(p=>{if(p.i)p.off=p.hidden=true});setPiece({k:'ko',side:0});M.set=null;M.st='live';M.phase='play';M.predT=0;
  Object.assign(h,{x,y,face:Math.PI/2});Object.assign(M.ball,{x:x+.5,y,z:.11});M.own=h;M.hum[0].cur=h.i;for(const p of M.pl[0])if(p.i&&p!==h){const[u,v]=spot(p);[p.x,p.y]=W2(0,u,v);p.face=Math.PI/2}}
function trainNext(){const M=match,T=M.tn;T.t=0;T.out=null;if(T.k==='livre'){M.pl.flat().forEach(p=>p.sta=100);return trainFree()}let x=94,y=34;if(T.k==='fk')do{const D=R(18,27),a=R(-.95,.95);x=105-D*Math.cos(a);y=34+D*Math.sin(a)}while(x>87);M.pl.flat().forEach(p=>p.sta=100);setPiece({k:T.k,side:0,x,y})}
function trainStep(dt){const M=match,T=M.tn;if(!T||fd||M.st==='intro')return;if(M.st==='set'){T.t=0;return}T.t+=dt;
  if(T.out==null){const gol=M.st==='goal'&&M.ce.side===0;if(!gol&&!(M.gkH||M.st==='dead'||M.st==='goal'||M.own&&M.own.side||T.k!=='livre'&&T.t>(T.k==='pen'?2.6:7)))return;T.out=gol?1:0;T.n++;T.g+=T.out;T.t=0;if(!gol)msg(M.gkH||M.shot&&M.shot.sv?'Defendeu!':T.k==='livre'?'Outra vez':'Falhou','',1.2);hud(true)}
  else if(T.t>(T.out?2.6:1.2))fade(trainNext)}
ACT.treino=()=>{mode='menu';show(`<div class="folha"><h2>Treino</h2><p>No treino livre só tens o guarda-redes pela frente. Nos livres e penáltis aponta para um lado, carrega em Remate e larga: mais tempo, mais força.</p><div class="lista tres">${bt('Treino livre','treinar:livre','class="pri" data-f')}${bt('Livres','treinar:fk','class="pri"')}${bt('Penáltis','treinar:pen','class="pri"')}${bt(`Guarda-redes <b>${DIFF[CFG.diff][0]}</b>`,'op:diff')}</div><div class="acao">${bt('Voltar','inicio','class="sec" data-back')}</div></div>`);M$.dataset.v='treino'};
ACT.treinar=k=>start({treino:k,titulo:k==='livre'?'Treino livre':k==='pen'?'Treino de penáltis':'Treino de livres',sub:k==='livre'?'Só tens o guarda-redes pela frente':tch.on?'Aponta e carrega em Remate':readPads().length?'Aponta e carrega em □ / X':`Aponta com ${andar()} e carrega em ${tec('shot')[1]}`,teams:[TEAMS[CFG.home],TEAMS[CFG.away]],humans:[{side:0,in:INP[0]}]});
function adapt(){/* menos detalhe se o aparelho não aguentar */const n=performance.now(),d=n-(G.pt||n);G.pt=n;if(!(d>0&&d<400)||document.hidden)return;G.fe=(G.fe||20)+(d-(G.fe||20))*.06;G.fn=(G.fn||0)+1;if(G.fe>27&&G.fn>50&&(G.lv||0)<6){G.lv=(G.lv||0)+1;G.q=[1,.85,.75,.7,.62,.55,.45][G.lv];G.noPost=G.lv>=2;G.lite=G.lv>=1;if(G.lv>=3){G.dl.shadow.mapSize.set(1024,1024);if(G.dl.shadow.map){G.dl.shadow.map.dispose();G.dl.shadow.map=null}}if(G.lv>=5)G.dl.castShadow=false;G.fn=0;G.fe=20;resize3D();store.set('q',G.lv)}}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000);last=now;try{tick(dt);if(!match)return;const M=match;fadeStep(dt);if(msgT>0&&(msgT-=dt)<=0)$('msg').className='';if(G.ok&&!(M$.classList.contains('equipas')||M$.classList.contains('on')&&mode==='jogo'&&(loop.n=(loop.n||0)+1)%6)){markers();render3D(M.rp?M.rp.view:M,paused||flow?0:dt);adapt()}hud();tips(dt)}catch(e){console.error(e)}}
const ro=new ResizeObserver(resize3D);ro.observe($('stage'));
/* primeiro o ecrã, depois o estádio, que demora uns segundos a construir */
setTimeout(()=>{try{G.fx=1;G.poca=.3;G.espelho=3;G.brando=.42;/* relvado molhado, feixes de luz e cor por clima, do motor do Desafio Europeu; com G.lite só ficam os leves; reflexo e feixes brandos, para a bola se ver sempre, e reflexo novo de 3 em 3 imagens */G.lv=clamp((store.get('q',0)|0)-1,0,4);if(G.lv){G.q=[1,.85,.75,.7,.62][G.lv];G.noPost=G.lv>=2;G.lite=true}newMatch({teams:[TEAMS[CFG.home],TEAMS[CFG.away]],humans:[],half:600,wx:wxNow()});if(!init3D()){$('carga').innerHTML='<p>Este navegador não consegue mostrar 3D. Experimenta o Chrome ou o Safari atualizados.</p>';return}attract();$('carga').hidden=true;title();requestAnimationFrame(loop)}catch(e){console.error(e);$('carga').textContent='Não foi possível abrir o jogo: '+e.message}},60);
window.ONZE={get m(){return match},G,CFG,INP,step,newMatch,setPiece,TEAMS,start,secondHalf,WXS,get mode(){return mode}};
