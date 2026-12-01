import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decodeDataUrl, membership } from "@/lib/chat";
import { getMedia } from "@/lib/chatStorage";

// Devolve a foto ou a voz de uma mensagem (da base de dados ou do Storage),
// só para quem está na conversa.
export async function mediaResponse(messageId: string, userId: string, kind: "image" | "audio") {
  const m = await prisma.chatMessage.findUnique({
    where: { id: messageId },
    select: { roomId: true, image: kind === "image", audio: kind === "audio", mediaKey: true, mediaType: true },
  });
  const notFound = () => NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  if (!m || !(await membership(m.roomId, userId))) return notFound();
  const headers = { "Cache-Control": "private, max-age=31536000, immutable" };
  if (m.mediaKey && m.mediaType?.startsWith(`${kind}/`)) {
    const file = await getMedia(m.mediaKey);
    if (!file) return notFound();
    return new Response(file.body, { headers: { ...headers, "Content-Type": file.type } });
  }
  const data = (m as { image?: string | null; audio?: string | null })[kind];
  const file = data ? decodeDataUrl(data) : null;
  if (!file) return notFound();
  return new Response(new Uint8Array(file.body), { headers: { ...headers, "Content-Type": file.type } });
}
