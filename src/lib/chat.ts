import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { THEMES, type ThemeId } from "@/lib/chatThemes";

// Tagarela (/chat). Entrar: código de acesso partilhado (CHAT_CODE) + nome +
// PIN pessoal. Depois o telemóvel guarda um token de sessão, enviado no
// cabeçalho x-chat-token (ou ?t= nas imagens, que o <img> não manda cabeçalhos).
export const CHAT_TOKEN_HEADER = "x-chat-token";
export const GENERAL_ROOM_ID = "geral";
export const ONLINE_MS = 60_000;
export const TYPING_MS = 6_000;

// Código de acesso: o que os pais definiram na app (ChatConfig "accessCode")
// ou, se nunca mudaram, CHAT_CODE.
let codeCache: { value: string; at: number } | null = null;
export async function accessCode() {
  if (codeCache && Date.now() - codeCache.at < 30_000) return codeCache.value;
  const row = await prisma.chatConfig.findUnique({ where: { key: "accessCode" } });
  const value = row?.value || process.env.CHAT_CODE || "";
  codeCache = { value, at: Date.now() };
  return value;
}
export async function setAccessCode(code: string) {
  await prisma.chatConfig.upsert({ where: { key: "accessCode" }, create: { key: "accessCode", value: code }, update: { value: code } });
  codeCache = { value: code, at: Date.now() };
}

const sameText = (candidate: unknown, expected: string | undefined) => {
  if (!expected || typeof candidate !== "string") return false;
  const a = Buffer.from(candidate.trim().toLowerCase());
  const b = Buffer.from(expected.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function isValidChatCode(candidate: unknown) {
  return sameText(candidate, await accessCode());
}

// Código dos pais para ativar o controlo parental (só na Vercel, nunca na app).
export function isValidAdminCode(candidate: unknown) {
  return sameText(candidate, process.env.CHAT_ADMIN_CODE);
}

export const nameKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

export function checkPin(pin: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(pin, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.chatSession.create({ data: { tokenHash: sha256(token), userId } });
  return token;
}

export async function deleteSession(token: string) {
  await prisma.chatSession.deleteMany({ where: { tokenHash: sha256(token) } });
}

// A sessão também fica num cookie (~1 ano), para não se perder se o telemóvel
// limpar os dados guardados pela página.
export const CHAT_COOKIE = "tagarela_session";
const COOKIE_MAX_AGE = 400 * 24 * 3600; // máximo aceite pelo Chrome

export function cookieToken(req: Request) {
  const raw = req.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === CHAT_COOKIE) return decodeURIComponent(v.join("="));
  }
  return "";
}

export function tokenOf(req: Request) {
  return req.headers.get(CHAT_TOKEN_HEADER) || new URL(req.url).searchParams.get("t") || cookieToken(req);
}

export function withSessionCookie(res: NextResponse, token: string | null) {
  res.cookies.set(CHAT_COOKIE, token ?? "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: token ? COOKIE_MAX_AGE : 0,
  });
  return res;
}

// Utilizador da sessão, ou resposta 401/503 pronta a devolver.
export interface SessionUser {
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: Date;
  isAdmin: boolean;
  theme: string;
  appearance: string;
}

// Uma só consulta, sem a foto (que pode ter centenas de KB).
export async function requireUser(req: Request) {
  if (!process.env.CHAT_CODE) {
    return { error: NextResponse.json({ error: "CHAT_CODE não está definido no servidor" }, { status: 503 }) } as const;
  }
  const token = tokenOf(req);
  const rows = token
    ? await prisma.$queryRaw<SessionUser[]>`SELECT u."id", u."name", u."avatarVer", u."lastSeen", u."isAdmin", u."theme", u."appearance"
        FROM "ChatSession" s JOIN "ChatUser" u ON u."id" = s."userId" WHERE s."tokenHash" = ${sha256(token)}`
    : [];
  const user = rows[0];
  if (!user) return { error: NextResponse.json({ error: "Sessão terminada" }, { status: 401 }) } as const;
  // "Visto pela última vez", no máximo uma escrita a cada 20 s, depois de responder.
  if (Date.now() - user.lastSeen.getTime() > 20_000) {
    after(() => prisma.chatUser.update({ where: { id: user.id }, data: { lastSeen: new Date() } }).catch(() => {}));
  }
  return { user, token } as const;
}

