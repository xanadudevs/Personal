"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CHAT_RELEASES, LATEST_RELEASE } from "@/lib/chatReleases";
import { DEFAULT_THEME, THEMES, isDark, isThemeId, themeMain, themeVars } from "@/lib/chatThemes";

// Tagarela: conversas entre os miúdos e os amigos. Ecrãs pelo endereço (#),
// para o botão "voltar" do telemóvel funcionar: "" lista, #/c/ID conversa,
// #/nova nova conversa, #/perfil perfil.

interface User {
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: string;
  isAdmin?: boolean;
  theme?: string;
  appearance?: string;
}
interface Member extends User {
  lastReadAt: string;
}
interface Last {
  userId: string;
  text: string | null;
  image: boolean;
  audio?: boolean;
  game?: "galo" | "forca" | null;
  deleted: boolean;
  createdAt: string;
}
interface Room {
  id: string;
  isGroup: boolean;
  avatarVer: number;
  name: string | null;
  lastAt: string;
  unread: number;
  mutedUntil?: string | null;
  readByOthersAt: string | null;
  members: User[];
  typing: string[];
  last: Last | null;
}
interface Quoted {
  id: string;
  userId: string | null;
  text: string | null;
  image: boolean;
  audio?: boolean;
  game?: boolean;
  deleted: boolean;
}
interface GaloView {
  type: "galo";
  board: string[];
  x: string;
  o: string | null;
  turn: "X" | "O";
  winner: "X" | "O" | "empate" | null;
}
interface ForcaView {
  type: "forca";
  word: string;
  hint: string | null;
  setter: string;
  guessed: string[];
  wrong: number;
  status: "playing" | "won" | "lost";
  winnerId: string | null;
  revealed?: boolean;
}
type GameView = GaloView | ForcaView;
interface Msg {
  id: string;
  userId: string;
  text: string | null;
  image: boolean;
  deleted: boolean;
  createdAt: string;
  // só no telemóvel, enquanto envia
  pending?: boolean;
  failed?: boolean;
  localImage?: string;
  audio?: boolean;
  audioMs?: number | null;
  localAudio?: string;
  game?: GameView | null;
  edited?: boolean;
  replyToId?: string | null;
  replyTo?: Quoted | null;
  reactions?: { emoji: string; userIds: string[] }[];
}

const KEY_TOKEN = "chat:token";
const KEY_CODE = "chat:code";
const KEY_ME = "chat:me";
const KEY_LAST_NAME = "chat:lastName";
const KEY_SEEN_RELEASE = "chat:seenRelease"; // última versão das novidades vista
const KEY_ROOMS = "chat:rooms";
const KEY_THEME = "chat:theme"; // cor escolhida (para a app abrir logo com ela)
const KEY_APPEARANCE = "chat:appearance"; // auto | claro | escuro

const systemDark = () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;

// Aplica a cor e o modo (claro/escuro): variáveis CSS e cor da barra do telemóvel.
function applyTheme(id: string | undefined, appearance?: string) {
  const theme = isThemeId(id) ? id : DEFAULT_THEME;
  const mode = appearance ?? (store.get(KEY_APPEARANCE) || "auto");
  const dark = isDark(mode, systemDark());
  const root = document.documentElement;
  for (const [k, v] of Object.entries(themeVars(theme, dark))) root.style.setProperty(k, v);
  root.style.colorScheme = dark ? "dark" : "light";
  store.set(KEY_APPEARANCE, mode);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", themeMain(theme)));
  document.querySelector('link[rel="manifest"]')?.setAttribute("href", `/chat/manifest.webmanifest?cor=${theme}`);
  store.set(KEY_THEME, theme);
} // última lista de conversas, para abrir logo // para voltar a entrar só com o PIN
const ONLINE_MS = 60_000;
const GREEN = "var(--tk-647d3a)"; // cor principal do tema escolhido

const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k) || "";
    } catch {
      return "";
    }
  },
  set(k: string, v: string) {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    } catch {}
  },
};

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function api<T>(path: string, token: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    method: opts.method ?? "GET",
    headers: { "x-chat-token": token, ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Sem ligação. Tenta outra vez.", res.status);
  return data as T;
}

// ---------- datas ----------
const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function daysAgo(d: Date) {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const n = new Date();
  const b = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  return Math.round((b - a) / 86400000);
}
function listTime(iso: string) {
  const d = new Date(iso);
  const ago = daysAgo(d);
  if (ago === 0) return hhmm(d);
  if (ago === 1) return "ontem";
  if (ago < 7) return WEEKDAYS[d.getDay()];
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}
function dayLabel(d: Date) {
  const ago = daysAgo(d);
  if (ago === 0) return "Hoje";
  if (ago === 1) return "Ontem";
  if (ago < 7) return WEEKDAYS[d.getDay()][0].toUpperCase() + WEEKDAYS[d.getDay()].slice(1);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ""}`;
}
const isOnline = (u: { lastSeen: string }) => Date.now() - new Date(u.lastSeen).getTime() < ONLINE_MS;
function seenLabel(u: User) {
  if (isOnline(u)) return "online";
  const d = new Date(u.lastSeen);
  const ago = daysAgo(d);
  if (ago === 0) return `visto hoje às ${hhmm(d)}`;
  if (ago === 1) return `visto ontem às ${hhmm(d)}`;
  return `visto a ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// ---------- imagens ----------
async function resizeImage(file: File, max: number, square: boolean, quality = 0.82): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => fail(new Error("Não foi possível abrir esta imagem"));
      i.src = url;
    });
    let sx = 0,
      sy = 0,
      sw = img.naturalWidth,
      sh = img.naturalHeight;
    if (square) {
      const s = Math.min(sw, sh);
      sx = (sw - s) / 2;
      sy = (sh - s) / 2;
      sw = sh = s;
    }
    const scale = Math.min(1, max / Math.max(sw, sh));
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- pequenos componentes ----------
const PALETTE = ["#e8590c", "#d6336c", "#ae3ec9", "#7048e8", "#1c7ed6", "#0c8599", "#2b8a3e", "#e67700"];
const colorFor = (id: string) => PALETTE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

function Avatar({ user, token, size = 44, online }: { user: Pick<User, "id" | "name" | "avatarVer">; token: string; size?: number; online?: boolean }) {
  const [broken, setBroken] = useState(false);
  const has = user.avatarVer > 0 && !broken;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {has ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/chat/avatar/${user.id}?v=${user.avatarVer}&t=${encodeURIComponent(token)}`}
          alt=""
          onError={() => setBroken(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full font-bold text-white"
          style={{ background: colorFor(user.id), fontSize: size * 0.38 }}
        >
          {initials(user.name)}
        </div>
      )}
      {online && <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full border-2 border-[color:var(--tk-ffffff)] bg-[#2fb344]" />}
    </div>
  );
}

function RoomAvatar({
  room,
  me,
  token,
  size = 48,
}: {
  room: Pick<Room, "id" | "isGroup" | "members"> & { avatarVer?: number };
  me: string;
  token: string;
  size?: number;
}) {
  const [broken, setBroken] = useState<number | null>(null);
  if (room.isGroup && (room.avatarVer ?? 0) > 0 && broken !== room.avatarVer) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/chat/rooms/${encodeURIComponent(room.id)}/avatar?v=${room.avatarVer}&t=${encodeURIComponent(token)}`}
        alt=""
        onError={() => setBroken(room.avatarVer ?? null)}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  if (room.isGroup) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full"
        style={{ width: size, height: size, background: room.id === "geral" ? "#ffe8a3" : "var(--tk-dfe7c6)", fontSize: size * 0.48 }}
      >
        {room.id === "geral" ? "🏠" : "👥"}
      </div>
    );
  }
  const other = room.members.find((m) => m.id !== me) ?? room.members[0];
  return other ? <Avatar user={other} token={token} size={size} online={isOnline(other)} /> : null;
}

const roomTitle = (room: Pick<Room, "isGroup" | "name" | "members">, me: string) =>
  room.isGroup ? room.name || "Grupo" : room.members.find((m) => m.id !== me)?.name || "Só eu";

function Icon({ d, size = 24 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const I = {
  back: "M15 18l-6-6 6-6",
  send: "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  image: "M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm4.5 5.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 19",
  plus: "M12 5v14M5 12h14",
  camera: "M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2zM12 17a4 4 0 100-8 4 4 0 000 8z",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18M6 6l12 12",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  reply: "M9 17l-5-5 5-5M4 12h11a5 5 0 015 5v2",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  sparkle: "M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z",
  pencil: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z",
  mic: "M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v3",
  bellOff: "M13.7 21a2 2 0 01-3.4 0M18.6 13A17.9 17.9 0 0118 8M6.3 6.3A6 6 0 006 8c0 7-3 9-3 9h14M18 8a6 6 0 00-9.3-5M2 2l20 20",
  play: "M7 4l13 8-13 8z",
  pause: "M7 4h3v16H7zM14 4h3v16h-3z",
  userPlus: "M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6",
  group: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
};

function Ticks({ read }: { read: boolean }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" aria-label={read ? "lida" : "enviada"} className="inline-block">
      <path d="M1 6.5l3.2 3.2L11 2.5" fill="none" stroke={read ? "#1c9bef" : "var(--tk-858a73)"} strokeWidth="1.8" strokeLinecap="round" />
      {read && <path d="M7 9.2l.5.5L14.5 2.5" fill="none" stroke="#1c9bef" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
  );
}

// Avisos automáticos dos grupos (mostrados ao centro, sem nome à frente).
const SYSTEM_MSG = /^(👋 .* criou o grupo|🚪 .* saiu do grupo|📷 .* (mudou|tirou) a foto do grupo$|➕ .* adicionou |✏️ .* mudou o nome do grupo)/;
const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const quotedPreview = (q: { text: string | null; image: boolean; audio?: boolean; game?: boolean | GameView | null; deleted: boolean }) =>
  q.deleted
    ? "🚫 Mensagem apagada"
    : q.game
      ? "🎮 Jogo"
      : q.audio
        ? "🎤 Mensagem de voz"
        : q.image
          ? `📷 ${q.text || "Foto"}`
          : q.text || "";
const fmtMs = (ms: number) => {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
// Mensagem só com emojis (mostra-se em grande). Criada com cuidado: navegadores
// antigos (Chrome < 64) não conhecem \p{...} e a app não pode deixar de arrancar.
const EMOJI_ONLY: { test: (t: string) => boolean } = (() => {
  try {
    return new RegExp("^(?:\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\uFE0F|\\u200D|\\s)+$", "u");
  } catch {
    return { test: () => false };
  }
})();
function MessageText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="break-all underline" onClick={(e) => e.stopPropagation()}>
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.3);
    setTimeout(() => ctx.close(), 500);
  } catch {}
  try {
    navigator.vibrate?.(80);
  } catch {}
}


// ---------- notificações push ----------
type PushState = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";
const KEY_PUSH_DISMISSED = "chat:pushDismissed";

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) => {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
};

async function pushRegistration() {
  const reg = await navigator.serviceWorker.register("/chat-sw.js", { scope: "/chat" });
  await navigator.serviceWorker.ready;
  return reg;
}

// Inscreve este telemóvel (ou confirma a inscrição) e envia-a ao servidor.
async function subscribePush(token: string) {
  const reg = await pushRegistration();
  const { publicKey } = await api<{ publicKey: string }>("/api/chat/push", token);
  const key = b64ToBytes(publicKey);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await api("/api/chat/push", token, { method: "POST", body: sub.toJSON() });
}

async function unsubscribePush(token: string) {
  try {
    if (!("serviceWorker" in navigator)) return;
    const reg = await navigator.serviceWorker.getRegistration("/chat");
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await api("/api/chat/push", token, { method: "DELETE", body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe();
  } catch {}
}

function usePush(token: string) {
  const [state, setState] = useState<PushState>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return setState(isIos() && !isStandalone() ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/chat");
      const sub = await reg?.pushManager.getSubscription();
      if (Notification.permission === "granted" && sub) {
        if (alive) setState("on");
        // Volta a ligar a inscrição a esta conta (ex: outra pessoa entrou neste telemóvel).
        subscribePush(token).catch(() => {});
      } else if (alive) setState("off");
    })().catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, [token]);

  const enable = useCallback(async () => {
    setError("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      await subscribePush(token);
      setState("on");
    } catch (e) {
      setError((e as Error).message || "Não foi possível ativar as notificações");
    }
  }, [token]);

  const disable = useCallback(async () => {
    await unsubscribePush(token);
    setState("off");
  }, [token]);

  return { state, error, enable, disable };
}

function PushBanner({ token }: { token: string }) {
  const { state, error, enable } = usePush(token);
  const [hidden, setHidden] = useState(true);
  useEffect(() => setHidden(store.get(KEY_PUSH_DISMISSED) === "1"), []);
  if (hidden || (state !== "off" && state !== "ios-install")) return null;
  const close = () => {
    store.set(KEY_PUSH_DISMISSED, "1");
    setHidden(true);
  };
  return (
    <div className="mx-3 mb-2 flex items-start gap-3 rounded-2xl border border-[color:var(--tk-d3dfb6)] bg-[color:var(--tk-eef4df)] p-3 text-[14px] text-[color:var(--tk-3b4a22)]">
      <span className="text-xl">🔔</span>
      <div className="flex-1">
        {state === "off" ? (
          <>
            <div className="font-semibold">Saber quando te escrevem</div>
            <div>Ativa as notificações para receberes as mensagens mesmo com a app fechada.</div>
            {error && <div className="mt-1 text-[#c92a2a]">{error}</div>}
            <button onClick={enable} className="mt-2 rounded-xl px-4 py-2 font-semibold text-white" style={{ background: GREEN }}>
              Ativar notificações
            </button>
          </>
        ) : (
          <>
            <div className="font-semibold">Queres notificações?</div>
            <div>
              No iPhone, primeiro põe a Tagarela no ecrã principal: <b>Partilhar</b> → <b>Adicionar ao ecrã principal</b>. Depois abre-a a partir do ícone.
            </div>
          </>
        )}
      </div>
      <button onClick={close} className="p-1 text-[color:var(--tk-6f7f52)]" aria-label="Fechar">
        <Icon d={I.x} size={18} />
      </button>
    </div>
  );
}

