import { requireUser } from "@/lib/chat";
import { mediaResponse } from "@/lib/chatMedia";

export const dynamic = "force-dynamic";

// Mensagem de voz (só para quem está na conversa).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  return mediaResponse((await ctx.params).id, auth.user.id, "audio");
}
