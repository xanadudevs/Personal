import type { HouseItemView } from "@/lib/casa";

// Receitas simples do painel /casa, para 4 pessoas. As da casa (HouseItem com
// kind RECEITA) juntam-se a estas; com o mesmo nome, ficam no lugar delas.

export interface Recipe {
  title: string;
  min: number; // tempo total, em minutos
  ingredients: string[];
  steps: string[];
  id?: string; // só nas da casa
  isBase?: boolean; // existe nesta lista (apagar a da casa repõe a original)
}

const BASE: Recipe[] = [
  {
    title: "Almôndegas com esparguete",
    min: 40,
    ingredients: ["500 g de carne picada", "1 ovo", "3 c. sopa de pão ralado", "1 cebola", "2 dentes de alho", "800 g de tomate triturado", "400 g de esparguete", "Queijo ralado"],
    steps: [
      "Mistura a carne, o ovo, o pão ralado, um alho picado, sal e pimenta. Faz bolinhas do tamanho de uma noz.",
      "Aloura as almôndegas em azeite, de todos os lados, e reserva.",
      "Na mesma frigideira, refoga a cebola e o outro alho. Junta o tomate e deixa ferver 5 minutos.",
      "Volta a pôr as almôndegas e coze tapado, em lume brando, 15 minutos, até não estarem rosadas por dentro.",
      "Coze o esparguete, escorre e serve com o molho e o queijo.",
    ],
  },
  {
    title: "Salmão no forno",
    min: 30,
    ingredients: ["4 lombos de salmão", "1 limão", "2 dentes de alho", "500 g de brócolos", "300 g de arroz"],
    steps: [
      "Liga o forno a 200 °C.",
      "Põe o salmão num tabuleiro com azeite, sal, o alho laminado e rodelas de limão.",
      "Leva ao forno 12 a 15 minutos, até lascar com um garfo.",
      "Entretanto coze o arroz, e os brócolos 5 minutos em água com sal.",
      "Confirma que não ficaram espinhas antes de servir aos miúdos.",
    ],
  },
  {
    title: "Douradas no forno com batatas",
    min: 60,
    ingredients: ["4 douradas amanhadas", "1 kg de batatas", "2 cebolas", "3 dentes de alho", "1 limão", "1 dl de vinho branco", "Salsa"],
    steps: [
      "Liga o forno a 200 °C. Corta as batatas e as cebolas às rodelas finas.",
      "Põe-nas num tabuleiro com azeite, sal, o alho picado e o vinho. Leva ao forno 25 minutos.",
      "Dá dois golpes em cada dourada, tempera com sal e põe limão e salsa na barriga.",
      "Põe as douradas em cima das batatas, com um fio de azeite, e deixa mais 20 a 25 minutos.",
      "Estão prontas quando a carne se solta da espinha. Tira bem as espinhas para os miúdos.",
    ],
  },
  {
    title: "Esparguete à bolonhesa",
    min: 40,
    ingredients: ["500 g de carne picada", "1 cebola", "2 dentes de alho", "1 cenoura", "800 g de tomate triturado", "400 g de esparguete", "Queijo ralado"],
    steps: [
      "Refoga em azeite a cebola, o alho e a cenoura, tudo bem picado.",
      "Junta a carne e mexe até perder a cor rosada.",
      "Junta o tomate, sal e oregãos. Deixa em lume brando 20 minutos.",
      "Coze o esparguete e serve com o molho e o queijo.",
    ],
  },
  {
    title: "Frango assado com batatas",
    min: 85,
    ingredients: ["1 frango inteiro", "1 kg de batatas", "1 limão", "4 dentes de alho", "1 c. sopa de colorau"],
    steps: [
      "Liga o forno a 190 °C. Esfrega o frango com azeite, sal, o colorau e dois alhos picados.",
      "Põe o limão cortado e os outros alhos dentro do frango.",
      "Espalha as batatas aos quartos à volta, com azeite e sal.",
      "Assa 1 hora a 1 hora e 15, regando a meio com o molho.",
      "Pica a coxa: está pronto quando o líquido sai transparente, sem rosa.",
    ],
  },
  {
    title: "Bacalhau à Brás",
    min: 30,
    ingredients: ["400 g de bacalhau desfiado demolhado", "400 g de batata palha", "6 ovos", "2 cebolas", "2 dentes de alho", "Salsa", "Azeitonas"],
    steps: [
      "Refoga em azeite a cebola às meias-luas finas e o alho, até ficarem moles.",
      "Junta o bacalhau e cozinha 5 a 8 minutos. Confirma que não tem espinhas.",
      "Junta a batata palha e mexe.",
      "Baixa o lume, junta os ovos batidos e mexe sempre, até ficarem cremosos e sem parte líquida.",
      "Serve logo, com salsa e azeitonas.",
    ],
  },
  {
    title: "Strogonoff de frango",
    min: 30,
    ingredients: ["600 g de peito de frango", "250 g de cogumelos", "1 cebola", "2 dl de natas", "2 c. sopa de polpa de tomate", "1 c. chá de mostarda", "300 g de arroz"],
    steps: [
      "Põe o arroz a cozer. Corta o frango em tiras e tempera com sal.",
      "Aloura o frango em azeite, até estar bem passado, e reserva.",
      "Na mesma frigideira, cozinha a cebola e os cogumelos 6 minutos.",
      "Junta a polpa de tomate, a mostarda, as natas e o frango. Deixa 5 minutos em lume brando.",
    ],
  },
  {
    title: "Massa com atum",
    min: 20,
    ingredients: ["400 g de massa", "3 latas de atum", "1 cebola", "400 g de tomate triturado", "1 lata de milho", "Queijo ralado"],
    steps: [
      "Põe a massa a cozer em água com sal.",
      "Refoga a cebola em azeite, junta o tomate e deixa ferver 8 minutos.",
      "Junta o atum e o milho escorridos e aquece 2 minutos.",
      "Mistura com a massa e serve com queijo.",
    ],
  },
  {
    title: "Hambúrgueres caseiros",
    min: 25,
    ingredients: ["600 g de carne de vaca picada", "4 pães de hambúrguer", "4 fatias de queijo", "Alface", "2 tomates"],
    steps: [
      "Divide a carne em 4, faz discos com 2 cm e tempera com sal e pimenta.",
      "Cozinha numa frigideira bem quente, 4 a 5 minutos de cada lado, até não haver rosa no meio.",
      "Põe o queijo no último minuto.",
      "Aquece o pão e monta com a alface e o tomate.",
    ],
  },
  {
    title: "Pescada cozida com legumes",
    min: 35,
    ingredients: ["4 postas de pescada", "800 g de batatas", "3 cenouras", "300 g de feijão-verde", "4 ovos"],
    steps: [
      "Coze as batatas, as cenouras e os ovos em água com sal, 10 minutos.",
      "Junta o feijão-verde e deixa mais 8 minutos.",
      "Junta a pescada e coze em lume brando 8 a 10 minutos, até lascar.",
      "Escorre, tira as espinhas e serve com azeite.",
    ],
  },
  {
    title: "Omelete de queijo e fiambre",
    min: 15,
    ingredients: ["8 ovos", "100 g de fiambre", "100 g de queijo ralado", "Salada"],
    steps: [
      "Bate os ovos com uma pitada de sal.",
      "Faz duas omeletes: deita metade dos ovos numa frigideira untada, em lume médio.",
      "Quando estiver quase firme, junta metade do queijo e do fiambre e dobra.",
      "Deixa mais 1 minuto, até não haver ovo líquido, e serve com salada.",
    ],
  },
  {
    title: "Sopa de legumes",
    min: 40,
    ingredients: ["3 batatas", "3 cenouras", "1 curgete", "1 cebola", "1 alho-francês", "200 g de espinafres"],
    steps: [
      "Corta tudo em pedaços, menos os espinafres, e cobre com água.",
      "Junta sal e coze 25 minutos.",
      "Tritura até ficar cremosa.",
      "Junta os espinafres e um fio de azeite, e deixa ferver mais 3 minutos.",
    ],
  },
];

export const sameName = (a: string, b: string) => {
  const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  return key(a) === key(b);
};

// O tempo, os ingredientes e os passos vão em `notes`, em JSON.
export const packRecipe = (r: Pick<Recipe, "min" | "ingredients" | "steps">) => JSON.stringify({ min: r.min, ingredients: r.ingredients, steps: r.steps });
function unpack(i: HouseItemView): Recipe {
  const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  let n: Record<string, unknown> = {};
  try {
    n = JSON.parse(i.notes || "{}") ?? {};
  } catch {}
  return { id: i.id, title: i.title, min: Number(n.min) || 0, ingredients: texts(n.ingredients), steps: texts(n.steps), isBase: BASE.some((b) => sameName(b.title, i.title)) };
}

export function allRecipes(items: HouseItemView[]): Recipe[] {
  const own = items.filter((i) => i.kind === "RECEITA").map(unpack);
  return [...own, ...BASE.filter((b) => !own.some((o) => sameName(o.title, b.title))).map((b) => ({ ...b, isBase: true }))].sort((a, b) => a.title.localeCompare(b.title, "pt"));
}