// Só para pais (administradores).
export async function requireAdmin(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth;
  if (!auth.user.isAdmin) return { error: NextResponse.json({ error: "Só para os pais" }, { status: 403 }) } as const;
  return auth;
}

// Os meus dados (inclui se sou administrador).
export const meUser = (u: { id: string; name: string; avatarVer: number; lastSeen: Date; isAdmin: boolean; theme: string; appearance: string }) => ({
  ...publicUser(u),
  isAdmin: u.isAdmin,
  theme: u.theme,
  appearance: u.appearance,
});

// avatarVer > 0 = tem foto em /api/chat/avatar/ID?v=avatarVer.
export const publicUser = (u: { id: string; name: string; avatarVer: number; lastSeen: Date }) => ({
  id: u.id,
  name: u.name,
  avatarVer: u.avatarVer,
  lastSeen: u.lastSeen,
});

export async function ensureGeneralRoom(userId: string) {
  await prisma.chatRoom.upsert({
    where: { id: GENERAL_ROOM_ID },
    create: { id: GENERAL_ROOM_ID, name: "Todos", isGroup: true },
    update: {},
  });
  await prisma.chatMember.upsert({
    where: { roomId_userId: { roomId: GENERAL_ROOM_ID, userId } },
    create: { roomId: GENERAL_ROOM_ID, userId },
    update: {},
  });
}

const dataUrl = (maxBytes: number) =>
  z
    .string()
    .max(maxBytes)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/);

export const AVATAR = dataUrl(300_000);
// Mensagem de voz: até ~2 min (opus/aac a ~32 kbps cabem bem).
export const AUDIO = z
  .string()
  .max(3_000_000)
  .regex(/^data:audio\/(webm|mp4|ogg|mpeg|aac|x-m4a)(;[a-z0-9=.,+ -]+)?;base64,[A-Za-z0-9+/=]+$/i, "Gravação inválida");
export const IMAGE = dataUrl(2_500_000);
export const NAME = z
  .string()
  .trim()
  .min(2, "O nome tem de ter pelo menos 2 letras")
  .max(24, "O nome tem no máximo 24 letras")
  .regex(/^[\p{L}\p{N} ._'-]+$/u, "Usa só letras, números e espaços");
export const PIN = z.string().regex(/^\d{4}$/, "O PIN tem 4 números");

export const loginSchema = z.object({
  mode: z.enum(["login", "register"]),
  code: z.string().max(100),
  name: NAME,
  pin: PIN,
  avatar: AVATAR.nullish(),
});

export const profileSchema = z.object({
  theme: z.enum(THEMES.map((t) => t.id) as [ThemeId, ...ThemeId[]]).optional(),
  appearance: z.enum(["auto", "claro", "escuro"]).optional(),
  name: NAME.optional(),
  avatar: AVATAR.nullable().optional(),
  pin: PIN.optional(),
});

export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"] as const;

export const newRoomSchema = z.object({
  userIds: z.array(z.string().max(40)).min(1).max(50),
  name: z.string().trim().min(1).max(30).optional(),
});

export const messageSchema = z
  .object({
    text: z.string().trim().max(4000).optional(),
    image: IMAGE.optional(),
    audio: AUDIO.optional(),
    audioMs: z.number().int().min(0).max(10 * 60_000).optional(),
    replyToId: z.string().max(60).optional(),
  })
  .refine((m) => !!m.text || !!m.image || !!m.audio, "Mensagem vazia");

export function firstError(err: z.ZodError) {
  return err.issues[0]?.message || "Dados inválidos";
}

export function decodeDataUrl(url: string) {
  const m = /^data:((?:image|audio)\/[a-z0-9.+-]+)(?:;[^;,]*)*;base64,(.*)$/i.exec(url);
  if (!m) return null;
  return { type: m[1], body: Buffer.from(m[2], "base64") };
}

// Pode apagar o grupo: quem o criou (nos grupos antigos, sem criador, qualquer membro). Nunca o "Todos".
// Os pais podem apagar qualquer grupo.
export const canDeleteRoom = (room: { id: string; isGroup: boolean; createdById: string | null }, userId: string, isAdmin = false) =>
  room.isGroup && room.id !== GENERAL_ROOM_ID && (isAdmin || !room.createdById || room.createdById === userId);

export async function membership(roomId: string, userId: string) {
  return prisma.chatMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
}
