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

export default function ChatPage() {
  // Ecrã inteiro: tira o espaçamento do layout partilhado com a app Miúdos.
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: earlyTheme }} />
      <style>{"html,body{padding:0 !important;margin:0;background:var(--tk-647d3a,#647d3a) !important;overscroll-behavior:none}"}</style>
      <ChatApp />
    </>
  );
}