function PushSettings({ token }: { token: string }) {
  const { state, error, enable, disable } = usePush(token);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  if (state === "loading") return null;

  async function sendTest() {
    setTesting(true);
    setTest(null);
    try {
      // Garante que este telemóvel está inscrito nesta conta antes de testar.
      await subscribePush(token);
      const r = await api<{ sent: number; failed: { service: string; status: number | null; error: string }[] }>("/api/chat/push/test", token, {
        method: "POST",
        body: {},
      });
      setTest(
        r.sent > 0
          ? { ok: true, text: "Enviada! Deve aparecer daqui a uns segundos. Se não aparecer, vê se as notificações da Tagarela estão ligadas nas definições do telemóvel." }
          : { ok: false, text: `Não foi possível enviar (${r.failed.map((f) => `${f.service}: ${f.status ?? ""} ${f.error}`).join("; ")})` },
      );
    } catch (e) {
      setTest({ ok: false, text: (e as Error).message });
    } finally {
      setTesting(false);
    }
  }
  const text: Record<PushState, string> = {
    loading: "",
    unsupported: "Este navegador não permite notificações.",
    "ios-install": "No iPhone, as notificações só funcionam com a Tagarela no ecrã principal (Partilhar → Adicionar ao ecrã principal), aberta a partir do ícone.",
    denied: "As notificações estão bloqueadas. Para as ligares, vai às definições do telemóvel → Notificações → Tagarela (ou às definições do site no navegador).",
    off: "Recebe um aviso quando chega uma mensagem, mesmo com a app fechada.",
    on: "Ligadas neste telemóvel.",
  };
  return (
    <div className="mt-8 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-[14px] text-[color:var(--tk-454c35)] shadow-sm">
      <div className="mb-1 font-semibold text-[color:var(--tk-252a1b)]">🔔 Notificações</div>
      <p>{text[state]}</p>
      {error && <p className="mt-1 text-[#c92a2a]">{error}</p>}
      {state === "off" && (
        <button onClick={enable} className="mt-3 rounded-xl px-4 py-2 font-semibold text-white" style={{ background: GREEN }}>
          Ativar
        </button>
      )}
      {state === "on" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={testing} onClick={sendTest} className="rounded-xl px-4 py-2 font-semibold text-white disabled:opacity-50" style={{ background: GREEN }}>
            {testing ? "A enviar…" : "Enviar notificação de teste"}
          </button>
          <button onClick={disable} className="rounded-xl border border-[color:var(--tk-d5dbc2)] px-4 py-2 font-semibold text-[color:var(--tk-647d3a)]">
            Desligar
          </button>
        </div>
      )}
      {test && <p className={`mt-3 rounded-xl px-3 py-2 ${test.ok ? "bg-[#e6f2d8] text-[#3b6b1f]" : "bg-[#ffe3e3] text-[#c92a2a]"}`}>{test.text}</p>}
    </div>
  );
}

// ---------- convites ----------
let pendingInvite: { code: string; from: string } | null = null;

function InviteSheet({ token, onClose }: { token: string; onClose: () => void }) {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const [n, setN] = useState(0); // "Novo convite" cria outro link
  useEffect(() => {
    setLink("");
    setError("");
    // Convite individual: serve uma pessoa, durante 7 dias (não leva o código de acesso).
    api<{ code: string; from: string }>("/api/chat/invite", token, { method: "POST", body: {} })
      .then((r) => setLink(`${window.location.origin}/chat#/convite/${encodeURIComponent(r.code)}/${encodeURIComponent(r.from)}`))
      .catch((e) => setError((e as Error).message));
  }, [token, n]);

  const text = "Vem conversar comigo na Tagarela! 💬 Abre este link para criares o teu perfil:";

  async function share() {
    try {
      await navigator.share({ title: "Tagarela", text, url: link });
    } catch {}
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Não foi possível copiar. Carrega no link e copia à mão.");
    }
  }

  const btn = "flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[16px] font-semibold";
  return (
    <Sheet onClose={onClose}>
      <div className="px-3 pb-2">
        <div className="mb-1 flex items-center gap-2 text-lg font-bold text-[color:var(--tk-252a1b)]">
          <Icon d={I.userPlus} /> Convidar para a Tagarela
        </div>
        <p className="mb-3 text-[14px] text-[color:var(--tk-676d55)]">
          Envia este link a quem quiseres convidar. Quem o abrir só tem de escolher o nome, uma foto e um PIN.
        </p>
        {error && <p className="mb-3 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm text-[#c92a2a]">{error}</p>}
        <div className="mb-3 select-all break-all rounded-xl bg-[color:var(--tk-eff1e7)] px-3 py-2 text-[13px] text-[color:var(--tk-454c35)]">{link || "A preparar o link…"}</div>
        <div className="flex flex-col gap-2">
          {canShare && (
            <button disabled={!link} onClick={share} className={`${btn} text-white disabled:opacity-50`} style={{ background: GREEN }}>
              Partilhar…
            </button>
          )}
          <a
            href={link ? `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}` : undefined}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} ${canShare ? "border border-[color:var(--tk-d5dbc2)] text-[color:var(--tk-3b4a22)]" : "text-white"} ${link ? "" : "pointer-events-none opacity-50"}`}
            style={canShare ? undefined : { background: GREEN }}
          >
            Enviar pelo WhatsApp
          </a>
          <button disabled={!link} onClick={copy} className={`${btn} border border-[color:var(--tk-d5dbc2)] text-[color:var(--tk-3b4a22)] disabled:opacity-50`}>
            {copied ? "✓ Link copiado" : "Copiar link"}
          </button>
        </div>
        <button onClick={() => setN(n + 1)} className="mt-2 w-full py-2 text-[14px] font-semibold text-[color:var(--tk-647d3a)]">
          + Novo convite (para outra pessoa)
        </button>
        <p className="mt-1 text-[12.5px] text-[color:var(--tk-858a73)]">
          Cada link serve para <b>uma pessoa</b> e é válido durante <b>7 dias</b>. Para convidar mais alguém, cria um novo convite.
        </p>
      </div>
    </Sheet>
  );
}

// ---------- hash router ----------
function useHash() {
  const [hash, setHash] = useState("");
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}
const go = (h: string) => {
  if (window.location.hash !== h) window.location.hash = h;
};
const goBack = () => {
  if (window.history.length > 1 && window.location.hash) window.history.back();
  else go("");
};

// =====================================================================
export default function ChatApp() {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<User | null>(null);
  const hash = useHash();

  useEffect(() => {
    if (me?.theme || me?.appearance) applyTheme(me.theme, me.appearance);
  }, [me?.theme, me?.appearance]);

  // Modo automático: acompanha o telemóvel quando muda de claro para escuro.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme(store.get(KEY_THEME), store.get(KEY_APPEARANCE) || "auto");
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  const saveMe = useCallback((u: User) => {
    setMe(u);
    store.set(KEY_ME, JSON.stringify(u));
    store.set(KEY_LAST_NAME, u.name);
  }, []);

  useEffect(() => {
    applyTheme(store.get(KEY_THEME));
    // A app arrancou: o aviso de "navegador antigo" (em page.tsx) já não aparece.
    document.documentElement.setAttribute("data-tagarela", "ok");
    document.getElementById("tg-old")?.remove(); // se o aviso apareceu num telemóvel lento
    // Link de convite: /chat#/convite/CÓDIGO/NOME. Guarda-se e tira-se do endereço.
    const inv = /^#\/convite\/([^/]+)(?:\/([^/]*))?/.exec(window.location.hash);
    if (inv) {
      pendingInvite = { code: decodeURIComponent(inv[1]), from: inv[2] ? decodeURIComponent(inv[2]) : "" };
      window.history.replaceState(null, "", window.location.pathname);
    }
    const saved = store.get(KEY_TOKEN);
    if (saved) pendingInvite = null; // já tem conta neste telemóvel
    let cachedMe: User | null = null;
    try {
      cachedMe = JSON.parse(store.get(KEY_ME) || "null");
    } catch {}
    if (saved && cachedMe) {
      setMe(cachedMe);
      setToken(saved);
    }
    // Recupera a sessão pelo cookie se o telemóvel tiver perdido os dados da
    // página (ou a app instalada ainda não os tiver), e renova o cookie.
    api<{ user: User; token: string }>("/api/chat/me", saved)
      .then((r) => {
        store.set(KEY_TOKEN, r.token);
        saveMe(r.user);
        setToken(r.token);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          store.set(KEY_TOKEN, "");
          store.set(KEY_ME, "");
          setMe(null);
          setToken("");
        } else if (!saved || !cachedMe) setToken("");
      });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/chat-sw.js", { scope: "/chat" }).catch(() => {});
      // Tocar numa notificação com a app aberta: o service worker pede para abrir a conversa.
      navigator.serviceWorker.addEventListener("message", (e) => {
        if (e.data && typeof e.data.openRoom === "string") go(`#/c/${encodeURIComponent(e.data.openRoom)}`);
      });
    }
    // Pede ao navegador para não apagar os dados desta app quando falta espaço.
    navigator.storage?.persist?.().catch(() => {});
  }, [saveMe]);

  const logout = useCallback(() => {
    store.set(KEY_TOKEN, "");
    store.set(KEY_ME, "");
    store.set(KEY_ROOMS, "");
    roomCache.clear();
    setToken("");
    setMe(null);
    go("");
  }, []);

  if (token === null) return <Shell />;
  if (!token || !me)
    return (
      <Login
        onDone={(t, u) => {
          store.set(KEY_TOKEN, t);
          setToken(t);
          saveMe(u);
        }}
      />
    );

  return <Main token={token} me={me} hash={hash} saveMe={saveMe} logout={logout} />;
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="fixed inset-0 flex flex-col bg-[color:var(--tk-f4f5ee)] text-[color:var(--tk-252a1b)]" style={{ height: "100dvh" }}>
      {children}
    </div>
  );
}

// ---------- entrar ----------
function Login({ onDone }: { onDone: (token: string, user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  // Já entrou neste telemóvel: basta o PIN.
  const [quick, setQuick] = useState(false);
  const [hasCode, setHasCode] = useState(false);
  const [pin, setPin] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [invitedBy, setInvitedBy] = useState<string | null>(null);

  useEffect(() => {
    const c = store.get(KEY_CODE);
    const n = store.get(KEY_LAST_NAME);
    if (pendingInvite) {
      // Veio de um convite: criar perfil, com o código já preenchido.
      setCode(pendingInvite.code);
      setHasCode(true);
      setInvitedBy(pendingInvite.from || "");
      setMode("register");
      setQuick(false);
      pendingInvite = null;
      return;
    }
    setCode(c);
    setName(n);
    setHasCode(!!c);
    setQuick(!!n);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api<{ token: string; user: User }>("/api/chat/login", "", { method: "POST", body: { mode, code, name, pin, avatar } });
      // O convite só serve uma vez: não se guarda como código de acesso.
      if (invitedBy === null) store.set(KEY_CODE, code.trim());
      onDone(r.token, r.user);
    } catch (err) {
      // Código errado ou nome desconhecido: mostra o formulário completo.
      if (quick && err instanceof ApiError && err.status !== 401 && err.status !== 429) setQuick(false);
      if (/código/i.test((err as Error).message)) setHasCode(false);
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    try {
      setAvatar(await resizeImage(f, 256, true, 0.85));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const input = "w-full rounded-2xl border border-[color:var(--tk-d5dbc2)] bg-[color:var(--tk-ffffff)] px-4 py-3 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)] focus:ring-2 focus:ring-[color:var(--tk-d6e2b4)]";

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex max-w-sm flex-col px-5 pb-10 pt-12">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-[28px] text-4xl shadow-lg" style={{ background: GREEN }}>
              💬
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[color:var(--tk-2b3220)]">Tagarela</h1>
            <p className="mt-1 text-[15px] text-[color:var(--tk-676d55)]">Conversas com a família e os amigos</p>
            {invitedBy !== null && mode === "register" && (
              <p className="mt-4 rounded-2xl border border-[color:var(--tk-d3dfb6)] bg-[color:var(--tk-eef4df)] px-4 py-3 text-[15px] text-[color:var(--tk-3b4a22)]">
                🎉 {invitedBy ? <><b>{invitedBy}</b> convidou-te!</> : "Foste convidado!"} Escolhe o teu nome, uma foto e um PIN.
              </p>
            )}
          </div>

          {quick ? (
            <div className="mb-5 flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold text-white shadow-md" style={{ background: GREEN }}>
                {initials(name)}
              </div>
              <p className="mt-3 text-xl font-bold text-[color:var(--tk-2b3220)]">Olá de novo, {name}! 👋</p>
              <p className="mt-1 text-[14px] text-[color:var(--tk-676d55)]">{hasCode ? "Escreve o teu PIN para entrar." : "Escreve o código de acesso e o teu PIN."}</p>
            </div>
          ) : (
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-[color:var(--tk-e3e7d3)] p-1 text-[15px] font-semibold">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError("");
                }}
                className={`rounded-xl py-2.5 transition ${mode === m ? "bg-[color:var(--tk-ffffff)] text-[color:var(--tk-2b3220)] shadow-sm" : "text-[color:var(--tk-676d55)]"}`}
              >
                {m === "login" ? "Entrar" : "Criar perfil"}
              </button>
            ))}
          </div>
          )}

          <form onSubmit={submit} className="flex flex-col gap-3">
            {mode === "register" && (
              <div className="mb-2 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[color:var(--tk-b2bf8f)] bg-[color:var(--tk-ffffff)] text-[color:var(--tk-647d3a)]"
                  aria-label="Escolher foto"
                >
                  {avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Icon d={I.camera} size={34} />
                  )}
                </button>
                <span className="mt-2 text-sm text-[color:var(--tk-676d55)]">{avatar ? "Toca para mudar a foto" : "Escolhe uma foto (opcional)"}</span>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
              </div>
            )}
            {(!quick || !hasCode) && !(invitedBy !== null && hasCode) && (
            <label className="text-sm font-semibold text-[color:var(--tk-454c35)]">
              Código de acesso
              <input className={`${input} mt-1`} value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="none" autoCorrect="off" placeholder="o código que te deram" required />
              {quick && <span className="mt-1 block text-[12.5px] font-normal text-[color:var(--tk-858a73)]">Se entraste por convite, pede o código de acesso aos teus pais.</span>}
            </label>
            )}
            {!quick && (
            <>
            <label className="text-sm font-semibold text-[color:var(--tk-454c35)]">
              {mode === "register" ? "O teu nome" : "Nome"}
              <input className={`${input} mt-1`} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="nickname" placeholder="ex: Maria" required />
            </label>
            </>
            )}
            <label className="text-sm font-semibold text-[color:var(--tk-454c35)]">
              {mode === "register" ? "Inventa um PIN de 4 números" : "PIN"}
              <input
                className={`${input} mt-1 tracking-[0.5em]`}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                autoFocus={quick && hasCode}
                placeholder="••••"
                required
              />
            </label>
            {mode === "register" && <p className="text-[13px] text-[color:var(--tk-676d55)]">Guarda bem o PIN: precisas dele para entrar noutro telemóvel.</p>}
            {error && <p className="rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm text-[#c92a2a]">{error}</p>}
            <button
              disabled={busy || pin.length !== 4}
              className="mt-2 rounded-2xl py-3.5 text-[16px] font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
              style={{ background: GREEN }}
            >
              {busy ? "Um momento…" : mode === "login" ? "Entrar" : "Criar perfil e entrar"}
            </button>
            {quick && (
              <button
                type="button"
                onClick={() => {
                  setQuick(false);
                  setName("");
                  setPin("");
                  setError("");
                }}
                className="mt-1 py-2 text-[14px] text-[color:var(--tk-647d3a)] underline"
              >
                Não és {name}? Entrar com outra conta
              </button>
            )}
          </form>
        </div>
      </div>
    </Shell>
  );
}

