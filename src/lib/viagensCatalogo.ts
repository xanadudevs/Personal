import type { CATEGORIES, Idea, TripType } from "@/lib/viagens";

// Lista base do Bruno: só no servidor (não importar em componentes, para as
// coisas privadas não irem no JavaScript da página).
//
// who:  cada   = uma por adulto (e, com kidsToo, também na lista dos gordos)
//       todos  = uma para o grupo
//       dono   = só do Bruno      segredo = só do Bruno, e só ele vê
//       gordos = só na lista dos gordos
// when: "sempre", tipos de viagem em que entra logo, ou [] = só nas ideias.

type Who = "cada" | "todos" | "dono" | "segredo" | "gordos";
interface Entry {
  name: string;
  category: (typeof CATEGORIES)[number];
  who: Who;
  when: "sempre" | TripType[];
  kidsToo?: boolean;
}

const e = (category: Entry["category"], name: string, who: Who, when: Entry["when"], kidsToo = false): Entry => ({ name, category, who, when, kidsToo });

export const CATALOG: Entry[] = [
  e("Antes de sair", "Entrega SPMS", "dono", "sempre"),
  e("Antes de sair", "Depilar", "cada", "sempre"),
  e("Antes de sair", "Dobrar roupa", "cada", "sempre"),
  e("Antes de sair", "Sacar séries", "cada", "sempre"),
  e("Antes de sair", "Embrulhar carregadores wireless", "todos", "sempre"),
  e("Antes de sair", "Lixo", "todos", "sempre"),
  e("Antes de sair", "Uber", "todos", "sempre"),
  e("Antes de sair", "Gasolina", "todos", ["carro"]),
  e("Antes de sair", "Seguro de viagem", "todos", ["estrangeiro"]),

  e("Documentos e dinheiro", "Passaporte", "cada", ["estrangeiro"], true),
  e("Documentos e dinheiro", "ESTA (autorização para os EUA)", "cada", ["eua"], true),
  e("Documentos e dinheiro", "Cartão Cidadão", "cada", "sempre", true),
  e("Documentos e dinheiro", "Levar dinheiro", "cada", "sempre"),
  e("Documentos e dinheiro", "Chaves", "cada", "sempre"),

  e("Roupa", "Casaco quente", "cada", ["frio"], true),
  e("Roupa", "Gorro, luvas e cachecol", "cada", ["frio"], true),
  e("Roupa", "Roupa térmica", "cada", ["frio"], true),
  e("Roupa", "Botas impermeáveis", "cada", ["frio"], true),
  e("Roupa", "Camisolas", "cada", "sempre", true),
  e("Roupa", "Tshirt", "cada", "sempre", true),
  e("Roupa", "Camisa", "cada", "sempre"),
  e("Roupa", "Calças", "cada", "sempre", true),
  e("Roupa", "Boxers", "cada", "sempre", true),
  e("Roupa", "Meias", "cada", "sempre", true),
  e("Roupa", "Pijama", "cada", "sempre", true),
  e("Roupa", "Sapatos", "cada", "sempre", true),
  e("Roupa", "Cinto", "cada", "sempre"),
  e("Roupa", "Relógio", "cada", "sempre"),
  e("Roupa", "Bonés", "cada", "sempre", true),
  e("Roupa", "Chinelos", "cada", "sempre", true),
  e("Roupa", "Roupa correr", "cada", "sempre"),
  e("Roupa", "Calções", "cada", ["praia"], true),
  e("Roupa", "Roupão", "cada", []),
  e("Roupa", "Fato", "cada", ["elegante"]),
  e("Roupa", "Blazer", "cada", ["elegante"]),
  e("Roupa", "Gravata", "cada", ["elegante"]),
  e("Roupa", "T shirt Iana pijama", "segredo", "sempre"),

  e("Higiene e saúde", "Escova de dentes", "cada", "sempre", true),
  e("Higiene e saúde", "Pasta dos dentes", "cada", "sempre", true),
  e("Higiene e saúde", "Escovilhão", "cada", "sempre"),
  e("Higiene e saúde", "Aparelhos", "cada", "sempre"),
  e("Higiene e saúde", "Sabonete", "cada", "sempre"),
  e("Higiene e saúde", "Cremes cara", "cada", "sempre"),
  e("Higiene e saúde", "Body milk", "cada", "sempre"),
  e("Higiene e saúde", "Corta unhas", "cada", "sempre"),
  e("Higiene e saúde", "Pó de talco", "cada", "sempre"),
  e("Higiene e saúde", "Benuron", "cada", "sempre", true),
  e("Higiene e saúde", "Máquina barbear", "cada", "sempre"),
  e("Higiene e saúde", "Óculos ver", "cada", "sempre"),
  e("Higiene e saúde", "Óculos de sol", "cada", "sempre"),

  e("Tecnologia", "Tlm", "cada", "sempre"),
  e("Tecnologia", "Carregadores", "cada", "sempre"),
  e("Tecnologia", "Phones", "cada", "sempre"),
  e("Tecnologia", "Ipad", "cada", "sempre"),
  e("Tecnologia", "Pc", "cada", "sempre"),
  e("Tecnologia", "Adaptador de tomada", "cada", ["estrangeiro"]),
  e("Tecnologia", "Máquina fotográfica", "todos", "sempre"),
  e("Tecnologia", "Go Pro", "todos", "sempre"),
  e("Tecnologia", "Coluna som", "todos", "sempre"),
  e("Tecnologia", "Consola", "todos", []),
  e("Tecnologia", "Drone", "todos", []),

  e("Lazer", "Mochila", "cada", "sempre", true),
  e("Lazer", "Almofada pescoço", "cada", "sempre"),
  e("Lazer", "Livros", "cada", "sempre", true),
  e("Lazer", "Pen fumar", "cada", "sempre"),
  e("Lazer", "Tabaco", "cada", "sempre"),
  e("Lazer", "Cartas", "todos", "sempre"),
  e("Lazer", "Exercícios", "cada", []),
  e("Lazer", "Ping pong", "todos", ["desporto"]),
  e("Lazer", "Bola futebol", "todos", ["desporto"]),

  e("Praia e piscina", "Calções banho", "cada", ["praia"], true),
  e("Praia e piscina", "Toalha praia", "cada", ["praia"], true),
  e("Praia e piscina", "Óculos piscina", "cada", ["praia"], true),
  e("Praia e piscina", "Toucas", "cada", ["praia"], true),
  e("Praia e piscina", "Chapéu sol", "cada", ["praia"], true),
  e("Praia e piscina", "Guarda sol", "todos", ["praia"]),
  e("Praia e piscina", "Creme Praia", "todos", ["praia"]),
  e("Praia e piscina", "Bolinha piscina", "todos", ["praia"]),

  e("Miúdos", "Roupa gordos viagem", "gordos", "sempre"),
  e("Miúdos", "Fraldas", "gordos", "sempre"),
  e("Miúdos", "Toalhitas", "gordos", "sempre"),
  e("Miúdos", "Brinquedos", "gordos", "sempre"),
  e("Miúdos", "Cadeirinhas", "gordos", ["carro"]),
  e("Miúdos", "Boias", "gordos", ["praia"]),
  e("Miúdos", "Bisnagas", "gordos", ["praia"]),

  e("Comida e bebida", "Água e cantis", "todos", "sempre"),
  e("Comida e bebida", "Bolachas", "todos", "sempre"),
  e("Comida e bebida", "Água", "todos", ["casa"]),
  e("Comida e bebida", "Cereais", "todos", ["casa"]),
  e("Comida e bebida", "Iogurtes", "todos", ["casa"]),
  e("Comida e bebida", "Sumos", "todos", ["casa"]),
  e("Comida e bebida", "Coca cola", "todos", ["casa"]),
  e("Comida e bebida", "Uvas", "todos", ["casa"]),
  e("Comida e bebida", "Croquetes", "todos", ["casa"]),
  e("Comida e bebida", "Vinho", "todos", ["casa"]),
  e("Comida e bebida", "Gin", "todos", ["casa"]),
  e("Comida e bebida", "Tónica", "todos", ["casa"]),
  e("Comida e bebida", "Material cozinha", "todos", ["casa"]),
  e("Comida e bebida", "Tupperware", "todos", ["casa"]),

  e("Outros", "Anel Iana", "segredo", "sempre"),
  e("Outros", "Prenda Iana Dia Namorados", "segredo", []),
  e("Outros", "Presentes", "cada", []),
  e("Outros", "Moldura Paulo", "dono", []),
];

interface NewItem {
  name: string;
  category: string;
  private: boolean;
  position: number;
  personId: string | null;
}

export function itemsFor(types: string[], people: { id: string; kind: string }[]): NewItem[] {
  return CATALOG.flatMap((c, position): NewItem[] => {
    if (c.when !== "sempre" && !c.when.some((t) => types.includes(t))) return [];
    const item = { name: c.name, category: c.category, private: c.who === "segredo", position };
    if (c.who === "todos") return [{ ...item, personId: null }];
    return people
      .filter((p) =>
        p.kind === "miudos" ? c.who === "gordos" || c.kidsToo : c.who === "cada" || (p.kind === "dono" && (c.who === "dono" || c.who === "segredo")),
      )
      .map((p) => ({ ...item, personId: p.id }));
  });
}

export function ideasFor(isOwner: boolean): Idea[] {
  return CATALOG.filter((c) => isOwner || (c.who !== "segredo" && c.who !== "dono")).map((c) => ({
    name: c.name,
    category: c.category,
    private: c.who === "segredo",
  }));
}
