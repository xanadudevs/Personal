import { NextResponse } from "next/server";
import { z } from "zod";
import { accessCode, requireAdmin, setAccessCode } from "@/lib/chat";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ code: await accessCode() });
}

const schema = z.object({
  code: z.string().trim().min(4, "O código tem pelo menos 4 letras ou números").max(40).regex(/^[\p{L}\p{N}_-]+$/u, "Usa só letras, números, - e _ (sem espaços)"),
});

// Mudar o código de acesso: quem já entrou continua; os convites antigos deixam de servir.
export async function PUT(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Código inválido" }, { status: 400 });
  await setAccessCode(parsed.data.code);
  return NextResponse.json({ code: parsed.data.code });
}
