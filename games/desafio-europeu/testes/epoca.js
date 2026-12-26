/* duas épocas completas pelos menus (cerca de 3 minutos). Uso: node epoca.js */
const {chromium}=require('playwright');const C=require('./comum.js');
const THREE_JS=C.THREE;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:900}});
await p.route('**/three.min.js',r=>r.fulfill({body:THREE_JS,contentType:'application/javascript'}));
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
C.menus(p);await p.goto('file://'+C.copia('epoca.html'));await p.waitForTimeout(1200);
await p.click('[data-c="11"]');await p.click('.omid .go');await p.waitForTimeout(400);
await p.screenshot({path:C.OUT+'/f_inbox.png',fullPage:true});
await p.click('[data-t="caixa"]');await p.click('[data-ma][data-k="tatica"]');
await p.click('[data-t="plantel"]');await p.waitForTimeout(300);
await p.selectOption('select[data-role="9"]','mov');
await p.click('[data-tx="m"][data-v="3"]');await p.click('[data-tx="p"][data-v="1"]');
await p.screenshot({path:C.OUT+'/f_squad.png',fullPage:true});
await p.click('[data-pf]');await p.waitForTimeout(200);await p.screenshot({path:C.OUT+'/f_prof.png'});await p.click('#pcl');
await p.click('[data-t="treino"]');await p.click('[data-tint="1"]');await p.screenshot({path:C.OUT+'/f_train.png',fullPage:true});
await p.click('[data-t="mercado"]');await p.click('#mkb [data-obs]');await p.waitForTimeout(200);await p.selectOption('#mprice','-1');
const bid=await p.$('#mkb tr:not(:has(span.ok)) [data-bid]');await bid.click();await p.waitForTimeout(200);
await p.fill('#bv','0.5');await p.click('#bf button.go');await p.waitForTimeout(200);await p.screenshot({path:C.OUT+'/f_bid.png'});
// offer ask price
const ask=await p.evaluate(()=>document.querySelector('#mbody .mute').textContent);console.log('bid modal:',ask);
if(await p.$('#bf')){await p.fill('#bv',String(+((await p.evaluate(()=>document.querySelector('#mbody .mute').textContent)).match(/£([\d.]+)M/)[1])));await p.click('#bf button.go');await p.waitForTimeout(200)}
let txt=await p.evaluate(()=>document.querySelector('#mbody h2').textContent);console.log('after bid:',txt);
if(await p.$('#bf')){await p.fill('#bv','60');await p.click('#bf button.go');await p.waitForTimeout(200);txt=await p.evaluate(()=>document.querySelector('#mbody h2').textContent);console.log('after bid2:',txt)}
if(await p.$('#cf')){await p.screenshot({path:C.OUT+'/f_contract.png'});await p.click('#cf button.go');await p.waitForTimeout(200);console.log('contract:',await p.evaluate(()=>document.querySelector('#mbody').innerText.slice(0,200)))}
if(await p.$('#pcl'))await p.click('#pcl');
await p.click('[data-t="fin"]');await p.screenshot({path:C.OUT+'/f_fin.png',fullPage:true});
await p.click('[data-t="inicio"]');await p.click('#tauto');
// first match: live, half-time talk + sub
await p.click('#play');await p.waitForTimeout(1500);await p.click('#skipi');await p.waitForTimeout(1500);await p.screenshot({path:C.OUT+'/f_tv.png'});
await p.evaluate(()=>{document.getElementById('spd').click();document.getElementById('spd').click()});
console.log('HT steps',await p.evaluate(()=>__ev("(()=>{let i=0;for(;i<60000&&!document.querySelector('[data-tk]');i++)step(.033);return i})()")));await p.waitForSelector('[data-tk]',{timeout:9000});await p.screenshot({path:C.OUT+'/f_ht.png'});
await p.click('[data-tk="1"]');await p.click('#h2tac');await p.click('[data-to="9"]');await p.click('[data-tin]');await p.click('[data-lm="4"]');
await p.screenshot({path:C.OUT+'/f_tac.png'});await p.click('#tres');
await p.waitForTimeout(1500);await p.click('#skip');
await p.waitForSelector('#mnext',{timeout:60000});await p.screenshot({path:C.OUT+'/f_res.png'});await p.click('#mnext');
for(let q=0;q<2;q++){await p.waitForSelector('[data-a]');await p.click('[data-a="0"]')}
await p.click('#mdone');
await p.evaluate(()=>{const v=document.getElementById('vw');for(let k=0;k<3&&!/Tática/.test(v.textContent);k++)v.click()});console.log('view',await p.textContent('#vw'));let seasons=0;
for(let w=0;w<60;w++){
 if(await p.$('#nexts')){const info=await p.evaluate(()=>document.getElementById('view').innerText.slice(0,300));console.log('END',info.replace(/\n/g,' | '));seasons++;if(seasons>=2)break;await p.click('#nexts');await p.click('.omid .go');await p.waitForTimeout(200);await p.click('[data-t="inicio"]');}
 const play=await p.$('#play');if(!play){await p.click('[data-t="inicio"]').catch(()=>{});continue}
 await play.click();await p.waitForTimeout(100);await p.click('#skip');await p.waitForSelector('#mnext',{timeout:30000});await p.click('#mnext');
 for(let q=0;q<2;q++){await p.waitForSelector('[data-a]');await p.click('[data-a="0"]')}
 await p.click('#mdone');await p.waitForTimeout(80);if(!await p.$('#play')&&!await p.$('#nexts')&&!await p.$('#mrs'))await p.evaluate(()=>__ev("tab=S.done?'fim':'inicio';render()"));
 if(await p.$('#mrs')){console.log('sacked at',w);break}
 if(w%6===0)console.log(w,await p.evaluate(()=>document.querySelector('.board').innerText.replace(/\n/g,' ')));
}
await p.click('[data-t="caixa"]').catch(()=>{});await p.screenshot({path:C.OUT+'/f_inbox2.png',fullPage:true});
await p.click('[data-t="fin"]').catch(()=>{});await p.screenshot({path:C.OUT+'/f_fin2.png',fullPage:true});
console.log('errors',errs.slice(0,8));await b.close()})();
