/* jogos completos entre computadores, para o equilíbrio. Uso: node simular.js jogos primeiro */
require('./abrir.js')(async p=>{const n=+process.argv[2]||5,off=+process.argv[3]||0,o={diff:+(process.argv[4]||2)};const r=await p.evaluate(([n,off,o])=>{const O=ONZE,T={};O.G.ok=false;const add=(k,v=1)=>T[k]=(T[k]||0)+v;const sc=[];
 for(let i=0;i<n;i++){const I=i+off;O.newMatch({teams:[O.TEAMS[(I*3)%34],O.TEAMS[(I*5+7)%34]],humans:[],half:180,wx:{k:'clear',wet:.1,mud:.1,day:true}});const M=O.m;O.setPiece({k:'ko',side:0});let k=0,own=null,maxs=0,still=0;
  while(M.st!=='end'&&k++<60000){O.step(1/60);
   if(M.own&&M.own!==own){if(own&&own.side!==M.own.side)add('turnover');own=M.own}
   if(M.own){const u=M.own.side?105-M.own.x:M.own.x;add('u'+Math.floor(u/21));add('ownT',1/60)}
   for(const e of M.ev){if(e.k==='cut')O.setPiece(e.set);if(e.k==='set')add(e.set.k);else if(e.k==='shot')add('shotD'+Math.min(4,Math.floor(Math.hypot(M.ball.x-(e.p.side?0:105),M.ball.y-34)/7)));else if(e.k!=='cut')add(e.k)}M.ev.length=0;
   if(M.st==='goal'&&M.t>3)O.setPiece({k:'ko',side:1-M.ce.side});if(M.st==='half')O.secondHalf()}
  sc.push(M.score.join('-'));M.stat.forEach(s=>{for(const q in s)add('_'+q,s[q])})}
 for(const q in T)T[q]=+(T[q]/n).toFixed(1);
 /* penáltis */const L=[];for(let i=0;i<60;i++){O.newMatch({teams:[O.TEAMS[i%30],O.TEAMS[i%30+1]],humans:[],half:180,wx:{k:'clear',wet:.1,mud:.1}});const M=O.m;O.setPiece({k:'pen',side:0,x:94,y:34});let k=0,g=0,sv=0;while(k++<400&&!g){O.step(1/60);if(M.st==='goal')g=1;if(M.stat[1].sv)sv=1;if(M.st==='dead')break}L.push(g?'G':sv?'S':'F')}
 return{T,sc,pen:L.join('')}},[n,off,o]);console.log(JSON.stringify(r).replace(/"/g,''))})
