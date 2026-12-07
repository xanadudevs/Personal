import type { Metadata, Viewport } from "next";
import ChatApp from "@/components/ChatApp";
import { THEMES, themeVars } from "@/lib/chatThemes";

export const metadata: Metadata = {
  title: "Tagarela",
  description: "Conversas com a família e os amigos",
  manifest: "/chat/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Tagarela", statusBarStyle: "black-translucent" },
  icons: { icon: "/chat-icon.svg", apple: "/chat-icon-192.png" },
};
export const viewport: Viewport = {
  themeColor: "#647d3a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

// Aplica a cor escolhida (guardada no telemóvel) antes de a página aparecer:
// barra do telemóvel, fundo e manifesto já com a cor certa desde o início.
const themeMap = Object.fromEntries(THEMES.flatMap((t) => [[t.id, themeVars(t.id)], [`${t.id}:escuro`, themeVars(t.id, true)]]));
const earlyTheme = `(function(){try{
var m=${JSON.stringify(themeMap)};var t=localStorage.getItem("chat:theme")||"verde";var a=localStorage.getItem("chat:appearance")||"auto";
var d=a==="escuro"||(a!=="claro"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);
var v=m[d?t+":escuro":t];if(!v)return;document.documentElement.style.colorScheme=d?"dark":"light";
var r=document.documentElement;for(var k in v)r.style.setProperty(k,v[k]);
var c=v["--tk-647d3a"];document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.setAttribute("content",c)});
var f=function(){var l=document.querySelector('link[rel="manifest"]');if(l)l.setAttribute("href","/chat/manifest.webmanifest?cor="+t);};
f();document.addEventListener("DOMContentLoaded",f);
}catch(e){}})();`;

// Se a app não arrancar (navegador antigo, erro ao carregar), mostra porquê em
// vez de um ecrã parado. Escrito em JavaScript antigo (ES5) para correr em qualquer
// navegador. A app marca <html data-tagarela="ok"> quando arranca.
const startGuard = String.raw`(function(){
var errs=[];
window.addEventListener("error",function(e){var t=e.target;
if(t&&t.tagName==="SCRIPT")errs.push("não carregou "+String(t.src).split("/").pop());
else if(e.message)errs.push(e.message);},true);
window.addEventListener("unhandledrejection",function(e){errs.push(String(e.reason&&e.reason.message||e.reason));});
function ok(){return document.documentElement.getAttribute("data-tagarela")==="ok";}
function show(){if(ok()||document.getElementById("tg-old"))return;
var ua=navigator.userAgent,c=/Chrome\/(\d+)/.exec(ua),hw=/HuaweiBrowser\/([\d.]+)/.exec(ua),sb=/SamsungBrowser\/([\d.]+)/.exec(ua),an=/Android ([\d.]+)/.exec(ua);
var cv=c?parseInt(c[1],10):0,tip;
if(hw||sb)tip="Estás a usar o navegador "+(hw?"da Huawei":"da Samsung")+". Abre este endereço no Google Chrome (atualizado na Play Store) ou no Firefox.";
else if(cv&&cv<87)tip="O teu navegador é antigo (Chrome "+cv+"). Atualiza o Google Chrome na Play Store e volta a abrir este endereço. Se não der para atualizar, instala o Firefox.";
else tip="Experimenta atualizar o Google Chrome na Play Store e voltar a abrir. Se continuar, instala o Firefox ou mostra esta mensagem aos pais.";
var d=document.createElement("div");d.id="tg-old";
d.setAttribute("style","position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#f4f5ee;color:#252a1b;font-family:Arial,Helvetica,sans-serif;padding:32px 22px;overflow:auto;text-align:center");
d.innerHTML='<div style="font-size:48px">💬</div><h1 style="font-size:22px;margin:10px 0">A Tagarela não conseguiu abrir</h1><p style="font-size:16px;line-height:1.45;margin:0 0 18px"></p><button style="background:#647d3a;color:#fff;border:0;border-radius:14px;padding:12px 22px;font-size:16px;font-weight:bold">Tentar outra vez</button><p style="font-size:12px;color:#676d55;margin-top:22px;word-break:break-word"></p>';
var ps=d.getElementsByTagName("p");ps[0].textContent=tip;
ps[1].textContent="Detalhes: "+(an?"Android "+an[1]+" · ":"")+(hw?"Huawei Browser "+hw[1]:sb?"Samsung Internet "+sb[1]:c?"Chrome "+c[1]:"navegador desconhecido")+(errs.length?" · "+errs[0]:"");
d.getElementsByTagName("button")[0].onclick=function(){location.reload();};
document.body.appendChild(d);}
setTimeout(show,15000);
window.addEventListener("load",function(){setTimeout(show,6000);});
})();`;

export default function ChatPage() {
  // Ecrã inteiro: tira o espaçamento do layout partilhado com a app Miúdos.
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: startGuard }} />
      <script dangerouslySetInnerHTML={{ __html: earlyTheme }} />
      {/* .inset-0 por extenso: o Chrome anterior à versão 87 não conhece "inset" e o ecrã ficava desformatado. */}
      <style>{"html,body{padding:0 !important;margin:0;background:var(--tk-647d3a,#647d3a) !important;overscroll-behavior:none}.inset-0{top:0;right:0;bottom:0;left:0}"}</style>
      <ChatApp />
    </>
  );
}
