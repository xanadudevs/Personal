/** @type {import('next').NextConfig} */
module.exports = {
  // Desafio Europeu: página estática gerada por scripts/build-game.mjs.
  async rewrites() {
    return [{ source: "/jogo", destination: "/jogo/index.html" }];
  },
};
