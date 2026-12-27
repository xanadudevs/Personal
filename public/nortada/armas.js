// Nortada: armas inventadas, com nomes de aves da nossa costa. dano por bala, ppm, precisão em radianos.
export const ARMAS = {
  navalha: { n: 'Canivete', tipo: 'faca', vaga: 3, dano: 40, ppm: 110, alc: 2.1, vel: 1.08, preco: 0 },
  pardal: { n: 'Pardal', d: 'Pistola leve, sempre no bolso', tipo: 'pistola', vaga: 2, dano: 27, ppm: 360, pente: 14, res: 56, rec: 1.7, esp: .006, mov: .03, sub: .018, perf: .55, vel: 1, preco: 150, premio: 250 },
  cagarra: { n: 'Cagarra', d: 'Pistola pesada: lenta e certeira', tipo: 'pistola', vaga: 2, dano: 54, ppm: 190, pente: 8, res: 32, rec: 2, esp: .005, mov: .06, sub: .05, perf: .85, vel: .98, preco: 600, premio: 250 },
  estorninho: { n: 'Estorninho', d: 'Pequena e rápida, boa a correr', tipo: 'smg', auto: 1, vaga: 1, dano: 24, ppm: 850, pente: 32, res: 128, rec: 2.1, esp: .013, mov: .018, sub: .009, perf: .55, vel: .97, preco: 1200, premio: 400 },
  gaivota: { n: 'Gaivota', d: 'Caçadeira para esquinas', tipo: 'cacadeira', vaga: 1, dano: 17, bagos: 9, ppm: 72, pente: 6, res: 30, rec: 3, esp: .045, mov: .01, sub: .05, perf: .5, vel: .93, preco: 1400, premio: 600 },
  milhafre: { n: 'Milhafre', d: 'Espingarda equilibrada, fácil de controlar', tipo: 'espingarda', auto: 1, vaga: 1, dano: 31, ppm: 640, pente: 28, res: 112, rec: 2.4, esp: .0045, mov: .055, sub: .0085, perf: .75, vel: .9, preco: 2600, premio: 250, zoom: 1.35 },
  acor: { n: 'Açor', d: 'Mais dano, mais coice', tipo: 'espingarda', auto: 1, vaga: 1, dano: 36, ppm: 560, pente: 30, res: 90, rec: 2.6, esp: .0055, mov: .06, sub: .0115, perf: .82, vel: .88, preco: 2900, premio: 250, zoom: 1.35 },
  garca: { n: 'Garça', d: 'Precisão, com luneta. Um tiro de cada vez', tipo: 'precisao', vaga: 1, dano: 118, ppm: 42, pente: 5, res: 20, rec: 3.2, esp: .07, mira: .0004, mov: .12, sub: .05, perf: .97, vel: .82, preco: 4400, premio: 100, zoom: 4 },
};
export const EXTRAS = {
  colete: { n: 'Colete', d: 'Absorve parte dos tiros no corpo', preco: 600 }, capacete: { n: 'Colete e capacete', d: 'Protege também a cabeça', preco: 1000 },
  ferramentas: { n: 'Ferramentas', d: 'Desliga o emissor em metade do tempo', preco: 400, so: 'mare' },
  ourico: { n: 'Ouriço', d: 'Granada de estilhaços', preco: 300, g: 1 }, farol: { n: 'Farol', d: 'Clarão que encandeia', preco: 200, g: 1 }, nevoeiro: { n: 'Nevoeiro', d: 'Cortina de fumo de 14 s', preco: 300, g: 1 },
};
