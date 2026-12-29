export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      id: "/fabrica",
      name: "Fábrica",
      short_name: "Fábrica",
      description: "Tudo o que está feito, em curso e à espera de decisão",
      start_url: "/fabrica",
      scope: "/fabrica",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      lang: "pt",
      icons: [
        { src: "/fabrica-icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/fabrica-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
