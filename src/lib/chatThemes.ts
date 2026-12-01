// Cores da Tagarela: cada pessoa escolhe a sua no perfil. A app foi desenhada
// em verde; as outras cores obtêm-se rodando o tom de cada cor do verde e
// ajustando a saturação, mantendo a luminosidade (claros continuam claros).
// A cor principal de cada tema foi escolhida para o texto branco ler bem (≥ 4,5:1).

export const THEMES = [
  { id: "verde", name: "Verde", main: "#647d3a" },
  { id: "azul", name: "Azul", main: "#1f6fb2" },
  { id: "vermelho", name: "Vermelho", main: "#c0392b" },
  { id: "amarelo", name: "Amarelo", main: "#8f7300" },
  { id: "laranja", name: "Laranja", main: "#c25100" },
  { id: "roxo", name: "Roxo", main: "#7048b8" },
  { id: "rosa", name: "Rosa", main: "#c2255c" },
  { id: "castanho", name: "Castanho", main: "#8b5a2b" },
  { id: "preto", name: "Preto", main: "#333333" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export const DEFAULT_THEME: ThemeId = "verde";
export const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

// Cores do desenho original (verde). Na app usam-se como var(--tk-xxxxxx).
export const TOKENS = [
  "647d3a", "858a73", "252a1b", "eff1e7", "676d55", "d5dbc2", "454c35", "2b3220", "3b4a22",
  "f4f5ee", "e9ecdf", "e6eed3", "21261a", "eef4df", "dfe7c6", "d3dfb6", "c6ceac", "b2bf8f",
  "5a604a", "ecefe4", "e3e7d3", "e2e6d6", "d6e2b4", "d6dcc2", "9fb26f", "6f7f52",
] as const;

type Hsl = [number, number, number];

function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex([h, s, l]: Hsl) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

const BASE = hexToHsl(THEMES[0].main);

// Variáveis CSS de um tema: { "--tk-647d3a": "#1f6fb2", ... }.
export function themeVars(id: string): Record<string, string> {
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const vars: Record<string, string> = {};
  if (theme.id === "verde") {
    for (const t of TOKENS) vars[`--tk-${t}`] = `#${t}`;
    return vars;
  }
  const main = hexToHsl(theme.main);
  const dh = main[0] - BASE[0];
  const ks = BASE[1] ? main[1] / BASE[1] : 0;
  for (const t of TOKENS) {
    const [h, s, l] = hexToHsl(t);
    // Fundos e tons muito claros: saturação mais contida, para não cansar.
    const k = l > 0.8 ? Math.min(ks, 1.15) : ks;
    vars[`--tk-${t}`] = t === "647d3a" ? theme.main : hslToHex([(h + dh + 360) % 360, Math.min(1, s * k), l]);
  }
  return vars;
}

export const themeMain = (id: string) => (THEMES.find((t) => t.id === id) ?? THEMES[0]).main;
