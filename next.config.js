/** @type {import('next').NextConfig} */
module.exports = {
  // Volta a Benfica e Nortada: o endereço tem de acabar em /benfica/... ou /nortada/... para os ficheiros relativos abrirem.
  async redirects() {
    return [
      { source: "/benfica", destination: "/benfica/index.html", permanent: false },
      { source: "/nortada", destination: "/nortada/index.html", permanent: false },
    ];
  },
  // Páginas estáticas: a Fábrica (public/fabrica) e os jogos gerados por scripts/build-game.mjs e build-onze.mjs.
  async rewrites() {
    return [
      { source: "/fabrica", destination: "/fabrica/index.html" },
      { source: "/jogo", destination: "/jogo/index.html" },
      { source: "/onze", destination: "/onze/index.html" },
    ];
  },
};
