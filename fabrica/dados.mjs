// Guarda, lê e apaga dados a sério nas apps, como uma pessoa no telemóvel.
// Usa um Postgres próprio, criado vazio numa pasta temporária e apagado no fim:
// a morada é sempre feita aqui e nunca vem do ambiente, para não tocar nos dados da família.
import { execFileSync, spawn } from "node:child_process";
import { chownSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CHAVE = { "x-miudos-token": "chave-de-teste" };

function programas() {
  const base = "/usr/lib/postgresql";
  const versoes = existsSync(base) ? readdirSync(base).sort((a, b) => b - a) : [];
  const pasta = versoes.map((v) => path.join(base, v, "bin")).find((p) => existsSync(path.join(p, "initdb")));
  if (!pasta) throw new Error("falta o Postgres nesta máquina (apt-get install postgresql): guardar e apagar não foi testado");
  return pasta;
}

// Devolve a morada da base de dados descartável e a função que a apaga.
export function criarBase(porta) {
  const bin = programas(), pasta = mkdtempSync(path.join(tmpdir(), "fabrica-bd-"));
  const dono = {}; // o Postgres recusa correr como root
  if (process.getuid() === 0) {
    dono.uid = Number(execFileSync("id", ["-u", "postgres"], { encoding: "utf8" }));
    dono.gid = Number(execFileSync("id", ["-g", "postgres"], { encoding: "utf8" }));
    chownSync(pasta, dono.uid, dono.gid);
  }
  let p;
  const apagar = async () => {
    if (p && p.exitCode === null && p.signalCode === null) await new Promise((r) => { p.once("exit", r); p.kill("SIGQUIT"); });
    rmSync(pasta, { recursive: true, force: true });
  };
  try {
    execFileSync(path.join(bin, "initdb"), ["-D", path.join(pasta, "d"), "-U", "teste", "-A", "trust", "-E", "UTF8", "--locale=C", "-N"], { ...dono, cwd: pasta, stdio: "pipe" });
    p = spawn(path.join(bin, "postgres"), ["-D", path.join(pasta, "d"), "-p", String(porta), "-c", "listen_addresses=127.0.0.1", "-c", "unix_socket_directories=", "-c", "fsync=off"], { ...dono, cwd: pasta, stdio: "ignore" });
  } catch (e) {
    rmSync(pasta, { recursive: true, force: true });
    throw e;
  }
  return { morada: `postgresql://teste@127.0.0.1:${porta}/postgres`, apagar };
}

async function ate(oQue, f, limite = 10000) {
  const fim = Date.now() + limite;
  for (;;) {
    if (await f()) return;
    if (Date.now() > fim) throw new Error(oQue);
    await new Promise((r) => setTimeout(r, 100));
  }
}

const telemovel = (browser) => browser.newContext({ viewport: { width: 360, height: 740 }, locale: "pt-PT", timezoneId: "Europe/Lisbon" });

async function miudos(browser, base) {
  const dia = "2027-03-10", i = (Date.parse(dia) - Date.parse("2026-01-01")) / 864e5;
  const ler = async () => { const d = await (await fetch(base + "/api/miudos", { headers: CHAVE })).json(); return { quem: d.S[i], nota: d.notes[dia] ?? "", mudado: d.manual.includes(dia) }; };
  const antes = await ler(), novo = antes.quem === "B" ? "R" : "B";
  const cx = await telemovel(browser), p = await cx.newPage();
  p.on("dialog", (d) => d.accept());
  const abrir = async () => { await p.goto(`${base}/?token=chave-de-teste`); await p.fill("input[type=date]", dia); };
  await abrir();
  await p.click("text=Alterar este dia");
  await p.getByRole("group", { name: "Com quem ficam" }).getByRole("button", { name: novo === "B" ? "Contigo" : "Rita" }).click();
  await p.fill("#notas", "Nota de teste");
  await p.getByRole("button", { name: "Guardar", exact: true }).click();
  await ate("Miúdos: a mudança do dia não ficou guardada", async () => { const d = await ler(); return d.quem === novo && d.nota.includes("Nota de teste") && d.mudado; });
  await abrir();
  await ate("Miúdos: ao voltar a abrir, o dia mudado não aparece", async () => { const t = await p.innerText("[aria-live=polite]"); return t.includes(novo === "B" ? "Estão contigo" : "Estão com a Rita") && t.includes("Nota de teste"); });
  await p.click("text=Alterar este dia");
  await p.getByRole("button", { name: "Repor original" }).click();
  await ate("Miúdos: repor o original não apagou a mudança", async () => JSON.stringify(await ler()) === JSON.stringify(antes));
  await cx.close();
}

async function pagamentos(browser, base) {
  const nome = "Quota de teste", ano = new Date().getFullYear();
  const r = await fetch(base + "/api/pagamentos", { method: "POST", headers: { ...CHAVE, "content-type": "application/json" }, body: JSON.stringify({ name: nome, category: "Casa", amountCents: 1234, frequency: "MENSAL", startMonth: 1, dueDay: 15 }) });
  if (r.status !== 201) throw new Error(`Pagamentos: criar respondeu ${r.status}`);
  const pagos = async () => (await Promise.all([ano - 1, ano, ano + 1].map(async (a) => (await (await fetch(`${base}/api/pagamentos?year=${a}`, { headers: CHAVE })).json()).items.filter((x) => x.paid)))).flat();
  const cx = await telemovel(browser), p = await cx.newPage();
  const abrir = () => p.goto(`${base}/pagamentos?token=chave-de-teste`);
  await abrir();
  await p.getByRole("button", { name: `Marcar como pago: ${nome}` }).first().click();
  await ate("Pagamentos: marcar como pago não ficou guardado", async () => { const l = await pagos(); return l.length === 1 && l[0].paidCents === 1234; });
  await abrir();
  await p.locator("summary", { hasText: "Pagos · 1" }).click();
  await p.getByRole("button", { name: `Desmarcar: ${nome}` }).click();
  await ate("Pagamentos: desmarcar não apagou o pagamento", async () => (await pagos()).length === 0);
  await cx.close();
}

async function tagarela(browser, base) {
  const texto = "Olá, isto é um teste";
  const entrar = async (nome) => {
    const cx = await telemovel(browser), p = await cx.newPage();
    p.on("dialog", (d) => d.accept());
    await p.goto(base + "/chat");
    await p.getByRole("button", { name: "Criar perfil", exact: true }).click();
    await p.fill('input[placeholder="o código que te deram"]', "codigo-de-teste");
    await p.fill('input[placeholder="ex: Maria"]', nome);
    await p.fill("input[type=password]", "1234");
    await p.getByRole("button", { name: "Criar perfil e entrar" }).click();
    await p.waitForSelector('[aria-label="Nova conversa"]');
    return { cx, p };
  };
  const ana = await entrar("Ana");
  const rui = await entrar("Rui");
  const sala = await ana.p.evaluate(async () => (await (await fetch("/api/chat/rooms")).json()).rooms?.[0]?.id);
  if (!sala) throw new Error("Tagarela: quem cria perfil não ficou com nenhuma conversa");
  const abrir = async (x) => { await x.p.goto("about:blank"); await x.p.goto(`${base}/chat#/c/${sala}`); await x.p.waitForSelector('[placeholder="Mensagem"]'); };
  await abrir(ana);
  await ana.p.fill('[placeholder="Mensagem"]', texto);
  await ana.p.getByRole("button", { name: "Enviar", exact: true }).click();
  await ana.p.getByText(texto).first().waitFor();
  await abrir(rui);
  await rui.p.getByText(texto).first().waitFor({ timeout: 10000 }).catch(() => { throw new Error("Tagarela: a mensagem não chegou à outra pessoa"); });
  await rui.p.fill('[placeholder="Mensagem"]', "Recebi");
  await rui.p.getByRole("button", { name: "Enviar", exact: true }).click();
  await abrir(ana);
  await ana.p.getByText("Recebi").first().waitFor({ timeout: 10000 }).catch(() => { throw new Error("Tagarela: a resposta não chegou de volta"); });
  await ana.p.getByText(texto).first().click({ button: "right" });
  await ana.p.getByRole("button", { name: /Apagar para todos/ }).click();
  await ate("Tagarela: a mensagem apagada continua a ser lida pela outra pessoa", async () => {
    const m = await rui.p.evaluate(async (s) => (await (await fetch(`/api/chat/rooms/${s}/messages`)).json()).messages, sala);
    return m.some((x) => x.deleted) && !m.some((x) => x.text === texto);
  });
  await ana.cx.close();
  await rui.cx.close();
}

// Uma falha numa app não esconde as das outras.
export async function experimentar(browser, base) {
  const r = await Promise.allSettled([miudos, pagamentos, tagarela].map((f) => f(browser, base)));
  return r.flatMap((x, i) => (x.status === "rejected" ? [`dados, ${["Miúdos", "Pagamentos", "Tagarela"][i]}: ${x.reason.message.replace(/^(Miúdos|Pagamentos|Tagarela): /, "")}`] : []));
}
