// Imagem do jogo. Uso: node imagem.js saída.png "q=1&h=17&ja" [largura altura] [js a correr antes] [toque]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '../../../public/benfica'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
(async () => {
  const [, , out, q = 'q=1&ja', w = 1000, h = 600, js = '', toque] = process.argv;
  const srv = http.createServer((a, r) => fs.readFile(path.join(RAIZ, path.normalize(a.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(a.url.split('?')[0])] || 'application/octet-stream' }); r.end(e ? '' : d); }));
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: !!toque, isMobile: !!toque }); p.setDefaultTimeout(100000); p.on('pageerror', e => console.log('ERRO', e.message));
  await p.addInitScript(() => { window.__pausa = 1; }); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?dbg&${q}`); await p.waitForFunction(() => document.getElementById('carrega').hidden);
  await p.evaluate(`simular(1/60);simular(1/60);${js};desenhar(1/60);hud(1)`); await p.screenshot({ path: out }); await b.close(); srv.close();
})();
