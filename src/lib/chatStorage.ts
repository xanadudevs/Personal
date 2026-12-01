// Fotos e mensagens de voz no Supabase Storage (em vez da base de dados, cujo
// plano grátis tem 500 MB). Liga-se sozinho quando SUPABASE_URL e
// SUPABASE_SERVICE_ROLE_KEY estão definidos; sem eles fica tudo na base de dados.
const BUCKET = "tagarela";

const base = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const storageEnabled = () => !!(base() && key());

const headers = () => ({ apikey: key()!, Authorization: `Bearer ${key()}` });

let bucketReady: Promise<void> | null = null;
// Cria o bucket privado na primeira utilização (se já existir, não faz mal).
function ensureBucket() {
  bucketReady ??= fetch(`${base()}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
  })
    .then(() => undefined)
    .catch((e) => {
      bucketReady = null;
      throw e;
    });
  return bucketReady;
}

export async function putMedia(path: string, body: Buffer, type: string) {
  await ensureBucket();
  const res = await fetch(`${base()}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": type, "x-upsert": "true" },
    body: new Uint8Array(body),
  });
  if (!res.ok) throw new Error(`Storage ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export async function getMedia(path: string) {
  const res = await fetch(`${base()}/storage/v1/object/${BUCKET}/${path}`, { headers: headers() });
  if (!res.ok) return null;
  return { body: res.body, type: res.headers.get("content-type") || "application/octet-stream" };
}

export async function deleteMedia(paths: string[]) {
  if (!paths.length || !storageEnabled()) return;
  await fetch(`${base()}/storage/v1/object/${BUCKET}`, {
    method: "DELETE",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: paths }),
  }).catch(() => {});
}
