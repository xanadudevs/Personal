"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { nextRepeat, type CasaData, type HouseItemView } from "@/lib/casa";
import { CasaContext, localToday, longDate, type Casa, type Sheet } from "./shared";
import { SheetView } from "./sheets";
import { SIZES, WIDGETS, type Size } from "./widgets";

// Painel da casa, pensado para o iPad. Usa a mesma chave (guardada no
// dispositivo) que os Miúdos, os Pagamentos e as Viagens, que abrem aqui dentro.

const KEY_TOKEN = "miudos:token";
const KEY_DATA = "casa:dados"; // última versão, para abrir sem rede
const KEY_LAYOUT = "casa:widgets";
const KEY_HIDE = "casa:esconder";
const REFRESH_MS = 60000;

const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

interface Placed {
  id: string;
  size: Size;
  hidden?: boolean;
}
const DEFAULT: Placed[] = Object.entries(WIDGETS).map(([id, w]) => ({ id, size: w.sizes[0] }));
// Aguenta widgets novos ou retirados em versões futuras.
function readLayout(): Placed[] {
  try {
    const saved = (JSON.parse(store.get(KEY_LAYOUT) || "[]") as Placed[]).filter((p) => WIDGETS[p.id]?.sizes.includes(p.size));
    return [...saved, ...DEFAULT.filter((d) => !saved.some((s) => s.id === d.id))];
  } catch {
    return DEFAULT;
  }
}
const greeting = (h: number) => (h < 6 ? "Boa noite" : h < 13 ? "Bom dia" : h < 20 ? "Boa tarde" : "Boa noite");

