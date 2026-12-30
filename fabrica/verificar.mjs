// Inspeção da fábrica: compila e experimenta só o que mudou desde o main.
// Uso: node fabrica/verificar.mjs [--tudo | site onze desafio benfica nortada]
// Não usa a base de dados verdadeira: guardar e apagar é testado numa descartável (dados.mjs). Precisa do Playwright instalado na máquina.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { criarBase, experimentar } from "./dados.mjs";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = mkdtempSync(path.join(tmpdir(), "fabrica-"));
const EM_PARALELO = 3;
const PAGINAS = ["/", "/pagamentos", "/viagens", "/casa", "/chat", "/fabrica", "/onze", "/jogo", "/benfica", "/nortada"];
const PAGINAS_DE_JOGO = new Set(["/onze", "/jogo", "/benfica", "/nortada"]);

process.chdir(RAIZ);
const globais = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
const AMBIENTE = {
  ...process.env,
  NODE_PATH: [process.env.NODE_PATH, globais].filter(Boolean).join(path.delimiter),
  TESTES_IMG: SAIDA,
  // Morada sem nada à escuta: um erro aqui nunca chega aos dados da família.
  DATABASE_URL: "postgresql://x:x@127.0.0.1:1/x",
  DIRECT_URL: "postgresql://x:x@127.0.0.1:1/x",
  MIUDOS_TOKEN: "chave-de-teste",
  FABRICA_TOKEN: "fabrica-de-teste",
  CHAT_CODE: "codigo-de-teste",
  CHAT_ADMIN_CODE: "pais-de-teste",
};
for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY"]) AMBIENTE[k] = "";

// Quem tem de ser verificado quando muda cada parte do repositório.
const AREAS = [
  [/^(src|prisma|public\/[^/]+$|public\/fabrica|scripts|package|next\.config|tsconfig|tailwind|postcss|vercel)/, ["site"]],
  [/^games\/onze\/|^public\/onze|^scripts\/build-onze/, ["onze"]],
  // O Onze 04 aproveita o motor do Desafio Europeu.
  [/^games\/desafio-europeu\/|^public\/jogo|^scripts\/build-game/, ["desafio", "onze"]],
  [/^games\/benfica\/|^public\/benfica/, ["benfica"]],
  [/^games\/nortada\/|^public\/nortada/, ["nortada"]],
  [/^fabrica\/dados/, ["site"]],
  [/^fabrica\/verificar/, ["site", "onze", "desafio", "benfica", "nortada"]],
];

function mudou() {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).split("\n").filter(Boolean);
  const base = git("merge-base", "origin/main", "HEAD")[0];
  return [...git("diff", "--name-only", base), ...git("ls-files", "--others", "--exclude-standard")];
}

function correr(nome, cmd, args, { bom, limite = 170, env = AMBIENTE } = {}) {
  return new Promise((fim) => {
    const inicio = Date.now();
    let texto = "";
    // detached: ao passar do limite fecha-se também o que o teste abriu.
    const p = spawn(cmd, args, { env, detached: true });
    const relogio = setTimeout(() => {
      texto += `\npassou de ${limite} s`;
      try { process.kill(-p.pid, "SIGKILL"); } catch {}
    }, limite * 1000);
    p.stdout.on("data", (d) => (texto += d));
    p.stderr.on("data", (d) => (texto += d));
    p.on("error", (e) => (texto += e.message));
    p.on("close", (codigo) => {
      clearTimeout(relogio);
      writeFileSync(path.join(SAIDA, `${nome}.log`), texto);
      // Há testes antigos que escrevem a falha mas saem com 0.
      const ok = codigo === 0 && !/^(FALHA|FAIL|ERR)\b/m.test(texto) && (!bom || bom.test(texto));
      fim({ nome, ok, s: (Date.now() - inicio) / 1000, detalhe: ok ? "" : texto.trim().split("\n").slice(-15).join("\n") });
    });
  });
}

const portaLivre = () =>
  new Promise((fim) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => fim(port));
    });
  });

function rotas() {
  const lista = [];
  for (const f of readdirSync("src/app/api", { recursive: true })) {
    if (path.basename(f) !== "route.ts") continue;
    const url = "/api/" + path.dirname(f).split(path.sep).map((p) => (p === "[date]" ? "2026-01-01" : p.replace(/^\[.*\]$/, "x1"))).join("/");
    const codigo = readFileSync(path.join("src/app/api", f), "utf8");
    for (const [, metodo] of codigo.matchAll(/export (?:async function|function|const) (GET|POST|PUT|PATCH|DELETE)\b/g)) lista.push([metodo, url]);
  }
  return lista;
}

