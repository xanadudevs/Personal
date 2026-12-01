import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Procurar texto nas mensagens das minhas conversas (as 40 mais recentes).
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] });
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const results = await prisma.$queryRaw<{ id: string; roomId: string; userId: string; text: string; createdAt: Date }[]>`
    SELECT m."id", m."roomId", m."userId", LEFT(m."text", 200) AS "text", m."createdAt"
    FROM "ChatMessage" m
    JOIN "ChatMember" mm ON mm."roomId" = m."roomId" AND mm."userId" = ${auth.user.id}
    WHERE m."deletedAt" IS NULL AND m."text" ILIKE ${like}
    ORDER BY m."createdAt" DESC LIMIT 40`;
  return NextResponse.json({ results });
}
