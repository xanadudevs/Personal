// Jogos dentro da conversa: jogo do galo (dois jogadores) e forca (uma pessoa
// escolhe a palavra, as outras adivinham). O estado fica em ChatMessage.game.

export interface Galo {
  type: "galo";
  board: string[]; // 9 casas: "", "X" ou "O"
  x: string; // quem criou (joga com X e começa)
  o: string | null; // o primeiro a jogar a seguir fica com O
  turn: "X" | "O";
  winner: "X" | "O" | "empate" | null;
}
export interface Forca {
  type: "forca";
  word: string; // em maiúsculas, sem acentos (secreta enquanto se joga)
  hint: string | null;
  setter: string; // quem escolheu a palavra (não joga)
  guessed: string[];
  wrong: number;
  status: "playing" | "won" | "lost";
  winnerId: string | null; // quem acertou a última letra
}
export type Game = Galo | Forca;
export const MAX_WRONG = 6;

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export const normalizeWord = (w: string) =>
  w.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z ]/g, "").replace(/\s+/g, " ").trim();

export function newGalo(userId: string): Galo {
  return { type: "galo", board: Array(9).fill(""), x: userId, o: null, turn: "X", winner: null };
}
export function newForca(userId: string, word: string, hint: string | null): Forca {
  return { type: "forca", word: normalizeWord(word), hint, setter: userId, guessed: [], wrong: 0, status: "playing", winnerId: null };
}

// Aplica uma jogada; devolve o novo estado ou uma mensagem de erro.
export function play(game: Game, userId: string, move: { cell?: number; letter?: string }): Game | string {
  if (game.type === "galo") {
    if (game.winner) return "O jogo já acabou";
    const cell = move.cell;
    if (cell === undefined || !Number.isInteger(cell) || cell < 0 || cell > 8) return "Jogada inválida";
    if (game.board[cell]) return "Essa casa já está ocupada";
    let o = game.o;
    if (game.turn === "X" && userId !== game.x) return "É a vez do X";
    if (game.turn === "O") {
      if (userId === game.x) return "É a vez do O";
      if (o && userId !== o) return "É a vez do O";
      o = userId;
    }
    const board = [...game.board];
    board[cell] = game.turn;
    const won = LINES.some((l) => l.every((i) => board[i] === game.turn));
    const full = board.every(Boolean);
    return { ...game, board, o, turn: game.turn === "X" ? "O" : "X", winner: won ? game.turn : full ? "empate" : null };
  }
  if (game.status !== "playing") return "O jogo já acabou";
  if (userId === game.setter) return "Foste tu que escolheste a palavra";
  const letter = normalizeWord(move.letter || "").replace(/ /g, "");
  if (letter.length !== 1) return "Escolhe uma letra";
  if (game.guessed.includes(letter)) return "Essa letra já foi";
  const guessed = [...game.guessed, letter];
  const wrong = game.word.includes(letter) ? game.wrong : game.wrong + 1;
  const done = game.word.split("").every((c) => c === " " || guessed.includes(c));
  return {
    ...game,
    guessed,
    wrong,
    status: done ? "won" : wrong >= MAX_WRONG ? "lost" : "playing",
    winnerId: done ? userId : null,
  };
}

// O que cada pessoa vê: a palavra da forca só aparece a quem a escolheu ou no fim.
export function gameView(game: Game, userId: string) {
  if (game.type === "galo") return game;
  const reveal = game.status !== "playing" || userId === game.setter;
  return {
    ...game,
    word: reveal ? game.word : game.word.split("").map((c) => (c === " " || game.guessed.includes(c) ? c : "_")).join(""),
    revealed: reveal,
  };
}

export const gameLabel = (g: Game) => (g.type === "galo" ? "🎮 Jogo do galo" : "🎮 Forca");
