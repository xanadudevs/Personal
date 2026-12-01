import type { Metadata, Viewport } from "next";
import ChatApp from "@/components/ChatApp";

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

export default function ChatPage() {
  // Ecrã inteiro: tira o espaçamento do layout partilhado com a app Miúdos.
  return (
    <>
      <style>{"html,body{padding:0 !important;margin:0;background:var(--tk-647d3a,#647d3a) !important;overscroll-behavior:none}"}</style>
      <ChatApp />
    </>
  );
}
