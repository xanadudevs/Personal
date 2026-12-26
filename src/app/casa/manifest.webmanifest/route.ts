export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      id: "/casa",
      name: "Casa",
      short_name: "Casa",
      description: "O painel da casa: miúdos, calendário, contas, férias e listas",
      start_url: "/casa",
      scope: "/casa",
      display: "standalone",
      background_color: "#e4eae6",
      theme_color: "#e4eae6",
      lang: "pt",
      icons: [
        { src: "/casa-icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/casa-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
