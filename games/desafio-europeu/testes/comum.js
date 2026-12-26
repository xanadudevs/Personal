/* Prepara o jogo para os testes: lê sempre o index.html atual (ou JOGO=outro.html), abre-lhe a porta __ev e guarda a cópia numa pasta temporária.
   O Playwright tem de estar instalado na máquina. Imagens e cópias ficam em TESTES_IMG ou na pasta temporária do sistema. */
const fs=require('fs'),path=require('path'),os=require('os');
const OUT=process.env.TESTES_IMG||os.tmpdir(),SRC=process.env.JOGO||path.join(__dirname,'../index.html');
exports.OUT=OUT;exports.THREE=fs.readFileSync(path.join(__dirname,'../../../public/jogo/three.min.js'),'utf8');
exports.copia=(nome,src)=>{const a='/* ---------- boot ---------- */',t=fs.readFileSync(src&&src!=='-'?src:SRC,'utf8');if(t.split(a).length!==2)throw new Error('falta o comentário de arranque');const f=path.join(OUT,`de_${process.pid}_${nome}`);fs.writeFileSync(f,t.replace(a,()=>'window.__ev=c=>eval(c);'+a));process.on('exit',()=>{try{fs.unlinkSync(f)}catch(e){}});return f};
/* os menus escondem os botões: clica-se neles diretamente */
exports.menus=p=>{const k=p.click.bind(p);p.click=async(s,z)=>{if(/^(#tabs )?\[data-t=/.test(s)){await p.waitForSelector(s,{state:'attached',...z});return p.$eval(s,e=>e.click())}return k(s,z)};return p};
