import { themeMain, themeVars } from "@/lib/chatThemes";

// A cor vem em ?cor= (a página aponta para o manifesto com a cor escolhida),
// para a app instalada usar essa cor na barra e no ecrã de abertura.
export function GET(req: Request) {
  const cor = new URL(req.url).searchParams.get("cor") || "verde";
  return Response.json(
    {
      id: "/chat",
      name: "Tagarela",
      short_name: "Tagarela",
      description: "Conversas com a família e os amigos",
      start_url: "/chat",
      scope: "/chat",
      display: "standalone",
      background_color: themeVars(cor)["--tk-f4f5ee"],
      theme_color: themeMain(cor),
      lang: "pt",
      icons: [
        { src: "/chat-icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/chat-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } },
  );
}
