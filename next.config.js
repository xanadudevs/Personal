/** @type {import('next').NextConfig} */
module.exports = {
  // Jogos: páginas estáticas geradas por scripts/build-game.mjs e build-onze.mjs.
  async rewrites() {
    return [
      { source: "/jogo", destination: "/jogo/index.html" },
      { source: "/onze", destination: "/onze/index.html" },
    ];
  },
};
