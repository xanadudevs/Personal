export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      id: "/chat",
      name: "Tagarela",
      short_name: "Tagarela",
      description: "Conversas com a família e os amigos",
      start_url: "/chat",
      scope: "/chat",
      display: "standalone",
      background_color: "#f4f5ee",
      theme_color: "#647d3a",
      lang: "pt",
      icons: [
        { src: "/chat-icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/chat-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