// ---------- app com sessão ----------
function Main({ token, me, hash, saveMe, logout }: { token: string; me: User; hash: string; saveMe: (u: User) => void; logout: () => void }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const roomsJson = useRef("");
  useEffect(() => {
    try {
      const cached = store.get(KEY_ROOMS);
      if (cached) {
        roomsJson.current = cached;
        setRooms((r) => r ?? JSON.parse(cached));
      }
    } catch {}
  }, []);
  const [offline, setOffline] = useState(false);
  const lastUnread = useRef<number | null>(null);
  // #/c/CONVERSA ou #/c/CONVERSA/m/MENSAGEM (abrir já numa mensagem, ex: pesquisa).
  const roomMatch = /^#\/c\/([^/]+)(?:\/m\/([^/]+))?/.exec(hash);
  const roomId = roomMatch ? decodeURIComponent(roomMatch[1]) : null;
  const focusMsg = roomMatch?.[2] ? decodeURIComponent(roomMatch[2]) : null;

  // Supabase Realtime: avisos instantâneos "a conversa X mudou" (se estiver ligado).
  const [live, setLive] = useState(false);
  const loadRoomsRef = useRef<() => void>(() => {});
  useEffect(() => {
    let stop = false;
    let cleanup = () => {};
    (async () => {
      try {
        const cfg = await api<{ enabled: boolean; url?: string; anonKey?: string; channel?: string }>("/api/chat/realtime", token);
        if (!cfg.enabled || stop) return;
        const { RealtimeClient } = await import("@supabase/realtime-js");
        const client = new RealtimeClient(`${cfg.url}/realtime/v1`, { params: { apikey: cfg.anonKey } });
        const channel = client
          .channel(cfg.channel!)
          .on("broadcast", { event: "sync" }, (msg: { payload?: { roomId?: string } }) => {
            loadRoomsRef.current();
            window.dispatchEvent(new CustomEvent("tagarela-sync", { detail: msg.payload?.roomId }));
          })
          .subscribe((status: string) => setLive(status === "SUBSCRIBED"));
        cleanup = () => {
          client.removeChannel(channel);
          client.disconnect();
          setLive(false);
        };
        if (stop) cleanup();
      } catch {
        setLive(false); // sem Realtime: continua a consultar periodicamente
      }
    })();
    return () => {
      stop = true;
      cleanup();
    };
  }, [token]);
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;

  const handleErr = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) logout();
      else setOffline(true);
    },
    [logout],
  );

  const loadRooms = useCallback(async () => {
    try {
      const r = await api<{ rooms: Room[]; me: User }>("/api/chat/rooms", token);
      // Só volta a desenhar se alguma coisa mudou.
      const json = JSON.stringify(r.rooms);
      if (json !== roomsJson.current) {
        roomsJson.current = json;
        setRooms(r.rooms);
        store.set(KEY_ROOMS, json);
      }
      setOffline(false);
      if (r.me.name !== me.name || r.me.avatarVer !== me.avatarVer || !!r.me.isAdmin !== !!me.isAdmin || r.me.theme !== me.theme || r.me.appearance !== me.appearance) saveMe(r.me);
      const total = r.rooms.reduce((a, x) => a + (x.id === roomIdRef.current ? 0 : x.unread), 0);
      if (lastUnread.current !== null && total > lastUnread.current) beep();
      lastUnread.current = total;
      document.title = total ? `(${total}) Tagarela` : "Tagarela";
      const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
      if (total) nav.setAppBadge?.(total).catch(() => {});
      else nav.clearAppBadge?.().catch(() => {});
    } catch (e) {
      handleErr(e);
    }
  }, [token, me.name, me.avatarVer, me.isAdmin, me.theme, me.appearance, saveMe, handleErr]);

  loadRoomsRef.current = loadRooms;
  // Com o Realtime ligado, as consultas periódicas são só uma rede de segurança.
  usePolling(loadRooms, live ? 20000 : roomId ? 6000 : 3500);

  const screen = roomId
    ? "room"
    : hash === "#/nova"
      ? "new"
      : hash === "#/perfil"
        ? "profile"
        : hash === "#/novidades"
          ? "releases"
          : hash === "#/pais" && me.isAdmin
            ? "admin"
            : "list";

  return (
    <Shell>
      {offline && (
        <div className="z-30 bg-[#fff3bf] py-1 text-center text-[13px] text-[#7a5b00]" style={{ paddingTop: "calc(env(safe-area-inset-top) + 4px)" }}>
          Sem ligação… a tentar outra vez
        </div>
      )}
      {screen === "list" && <RoomList rooms={rooms} me={me} token={token} />}
      {screen === "room" && roomId && (
        <RoomView key={roomId} roomId={roomId} focusMsg={focusMsg} live={live} me={me} token={token} rooms={rooms} onErr={handleErr} onChanged={loadRooms} />
      )}
      {screen === "new" && <NewChat me={me} token={token} onErr={handleErr} />}
      {screen === "profile" && <Profile me={me} token={token} saveMe={saveMe} logout={logout} onErr={handleErr} />}
      {screen === "releases" && <Releases />}
      {screen === "admin" && <AdminPanel me={me} token={token} onErr={handleErr} />}
    </Shell>
  );
}

// Chama fn de "every" em "every" ms (mais devagar com a app em segundo plano).
function usePolling(fn: () => void | Promise<void>, every: number) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (stop) return;
      await fnRef.current();
      if (!stop) timer = setTimeout(tick, document.hidden ? every * 5 : every);
    };
    tick();
    const onVis = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [every]);
}

function TopBar({ children, onBack }: { children: React.ReactNode; onBack?: () => void }) {
  return (
    <header className="z-20 shrink-0 text-white shadow-md" style={{ background: GREEN, paddingTop: "env(safe-area-inset-top)" }}>
      <div className="flex h-14 items-center gap-2 px-2">
        {onBack && (
          <button onClick={onBack} className="rounded-full p-2 active:bg-white/15" aria-label="Voltar">
            <Icon d={I.back} />
          </button>
        )}
        {children}
      </div>
    </header>
  );
}

