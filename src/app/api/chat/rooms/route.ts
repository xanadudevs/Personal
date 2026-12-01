import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { firstError, meUser, newRoomSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

export const dynamic = "force-dynamic";

interface RoomRow {
  id: string;
  name: string | null;
  isGroup: boolean;
  avatarVer: number;
  lastAt: Date;
  unread: number;
  lastUserId: string | null;
  lastText: string | null;
  lastImage: boolean | null;
  lastAudio: boolean | null;
  lastGame: string | null;
  mutedUntil: Date | null;
  lastDeletedAt: Date | null;
  lastCreatedAt: Date | null;
}
interface MemberRow {
  roomId: string;
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: Date;
  lastReadAt: Date;
  typingAt: Date | null;
}

// As minhas conversas, com a última mensagem e quantas estão por ler.
// Duas consultas no total (cada ida à base de dados conta na Vercel).
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const me = auth.user.id;
  const rows = await prisma.$queryRaw<RoomRow[]>`
    SELECT r."id", r."name", r."isGroup", r."avatarVer", r."lastAt",
      (SELECT COUNT(*)::int FROM "ChatMessage" x
        WHERE x."roomId" = r."id" AND x."createdAt" > m."lastReadAt" AND x."userId" <> ${me} AND x."deletedAt" IS NULL) AS "unread",
      l."userId" AS "lastUserId", l."text" AS "lastText", l."hasImage" AS "lastImage", l."hasAudio" AS "lastAudio", l."gameType" AS "lastGame",
      m."mutedUntil",
      l."deletedAt" AS "lastDeletedAt", l."createdAt" AS "lastCreatedAt"
    FROM "ChatMember" m
    JOIN "ChatRoom" r ON r."id" = m."roomId"
    LEFT JOIN LATERAL (
      SELECT y."userId", y."text", (y."image" IS NOT NULL OR y."mediaType" LIKE 'image/%') AS "hasImage",
        (y."audio" IS NOT NULL OR y."mediaType" LIKE 'audio/%') AS "hasAudio",
        CASE WHEN y."game" IS NULL THEN NULL WHEN y."game" LIKE '{"type":"galo"%' THEN 'galo' ELSE 'forca' END AS "gameType",
        y."deletedAt", y."createdAt"
      FROM "ChatMessage" y WHERE y."roomId" = r."id" ORDER BY y."createdAt" DESC LIMIT 1
    ) l ON true
    WHERE m."userId" = ${me}
    ORDER BY r."lastAt" DESC`;
  const members = rows.length
    ? await prisma.$queryRaw<MemberRow[]>`
        SELECT mm."roomId", u."id", u."name", u."avatarVer", u."lastSeen", mm."lastReadAt", mm."typingAt"
        FROM "ChatMember" mm JOIN "ChatUser" u ON u."id" = mm."userId"
        WHERE mm."roomId" IN (SELECT "roomId" FROM "ChatMember" WHERE "userId" = ${me})`
    : [];
  const byRoom = new Map<string, MemberRow[]>();
  for (const m of members) byRoom.set(m.roomId, [...(byRoom.get(m.roomId) ?? []), m]);

  const now = Date.now();
  const rooms = rows.map((r) => {
    const ms = byRoom.get(r.id) ?? [];
    const others = ms.filter((x) => x.id !== me);
    return {
      id: r.id,
      isGroup: r.isGroup,
      avatarVer: r.avatarVer,
      name: r.name,
      lastAt: r.lastAt,
      unread: r.unread,
      mutedUntil: r.mutedUntil && r.mutedUntil.getTime() > now ? r.mutedUntil : null,
      // até quando os outros já leram (para os vistos azuis na lista)
      readByOthersAt: others.reduce<Date | null>((min, x) => (!min || x.lastReadAt < min ? x.lastReadAt : min), null),
      members: ms.map(publicUser),
      typing: others.filter((x) => x.typingAt && now - x.typingAt.getTime() < TYPING_MS).map((x) => x.id),
      last: r.lastCreatedAt
        ? {
            userId: r.lastUserId,
            text: r.lastDeletedAt ? null : r.lastText,
            image: !r.lastDeletedAt && !!r.lastImage,
            audio: !r.lastDeletedAt && !!r.lastAudio,
            game: r.lastDeletedAt ? null : r.lastGame,
            deleted: !!r.lastDeletedAt,
            createdAt: r.lastCreatedAt,
          }
        : null,
    };
  });
  return NextResponse.json({ rooms, me: meUser(auth.user) });
}

// Abrir conversa a dois (reaproveita a que já existir) ou criar grupo.
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const parsed = newRoomSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const me = auth.user.id;
  const others = [...new Set(parsed.data.userIds)].filter((id) => id !== me);
  const found = await prisma.chatUser.count({ where: { id: { in: others } } });
  if (!others.length || found !== others.length) return NextResponse.json({ error: "Escolhe pelo menos uma pessoa" }, { status: 400 });

  if (!parsed.data.name) {
    if (others.length !== 1) return NextResponse.json({ error: "Os grupos precisam de nome" }, { status: 400 });
    const dmKey = [me, others[0]].sort().join(":");
    const room = await prisma.chatRoom.upsert({
      where: { dmKey },
      create: { dmKey, members: { create: [{ userId: me }, { userId: others[0] }] } },
      update: {},
    });
    return NextResponse.json({ id: room.id });
  }
  const room = await prisma.chatRoom.create({
    data: { isGroup: true, name: parsed.data.name, createdById: me, members: { create: [me, ...others].map((userId) => ({ userId })) } },
  });
  await prisma.chatMessage.create({ data: { roomId: room.id, userId: me, text: `👋 ${auth.user.name} criou o grupo "${parsed.data.name}"` } });
  return NextResponse.json({ id: room.id }, { status: 201 });
}
