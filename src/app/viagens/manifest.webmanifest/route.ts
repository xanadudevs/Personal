// Com ?v= (link pessoal), a app instalada abre já com esse link: no iPhone o
// ecrã principal não partilha os dados guardados no Safari.
export function GET(req: Request) {
  const v = new URL(req.url).searchParams.get("v");
  return Response.json(
    {
      id: "/viagens",
      name: "Viagens",
      short_name: "Viagens",
      description: "O que levar em cada viagem",
      start_url: v ? `/viagens?v=${encodeURIComponent(v)}` : "/viagens",
      scope: "/viagens",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#f7b900",
      lang: "pt",
      icons: [
        { src: "/viagens-icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/viagens-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "private, no-store" } },
  );
}
