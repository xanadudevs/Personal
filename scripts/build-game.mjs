// Gera public/jogo/index.html (a app em /jogo) a partir do jogo, que é um só
// ficheiro: games/desafio-europeu/index.html. Troca os endereços externos por
// ficheiros locais e liga o modo app (contas, gravação e ligas no servidor).
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
let html = readFileSync(new URL("games/desafio-europeu/index.html", root), "utf8");
const swap = (from, to) => {
  if (html.split(from).length !== 2) throw new Error(`[build-game] esperava encontrar uma vez: ${from}`);
  html = html.replace(from, () => to);
};

const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const EXT = "U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0";
const face = (family, weight, file) =>
  [["", LATIN], ["-ext", EXT]].map(([s, r]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(/jogo/${file}${s}.woff2) format("woff2");unicode-range:${r}}`).join("");

swap('<html lang="pt">', '<html lang="pt" data-app>');
swap('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
swap('<link rel="preconnect" href="https://fonts.googleapis.com">\n', "");
html = html.replace(/<meta name="claude:search"[^>]*>\n?/, "");
const link = /<link href="https:\/\/fonts\.googleapis\.com[^>]*>/.exec(html);
if (!link) throw new Error("[build-game] não encontrei as fontes");
swap(
  link[0],
  `<link rel="manifest" href="/jogo/manifest.webmanifest"><link rel="icon" href="/jogo/icon-192.png"><link rel="apple-touch-icon" href="/jogo/icon-192.png">
<meta name="theme-color" content="#0b1322"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Desafio"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="robots" content="noindex">
<style>${face("Archivo", "100 900", "archivo")}${face("Saira Condensed", 600, "saira-600")}${face("Saira Condensed", 800, "saira-800")}</style>`,
);
swap("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "/jogo/three.min.js");
writeFileSync(new URL("public/jogo/index.html", root), html);
console.log("[build-game] public/jogo/index.html");
