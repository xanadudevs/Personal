import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";

// Duas chaves: a do dono (FABRICA_TOKEN, só na Vercel e no telemóvel) e a do
// Claude, calculada a partir dela. Da segunda não se chega à primeira, e com a
// segunda não se responde a decisões.
export const FABRICA_TOKEN_HEADER = "x-fabrica-token";
export type Papel = "dono" | "claude";

export const chaveDoClaude = (dono: string) => createHmac("sha256", dono).update("fabrica:claude").digest("hex");

const igual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function papel(req: Request): Papel | null {
  const dono = process.env.FABRICA_TOKEN;
  const dada = req.headers.get(FABRICA_TOKEN_HEADER);
  if (!dono || !dada) return null;
  if (igual(dada, dono)) return "dono";
  return igual(dada, chaveDoClaude(dono)) ? "claude" : null;
}

const caminho = z.string().regex(/^(decisoes|pedidos|projetos|estado|registo)\/[a-z0-9-]{1,60}$/);
const dados = z.record(z.unknown()).refine((d) => JSON.stringify(d).length <= 60000, "Demasiado grande");
export const opsSchema = z.object({
  ops: z
    .array(
      z.discriminatedUnion("op", [
        z.object({ op: z.literal("set"), path: caminho, data: dados, ifVersion: z.number().int().optional() }),
        z.object({ op: z.literal("update"), path: caminho, data: dados, ifVersion: z.number().int().optional() }),
        z.object({ op: z.literal("delete"), path: caminho, ifVersion: z.number().int().optional() }),
      ]),
    )
    .min(1)
    .max(100),
});
export type Op = z.infer<typeof opsSchema>["ops"][number];
type Ficha = Record<string, unknown>;

// O que uma alteração não pode fazer. `antes` é null se a ficha ainda não existe;
// `depois` é null se a alteração a apaga.
export function recusa(quem: Papel, path: string, antes: Ficha | null, depois: Ficha | null): "proibido" | "mudou" | null {
  // O interruptor do agente é do dono; o registo não se reescreve.
  if (quem === "claude" && path === "estado/agente" && (antes?.ligado ?? false) !== (depois?.ligado ?? false)) return "proibido";
  if (quem === "claude" && path.startsWith("registo/") && antes) return "proibido";
  if (!path.startsWith("decisoes/")) return null;
  const era = antes?.estado, fica = depois?.estado;
  if (quem === "dono") {
    // A resposta vale para a versão que se viu; se o cartão mudou entretanto, não conta.
    const responde = fica === "respondida" && (era !== "respondida" || antes?.resposta !== depois?.resposta);
    if (responde && (era !== "aberta" || depois?.respostaA !== (antes?.versao ?? ""))) return "mudou";
    if (era === "respondida" && fica === "aberta") return null;
    return era === "em curso" && fica !== era ? "mudou" : null;
  }
  const v = (f: Ficha | null, k: string) => f?.[k] ?? "";
  const resposta = ["resposta", "respostaA", "nota", "respondidaEm"];
  if (!depois) return era === "respondida" || era === "em curso" ? "proibido" : null;
  // Reabrir com uma versão nova apaga a resposta antiga.
  if (fica === "aberta") return v(depois, "resposta") || v(depois, "respostaA") ? "proibido" : null;
  if (resposta.some((k) => v(antes, k) !== v(depois, k))) return "proibido";
  if (fica === "respondida") return era === "respondida" && JSON.stringify(antes) === JSON.stringify(depois) ? null : "proibido";
  if (fica === "em curso") {
    if (era !== "respondida" && era !== "em curso") return "proibido";
    // O que se aprovou não se reescreve depois do "sim".
    return ["titulo", "detalhe", "atencao", "versao"].some((k) => v(antes, k) !== v(depois, k)) ? "proibido" : null;
  }
  return null;
}
