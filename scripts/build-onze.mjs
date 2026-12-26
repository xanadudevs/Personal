// Gera o Onze 04 (a app em /onze). O jogo está em games/onze; os jogadores, os
// estádios e o som vêm do motor do Desafio Europeu, de onde se tiram só as
// secções precisas, pelos comentários que as abrem.
//   node scripts/build-onze.mjs                  -> public/onze/index.html
//   node scripts/build-onze.mjs --solto ficheiro -> página única, com three.js e fontes da internet
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const engine = read("games/desafio-europeu/index.html");
const once = (text, mark) => {
  if (text.split(mark).length !== 2) throw new Error(`[build-onze] esperava encontrar uma vez: ${mark}`);
  return text.indexOf(mark);
};
const cut = (from, to) => {
  const a = once(engine, from), b = engine.indexOf(to, a + from.length);
  if (b < 0) throw new Error(`[build-onze] não encontrei o fim: ${to}`);
  return engine.slice(a, b);
};

let motor = [
  cut("const $=id=>", "/* ---------- solo game, club management"),
  cut("/* ---------- match flavour:", "/* penalties: the foul"),
  cut("const W2=(s,u,v)=>", "/* a band sweeps over the picture"),
  cut("const FLAIR={}", "function planFor(e)"),
  cut("/* --- the goalkeeper: reads the real flight", "/* --- rehearsed corners"),
  cut("/* the same upgrades, seen in the 3D stadium */", "/* ---------- navigation:"),
  cut("/* our own shields:", "const clubShield="),
  cut("/* ---------- real grounds:", "/* ---------- 2D tactical view"),
  cut("/* ---------- audio:", "/* ---------- UI ---------- */"),
].join("\n");
const swap = (from, to) => {
  once(motor, from);
  motor = motor.replace(from, () => to);
};
// a câmara do jogo entra como mais um modo da realização
swap("let mode=!M?'idle':", "let mode=G.cam3&&M?'ext':!M?'idle':");
swap("if(mode==='idle'){const a=G.t*.06;", "if(mode==='ext'){const q=G.cam3(wantP,wantL,{bx,bz,b,asp,snap,F});F.d=wantP.distanceTo(wantL);F.r=34;F.k=.8;F.m=1;fov=q.fov;kL=q.kL;kP=q.kP;zone=q.zone}\n  else if(mode==='idle'){const a=G.t*.06;");
swap("c.fillText('DESAFIO EUROPEU',w/2", "c.fillText('ONZE 04',w/2");

let html = read("games/onze/index.html");
const put = (from, to) => {
  once(html, from);
  html = html.replace(from, () => to);
};
const code = `{\n${motor}\n{\n${read("games/onze/motor.js")}\n${read("games/onze/ecra.js")}\n}\n}`;
if (code.includes("</script")) throw new Error("[build-onze] o código fecha a etiqueta script");
put("/*JOGO*/", code);

const solto = process.argv.indexOf("--solto");
if (solto > 0) {
  put("<!--FONTES-->", '<link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;800&family=Archivo:wght@400;600&display=swap" rel="stylesheet">');
  writeFileSync(process.argv[solto + 1], html);
} else {
  const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
  const EXT = "U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0";
  const face = (family, weight, file) => [["", LATIN], ["-ext", EXT]].map(([s, r]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(/jogo/${file}${s}.woff2) format("woff2");unicode-range:${r}}`).join("");
  put("<!--FONTES-->", `<link rel="manifest" href="/onze/manifest.webmanifest"><link rel="icon" href="/onze/icon-192.png"><link rel="apple-touch-icon" href="/onze/icon-192.png">
<meta name="theme-color" content="#0a0d0a"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Onze 04"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="robots" content="noindex">
<style>${face("Archivo", "100 900", "archivo")}${face("Saira Condensed", 600, "saira-600")}${face("Saira Condensed", 800, "saira-800")}</style>`);
  put("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "/jogo/three.min.js");
  put("</body>", '<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/onze-sw.js",{scope:"/onze"}).catch(()=>{})</script>\n</body>');
  mkdirSync(new URL("public/onze/", root), { recursive: true });
  writeFileSync(new URL("public/onze/index.html", root), html);
  console.log("[build-onze] public/onze/index.html");
}
