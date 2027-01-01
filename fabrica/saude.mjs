// Saúde: o que está no ar responde? Só lê, não muda nada.
// Uso: node fabrica/saude.mjs [https://outra-pagina ...]   Sai com 1 se algo estiver em baixo, 2 se daqui não deu para ver.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const SITE = process.env.SITE ?? "https://personal-xanaduvercel.vercel.app";
// Cada página tem de trazer isto: uma página de erro também pode responder 200.
const PAGINAS = { "/": "<title", "/pagamentos": "<title", "/viagens": "<title", "/casa": "<title", "/chat": "<title", "/fabrica": "Fábrica", "/onze": "<canvas", "/jogo": "<canvas", "/benfica": "<canvas", "/nortada": "<canvas" };
// Sem chave, a API recusa. 5xx é avaria; 2xx é uma porta aberta.
const API = ["/api/miudos", "/api/pagamentos", "/api/viagens", "/api/casa", "/api/chat/me"];

const corre = promisify(execFile);
// curl e não fetch: usa a ligação da sessão e distingue "a rede daqui não deixa" de "está em baixo".
async function pede(url) {
  try {
    const { stdout } = await corre("curl", ["-sSL", "--compressed", "-m", "25", "-w", "\n%{http_code}", url], { maxBuffer: 64e6 });
    const i = stdout.lastIndexOf("\n");
    return { estado: +stdout.slice(i + 1), texto: stdout.slice(0, i) };
  } catch (e) {
    const erro = String(e.stderr || e.message).trim().split("\n")[0];
    return { erro, rede: /CONNECT|proxy/i.test(erro) };
  }
}
async function ve(url, bom) {
  let r, mal;
  for (let vez = 0; vez < 2; vez++) {
    if (vez) await new Promise((s) => setTimeout(s, 4000));
    r = await pede(url);
    mal = r.erro ?? bom(r);
    if (!mal || r.rede) break;
  }
  return { url, mal, rede: r.rede };
}
const pagina = (marca) => ({ estado, texto }) => estado !== 200 ? `respondeu ${estado}` : texto.includes(marca) ? "" : `não traz "${marca}"`;
const porta = ({ estado }) => estado >= 400 && estado < 500 ? "" : `sem chave respondeu ${estado}; tinha de recusar`;

const extras = process.argv.slice(2);
for (const u of extras) if (!/^https:\/\//.test(u)) { console.error(`Não é um endereço https: ${u}`); process.exit(2); }
const tudo = await Promise.all([
  ...Object.entries(PAGINAS).map(([p, marca]) => ve(SITE + p, pagina(marca))),
  ...API.map((p) => ve(SITE + p, porta)),
  ...extras.map((u) => ve(u, pagina("<title"))),
]);
try {
  const { stdout } = await corre("gh", ["api", "repos/xanadudevs/personal/commits/main/status", "--jq", ".state"]);
  const s = stdout.trim();
  tudo.push({ url: "última versão enviada para o site", mal: s === "success" ? "" : s === "pending" ? "ainda a ser preparada" : s, rede: s === "pending" });
} catch { tudo.push({ url: "última versão enviada para o site", mal: "não consegui perguntar ao GitHub", rede: true }); }

const baixo = tudo.filter((x) => x.mal && !x.rede), cego = tudo.filter((x) => x.mal && x.rede);
for (const x of baixo) console.log(`FALHA ${x.url}: ${x.mal}`);
for (const x of cego) console.log(`?     ${x.url}: ${x.mal}`);
console.log(`${tudo.length - baixo.length - cego.length} de ${tudo.length} bem`);
process.exit(baixo.length ? 1 : cego.length ? 2 : 0);
