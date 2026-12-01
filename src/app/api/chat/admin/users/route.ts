import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Todas as pessoas da Tagarela, para os pais.
export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const users = await prisma.chatUser.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, avatarVer: true, lastSeen: true, createdAt: true, isAdmin: true, _count: { select: { messages: true } } },
  });
  return NextResponse.json({
    users: users.map(({ _count, ...u }) => ({ ...u, messages: _count.messages })),
  });
}
