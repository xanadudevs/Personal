import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicUser, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const users = await prisma.chatUser.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, avatarVer: true, lastSeen: true },
  });
  return NextResponse.json({ users: users.map(publicUser) });
}
