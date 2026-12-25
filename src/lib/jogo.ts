import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Desafio Europeu (/jogo): contas com nome e palavra-passe. A sessão fica só
// num cookie httpOnly. Tabelas próprias (Game*), sem ligação às outras apps.
const COOKIE = "jogo_session";
const MAX_AGE = 400 * 24 * 3600; // máximo aceite pelo Chrome

export const fail = (error: string, status: number, extra?: object) => NextResponse.json({ error, ...extra }, { status });

export const nameKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

export function hashSecret(secret: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(secret, salt, 32).toString("hex")}`;
}

export function checkSecret(secret: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(secret, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Sem letras e números que se confundem (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const randomCode = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function cookieToken(req: Request) {
  for (const part of (req.headers.get("cookie") || "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return v.join("=");
  }
  return "";
}

function setCookie(res: NextResponse, token: string) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: token ? MAX_AGE : 0,
  });
  return res;
}

export async function startSession(userId: string, body: object, status = 200) {
  const token = randomBytes(32).toString("base64url");
  await prisma.gameSession.create({ data: { tokenHash: sha256(token), userId } });
  return setCookie(NextResponse.json(body, { status }), token);
}

export async function endSession(req: Request) {
  const token = cookieToken(req);
  if (token) await prisma.gameSession.deleteMany({ where: { tokenHash: sha256(token) } });
  return setCookie(NextResponse.json({ ok: true }), "");
}

// Os pedidos que alteram dados trazem um cabeçalho próprio, que outro site não
// consegue enviar sem autorização (proteção contra pedidos forjados).
export const sameSite = (req: Request) => req.headers.get("x-jogo") === "1";

export async function requirePlayer(req: Request) {
  if (req.method !== "GET" && !sameSite(req)) return { error: fail("Pedido inválido", 400) } as const;
  const token = cookieToken(req);
  const session = token
    ? await prisma.gameSession.findUnique({ where: { tokenHash: sha256(token) }, select: { user: { select: { id: true, name: true } } } })
    : null;
  if (!session) return { error: fail("Sessão terminada. Entra outra vez.", 401) } as const;
  return { user: session.user } as const;
}

export async function readBody(req: Request, maxBytes: number): Promise<any> {
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) return null;
  try {
    const body = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

// O que vem de outro jogador vai parar ao ecrã dos amigos: tira o que permitiria
// meter HTML nos textos.
export function clean(v: any): any {
  if (typeof v === "string") return v.replace(/[<>`]/g, "").replace(/"/g, "”");
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), clean(x)]));
  return v;
}

// Só o que os adversários precisam de saber (sem caixa de entrada nem finanças).
const SHARED = ["season", "squad", "lineup", "form", "tac", "moral", "eff", "coh", "ready", "applied", "inf", "joined"];
export function publicMember(data: any) {
  const out: Record<string, any> = {};
  for (const k of SHARED) if (data?.[k] !== undefined) out[k] = clean(data[k]);
  return out;
}