export default function CasaApp() {
  const [token, setToken] = useState<string | null>(null); // null = a ler do dispositivo
  const [data, setData] = useState<CasaData | null>(null);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [today, setToday] = useState("");
  const [hour, setHour] = useState(12);
  const [layout, setLayout] = useState<Placed[]>(DEFAULT);
  const [editing, setEditing] = useState(false);
  const [hideMoney, setHideMoney] = useState(false);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  // Leituras que se cruzem com uma alteração são ignoradas.
  const version = useRef(0);
  const pending = useRef(0);

  const api = useCallback(
    async (method: string, path: string, body?: unknown) => {
      let res: Response;
      try {
        res = await fetch(path, {
          method,
          headers: { "x-miudos-token": token ?? "", ...(body ? { "Content-Type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
          cache: "no-store",
        });
      } catch {
        setOffline(true);
        throw new Error("Sem ligação. Tenta outra vez daqui a pouco.");
      }
      setOffline(false);
      if (res.status === 401) {
        store.set(KEY_TOKEN, null);
        store.set(KEY_DATA, null);
        setToken("");
        setData(null);
        setSheets([]);
        throw new Error("Essa chave não é válida.");
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "O servidor não respondeu bem. Tenta outra vez.");
      return json;
    },
    [token],
  );

  const load = useCallback(async () => {
    if (pending.current) return;
    const v = version.current;
    try {
      const d: CasaData = await api("GET", "/api/casa");
      if (v !== version.current) return;
      setData(d);
      store.set(KEY_DATA, JSON.stringify(d));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => {
    const u = new URL(window.location.href);
    const fromUrl = u.searchParams.get("token");
    if (fromUrl) {
      store.set(KEY_TOKEN, fromUrl);
      u.searchParams.delete("token");
      window.history.replaceState(null, "", u.pathname + u.search);
    }
    const t = fromUrl || store.get(KEY_TOKEN) || "";
    if (t) {
      try {
        setData(JSON.parse(store.get(KEY_DATA) || "null"));
      } catch {}
    }
    setLayout(readLayout());
    setHideMoney(store.get(KEY_HIDE) === "1");
    const tick = () => {
      setToday(localToday());
      setHour(new Date().getHours());
    };
    tick();
    const timer = setInterval(tick, 20000); // o painel fica aberto de um dia para o outro
    setToken(t);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/casa-sw.js", { scope: "/casa" }).catch(() => {});
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!token) return;
    void load();
    const visible = () => document.visibilityState === "visible" && void load();
    const timer = setInterval(visible, REFRESH_MS);
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [token, load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  // Mostra logo a alteração, grava, e volta a ler do servidor (também se falhar).
  const mutate = useCallback(
    async (change: ((d: CasaData) => CasaData) | null, send: () => Promise<unknown>) => {
      version.current++;
      pending.current++;
      if (change) setData((d) => d && change(d));
      let ok = true;
      try {
        await send();
      } catch (e) {
        ok = false;
        setToast({ text: (e as Error).message });
      }
      pending.current--;
      version.current++;
      await load();
      return ok;
    },
    [load],
  );

  const casa = useMemo<Casa | null>(() => {
    if (!data || !today) return null;
    const patchItem = (id: string, patch: Partial<HouseItemView>) => (d: CasaData) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
    const update: Casa["update"] = (id, patch) => mutate(patchItem(id, patch), () => api("PUT", `/api/casa/itens/${id}`, patch));
    const remove: Casa["remove"] = (id) =>
      mutate((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }), () => api("DELETE", `/api/casa/itens/${id}`));
    const setPaid = (p: CasaData["payments"][number], paid: boolean) =>
      mutate(
        (d) => ({ ...d, payments: d.payments.map((x) => (x.obligationId === p.obligationId && x.dueDate === p.dueDate ? { ...x, paid } : x)) }),
        () => api("PUT", `/api/pagamentos/${p.obligationId}/pago`, { dueDate: p.dueDate, paid }),
      );
    return {
      data,
      today,
      hideMoney,
      open: (s) =>
        // Um dia abre por cima do calendário, mas "dia seguinte" não empilha.
        setSheets((all) => (all.length && all[all.length - 1].t === s.t && s.t === "dia" ? [...all.slice(0, -1), s] : [...all, s])),
      add: (item) => mutate(null, () => api("POST", "/api/casa/itens", item)),
      update,
      remove,
      toggleItem: async (i) => {
        if (i.done) return void update(i.id, { done: false });
        const rolls = i.kind === "TAREFA" && i.repeat && i.date;
        const next = rolls ? nextRepeat(i.date!, i.repeat!, today) : null;
        const ok = await mutate(patchItem(i.id, next ? { date: next } : { done: true }), () => api("PUT", `/api/casa/itens/${i.id}`, { done: true }));
        if (ok) setToast({ text: next ? `${i.title}: feito. Volta a aparecer para ${longDate(next)} de ${next.slice(0, 4)}.` : `${i.title}: feito.`, undo: () => void update(i.id, { done: false, date: i.date }) });
      },
      togglePayment: async (p) => {
        if (await setPaid(p, !p.paid)) setToast({ text: `${p.name}: ${p.paid ? "por pagar" : "pago"}.`, undo: () => void setPaid(p, p.paid) });
      },
      toggleFiscal: async (id, date) => {
        const same = data.items.filter((i) => i.kind === "FISCAL" && i.title === id && i.date === date);
        if (same.length) for (const i of same) await remove(i.id);
        else await mutate(null, () => api("POST", "/api/casa/itens", { kind: "FISCAL", title: id, date, done: true }));
      },
    };
  }, [data, today, hideMoney, api, mutate]);

  const save = (next: Placed[]) => {
    setLayout(next);
    store.set(KEY_LAYOUT, JSON.stringify(next));
  };

  if (token === null) return <main className="casa" />;
  if (!token || !casa) {
    return (
      <main className="casa gate">
        {token && !error ? (
          <p>A abrir a casa…</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = String(new FormData(e.currentTarget).get("chave") ?? "").trim() || token;
              if (!t) return;
              store.set(KEY_TOKEN, t);
              setError("");
              if (t === token) void load();
              else setToken(t);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/casa-icon.svg" alt="" width={88} height={88} />
            <h1>Casa</h1>
            {error && <p className="late" role="alert">{error}</p>}
            {!token && <input name="chave" type="password" placeholder="Chave de acesso" aria-label="Chave de acesso" autoComplete="current-password" />}
            <button className="btn main">{token ? "Tentar outra vez" : "Entrar"}</button>
            {!token && <p>É a mesma chave dos Miúdos e dos Pagamentos.</p>}
          </form>
        )}
      </main>
    );
  }

  const shown = layout.filter((p) => !p.hidden);
  const hidden = layout.filter((p) => p.hidden);
  const closeTop = () => {
    const top = sheets[sheets.length - 1];
    setSheets(sheets.slice(0, -1));
    if (top?.t === "app") void load(); // pode ter mudado alguma coisa lá dentro
  };

  // Depois de guardar ou apagar uma receita: volta à receita (com o nome novo) ou à lista.
  const recipeSaved = (title: string | null) => {
    const rest = sheets.slice(0, -1);
    if (rest[rest.length - 1]?.t === "receita") rest.pop();
    setSheets(title ? [...rest, { t: "receita", title }] : rest);
  };

  return (
    <CasaContext.Provider value={casa}>
      <main className="casa">
        <header className="top">
          <div>
            <h1>{longDate(today)}</h1>
            <p>{offline ? "Sem ligação: a mostrar o que estava guardado" : error || greeting(hour)}</p>
          </div>
          {editing ? (
            <>
              <button className="btn" onClick={() => save(DEFAULT)}>Repor</button>
              <button className="btn main" onClick={() => setEditing(false)}>Pronto</button>
            </>
          ) : (
            <>
              <button
                className="btn"
                aria-pressed={hideMoney}
                onClick={() => {
                  setHideMoney(!hideMoney);
                  store.set(KEY_HIDE, hideMoney ? null : "1");
                }}
              >
                {hideMoney ? "Mostrar valores" : "Esconder valores"}
              </button>
              <button className="btn" onClick={() => setEditing(true)}>Arrumar</button>
            </>
          )}
        </header>
        <Grid placed={shown} editing={editing} onChange={(next) => save([...next, ...hidden])} onHide={(id) => save(layout.map((p) => (p.id === id ? { ...p, hidden: true } : p)))} />
        {editing && hidden.length > 0 && (
          <section className="hidden-list">
            <h2>Escondidos</h2>
            {hidden.map((p) => (
              <button key={p.id} className="btn" onClick={() => save([...shown, { id: p.id, size: p.size }, ...hidden.filter((h) => h.id !== p.id)])}>
                Mostrar {WIDGETS[p.id].title}
              </button>
            ))}
          </section>
        )}
        {sheets.map((s, i) => <SheetView key={i + s.t + ("date" in s ? s.date : "")} sheet={s} onClose={closeTop} onRecipeSaved={recipeSaved} />)}
        {toast && <Toast {...toast} close={() => setToast(null)} />}
      </main>
    </CasaContext.Provider>
  );
}

// popover: fica por cima dos <dialog> abertos.
function Toast({ text, undo, close }: { text: string; undo?: () => void; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showPopover?.();
  }, [text]);
  return (
    <div ref={ref} className="toast" role="status" {...{ popover: "manual" }}>
      {text}
      {undo && <button onClick={() => { undo(); close(); }}>Anular</button>}
    </div>
  );
}

function Grid({ placed, editing, onChange, onHide }: { placed: Placed[]; editing: boolean; onChange: (p: Placed[]) => void; onHide: (id: string) => void }) {
  const [drag, setDrag] = useState<string | null>(null);
  const now = useRef(placed);
  now.current = placed;

  const move = (id: string, to: number) => {
    const from = now.current.findIndex((p) => p.id === id);
    if (from < 0 || to < 0 || to >= now.current.length || from === to) return;
    const next = [...now.current];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  const moveRef = useRef(move);
  moveRef.current = move;

  // Arrastar com o dedo: enquanto se arruma, a posição muda só por `order`
  // (sem mexer no DOM, senão o iPad perde o toque a meio).
  useEffect(() => {
    if (!drag) return;
    let last = drag;
    const onMove = (e: PointerEvent) => {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-w]")?.dataset.w;
      if (e.clientY < 80) window.scrollBy(0, -12);
      else if (e.clientY > window.innerHeight - 80) window.scrollBy(0, 12);
      if (!over || over === last) return;
      last = over;
      if (over !== drag) moveRef.current(drag, now.current.findIndex((p) => p.id === over));
    };
    const end = () => setDrag(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [drag]);

  const list = editing ? [...placed].sort((a, b) => a.id.localeCompare(b.id)) : placed;
  return (
    <div className={`grid-w ${editing ? "editing" : ""}`}>
      {list.map((p) => {
        const w = WIDGETS[p.id];
        const i = placed.indexOf(p);
        const nextSize = w.sizes[(w.sizes.indexOf(p.size) + 1) % w.sizes.length];
        return (
          <section key={p.id} data-w={p.id} className={`widget s-${p.size} ${drag === p.id ? "dragging" : ""}`} style={editing ? { order: i } : undefined} aria-label={w.title}>
            <div className="w-in" inert={editing}><w.Body size={p.size} /></div>
            {editing && (
              <div className="tools">
                <button
                  className="handle"
                  aria-label={`Arrastar ${w.title}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                    setDrag(p.id);
                  }}
                >
                  <svg viewBox="0 0 20 12" aria-hidden="true"><path d="M1 2h18M1 10h18" /></svg>
                  {w.title}
                </button>
                <div>
                  <button aria-label={`${w.title}: mover para trás`} disabled={i === 0} onClick={() => move(p.id, i - 1)}><svg viewBox="0 0 8 14"><path d="M7 1L1 7l6 6" /></svg></button>
                  <button aria-label={`${w.title}: mover para a frente`} disabled={i === placed.length - 1} onClick={() => move(p.id, i + 1)}><svg viewBox="0 0 8 14"><path d="M1 1l6 6-6 6" /></svg></button>
                  {w.sizes.length > 1 && <button onClick={() => onChange(placed.map((x) => (x.id === p.id ? { ...x, size: nextSize } : x)))} aria-label={`${w.title}: mudar tamanho, agora ${SIZES[p.size].label}`}>{SIZES[p.size].label}</button>}
                  <button onClick={() => onHide(p.id)} aria-label={`Esconder ${w.title}`}>Esconder</button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