// ---------- lista de conversas ----------
function RoomList({ rooms, me, token }: { rooms: Room[] | null; me: User; token: string }) {
  const [q, setQ] = useState("");
  const [inviting, setInviting] = useState(false);
  const [found, setFound] = useState<{ id: string; roomId: string; userId: string; text: string; createdAt: string }[] | null>(null);
  // Procurar também nas mensagens (a partir de 2 letras, depois de parar de escrever).
  useEffect(() => {
    const k = q.trim();
    if (k.length < 2) return setFound(null);
    const t = setTimeout(() => {
      api<{ results: { id: string; roomId: string; userId: string; text: string; createdAt: string }[] }>(`/api/chat/search?q=${encodeURIComponent(k)}`, token)
        .then((r) => setFound(r.results))
        .catch(() => setFound([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q, token]);
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (rooms ?? []).filter((r) => !k || roomTitle(r, me.id).toLowerCase().includes(k));
  }, [rooms, q, me.id]);

  return (
    <>
      <TopBar>
        <h1 className="flex-1 pl-3 text-xl font-extrabold tracking-tight">Tagarela</h1>
        <button onClick={() => setInviting(true)} className="rounded-full p-2 active:bg-white/15" aria-label="Convidar pessoas">
          <Icon d={I.userPlus} />
        </button>
        <button onClick={() => go("#/perfil")} className="relative rounded-full p-1 active:bg-white/15" aria-label="O meu perfil">
          <Avatar user={me} token={token} size={36} />
          {hasNewRelease() && <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--tk-ffffff)] bg-[#f08c00]" />}
        </button>
      </TopBar>
      <div className="flex-1 overflow-y-auto bg-[color:var(--tk-ffffff)]">
        <div className="sticky top-0 z-10 bg-[color:var(--tk-ffffff)] px-3 pb-2 pt-3">
          <div className="flex items-center gap-2 rounded-full bg-[color:var(--tk-eff1e7)] px-4 py-2 text-[color:var(--tk-858a73)]">
            <Icon d={I.search} size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar conversas e mensagens" className="w-full bg-transparent text-[16px] text-[color:var(--tk-2b3220)] outline-none" />
          </div>
        </div>
        <PushBanner token={token} />
        {rooms === null && <p className="p-8 text-center text-[color:var(--tk-858a73)]">A carregar…</p>}
        {rooms && !shown.length && !found?.length && (
          <p className="p-8 text-center text-[color:var(--tk-858a73)]">{q ? "Nada encontrado" : "Ainda não há conversas. Toca no + para começar!"}</p>
        )}
        <ul>
          {shown.map((r) => {
            const title = roomTitle(r, me.id);
            const typing = r.typing.length > 0;
            const sender = r.last && r.isGroup && !(r.last.text && !r.last.image && SYSTEM_MSG.test(r.last.text)) ? (r.last.userId === me.id ? "Tu" : r.members.find((m) => m.id === r.last!.userId)?.name) : null;
            const preview = !r.last
              ? "Diz olá! 👋"
              : r.last.deleted
                ? "🚫 Mensagem apagada"
                : r.last.game
                  ? r.last.game === "galo"
                    ? "🎮 Jogo do galo"
                    : "🎮 Forca"
                  : r.last.audio
                    ? "🎤 Mensagem de voz"
                    : r.last.image
                      ? `📷 ${r.last.text || "Foto"}`
                      : r.last.text || "";
            const muted = !!r.mutedUntil;
            return (
              <li key={r.id}>
                <button onClick={() => go(`#/c/${encodeURIComponent(r.id)}`)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-[color:var(--tk-eff1e7)]">
                  <RoomAvatar room={r} me={me.id} token={token} size={52} />
                  <div className="min-w-0 flex-1 border-b border-[color:var(--tk-ecefe4)] pb-2.5 pt-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[16px] font-semibold text-[color:var(--tk-252a1b)]">{title}</span>
                      {r.last && (
                        <span className={`shrink-0 text-[12px] ${r.unread && !muted ? "font-semibold text-[color:var(--tk-647d3a)]" : "text-[color:var(--tk-858a73)]"}`}>{listTime(r.last.createdAt)}</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className={`truncate text-[14px] ${typing ? "font-medium text-[#2fb344]" : "text-[color:var(--tk-676d55)]"}`}>
                        {typing ? "a escrever…" : (
                          <>
                            {r.last && !r.isGroup && r.last.userId === me.id && !r.last.deleted && (
                              <span className="mr-1">
                                <Ticks read={!!r.readByOthersAt && r.readByOthersAt >= r.last.createdAt} />
                              </span>
                            )}
                            {sender && <span className="font-medium">{sender}: </span>}
                            {preview}
                          </>
                        )}
                      </span>
                      {muted && (
                        <span className="shrink-0 text-[color:var(--tk-858a73)]" aria-label="Silenciada">
                          <Icon d={I.bellOff} size={16} />
                        </span>
                      )}
                      {r.unread > 0 && (
                        <span
                          className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[12px] font-bold text-white"
                          style={{ background: muted ? "var(--tk-858a73)" : GREEN }}
                        >
                          {r.unread > 99 ? "99+" : r.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        {!!found?.length && (
          <>
            <div className="px-4 pb-1 pt-4 text-[13px] font-semibold uppercase tracking-wide text-[color:var(--tk-858a73)]">Mensagens</div>
            <ul>
              {found.map((f) => {
                const room = rooms?.find((r) => r.id === f.roomId);
                const who = f.userId === me.id ? "Tu" : room?.members.find((m) => m.id === f.userId)?.name || "Alguém";
                const i = f.text.toLowerCase().indexOf(q.trim().toLowerCase());
                const from = Math.max(0, i - 30);
                const snippet = (from ? "…" : "") + f.text.slice(from);
                return (
                  <li key={f.id}>
                    <button
                      onClick={() => go(`#/c/${encodeURIComponent(f.roomId)}/m/${encodeURIComponent(f.id)}`)}
                      className="flex w-full flex-col px-4 py-2.5 text-left active:bg-[color:var(--tk-eff1e7)]"
                    >
                      <span className="flex justify-between gap-2 text-[13px] text-[color:var(--tk-858a73)]">
                        <span className="truncate font-semibold text-[color:var(--tk-252a1b)]">{room ? roomTitle(room, me.id) : "Conversa"}</span>
                        <span className="shrink-0">{listTime(f.createdAt)}</span>
                      </span>
                      <span className="line-clamp-2 text-[14px] text-[color:var(--tk-676d55)]">
                        <b className="font-medium">{who}:</b> {snippet}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className="h-24" />
      </div>
      <button
        onClick={() => go("#/nova")}
        className="absolute bottom-6 right-5 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-xl active:scale-95"
        style={{ background: GREEN, marginBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Nova conversa"
      >
        <Icon d={I.plus} size={28} />
      </button>
      {inviting && <InviteSheet token={token} onClose={() => setInviting(false)} />}
    </>
  );
}

// ---------- conversa ----------
function mergeMessages(prev: Msg[], incoming: Msg[]) {
  const map = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming)
    map.set(m.id, { ...map.get(m.id), ...m, pending: false, failed: false, localImage: map.get(m.id)?.localImage, localAudio: map.get(m.id)?.localAudio });
  return [...map.values()].sort((a, b) => {
    if (!!a.pending !== !!b.pending) return a.pending ? 1 : -1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

// Conversas já abertas nesta sessão: voltam a aparecer logo, sem esperar pela rede.
interface RoomSnapshot {
  msgs: Msg[];
  members: Member[];
  room: { isGroup: boolean; name: string | null; avatarVer?: number; canDelete?: boolean; mutedUntil?: string | null } | null;
  hasMore: boolean;
  since: string | null;
}
const roomCache = new Map<string, RoomSnapshot>();

function RoomView({
  roomId,
  focusMsg,
  live,
  me,
  token,
  rooms,
  onErr,
  onChanged,
}: {
  roomId: string;
  focusMsg: string | null;
  live: boolean;
  me: User;
  token: string;
  rooms: Room[] | null;
  onErr: (e: unknown) => void;
  onChanged: () => void;
}) {
  const cached = roomCache.get(roomId);
  const [msgs, setMsgs] = useState<Msg[]>(cached?.msgs ?? []);
  const [members, setMembers] = useState<Member[]>(cached?.members ?? []);
  const [room, setRoom] = useState<RoomSnapshot["room"]>(cached?.room ?? null);
  const [typing, setTyping] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(cached?.hasMore ?? false);
  const [loaded, setLoaded] = useState(!!cached);
  const membersJson = useRef(JSON.stringify(cached?.members ?? []));
  const [notFound, setNotFound] = useState(false);
  const [text, setText] = useState("");
  const [viewer, setViewer] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<Msg | null>(null);
  const [replyingTo, setReplyingTo] = useState<Msg | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [editing, setEditing] = useState<Msg | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [forcaOpen, setForcaOpen] = useState(false);
  const [recording, setRecording] = useState<number | null>(null); // início da gravação
  const [recNow, setRecNow] = useState(0);
  const recRef = useRef<{ mr: MediaRecorder; chunks: Blob[]; stream: MediaStream; type: string; start: number; timer: ReturnType<typeof setInterval> } | null>(null);
  const [info, setInfo] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const groupPhotoRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const since = useRef<string | null>(cached?.since ?? null);
  useEffect(() => {
    roomCache.set(roomId, { msgs: msgs.filter((m) => !m.pending && !m.failed).slice(-200), members, room, hasMore, since: since.current });
  }, [roomId, msgs, members, room, hasMore]);
  const stickBottom = useRef(true);
  const prependAnchor = useRef<number | null>(null);
  const lastTypingSent = useRef(0);

  // Mostra já o que a lista sabe enquanto carrega.
  const fromList = rooms?.find((r) => r.id === roomId);
  const shownRoom = room ?? (fromList ? { isGroup: fromList.isGroup, name: fromList.name, avatarVer: fromList.avatarVer } : null);
  const shownMembers: User[] = members.length ? members : fromList?.members ?? [];
  const byId = useMemo(() => new Map(shownMembers.map((m) => [m.id, m])), [shownMembers]);

  const poll = useCallback(async () => {
    try {
      // 10 s para trás: apanha mensagens gravadas mesmo antes do último pedido.
      const qs = since.current ? `?since=${encodeURIComponent(new Date(new Date(since.current).getTime() - 10_000).toISOString())}` : "";
      const r = await api<{ serverTime: string; hasMore: boolean; room: { isGroup: boolean; name: string | null; avatarVer: number; canDelete: boolean; mutedUntil: string | null }; members: Member[]; typing: string[]; messages: Msg[] }>(
        `/api/chat/rooms/${encodeURIComponent(roomId)}/messages${qs}`,
        token,
      );
      if (!since.current) setHasMore(r.hasMore);
      since.current = r.serverTime;
      setRoom((p) =>
        p &&
        p.name === r.room.name &&
        p.isGroup === r.room.isGroup &&
        p.canDelete === r.room.canDelete &&
        p.avatarVer === r.room.avatarVer &&
        p.mutedUntil === r.room.mutedUntil
          ? p
          : r.room,
      );
      const mj = JSON.stringify(r.members);
      if (mj !== membersJson.current) {
        membersJson.current = mj;
        setMembers(r.members);
      }
      setTyping((p) => (p.join() === r.typing.join() ? p : r.typing));
      if (r.messages.length) setMsgs((p) => mergeMessages(p, r.messages));
      setLoaded(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setNotFound(true);
      else onErr(e);
    }
  }, [roomId, token, onErr]);

  usePolling(poll, live ? 12000 : 2000);

  // Realtime: quando esta conversa muda, vai buscar logo as novidades.
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent).detail === roomId) poll();
    };
    window.addEventListener("tagarela-sync", on);
    return () => window.removeEventListener("tagarela-sync", on);
  }, [roomId, poll]);

  // Abrir numa mensagem (pesquisa): carrega mensagens antigas até a encontrar.
  const focusTries = useRef(0);
  const focusDone = useRef(false);
  useEffect(() => {
    if (!focusMsg || !loaded || focusDone.current) return;
    if (document.getElementById(`msg-${focusMsg}`)) {
      focusDone.current = true;
      stickBottom.current = false;
      setTimeout(() => jumpTo(focusMsg), 100);
      window.history.replaceState(null, "", `#/c/${encodeURIComponent(roomId)}`);
      return;
    }
    if (hasMore && focusTries.current < 15) {
      focusTries.current++;
      loadOlder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMsg, loaded, msgs, hasMore]);

  async function loadOlder() {
    const oldest = msgs.find((m) => !m.pending);
    if (!oldest || !hasMore) return;
    try {
      const r = await api<{ messages: Msg[]; hasMore: boolean }>(`/api/chat/rooms/${encodeURIComponent(roomId)}/messages?before=${encodeURIComponent(oldest.createdAt)}`, token);
      const el = listRef.current;
      prependAnchor.current = el ? el.scrollHeight - el.scrollTop : null;
      setHasMore(r.hasMore);
      setMsgs((p) => mergeMessages(p, r.messages));
    } catch (e) {
      onErr(e);
    }
  }

  // Scroll: fica em baixo se já lá estava; mantém a posição ao carregar antigas.
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (prependAnchor.current !== null) {
      el.scrollTop = el.scrollHeight - prependAnchor.current;
      prependAnchor.current = null;
    } else if (stickBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [msgs, typing.length]);

  function onScroll() {
    const el = listRef.current!;
    stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (el.scrollTop < 80 && hasMore && prependAnchor.current === null) loadOlder();
  }

  async function send(body: { text?: string; image?: string; audio?: string; audioMs?: number; replyToId?: string }, retryId?: string, quoted?: Quoted | null) {
    const tempId = retryId ?? `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const temp: Msg = {
      id: tempId,
      userId: me.id,
      text: body.text ?? null,
      image: !!body.image,
      audio: !!body.audio,
      audioMs: body.audioMs ?? null,
      localAudio: body.audio,
      deleted: false,
      createdAt: new Date().toISOString(),
      pending: true,
      localImage: body.image,
      replyToId: body.replyToId ?? null,
      replyTo: quoted ?? null,
      reactions: [],
    };
    setMsgs((p) => [...p.filter((m) => m.id !== tempId), temp]);
    stickBottom.current = true;
    try {
      const saved = await api<Msg>(`/api/chat/rooms/${encodeURIComponent(roomId)}/messages`, token, { method: "POST", body });
      setMsgs((p) => mergeMessages(p.map((m) => (m.id === tempId ? { ...saved, localImage: body.image, localAudio: body.audio } : m)), []));
      onChanged();
    } catch (e) {
      setMsgs((p) => p.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
      if (e instanceof ApiError && e.status !== 401) setError(e.message);
      else onErr(e);
    }
  }

  const replyBody = () => (replyingTo ? { replyToId: replyingTo.id } : {});
  const replyQuote = (): Quoted | null =>
    replyingTo
      ? { id: replyingTo.id, userId: replyingTo.userId, text: replyingTo.text, image: replyingTo.image, audio: replyingTo.audio, game: !!replyingTo.game, deleted: replyingTo.deleted }
      : null;

  function startReply(m: Msg) {
    setMenuFor(null);
    setReplyingTo(m);
    inputRef.current?.focus();
  }

  // Ir para a mensagem citada (se já estiver carregada) e realçá-la.
  function jumpTo(id: string) {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(id);
    setTimeout(() => setFlash((f) => (f === id ? null : f)), 1600);
  }

  // Reagir: a mesma reação outra vez tira-a.
  async function react(m: Msg, emoji: string) {
    setMenuFor(null);
    const current = m.reactions?.find((r) => r.userIds.includes(me.id))?.emoji ?? null;
    const next = current === emoji ? null : emoji;
    const apply = (list: Msg["reactions"]) => {
      const out = (list ?? []).map((r) => ({ ...r, userIds: r.userIds.filter((u) => u !== me.id) })).filter((r) => r.userIds.length);
      if (next) {
        const g = out.find((r) => r.emoji === next);
        if (g) g.userIds.push(me.id);
        else out.push({ emoji: next, userIds: [me.id] });
      }
      return out;
    };
    setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, reactions: apply(x.reactions) } : x)));
    try {
      await api(`/api/chat/messages/${m.id}/react`, token, { method: "POST", body: { emoji: next } });
    } catch (e) {
      onErr(e);
    }
  }

  // ---- mensagens de voz
  async function startRecording() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Este telemóvel não deixa gravar voz aqui. Experimenta atualizar o sistema ou o navegador.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported?.(t)) || "";
      const mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.start(250);
      const start = Date.now();
      const timer = setInterval(() => {
        setRecNow(Date.now());
        if (Date.now() - start > 120_000) stopRecording(true); // máximo 2 minutos
      }, 250);
      recRef.current = { mr, chunks, stream, type: mr.mimeType || type || "audio/webm", start, timer };
      setRecNow(start);
      setRecording(start);
      try {
        navigator.vibrate?.(30);
      } catch {}
    } catch {
      setError("Não foi possível usar o microfone. Dá autorização ao microfone nas definições.");
    }
  }

  function stopRecording(sendIt: boolean) {
    const r = recRef.current;
    if (!r) return;
    recRef.current = null;
    clearInterval(r.timer);
    setRecording(null);
    r.mr.onstop = () => {
      r.stream.getTracks().forEach((t) => t.stop());
      const ms = Date.now() - r.start;
      if (!sendIt || ms < 700) return; // toques sem querer não enviam nada
      const blob = new Blob(r.chunks, { type: r.type.split(";")[0] });
      const reader = new FileReader();
      reader.onload = () => {
        send({ audio: String(reader.result), audioMs: ms, ...replyBody() }, undefined, replyQuote());
        setReplyingTo(null);
      };
      reader.readAsDataURL(blob);
    };
    if (r.mr.state !== "inactive") r.mr.stop();
    else r.mr.onstop?.(new Event("stop"));
  }
  useEffect(() => () => {
    const r = recRef.current;
    if (r) {
      clearInterval(r.timer);
      r.stream.getTracks().forEach((t) => t.stop());
    }
  }, []);

  // ---- editar
  function startEdit(m: Msg) {
    setMenuFor(null);
    setReplyingTo(null);
    setEditing(m);
    setText(m.text || "");
    setTimeout(() => inputRef.current?.focus(), 50);
  }
  async function saveEdit() {
    const m = editing;
    const t = text.trim();
    if (!m || !t) return;
    setEditing(null);
    setText("");
    if (t === m.text) return;
    setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, text: t, edited: true } : x)));
    try {
      await api(`/api/chat/messages/${m.id}`, token, { method: "PATCH", body: { text: t } });
    } catch (e) {
      setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, text: m.text, edited: m.edited } : x)));
      setError((e as Error).message);
    }
  }

  // ---- jogos
  async function startGame(body: { type: "galo" } | { type: "forca"; word: string; hint?: string }) {
    setAttachOpen(false);
    setForcaOpen(false);
    try {
      const saved = await api<Msg>(`/api/chat/rooms/${encodeURIComponent(roomId)}/games`, token, { method: "POST", body });
      stickBottom.current = true;
      setMsgs((p) => mergeMessages(p, [saved]));
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function playGame(m: Msg, move: { cell?: number; letter?: string }) {
    try {
      const r = await api<{ game: GameView }>(`/api/chat/messages/${m.id}/game`, token, { method: "POST", body: move });
      setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, game: r.game } : x)));
    } catch (e) {
      setError((e as Error).message);
      poll();
    }
  }

  function submitText() {
    if (editing) return saveEdit();
    const t = text.trim();
    if (!t) return;
    setText("");
    send({ text: t, ...replyBody() }, undefined, replyQuote());
    setReplyingTo(null);
    inputRef.current?.focus();
  }

  function onType(v: string) {
    setText(v);
    if (v && Date.now() - lastTypingSent.current > 3000) {
      lastTypingSent.current = Date.now();
      api(`/api/chat/rooms/${encodeURIComponent(roomId)}/typing`, token, { method: "POST", body: {} }).catch(() => {});
    }
  }

  async function sendPhoto(f: File | undefined) {
    if (!f) return;
    try {
      const img = await resizeImage(f, 1280, false);
      const caption = text.trim();
      setText("");
      send({ image: img, ...(caption ? { text: caption } : {}), ...replyBody() }, undefined, replyQuote());
      setReplyingTo(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function del(m: Msg) {
    setMenuFor(null);
    try {
      await api(`/api/chat/messages/${m.id}`, token, { method: "DELETE" });
      setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, deleted: true, text: null, image: false, localImage: undefined } : x)));
      onChanged();
    } catch (e) {
      onErr(e);
    }
  }

  async function leave() {
    if (!confirm("Sair deste grupo?")) return;
    try {
      await api(`/api/chat/rooms/${encodeURIComponent(roomId)}/leave`, token, { method: "POST", body: {} });
      onChanged();
      go("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // Foto do grupo: File = mudar, null = tirar.
  async function setGroupPhoto(f: File | null | undefined) {
    if (f === undefined) return;
    setPhotoBusy(true);
    try {
      const avatar = f ? await resizeImage(f, 256, true, 0.85) : null;
      const r = await api<{ avatarVer: number }>(`/api/chat/rooms/${encodeURIComponent(roomId)}`, token, { method: "PUT", body: { avatar } });
      setRoom((p) => (p ? { ...p, avatarVer: r.avatarVer } : p));
      stickBottom.current = true;
      onChanged();
      poll();
    } catch (e) {
      setInfo(false);
      setError((e as Error).message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function renameGroup() {
    const name = (renaming ?? "").trim();
    if (!name) return;
    try {
      const r = await api<{ name: string }>(`/api/chat/rooms/${encodeURIComponent(roomId)}`, token, { method: "PUT", body: { name } });
      setRoom((p) => (p ? { ...p, name: r.name } : p));
      setRenaming(null);
      stickBottom.current = true;
      onChanged();
      poll();
    } catch (e) {
      setInfo(false);
      setError((e as Error).message);
    }
  }

  async function deleteGroup() {
    if (!confirm(`Apagar o grupo "${shownRoom?.name}"? As mensagens desaparecem para todos e não dá para desfazer.`)) return;
    try {
      await api(`/api/chat/rooms/${encodeURIComponent(roomId)}`, token, { method: "DELETE" });
      onChanged();
      go("");
    } catch (e) {
      setInfo(false);
      setError((e as Error).message);
    }
  }

  const others = shownMembers.filter((m) => m.id !== me.id);
  const title = shownRoom ? roomTitle({ ...shownRoom, members: shownMembers }, me.id) : "";
  const subtitle = typing.length
    ? shownRoom?.isGroup
      ? `${typing.map((id) => byId.get(id)?.name).filter(Boolean).join(", ")} a escrever…`
      : "a escrever…"
    : shownRoom?.isGroup
      ? [...others.map((m) => m.name), "Tu"].join(", ")
      : others[0]
        ? seenLabel(others[0])
        : "";
  const readBy = (m: Msg) => others.length > 0 && members.length > 0 && members.filter((x) => x.id !== me.id).every((x) => x.lastReadAt >= m.createdAt);

  if (notFound)
    return (
      <>
        <TopBar onBack={() => go("")}>
          <span className="font-semibold">Conversa</span>
        </TopBar>
        <p className="p-8 text-center text-[color:var(--tk-676d55)]">Esta conversa já não existe.</p>
      </>
    );

  let prevDay = "";
  let prevUser = "";
  let prevTime = 0;

  return (
    <>
      <TopBar onBack={goBack}>
        <button onClick={() => setInfo(true)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pr-2 text-left active:bg-white/10">
          {shownRoom && <RoomAvatar room={{ id: roomId, isGroup: shownRoom.isGroup, avatarVer: shownRoom.avatarVer, members: shownMembers }} me={me.id} token={token} size={40} />}
          <div className="min-w-0">
            <div className="truncate text-[17px] font-semibold leading-tight">{title}</div>
            <div className="truncate text-[12.5px] leading-tight text-white/80">{subtitle}</div>
          </div>
        </button>
      </TopBar>

      <div
        ref={listRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-2.5 py-3"
        style={{
          background: "var(--tk-e9ecdf)",
          backgroundImage: "radial-gradient(var(--tk-d6dcc2) 1.2px, transparent 1.2px)",
          backgroundSize: "22px 22px",
        }}
      >
        {hasMore && (
          <div className="py-2 text-center">
            <button onClick={loadOlder} className="rounded-full bg-[color:var(--tk-ffffff)] px-3 py-1 text-[13px] text-[color:var(--tk-647d3a)] shadow-sm">
              Ver mensagens antigas
            </button>
          </div>
        )}
        {loaded && !msgs.length && (
          <div className="mx-auto mt-10 max-w-[260px] rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-center text-[14px] text-[color:var(--tk-676d55)] shadow-sm">
            Ainda não há mensagens. Escreve a primeira! ✨
          </div>
        )}
        {msgs.map((m) => {
          const d = new Date(m.createdAt);
          const dk = dayKey(d);
          const showDay = dk !== prevDay;
          const mine = m.userId === me.id;
          const grouped = !showDay && prevUser === m.userId && d.getTime() - prevTime < 5 * 60_000;
          prevDay = dk;
          prevUser = m.userId;
          prevTime = d.getTime();
          const author = byId.get(m.userId);
          const big = !!m.text && !m.image && m.text.length <= 12 && EMOJI_ONLY.test(m.text);
          const imgSrc = m.localImage || (m.image ? `/api/chat/image/${m.id}?t=${encodeURIComponent(token)}` : null);
          const system = shownRoom?.isGroup && !!m.text && SYSTEM_MSG.test(m.text) && !m.image;
          return (
            <div key={m.id} id={`msg-${m.id}`}>
              {showDay && (
                <div className="my-3 text-center">
                  <span className="rounded-lg bg-[color:var(--tk-ffffff)] px-3 py-1 text-[12.5px] font-medium text-[color:var(--tk-676d55)] shadow-sm">{dayLabel(d)}</span>
                </div>
              )}
              {system ? (
                <div className="my-2 text-center">
                  <span className="rounded-lg bg-[#fff6d6] px-3 py-1 text-[12.5px] text-[#7a6420] shadow-sm">{m.text}</span>
                </div>
              ) : (
                <div className={`flex items-end gap-1.5 ${mine ? "justify-end" : "justify-start"} ${grouped ? "mt-0.5" : "mt-2"}`}>
                  {!mine && shownRoom?.isGroup && (
                    <div className="w-7 shrink-0">{!grouped && author && <Avatar user={author} token={token} size={28} />}</div>
                  )}
                  <div className={`flex max-w-[80%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div
                    onContextMenu={(e) => {
                      if (!m.deleted && !m.pending) {
                        e.preventDefault();
                        setMenuFor(m);
                      }
                    }}
                    onClick={() => {
                      if (m.failed)
                        send(
                          { text: m.text ?? undefined, image: m.localImage, audio: m.localAudio, audioMs: m.audioMs ?? undefined, ...(m.replyToId ? { replyToId: m.replyToId } : {}) },
                          m.id,
                          m.replyTo,
                        );
                      else if (!m.deleted && !m.pending) setMenuFor(m);
                    }}
                    className={`relative max-w-full transition-shadow ${flash === m.id ? "ring-4 ring-[color:var(--tk-b2bf8f)]" : ""} ${big ? "" : "rounded-2xl px-2.5 py-1.5 shadow-sm"} ${
                      big ? "" : mine ? "bg-[color:var(--tk-d6e2b4)] text-[color:var(--tk-21261a)]" : "bg-[color:var(--tk-ffffff)] text-[color:var(--tk-21261a)]"
                    } ${!grouped && !big ? (mine ? "rounded-br-md" : "rounded-bl-md") : ""}`}
                  >
                    {!mine && shownRoom?.isGroup && !grouped && author && !big && (
                      <div className="mb-0.5 text-[13px] font-semibold" style={{ color: colorFor(author.id) }}>
                        {author.name}
                      </div>
                    )}
                    {m.replyTo && !m.deleted && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          jumpTo(m.replyTo!.id);
                        }}
                        className="mb-1 block w-full min-w-[140px] rounded-lg border-l-4 bg-black/5 px-2 py-1 text-left text-[13px] leading-snug"
                        style={{ borderColor: m.replyTo.userId ? colorFor(m.replyTo.userId) : "var(--tk-858a73)" }}
                      >
                        <span className="block font-semibold" style={{ color: m.replyTo.userId ? colorFor(m.replyTo.userId) : "var(--tk-858a73)" }}>
                          {m.replyTo.userId === me.id ? "Tu" : (m.replyTo.userId && byId.get(m.replyTo.userId)?.name) || "Alguém"}
                        </span>
                        <span className="line-clamp-2 text-[color:var(--tk-5a604a)]">{quotedPreview(m.replyTo)}</span>
                      </button>
                    )}
                    {m.deleted ? (
                      <span className="text-[15px] italic text-[color:var(--tk-858a73)]">🚫 Mensagem apagada</span>
                    ) : (
                      <>
                        {imgSrc && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgSrc}
                            alt="Foto"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewer(imgSrc);
                            }}
                            className="-mx-1 mb-1 mt-0.5 max-h-[320px] w-[calc(100%+8px)] min-w-[180px] rounded-xl object-cover"
                          />
                        )}
                        {m.audio && (
                          <AudioPlayer src={m.localAudio || `/api/chat/audio/${m.id}?t=${encodeURIComponent(token)}`} ms={m.audioMs ?? null} />
                        )}
                        {m.game && <GameCard game={m.game} me={me.id} byId={byId} onPlay={(move) => playGame(m, move)} />}
                        {m.text && (
                          <span className={`whitespace-pre-wrap break-words ${big ? "text-[44px] leading-tight" : "text-[15.5px] leading-snug"}`}>
                            <MessageText text={m.text} />
                          </span>
                        )}
                      </>
                    )}
                    <span className={`float-right ml-2 mt-1.5 flex items-center gap-1 text-[11px] leading-none text-[color:var(--tk-858a73)] ${big ? "rounded-full bg-[color:var(--tk-ffffff)] px-1.5 py-1" : ""}`}>
                      {m.edited && !m.deleted && <span className="italic">editada</span>}
                      {hhmm(d)}
                      {mine && !m.deleted && (m.failed ? <span className="text-[#e03131]">⚠ tocar para reenviar</span> : m.pending ? <span>🕓</span> : <Ticks read={readBy(m)} />)}
                    </span>
                  </div>
                  {!!m.reactions?.length && !m.deleted && (
                    <div className="z-10 -mt-1.5 flex flex-wrap gap-1 px-1.5">
                      {m.reactions.map((r) => {
                        const minePick = r.userIds.includes(me.id);
                        return (
                          <button
                            key={r.emoji}
                            onClick={() => react(m, r.emoji)}
                            title={r.userIds.map((u) => (u === me.id ? "Tu" : byId.get(u)?.name || "?")).join(", ")}
                            className={`flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[13px] leading-none shadow-sm ${
                              minePick ? "border-[color:var(--tk-9fb26f)] bg-[color:var(--tk-e6eed3)]" : "border-[color:var(--tk-e2e6d6)] bg-[color:var(--tk-ffffff)]"
                            }`}
                          >
                            <span className="text-[15px]">{r.emoji}</span>
                            {r.userIds.length > 1 && <span className="text-[color:var(--tk-676d55)]">{r.userIds.length}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {typing.length > 0 && (
          <div className="mt-2 flex">
            <div className="flex gap-1 rounded-2xl rounded-bl-md bg-[color:var(--tk-ffffff)] px-3 py-3 shadow-sm">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-[color:var(--tk-b2bf8f)]" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between bg-[#ffe3e3] px-4 py-2 text-[13px] text-[#c92a2a]">
          {error}
          <button onClick={() => setError("")} aria-label="Fechar">
            <Icon d={I.x} size={16} />
          </button>
        </div>
      )}

      {replyingTo && (
        <div className="flex shrink-0 items-center gap-2 bg-[color:var(--tk-e9ecdf)] px-3 pt-2">
          <div
            className="min-w-0 flex-1 rounded-xl border-l-4 bg-[color:var(--tk-ffffff)] px-3 py-1.5 text-[13px] leading-snug"
            style={{ borderColor: colorFor(replyingTo.userId) }}
          >
            <div className="font-semibold" style={{ color: colorFor(replyingTo.userId) }}>
              A responder a {replyingTo.userId === me.id ? "ti próprio" : byId.get(replyingTo.userId)?.name || "Alguém"}
            </div>
            <div className="truncate text-[color:var(--tk-5a604a)]">{quotedPreview(replyingTo)}</div>
          </div>
          <button onClick={() => setReplyingTo(null)} className="rounded-full p-1.5 text-[color:var(--tk-676d55)]" aria-label="Cancelar resposta">
            <Icon d={I.x} size={18} />
          </button>
        </div>
      )}
      {editing && (
        <div className="flex shrink-0 items-center gap-2 bg-[color:var(--tk-e9ecdf)] px-3 pt-2">
          <div className="min-w-0 flex-1 rounded-xl border-l-4 border-[color:var(--tk-647d3a)] bg-[color:var(--tk-ffffff)] px-3 py-1.5 text-[13px] leading-snug">
            <div className="font-semibold text-[color:var(--tk-647d3a)]">A editar a mensagem</div>
            <div className="truncate text-[color:var(--tk-5a604a)]">{editing.text}</div>
          </div>
          <button onClick={() => { setEditing(null); setText(""); }} className="rounded-full p-1.5 text-[color:var(--tk-676d55)]" aria-label="Cancelar edição">
            <Icon d={I.x} size={18} />
          </button>
        </div>
      )}
      <div className="flex shrink-0 items-end gap-2 bg-[color:var(--tk-e9ecdf)] px-2 pt-1.5" style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}>
        {recording !== null ? (
          <div className="flex min-h-[48px] flex-1 items-center gap-3 rounded-3xl bg-[color:var(--tk-ffffff)] px-4 shadow-sm">
            <span className="h-3 w-3 animate-pulse rounded-full bg-[#e03131]" />
            <span className="flex-1 font-medium tabular-nums text-[color:var(--tk-252a1b)]">A gravar… {fmtMs(recNow - recording)}</span>
            <button onClick={() => stopRecording(false)} className="rounded-full px-2 py-1 text-[14px] font-semibold text-[#e03131]">
              Cancelar
            </button>
          </div>
        ) : (
          <div className="flex min-h-[48px] flex-1 items-end rounded-3xl bg-[color:var(--tk-ffffff)] pl-1 shadow-sm">
            {!editing && (
              <button onClick={() => setAttachOpen(true)} className="p-3 text-[color:var(--tk-858a73)] active:text-[color:var(--tk-647d3a)]" aria-label="Enviar foto ou jogo">
                <Icon d={I.plus} />
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ""; }} />
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => onType(e.target.value)}
              onKeyDown={(e) => {
                // No computador, Enter envia (Shift+Enter muda de linha).
                if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                  e.preventDefault();
                  submitText();
                }
              }}
              rows={1}
              placeholder="Mensagem"
              className={`max-h-32 min-h-[48px] flex-1 resize-none bg-transparent py-3 pr-3 text-[16px] leading-6 text-[color:var(--tk-21261a)] outline-none ${editing ? "pl-3" : ""}`}
              style={{ fieldSizing: "content" } as React.CSSProperties}
            />
          </div>
        )}
        {recording !== null ? (
          <button
            onClick={() => stopRecording(true)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-md transition active:scale-95"
            style={{ background: GREEN }}
            aria-label="Enviar mensagem de voz"
          >
            <Icon d={I.send} size={22} />
          </button>
        ) : !text.trim() && !editing ? (
          <button
            onClick={startRecording}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-md transition active:scale-95"
            style={{ background: GREEN }}
            aria-label="Gravar mensagem de voz"
          >
            <Icon d={I.mic} size={22} />
          </button>
        ) : (
          <button
            onClick={submitText}
            disabled={!text.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-md transition active:scale-95 disabled:opacity-60"
            style={{ background: GREEN }}
            aria-label={editing ? "Guardar edição" : "Enviar"}
          >
            <Icon d={editing ? I.check : I.send} size={22} />
          </button>
        )}
      </div>

      {attachOpen && (
        <Sheet onClose={() => setAttachOpen(false)}>
          {[
            ["📷", "Foto", () => { setAttachOpen(false); fileRef.current?.click(); }],
            ["⭕", "Jogo do galo", () => startGame({ type: "galo" })],
            ["🔤", "Forca", () => { setAttachOpen(false); setForcaOpen(true); }],
          ].map(([icon, label, fn]) => (
            <button
              key={label as string}
              onClick={fn as () => void}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[color:var(--tk-2b3220)] active:bg-[color:var(--tk-eff1e7)]"
            >
              <span className="w-7 text-center text-[22px]">{icon as string}</span> {label as string}
            </button>
          ))}
        </Sheet>
      )}

      {forcaOpen && <ForcaSetup onClose={() => setForcaOpen(false)} onStart={(word, hint) => startGame({ type: "forca", word, ...(hint ? { hint } : {}) })} />}

      {viewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90" onClick={() => setViewer(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewer} alt="Foto" className="max-h-full max-w-full object-contain" />
          <button className="absolute right-4 rounded-full bg-white/15 p-2 text-white" style={{ top: "calc(env(safe-area-inset-top) + 12px)" }} aria-label="Fechar">
            <Icon d={I.x} />
          </button>
        </div>
      )}

      {menuFor && (
        <Sheet onClose={() => setMenuFor(null)}>
          <div className="flex justify-around px-2 pb-2">
            {REACTIONS.map((e) => {
              const picked = menuFor.reactions?.some((r) => r.emoji === e && r.userIds.includes(me.id));
              return (
                <button
                  key={e}
                  onClick={() => react(menuFor, e)}
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-[28px] transition active:scale-90 ${picked ? "bg-[color:var(--tk-dfe7c6)]" : "bg-[color:var(--tk-f4f5ee)]"}`}
                  aria-label={`Reagir com ${e}`}
                >
                  {e}
                </button>
              );
            })}
          </div>
          <button onClick={() => startReply(menuFor)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[color:var(--tk-2b3220)] active:bg-[color:var(--tk-eff1e7)]">
            <Icon d={I.reply} /> Responder
          </button>
          {menuFor.userId === me.id && !!menuFor.text && !menuFor.game && !menuFor.pending && (
            <button onClick={() => startEdit(menuFor)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[color:var(--tk-2b3220)] active:bg-[color:var(--tk-eff1e7)]">
              <Icon d={I.pencil} /> Editar
            </button>
          )}
          {menuFor.text && typeof navigator.clipboard?.writeText === "function" && (
            <button
              onClick={() => {
                navigator.clipboard.writeText(menuFor.text!).catch(() => {});
                setMenuFor(null);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[color:var(--tk-2b3220)] active:bg-[color:var(--tk-eff1e7)]"
            >
              <Icon d={I.check} /> Copiar texto
            </button>
          )}
          {(menuFor.userId === me.id || me.isAdmin) && (
            <button onClick={() => del(menuFor)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[#e03131] active:bg-[#fff0f0]">
              <Icon d={I.trash} /> Apagar para todos{menuFor.userId !== me.id ? " (pais)" : ""}
            </button>
          )}
        </Sheet>
      )}

      {adding && (
        <AddMembers
          roomId={roomId}
          token={token}
          memberIds={shownMembers.map((m) => m.id)}
          onClose={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            stickBottom.current = true;
            onChanged();
            poll();
          }}
        />
      )}

      {info && shownRoom && (
        <Sheet onClose={() => { setInfo(false); setRenaming(null); }}>
          <div className="flex flex-col items-center px-4 pb-3 pt-1">
            {shownRoom.isGroup ? (
              <>
                <button onClick={() => groupPhotoRef.current?.click()} disabled={photoBusy} className="relative" aria-label="Mudar a foto do grupo">
                  <RoomAvatar room={{ id: roomId, isGroup: true, avatarVer: shownRoom.avatarVer, members: shownMembers }} me={me.id} token={token} size={96} />
                  <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-4 border-[color:var(--tk-ffffff)] text-white" style={{ background: GREEN }}>
                    <Icon d={I.camera} size={16} />
                  </span>
                </button>
                <input ref={groupPhotoRef} type="file" accept="image/*" className="hidden" onChange={(e) => { setGroupPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                {photoBusy && <div className="mt-1 text-[13px] text-[color:var(--tk-858a73)]">A guardar a foto…</div>}
                {!photoBusy && (shownRoom.avatarVer ?? 0) > 0 && (
                  <button onClick={() => setGroupPhoto(null)} className="mt-1 text-[13px] text-[color:var(--tk-858a73)] underline">
                    Tirar a foto
                  </button>
                )}
              </>
            ) : (
              <RoomAvatar room={{ id: roomId, isGroup: false, members: shownMembers }} me={me.id} token={token} size={80} />
            )}
            {shownRoom.isGroup && renaming !== null ? (
              <form
                className="mt-2 flex w-full max-w-xs gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  renameGroup();
                }}
              >
                <input
                  autoFocus
                  value={renaming}
                  onChange={(e) => setRenaming(e.target.value)}
                  maxLength={30}
                  className="min-w-0 flex-1 rounded-xl border border-[color:var(--tk-d5dbc2)] px-3 py-2 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]"
                />
                <button disabled={!renaming.trim()} className="rounded-xl px-3 font-semibold text-white disabled:opacity-50" style={{ background: GREEN }}>
                  Guardar
                </button>
              </form>
            ) : shownRoom.isGroup ? (
              <button onClick={() => setRenaming(shownRoom.name || "")} className="mt-2 flex items-center gap-1.5 text-xl font-bold text-[color:var(--tk-252a1b)]" aria-label="Mudar o nome do grupo">
                {title}
                <span className="text-[color:var(--tk-858a73)]">
                  <Icon d={I.pencil} size={16} />
                </span>
              </button>
            ) : (
              <div className="mt-2 text-xl font-bold text-[color:var(--tk-252a1b)]">{title}</div>
            )}
            <div className="text-sm text-[color:var(--tk-676d55)]">{shownRoom.isGroup ? `${shownMembers.length} pessoas` : others[0] ? seenLabel(others[0]) : ""}</div>
          </div>
          <MuteControl
            mutedUntil={room?.mutedUntil ?? null}
            onChange={async (f) => {
              try {
                const r = await api<{ mutedUntil: string | null }>(`/api/chat/rooms/${encodeURIComponent(roomId)}/mute`, token, { method: "PUT", body: { for: f } });
                setRoom((p) => (p ? { ...p, mutedUntil: r.mutedUntil } : p));
                onChanged();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          />
          {shownRoom.isGroup && roomId !== "geral" && (
            <button onClick={() => { setInfo(false); setAdding(true); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left active:bg-[color:var(--tk-eff1e7)]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ background: GREEN }}>
                <Icon d={I.userPlus} size={20} />
              </span>
              <span className="font-semibold text-[color:var(--tk-252a1b)]">Adicionar pessoas</span>
            </button>
          )}
          {shownRoom.isGroup && (
            <ul className="max-h-[40vh] overflow-y-auto">
              {[...shownMembers]
                .sort((a, b) => (a.id === me.id ? -1 : b.id === me.id ? 1 : a.name.localeCompare(b.name)))
                .map((u) => (
                  <li key={u.id}>
                    <button
                      disabled={u.id === me.id}
                      onClick={async () => {
                        try {
                          const r = await api<{ id: string }>("/api/chat/rooms", token, { method: "POST", body: { userIds: [u.id] } });
                          setInfo(false);
                          go(`#/c/${encodeURIComponent(r.id)}`);
                        } catch (e) {
                          onErr(e);
                        }
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-2 text-left active:bg-[color:var(--tk-eff1e7)]"
                    >
                      <Avatar user={u} token={token} size={40} online={isOnline(u)} />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[color:var(--tk-252a1b)]">{u.id === me.id ? "Tu" : u.name}</div>
                        <div className="text-[13px] text-[color:var(--tk-858a73)]">{seenLabel(u)}</div>
                      </div>
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {shownRoom.isGroup && roomId !== "geral" && (
            <button onClick={leave} className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[#e03131] active:bg-[#fff0f0]">
              <Icon d={I.back} /> Sair do grupo
            </button>
          )}
          {room?.canDelete && (
            <button onClick={deleteGroup} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium text-[#e03131] active:bg-[#fff0f0]">
              <Icon d={I.trash} /> Apagar grupo
            </button>
          )}
        </Sheet>
      )}
    </>
  );
}

function AddMembers({
  roomId,
  token,
  memberIds,
  onClose,
  onAdded,
}: {
  roomId: string;
  token: string;
  memberIds: string[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ users: User[] }>("/api/chat/users", token)
      .then((r) => setUsers(r.users.filter((u) => !memberIds.includes(u.id))))
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function add() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/chat/rooms/${encodeURIComponent(roomId)}/members`, token, { method: "POST", body: { userIds: [...picked] } });
      onAdded();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Sheet onClose={onClose}>
      <div className="px-3 pb-1 text-lg font-bold text-[color:var(--tk-252a1b)]">Adicionar pessoas</div>
      {error && <p className="mx-3 mb-2 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm text-[#c92a2a]">{error}</p>}
      {users === null && !error && <p className="p-4 text-center text-[color:var(--tk-858a73)]">A carregar…</p>}
      {users && !users.length && <p className="p-4 text-center text-[color:var(--tk-858a73)]">Já estão todos neste grupo.</p>}
      <ul className="max-h-[45vh] overflow-y-auto">
        {users?.map((u) => {
          const on = picked.has(u.id);
          return (
            <li key={u.id}>
              <button
                onClick={() => {
                  const n = new Set(picked);
                  if (on) n.delete(u.id);
                  else n.add(u.id);
                  setPicked(n);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left active:bg-[color:var(--tk-eff1e7)]"
              >
                <Avatar user={u} token={token} size={40} online={isOnline(u)} />
                <span className="flex-1 truncate font-semibold text-[color:var(--tk-252a1b)]">{u.name}</span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${on ? "border-transparent text-white" : "border-[color:var(--tk-c6ceac)]"}`}
                  style={on ? { background: GREEN } : undefined}
                >
                  {on && <Icon d={I.check} size={14} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="px-3 pt-2">
        <button
          disabled={busy || !picked.size}
          onClick={add}
          className="w-full rounded-2xl py-3 font-bold text-white disabled:opacity-50"
          style={{ background: GREEN }}
        >
          {busy ? "A adicionar…" : picked.size ? `Adicionar ${picked.size}` : "Escolhe quem adicionar"}
        </button>
      </div>
    </Sheet>
  );
}

// ---------- silenciar ----------
function MuteControl({ mutedUntil, onChange }: { mutedUntil: string | null; onChange: (f: "8h" | "1w" | "sempre" | null) => void }) {
  const [open, setOpen] = useState(false);
  const until = mutedUntil ? new Date(mutedUntil) : null;
  const forever = until && until.getFullYear() >= 2099;
  const label = !until
    ? "Silenciar notificações"
    : forever
      ? "Silenciada · sem notificações"
      : `Silenciada até ${daysAgo(until) === 0 ? "hoje" : `${until.getDate()} ${MONTHS[until.getMonth()]}`} às ${hhmm(until)}`;
  const opt = "rounded-xl border border-[color:var(--tk-d5dbc2)] px-3 py-2 text-[14px] font-semibold active:bg-[color:var(--tk-eff1e7)]";
  return (
    <div className="px-4 pb-2">
      <button onClick={() => (until ? onChange(null) : setOpen(!open))} className="flex w-full items-center gap-3 rounded-xl py-2 text-left">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--tk-eff1e7)] text-[color:var(--tk-676d55)]">
          <Icon d={I.bellOff} size={20} />
        </span>
        <span className="flex-1">
          <span className="block font-semibold text-[color:var(--tk-252a1b)]">{label}</span>
          {until && <span className="block text-[13px] text-[color:var(--tk-647d3a)]">Toca para voltar a receber notificações</span>}
        </span>
      </button>
      {open && !until && (
        <div className="mt-1 flex flex-wrap gap-2 pl-[52px]">
          <button className={opt} onClick={() => { setOpen(false); onChange("8h"); }}>8 horas</button>
          <button className={opt} onClick={() => { setOpen(false); onChange("1w"); }}>1 semana</button>
          <button className={opt} onClick={() => { setOpen(false); onChange("sempre"); }}>Sempre</button>
        </div>
      )}
    </div>
  );
}

// ---------- mensagem de voz ----------
function AudioPlayer({ src, ms }: { src: string; ms: number | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [failed, setFailed] = useState(false);
  const duration = () => {
    const a = ref.current;
    return ms ? ms / 1000 : a && Number.isFinite(a.duration) ? a.duration : 0;
  };
  const dur = duration();
  const progress = dur ? Math.min(1, t / dur) : 0;

  function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setFailed(true));
    else a.pause();
  }
  function seek(e: React.MouseEvent<HTMLDivElement>) {
    e.stopPropagation();
    const a = ref.current;
    const d = duration();
    if (!a || !d) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d;
    setT(a.currentTime);
  }

  return (
    <div className="flex w-[230px] max-w-full items-center gap-2.5 py-1" onClick={(e) => e.stopPropagation()}>
      <button onClick={toggle} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: GREEN }} aria-label={playing ? "Pausa" : "Ouvir"}>
        <Icon d={playing ? I.pause : I.play} size={18} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="h-2 cursor-pointer rounded-full bg-[color:var(--tk-d5dbc2)]" onClick={seek}>
          <div className="h-full rounded-full bg-[color:var(--tk-647d3a)]" style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="mt-1 text-[12px] text-[color:var(--tk-676d55)]">
          {failed ? "Não foi possível tocar" : <>🎤 {fmtMs((playing || t ? t : dur) * 1000)}</>}
        </div>
      </div>
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setT(0);
        }}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

// ---------- jogos ----------
function GameCard({
  game,
  me,
  byId,
  onPlay,
}: {
  game: GameView;
  me: string;
  byId: Map<string, User>;
  onPlay: (move: { cell?: number; letter?: string }) => void;
}) {
  const name = (id: string | null) => (!id ? "?" : id === me ? "Tu" : byId.get(id)?.name || "Alguém");
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  if (game.type === "galo") {
    const { board, x, o, turn, winner } = game;
    const canPlay = !winner && (turn === "X" ? me === x : me !== x && (!o || o === me));
    const status =
      winner === "empate"
        ? "Empate! 🤝"
        : winner
          ? `${name(winner === "X" ? x : o)} ${winner === "X" ? (x === me ? "ganhaste" : "ganhou") : o === me ? "ganhaste" : "ganhou"}! 🎉`
          : canPlay
            ? "É a tua vez!"
            : `Vez de ${turn === "X" ? name(x) : o ? name(o) : "quem quiser jogar"}`;
    return (
      <div className="w-[216px] py-1" onClick={stop}>
        <div className="mb-1 font-semibold">⭕ Jogo do galo</div>
        <div className="mb-2 text-[12.5px] text-[color:var(--tk-676d55)]">
          ✖️ {name(x)} · ⭕ {o ? name(o) : "à espera"}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {board.map((c, i) => (
            <button
              key={i}
              disabled={!canPlay || !!c}
              onClick={() => onPlay({ cell: i })}
              className={`flex h-[66px] items-center justify-center rounded-xl text-[34px] font-black transition ${
                c ? "bg-[color:var(--tk-ffffff)]" : canPlay ? "bg-[color:var(--tk-ffffff)] active:scale-95" : "bg-[color:var(--tk-ffffff)] opacity-70"
              }`}
              style={{ color: c === "X" ? "var(--tk-647d3a)" : "#e8590c", boxShadow: "inset 0 0 0 2px var(--tk-d5dbc2)" }}
              aria-label={`Casa ${i + 1}${c ? ` (${c})` : ""}`}
            >
              {c === "X" ? "✕" : c === "O" ? "◯" : ""}
            </button>
          ))}
        </div>
        <div className={`mt-2 text-[14px] ${canPlay ? "font-semibold text-[color:var(--tk-647d3a)]" : ""}`}>{status}</div>
      </div>
    );
  }

  const { word, hint, setter, guessed, wrong, status, winnerId } = game;
  const playing = status === "playing";
  const canGuess = playing && me !== setter;
  const lives = 6 - wrong;
  return (
    <div className="w-[236px] max-w-full py-1" onClick={stop}>
      <div className="mb-1 font-semibold">🔤 Forca</div>
      <div className="text-[12.5px] text-[color:var(--tk-676d55)]">Palavra de {name(setter)}</div>
      {hint && <div className="mt-1 text-[13px]">💡 {hint}</div>}
      <div className="mt-1 text-[15px]" aria-label={`${lives} vidas`}>
        {"❤️".repeat(Math.max(0, lives))}
        {"🤍".repeat(Math.min(6, wrong))}
      </div>
      <div className="my-2 flex flex-wrap justify-center gap-1 font-mono text-[22px] font-bold tracking-wide">
        {word.split("").map((c, i) =>
          c === " " ? (
            <span key={i} className="w-3" />
          ) : (
            <span key={i} className="w-5 border-b-2 border-[color:var(--tk-858a73)] text-center leading-7">
              {c === "_" ? "" : c}
            </span>
          ),
        )}
      </div>
      <div className="mb-2 text-center text-[14px] font-semibold">
        {status === "won"
          ? `${name(winnerId)} ${winnerId === me ? "acertaste" : "acertou"}! 🎉`
          : status === "lost"
            ? "Ninguém acertou 😢"
            : me === setter
              ? "Os outros estão a adivinhar…"
              : "Adivinha a palavra!"}
      </div>
      {playing && (
        <div className="grid grid-cols-7 gap-1">
          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => {
            const used = guessed.includes(l);
            const hit = used && word.includes(l);
            return (
              <button
                key={l}
                disabled={!canGuess || used}
                onClick={() => onPlay({ letter: l })}
                className={`h-8 rounded-md text-[13px] font-bold transition active:scale-90 ${
                  hit
                    ? "bg-[color:var(--tk-647d3a)] text-white"
                    : used
                      ? "bg-[color:var(--tk-e3e7d3)] text-[color:var(--tk-858a73)] line-through"
                      : canGuess
                        ? "bg-[color:var(--tk-ffffff)] text-[color:var(--tk-252a1b)]"
                        : "bg-[color:var(--tk-ffffff)] text-[color:var(--tk-858a73)] opacity-60"
                }`}
                style={{ boxShadow: "inset 0 0 0 1px var(--tk-d5dbc2)" }}
              >
                {l}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ForcaSetup({ onClose, onStart }: { onClose: () => void; onStart: (word: string, hint: string) => void }) {
  const [word, setWord] = useState("");
  const [hint, setHint] = useState("");
  const letters = word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z]/g, "").length;
  const input = "w-full rounded-xl border border-[color:var(--tk-d5dbc2)] bg-[color:var(--tk-ffffff)] px-3 py-2.5 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]";
  return (
    <Sheet onClose={onClose}>
      <form
        className="px-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (letters >= 3) onStart(word.trim(), hint.trim());
        }}
      >
        <div className="mb-1 text-lg font-bold">🔤 Forca</div>
        <p className="mb-3 text-[14px] text-[color:var(--tk-676d55)]">Escolhe uma palavra secreta. Os outros tentam adivinhá-la letra a letra (6 vidas).</p>
        <input autoFocus value={word} onChange={(e) => setWord(e.target.value.slice(0, 30))} placeholder="palavra secreta (ex: girafa)" autoComplete="off" autoCapitalize="none" className={input} />
        <input value={hint} onChange={(e) => setHint(e.target.value.slice(0, 60))} placeholder="dica (opcional, ex: animal)" className={`${input} mt-2`} />
        <button disabled={letters < 3} className="mt-3 w-full rounded-2xl py-3 font-bold text-white disabled:opacity-50" style={{ background: GREEN }}>
          Começar
        </button>
      </form>
    </Sheet>
  );
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-3xl bg-[color:var(--tk-ffffff)] p-2 pt-3 shadow-2xl"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[color:var(--tk-d5dbc2)]" />
        {children}
      </div>
    </div>
  );
}

// ---------- nova conversa / novo grupo ----------
function NewChat({ me, token, onErr }: { me: User; token: string; onErr: (e: unknown) => void }) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [group, setGroup] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    api<{ users: User[] }>("/api/chat/users", token)
      .then((r) => setUsers(r.users.filter((u) => u.id !== me.id)))
      .catch(onErr);
  }, [token, me.id, onErr]);

  async function open(body: { userIds: string[]; name?: string }) {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ id: string }>("/api/chat/rooms", token, { method: "POST", body });
      window.location.replace(`#/c/${encodeURIComponent(r.id)}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const shown = (users ?? []).filter((u) => !q.trim() || u.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <TopBar onBack={() => (group ? setGroup(false) : goBack())}>
        <div className="flex-1">
          <div className="text-[17px] font-semibold leading-tight">{group ? "Novo grupo" : "Nova conversa"}</div>
          {group && <div className="text-[12.5px] text-white/80">{picked.size ? `${picked.size} escolhidos` : "Escolhe quem entra"}</div>}
        </div>
      </TopBar>
      <div className="flex-1 overflow-y-auto bg-[color:var(--tk-ffffff)]">
        <div className="sticky top-0 z-10 space-y-2 bg-[color:var(--tk-ffffff)] px-3 pb-2 pt-3">
          {group && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              placeholder="Nome do grupo (ex: Futebol ⚽)"
              className="w-full rounded-2xl border border-[color:var(--tk-d5dbc2)] px-4 py-3 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]"
            />
          )}
          <div className="flex items-center gap-2 rounded-full bg-[color:var(--tk-eff1e7)] px-4 py-2 text-[color:var(--tk-858a73)]">
            <Icon d={I.search} size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar pessoas" className="w-full bg-transparent text-[16px] text-[color:var(--tk-2b3220)] outline-none" />
          </div>
        </div>
        {error && <p className="mx-3 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm text-[#c92a2a]">{error}</p>}
        {!group && (
          <button onClick={() => setGroup(true)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-[color:var(--tk-eff1e7)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: GREEN }}>
              <Icon d={I.group} size={22} />
            </div>
            <span className="text-[16px] font-semibold text-[color:var(--tk-252a1b)]">Novo grupo</span>
          </button>
        )}
        {!group && (
          <button onClick={() => setInviting(true)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-[color:var(--tk-eff1e7)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: GREEN }}>
              <Icon d={I.userPlus} size={22} />
            </div>
            <span className="text-[16px] font-semibold text-[color:var(--tk-252a1b)]">Convidar pessoas para a Tagarela</span>
          </button>
        )}
        <div className="px-4 pb-1 pt-3 text-[13px] font-semibold uppercase tracking-wide text-[color:var(--tk-858a73)]">Pessoas</div>
        {users === null && <p className="p-6 text-center text-[color:var(--tk-858a73)]">A carregar…</p>}
        {users && !users.length && (
          <p className="p-6 text-center text-[color:var(--tk-858a73)]">Ainda não há mais ninguém. Toca em “Convidar pessoas” para enviares um convite aos teus amigos!</p>
        )}
        <ul>
          {shown.map((u) => {
            const on = picked.has(u.id);
            return (
              <li key={u.id}>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (!group) return open({ userIds: [u.id] });
                    const n = new Set(picked);
                    if (on) n.delete(u.id);
                    else n.add(u.id);
                    setPicked(n);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left active:bg-[color:var(--tk-eff1e7)]"
                >
                  <Avatar user={u} token={token} size={44} online={isOnline(u)} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-semibold text-[color:var(--tk-252a1b)]">{u.name}</div>
                    <div className="text-[13px] text-[color:var(--tk-858a73)]">{seenLabel(u)}</div>
                  </div>
                  {group && (
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${on ? "border-transparent text-white" : "border-[color:var(--tk-c6ceac)]"}`}
                      style={on ? { background: GREEN } : undefined}
                    >
                      {on && <Icon d={I.check} size={14} />}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="h-24" />
      </div>
      {group && (
        <button
          disabled={busy || !picked.size || !name.trim()}
          onClick={() => open({ userIds: [...picked], name: name.trim() })}
          className="absolute bottom-6 right-5 flex h-14 items-center gap-2 rounded-2xl px-5 font-bold text-white shadow-xl active:scale-95 disabled:opacity-50"
          style={{ background: GREEN, marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <Icon d={I.check} /> Criar grupo
        </button>
      )}
      {inviting && <InviteSheet token={token} onClose={() => setInviting(false)} />}
    </>
  );
}

// ---------- perfil ----------
function Profile({ me, token, saveMe, logout, onErr }: { me: User; token: string; saveMe: (u: User) => void; logout: () => void; onErr: (e: unknown) => void }) {
  const [newRelease, setNewRelease] = useState(false);
  useEffect(() => setNewRelease(hasNewRelease()), []);
  const [name, setName] = useState(me.name);
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function save(body: { name?: string; avatar?: string | null; pin?: string }, okText: string) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ user: User }>("/api/chat/me", token, { method: "PUT", body });
      saveMe(r.user);
      setMsg({ ok: true, text: okText });
      if (body.pin) setPin("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onErr(e);
      else setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    try {
      await save({ avatar: await resizeImage(f, 256, true, 0.85) }, "Foto atualizada");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }

  async function doLogout() {
    if (!confirm("Sair da Tagarela neste telemóvel?")) return;
    await unsubscribePush(token);
    await api("/api/chat/me", token, { method: "DELETE" }).catch(() => {});
    logout();
  }

  const input = "w-full rounded-2xl border border-[color:var(--tk-d5dbc2)] bg-[color:var(--tk-ffffff)] px-4 py-3 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]";

  return (
    <>
      <TopBar onBack={goBack}>
        <span className="text-[17px] font-semibold">O meu perfil</span>
      </TopBar>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-sm px-5 pb-10 pt-6">
          <div className="flex flex-col items-center">
            <button onClick={() => fileRef.current?.click()} className="relative" aria-label="Mudar foto">
              <Avatar user={me} token={token} size={128} />
              <span className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-4 border-[color:var(--tk-f4f5ee)] text-white" style={{ background: GREEN }}>
                <Icon d={I.camera} size={18} />
              </span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            {me.avatarVer > 0 && (
              <button disabled={busy} onClick={() => save({ avatar: null }, "Foto removida")} className="mt-2 text-sm text-[color:var(--tk-858a73)] underline">
                Tirar a foto
              </button>
            )}
          </div>

          {msg && <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-[#d3f9d8] text-[#2b8a3e]" : "bg-[#ffe3e3] text-[#c92a2a]"}`}>{msg.text}</p>}

          <form
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              save({ name }, "Nome atualizado");
            }}
          >
            <label className="text-sm font-semibold text-[color:var(--tk-454c35)]">
              Nome
              <div className="mt-1 flex gap-2">
                <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
                <button disabled={busy || name.trim() === me.name || name.trim().length < 2} className="rounded-2xl px-4 font-semibold text-white disabled:opacity-40" style={{ background: GREEN }}>
                  Guardar
                </button>
              </div>
            </label>
          </form>

          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              save({ pin }, "PIN mudado");
            }}
          >
            <label className="text-sm font-semibold text-[color:var(--tk-454c35)]">
              Novo PIN
              <div className="mt-1 flex gap-2">
                <input
                  className={`${input} tracking-[0.5em]`}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••"
                />
                <button disabled={busy || pin.length !== 4} className="rounded-2xl px-4 font-semibold text-white disabled:opacity-40" style={{ background: GREEN }}>
                  Mudar
                </button>
              </div>
            </label>
          </form>

          <ThemePicker me={me} token={token} saveMe={saveMe} />

          <button onClick={() => go("#/novidades")} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-left shadow-sm active:bg-[color:var(--tk-eff1e7)]">
            <span className="text-xl">✨</span>
            <span className="flex-1">
              <span className="block font-semibold text-[color:var(--tk-252a1b)]">Novidades</span>
              <span className="block text-[13px] text-[color:var(--tk-858a73)]">O que mudou em cada versão · versão {LATEST_RELEASE}</span>
            </span>
            {newRelease && <span className="rounded-full bg-[#f08c00] px-2 py-0.5 text-[12px] font-bold text-white">Novo</span>}
          </button>

          <ParentalControl me={me} token={token} saveMe={saveMe} />

          <PushSettings token={token} />

          <InstallTip />

          <button onClick={doLogout} className="mt-8 w-full rounded-2xl border border-[#ffc9c9] bg-[color:var(--tk-ffffff)] py-3 font-semibold text-[#e03131] active:bg-[#fff0f0]">
            Sair neste telemóvel
          </button>
        </div>
      </div>
    </>
  );
}

function InstallTip() {
  const [standalone, setStandalone] = useState(true);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
  }, []);
  if (standalone) return null;
  return (
    <div className="mt-8 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-[14px] text-[color:var(--tk-454c35)] shadow-sm">
      <div className="mb-1 font-semibold text-[color:var(--tk-252a1b)]">📲 Pôr no ecrã principal</div>
      {ios ? (
        <>No Safari, toca em <b>Partilhar</b> (o quadrado com a seta) e depois em <b>Adicionar ao ecrã principal</b>.</>
      ) : (
        <>No Chrome, abre o menu <b>⋮</b> e escolhe <b>Adicionar ao ecrã principal</b> (ou <b>Instalar app</b>).</>
      )}
    </div>
  );
}

// ---------- novidades ----------
const hasNewRelease = () => typeof window !== "undefined" && store.get(KEY_SEEN_RELEASE) !== LATEST_RELEASE;

function Releases() {
  useEffect(() => store.set(KEY_SEEN_RELEASE, LATEST_RELEASE), []);
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  };
  return (
    <>
      <TopBar onBack={goBack}>
        <span className="text-[17px] font-semibold">Novidades</span>
      </TopBar>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-lg px-4 pb-10 pt-5">
          {CHAT_RELEASES.map((r, i) => (
            <section key={r.version} className="mb-4 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 shadow-sm">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-bold text-[color:var(--tk-252a1b)]">{r.title}</h2>
                {i === 0 && <span className="shrink-0 rounded-full bg-[color:var(--tk-e6eed3)] px-2 py-0.5 text-[12px] font-semibold text-[color:var(--tk-3b4a22)]">Atual</span>}
              </div>
              <div className="mb-2 text-[13px] text-[color:var(--tk-858a73)]">
                Versão {r.version} · {fmt(r.date)}
              </div>
              <ul className="list-disc space-y-1 pl-5 text-[14.5px] leading-snug text-[color:var(--tk-454c35)]">
                {r.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------- controlo parental ----------
function ParentalControl({ me, token, saveMe }: { me: User; token: string; saveMe: (u: User) => void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (me.isAdmin) {
    return (
      <button onClick={() => go("#/pais")} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-left shadow-sm active:bg-[color:var(--tk-eff1e7)]">
        <span className="text-[color:var(--tk-647d3a)]">
          <Icon d={I.shield} />
        </span>
        <span className="flex-1">
          <span className="block font-semibold text-[color:var(--tk-252a1b)]">Painel dos pais</span>
          <span className="block text-[13px] text-[color:var(--tk-858a73)]">Pessoas, PINs, código de acesso</span>
        </span>
      </button>
    );
  }

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ user: User }>("/api/chat/admin/claim", token, { method: "POST", body: { code } });
      saveMe({ ...me, ...r.user });
      go("#/pais");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 text-[14px] text-[color:var(--tk-454c35)] shadow-sm">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 text-left">
        <span className="text-[color:var(--tk-647d3a)]">
          <Icon d={I.shield} />
        </span>
        <span className="flex-1 font-semibold text-[color:var(--tk-252a1b)]">Controlo parental</span>
        <span className="text-[13px] text-[color:var(--tk-858a73)]">{open ? "fechar" : "só para pais"}</span>
      </button>
      {open && (
        <form onSubmit={claim} className="mt-3">
          <p className="mb-2">Escreve o código dos pais para gerires a Tagarela.</p>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              type="password"
              autoComplete="off"
              placeholder="código dos pais"
              className="min-w-0 flex-1 rounded-xl border border-[color:var(--tk-d5dbc2)] px-3 py-2 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]"
            />
            <button disabled={busy || !code.trim()} className="rounded-xl px-4 font-semibold text-white disabled:opacity-50" style={{ background: GREEN }}>
              Ativar
            </button>
          </div>
          {error && <p className="mt-2 rounded-xl bg-[#ffe3e3] px-3 py-2 text-[#c92a2a]">{error}</p>}
        </form>
      )}
    </div>
  );
}

interface AdminUser {
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: string;
  createdAt: string;
  isAdmin: boolean;
  messages: number;
}

function AdminPanel({ me, token, onErr }: { me: User; token: string; onErr: (e: unknown) => void }) {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [code, setCode] = useState("");
  const [newCode, setNewCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, c] = await Promise.all([
        api<{ users: AdminUser[] }>("/api/chat/admin/users", token),
        api<{ code: string }>("/api/chat/admin/code", token),
      ]);
      setUsers(u.users);
      setCode(c.code);
    } catch (e) {
      onErr(e);
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, [token, onErr]);
  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<unknown>, okText: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: okText });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      setSelected(null);
    }
  }

  const changeCode = (e: React.FormEvent) => {
    e.preventDefault();
    const c = newCode.trim();
    run(async () => {
      await api("/api/chat/admin/code", token, { method: "PUT", body: { code: c } });
      setNewCode("");
    }, `Código de acesso mudado para "${c}". Quem já entrou continua, mas precisa do código novo se tiver de voltar a entrar; os convites antigos deixam de servir.`);
  };

  const resetPin = (u: AdminUser) => {
    const pin = window.prompt(`Novo PIN para ${u.name} (4 números):`);
    if (pin === null) return;
    if (!/^\d{4}$/.test(pin)) return setMsg({ ok: false, text: "O PIN tem de ter 4 números." });
    run(
      () => api(`/api/chat/admin/users/${u.id}`, token, { method: "PUT", body: { pin } }),
      `PIN de ${u.name} mudado para ${pin}. Diz-lhe o novo PIN (e o código de acesso, se o mudaste): terá de voltar a entrar.`,
    );
  };
  const toggleAdmin = (u: AdminUser) =>
    run(
      () => api(`/api/chat/admin/users/${u.id}`, token, { method: "PUT", body: { isAdmin: !u.isAdmin } }),
      u.isAdmin ? `${u.name} deixou de ter o controlo parental.` : `${u.name} passou a ter o controlo parental.`,
    );
  const remove = (u: AdminUser) => {
    if (!window.confirm(`Remover ${u.name} da Tagarela? Sai de todos os grupos e as mensagens dele/dela são apagadas. Não dá para desfazer.`)) return;
    run(() => api(`/api/chat/admin/users/${u.id}`, token, { method: "DELETE" }), `${u.name} foi removido(a).`);
  };

  const input = "min-w-0 flex-1 rounded-xl border border-[color:var(--tk-d5dbc2)] px-3 py-2 text-[16px] outline-none focus:border-[color:var(--tk-647d3a)]";
  const action = "flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[16px] font-medium active:bg-[color:var(--tk-eff1e7)]";

  return (
    <>
      <TopBar onBack={goBack}>
        <span className="flex items-center gap-2 text-[17px] font-semibold">
          <Icon d={I.shield} size={20} /> Painel dos pais
        </span>
      </TopBar>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-lg px-4 pb-10 pt-5">
          {msg && <p className={`mb-4 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-[#e6f2d8] text-[#3b6b1f]" : "bg-[#ffe3e3] text-[#c92a2a]"}`}>{msg.text}</p>}

          <section className="mb-5 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 shadow-sm">
            <h2 className="mb-1 font-bold text-[color:var(--tk-252a1b)]">Código de acesso</h2>
            <p className="mb-3 text-[14px] text-[color:var(--tk-676d55)]">
              É o código para criar perfil (vai também nos convites). Atual: <b className="select-all">{code || "…"}</b>
            </p>
            <form onSubmit={changeCode} className="flex gap-2">
              <input value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="novo código" autoCapitalize="none" className={input} />
              <button disabled={busy || newCode.trim().length < 4} className="rounded-xl px-4 font-semibold text-white disabled:opacity-50" style={{ background: GREEN }}>
                Mudar
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-[color:var(--tk-ffffff)] p-2 shadow-sm">
            <h2 className="px-2 pb-1 pt-2 font-bold text-[color:var(--tk-252a1b)]">Pessoas {users ? `(${users.length})` : ""}</h2>
            <p className="px-2 pb-2 text-[13px] text-[color:var(--tk-858a73)]">Toca numa pessoa para repor o PIN, dar o controlo parental ou remover.</p>
            {users === null && <p className="p-4 text-center text-[color:var(--tk-858a73)]">A carregar…</p>}
            <ul>
              {users?.map((u) => (
                <li key={u.id}>
                  <button onClick={() => setSelected(u)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left active:bg-[color:var(--tk-eff1e7)]">
                    <Avatar user={{ ...u }} token={token} size={42} online={isOnline(u)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 truncate font-semibold text-[color:var(--tk-252a1b)]">
                        {u.name}
                        {u.id === me.id && <span className="text-[12px] font-normal text-[color:var(--tk-858a73)]">(tu)</span>}
                        {u.isAdmin && (
                          <span className="rounded-full bg-[color:var(--tk-e6eed3)] px-1.5 text-[11px] font-semibold text-[color:var(--tk-3b4a22)]">pais</span>
                        )}
                      </span>
                      <span className="block text-[12.5px] text-[color:var(--tk-858a73)]">
                        {seenLabel(u)} · {u.messages} {u.messages === 1 ? "mensagem" : "mensagens"} · desde {new Date(u.createdAt).toLocaleDateString("pt-PT")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {selected && (
        <Sheet onClose={() => setSelected(null)}>
          <div className="flex items-center gap-3 px-4 pb-2">
            <Avatar user={selected} token={token} size={48} />
            <div className="text-lg font-bold text-[color:var(--tk-252a1b)]">{selected.name}</div>
          </div>
          <button disabled={busy} onClick={() => resetPin(selected)} className={`${action} text-[color:var(--tk-2b3220)]`}>
            <Icon d={I.pencil} /> Repor o PIN
          </button>
          {selected.id !== me.id && (
            <button disabled={busy} onClick={() => toggleAdmin(selected)} className={`${action} text-[color:var(--tk-2b3220)]`}>
              <Icon d={I.shield} /> {selected.isAdmin ? "Tirar o controlo parental" : "Dar o controlo parental"}
            </button>
          )}
          {selected.id !== me.id && (
            <button disabled={busy} onClick={() => remove(selected)} className={`${action} text-[#e03131] active:bg-[#fff0f0]`}>
              <Icon d={I.trash} /> Remover da Tagarela
            </button>
          )}
        </Sheet>
      )}
    </>
  );
}

// ---------- cor da app ----------
function ThemePicker({ me, token, saveMe }: { me: User; token: string; saveMe: (u: User) => void }) {
  const current = isThemeId(me.theme) ? me.theme : DEFAULT_THEME;
  const [error, setError] = useState("");

  async function pickAppearance(appearance: string) {
    if (appearance === (me.appearance || "auto")) return;
    setError("");
    const before = me;
    saveMe({ ...me, appearance });
    try {
      const r = await api<{ user: User }>("/api/chat/me", token, { method: "PUT", body: { appearance } });
      saveMe(r.user);
    } catch (e) {
      saveMe(before);
      setError((e as Error).message);
    }
  }

  async function pick(id: string) {
    if (id === current) return;
    setError("");
    const before = me;
    saveMe({ ...me, theme: id }); // muda logo; volta atrás se falhar
    try {
      const r = await api<{ user: User }>("/api/chat/me", token, { method: "PUT", body: { theme: id } });
      saveMe(r.user);
    } catch (e) {
      saveMe(before);
      setError((e as Error).message);
    }
  }

  return (
    <div className="mt-8 rounded-2xl bg-[color:var(--tk-ffffff)] p-4 shadow-sm">
      <div className="mb-1 font-semibold text-[color:var(--tk-252a1b)]">🎨 Cor da app</div>
      <p className="mb-3 text-[13px] text-[color:var(--tk-858a73)]">Só muda no que tu vês, em todos os teus telemóveis.</p>
      <div className="grid grid-cols-3 gap-2">
        {THEMES.map((t) => {
          const on = t.id === current;
          return (
            <button
              key={t.id}
              onClick={() => pick(t.id)}
              aria-pressed={on}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 px-1 py-2 text-[13.5px] transition active:scale-95 ${
                on ? "border-[color:var(--tk-647d3a)] bg-[color:var(--tk-eff1e7)] font-semibold" : "border-transparent bg-[color:var(--tk-f4f5ee)]"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm" style={{ background: t.main }}>
                {on && <Icon d={I.check} size={14} />}
              </span>
              <span className="text-[color:var(--tk-252a1b)]">{t.name}</span>
            </button>
          );
        })}
      </div>
      <div className="mb-1 mt-4 font-semibold text-[color:var(--tk-252a1b)]">🌙 Modo escuro</div>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[color:var(--tk-f4f5ee)] p-1 text-[14px]">
        {(
          [
            ["auto", "Automático"],
            ["claro", "Claro"],
            ["escuro", "Escuro"],
          ] as const
        ).map(([id, label]) => {
          const on = (me.appearance || "auto") === id;
          return (
            <button
              key={id}
              onClick={() => pickAppearance(id)}
              aria-pressed={on}
              className={`rounded-lg py-2 transition ${on ? "bg-[color:var(--tk-ffffff)] font-semibold shadow-sm" : "text-[color:var(--tk-676d55)]"}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-[12.5px] text-[color:var(--tk-858a73)]">Automático segue o modo do telemóvel.</p>
      {error && <p className="mt-2 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm text-[#c92a2a]">{error}</p>}
    </div>
  );
}