// Compila, abre as páginas num ecrã de telemóvel e bate à porta da API sem chave.
async function site() {
  const inicio = Date.now(), faltas = [];
  const acabou = (extra) => ({ nome: "site", ok: !faltas.length, s: (Date.now() - inicio) / 1000, detalhe: faltas.join("\n"), extra });
  for (const [nome, ...args] of [["prisma", "prisma", "generate"], ["compilar", "next", "build"]]) {
    const r = await correr(nome, "npx", args);
    if (!r.ok) { faltas.push(`${nome}:\n${r.detalhe}`); return acabou(); }
  }
  const servidores = [];
  const servir = async (env) => {
    const porta = await portaLivre(), base = `http://127.0.0.1:${porta}`;
    servidores.push(spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(porta)], { env, detached: true, stdio: "ignore" }));
    for (let i = 0; ; i++) {
      if (await fetch(base + "/manifest.webmanifest").then((r) => r.ok, () => false)) return base;
      if (i > 60) throw new Error("o servidor não arrancou");
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  let browser, bd;
  const arrumar = async () => {
    for (const s of servidores) try { process.kill(-s.pid, "SIGTERM"); } catch {}
    await bd?.apagar();
  };
  // Interrompida a meio, também não deixa nada a correr.
  const parar = () => arrumar().finally(() => process.exit(130));
  for (const s of ["SIGINT", "SIGTERM"]) process.once(s, parar);
  try {
    const base = await servir(AMBIENTE);
    const api = rotas();
    if (!api.length) faltas.push("não encontrei nenhuma rota da API");
    await Promise.all(api.map(async ([method, url]) => {
      const r = await fetch(base + url, { method, headers: { "content-type": "application/json" }, body: method === "GET" ? undefined : "{}", signal: AbortSignal.timeout(20000) });
      if (r.status < 400 || r.status >= 500) faltas.push(`${method} ${url} sem chave respondeu ${r.status}; tinha de recusar (4xx)`);
    }));
    const { chromium } = createRequire(path.join(globais, "x.js"))("playwright");
    browser = await chromium.launch();
    await Promise.all(PAGINAS.map(async (url) => {
      if (PAGINAS_DE_JOGO.has(url)) { // o jogo em si é visto pelos testes dele
        const r = await fetch(base + url);
        if (!r.ok) faltas.push(`${url} respondeu ${r.status}`);
        return;
      }
      const p = await browser.newPage({ viewport: { width: 360, height: 740 } });
      p.on("pageerror", (e) => faltas.push(`${url}: ${e.message}`));
      const r = await p.goto(base + url, { waitUntil: "load" });
      await p.waitForTimeout(1500);
      const { texto, sobra } = await p.evaluate(() => ({ texto: document.body.innerText.trim(), sobra: document.documentElement.scrollWidth - innerWidth }));
      if (!r.ok()) faltas.push(`${url} respondeu ${r.status()}`);
      if (!texto) faltas.push(`${url} está em branco`);
      if (sobra > 1) faltas.push(`${url} sai ${sobra} px para fora do ecrã do telemóvel`);
      await p.screenshot({ path: path.join(SAIDA, `site${url.replace("/", "-")}.png`) });
    }));
    bd = criarBase(await portaLivre());
    const env = { ...AMBIENTE, DATABASE_URL: bd.morada, DIRECT_URL: bd.morada };
    let tabelas;
    for (let i = 0; i < 5; i++) { // o Postgres pode ainda estar a arrancar
      tabelas = await correr("tabelas", "npx", ["prisma", "db", "push", "--skip-generate"], { env });
      if (tabelas.ok || !/P1001|starting up/.test(tabelas.detalhe)) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (tabelas.ok) faltas.push(...await experimentar(browser, await servir(env)));
    else faltas.push(`criar as tabelas:\n${tabelas.detalhe}`);
    return acabou(`${api.length} pedidos sem chave recusados, ${PAGINAS.length} páginas, dados guardados e apagados em 3 apps`);
  } catch (e) {
    faltas.push(e.message);
    return acabou();
  } finally {
    await browser?.close();
    await arrumar();
    for (const s of ["SIGINT", "SIGTERM"]) process.off(s, parar);
  }
}

const node = (nome, ficheiro, args, o) => () => correr(nome, "node", [ficheiro, ...args], o);
const POSTOS = {
  site: [site],
  onze: [node("onze", "games/onze/testes/fluxo.js", ["p"], { bom: /^overflow 0$/m })],
  desafio: [node("desafio", "games/desafio-europeu/testes/repeticoes.js", [], { bom: /\}\s*\[\]\s*$/ })],
  benfica: [node("benfica", "games/benfica/testes/correr.js", ["rotas", "faixas", "conduzir"], { bom: /Tudo certo/ })],
  nortada: [node("nortada", "games/nortada/testes/mundo.mjs", [])],
};

const pedidos = process.argv.slice(2);
const estranho = pedidos.find((a) => a !== "--tudo" && !POSTOS[a]);
if (estranho) { console.error(`Não conheço "${estranho}". Uso: node fabrica/verificar.mjs [--tudo | ${Object.keys(POSTOS).join(" ")}]`); process.exit(2); }
let areas;
if (pedidos.includes("--tudo")) areas = Object.keys(POSTOS);
else if (pedidos.length) areas = [...new Set(pedidos)];
else { const f = mudou(); areas = Object.keys(POSTOS).filter((a) => AREAS.some(([re, quais]) => quais.includes(a) && f.some((x) => re.test(x)))); }
if (!areas.length) { console.log("Nada para verificar: só mudaram textos."); process.exit(0); }
if (areas.includes("site") && !existsSync("node_modules")) { console.error("Falta correr: npm ci"); process.exit(2); }

console.log(`A verificar: ${areas.join(", ")}`);
for (const s of ["build-game", "build-onze"]) execFileSync("node", [`scripts/${s}.mjs`]);
const fila = areas.flatMap((a) => POSTOS[a]), resultados = [];
await Promise.all(Array.from({ length: EM_PARALELO }, async () => {
  while (fila.length) {
    const r = await fila.shift()();
    resultados.push(r);
    console.log(`${r.ok ? "ok   " : "FALHA"} ${r.nome} (${r.s.toFixed(0)} s)${r.ok && r.extra ? " - " + r.extra : ""}${r.detalhe ? "\n" + r.detalhe.replace(/^/gm, "      ") : ""}`);
  }
}));
console.log(`Registos e imagens: ${SAIDA}`);
const falhas = resultados.filter((r) => !r.ok).length;
console.log(falhas ? `${falhas} com falhas` : "Tudo certo");
process.exit(falhas ? 1 : 0);
