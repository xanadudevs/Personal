"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import NovaIorqueNeve from "@/components/NovaIorqueNeve";
import { CATEGORIES, TRIP_TYPES, type Idea, type TripItemView, type TripView, type ViagensData } from "@/lib/viagens";

// O que levar em cada viagem. O dono entra com a chave das outras apps; os
// acompanhantes com o link pessoal (/viagens?v=CHAVE), só para essa viagem.

const KEY_TOKEN = "miudos:token";
const KEY_GUEST = "viagens:chave";
const EVERYONE = "todos";
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

type Auth = { token: string } | { key: string };
type Api = (method: string, path: string, body?: unknown) => Promise<any>;
type NewItem = Omit<TripItemView, "id">;

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k) || "";
    } catch {
      return "";
    }
  },
  set: (k: string, v: string) => {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    } catch {}
  },
};
const message = (e: unknown) => (e instanceof TypeError ? "Sem ligação. Tenta outra vez." : e instanceof Error ? e.message : "Erro");
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

const day = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
function dates(t: TripView) {
  if (!t.startDate) return t.whenLabel;
  return `${day(t.startDate)}${t.endDate ? ` a ${day(t.endDate)}` : ""} de ${(t.endDate ?? t.startDate).slice(0, 4)}`;
}
const FULL_MONTHS = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
// Sem datas, conta até ao início do mês escrito na viagem ("Janeiro de 2027").
function countdown(t: TripView): { days: number; text: string } | null {
  let start = t.startDate;
  let month = "";
  if (!start) {
    const [, name, year] = norm(t.whenLabel).match(/^([a-z]+) (?:de )?(\d{4})$/) ?? [];
    const m = FULL_MONTHS.indexOf(name);
    if (m < 0) return null;
    month = t.whenLabel.trim().split(" ")[0].toLowerCase();
    start = `${year}-${String(m + 1).padStart(2, "0")}-01`;
  }
  const n = new Date();
  const [y, m, d] = start.split("-").map(Number);
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
  if (days < 0) return null;
  if (month) return { days, text: days > 1 ? `Faltam ${days} dias para ${month}` : days === 1 ? `Amanhã já é ${month}` : `Já é ${month}` };
  return { days, text: days > 1 ? `Faltam ${days} dias` : days === 1 ? "É amanhã" : "É hoje" };
}

const field = "w-full rounded-lg border border-[#b9b9b4] bg-white px-3 py-2.5 text-base";
const primary = "min-h-11 rounded-lg bg-[#191919] px-4 font-semibold text-white disabled:opacity-40";
const secondary = "min-h-11 rounded-lg border border-[#b9b9b4] bg-white px-4 font-semibold";

export default function ViagensApp() {
  const [auth, setAuth] = useState<Auth | null | undefined>(undefined); // undefined = a ler do dispositivo
  const [data, setData] = useState<ViagensData | null>(null);
  const [error, setError] = useState("");
  const [tripId, setTripId] = useState("");
  const [creating, setCreating] = useState(false);
  // Alterações em curso: uma leitura que se cruze com elas é ignorada.
  const pending = useRef(0);
  const version = useRef(0);

  useEffect(() => {
    const u = new URL(window.location.href);
    const token = u.searchParams.get("token");
    if (token) {
      store.set(KEY_TOKEN, token);
      u.searchParams.delete("token");
      window.history.replaceState(null, "", u.pathname + u.search);
    }
    const v = u.searchParams.get("v");
    const saved = store.get(KEY_TOKEN);
    if (v) {
      if (!saved) store.set(KEY_GUEST, v);
      setAuth({ key: v });
    } else if (saved) setAuth({ token: saved });
    else setAuth(store.get(KEY_GUEST) ? { key: store.get(KEY_GUEST) } : null);
  }, []);

  const api: Api = useCallback(
    async (method, path, body) => {
      const headers: Record<string, string> = body ? { "Content-Type": "application/json" } : {};
      if (auth && "key" in auth) headers["x-viagem-chave"] = auth.key;
      else if (auth) headers["x-miudos-token"] = auth.token;
      const res = await fetch(`/api/viagens${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        store.set(auth && "key" in auth ? KEY_GUEST : KEY_TOKEN, "");
        setAuth(null);
        setData(null);
      }
      if (!res.ok) throw new Error(json.error || "Erro no servidor");
      return json;
    },
    [auth],
  );

  const load = useCallback(async () => {
    if (pending.current) return;
    const v = version.current;
    try {
      const d = await api("GET", "");
      if (v === version.current) setData(d);
      setError("");
    } catch (e) {
      setError(message(e));
    }
  }, [api]);

  useEffect(() => {
    if (!auth) return;
    void load();
    const refresh = () => document.visibilityState === "visible" && void load();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [auth, load]);

  // Aplica já no ecrã (optimistic), grava e volta a ler. Devolve se gravou.
  const run = async (fn: () => Promise<unknown>, optimistic?: (d: ViagensData) => ViagensData) => {
    pending.current++;
    version.current++;
    if (optimistic) setData((d) => d && optimistic(d));
    let err = "";
    try {
      await fn();
    } catch (e) {
      err = message(e);
    }
    pending.current--;
    await load();
    if (err) setError(err);
    return !err;
  };

  if (auth === undefined) return null;
  if (!auth)
    return (
      <Gate
        error={error}
        onSubmit={(token) => {
          store.set(KEY_TOKEN, token);
          setError("");
          // Um link inválido no endereço voltaria a ser usado ao recarregar.
          window.history.replaceState(null, "", window.location.pathname);
          setAuth({ token });
        }}
      />
    );
  if (!data) return <p className="p-6 text-[#5c5c58]">{error || "A carregar…"}</p>;

  const trip = data.trips.find((t) => t.id === tripId) ?? data.trips[0];
  return (
    <div className="text-[#191919]">
      {trip ? (
        <Trip
          key={trip.id}
          trip={trip}
          data={data}
          error={error}
          api={api}
          run={run}
          onSelect={setTripId}
          onNew={() => setCreating(true)}
        />
      ) : (
        <main className="mx-auto max-w-2xl space-y-4 p-6">
          {data.isOwner && <AppTabs />}
          <h1 className="text-3xl font-extrabold">Viagens</h1>
          <p>Ainda não há viagens.</p>
          {data.isOwner && (
            <button className={primary} onClick={() => setCreating(true)}>
              Nova viagem
            </button>
          )}
        </main>
      )}
      {creating && (
        <NewTrip
          known={Array.from(new Set(["Mariana", ...data.trips.flatMap((t) => t.people.filter((p) => p.kind === "adulto").map((p) => p.name))]))}
          onClose={() => setCreating(false)}
          onSave={(body) =>
            run(async () => {
              const { id } = await api("POST", "", body);
              setTripId(id);
              setCreating(false);
            })
          }
        />
      )}
    </div>
  );
}

// Só para o dono: os links pessoais não dão acesso às outras apps.
function AppTabs() {
  const tab = "flex min-h-11 items-center border-b-4 px-1 font-semibold";
  return (
    <nav aria-label="Apps" className="mb-3 flex gap-5">
      <a href="/viagens" aria-current="page" className={`${tab} border-current`}>
        Viagens
      </a>
      <a href="/" className={`${tab} border-transparent`}>
        Miúdos
      </a>
    </nav>
  );
}

function Gate({ error, onSubmit }: { error: string; onSubmit: (token: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mx-auto max-w-md space-y-3 px-5 pt-14 text-[#191919]"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
    >
      <h1 className="text-3xl font-extrabold">Viagens</h1>
      {error && <p className="text-red-700">{error}</p>}
      <p className="text-[#5c5c58]">Se te enviaram um link, abre-o outra vez. Se a app é tua, usa a chave de acesso.</p>
      <input aria-label="Chave de acesso" type="password" className={field} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Chave de acesso" />
      <button className={`${primary} w-full`}>Entrar</button>
    </form>
  );
}

function Trip({
  trip,
  data,
  error,
  api,
  run,
  onSelect,
  onNew,
}: {
  trip: TripView;
  data: ViagensData;
  error: string;
  api: Api;
  run: (fn: () => Promise<unknown>, optimistic?: (d: ViagensData) => ViagensData) => Promise<boolean>;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const [tab, setTab] = useState(trip.meId);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [sheet, setSheet] = useState<"partilhar" | "viagem" | null>(null);
  const [editing, setEditing] = useState<TripItemView | null>(null);
  const [removed, setRemoved] = useState<TripItemView | null>(null);

  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 7000);
    return () => clearTimeout(t);
  }, [removed]);

  const personId = tab === EVERYONE ? null : tab;
  const mine = tab === trip.meId;
  const listOf = (id: string | null) => trip.items.filter((i) => i.personId === id);
  const list = listOf(personId);
  const done = list.filter((i) => i.done).length;
  const names = new Set(list.map((i) => norm(i.name)));
  const ideas = data.ideas.filter((i) => !names.has(norm(i.name)) && (!i.private || mine));
  const base = `/${trip.id}/itens`;

  const patch = (fn: (items: TripItemView[]) => TripItemView[]) => (d: ViagensData) => ({
    ...d,
    trips: d.trips.map((t) => (t.id === trip.id ? { ...t, items: fn(t.items) } : t)),
  });
  const update = (id: string, body: Partial<NewItem>) =>
    run(() => api("PUT", `${base}/${id}`, body), patch((items) => items.map((i) => (i.id === id ? { ...i, ...body } : i))));
  const add = (item: NewItem) =>
    run(() => api("POST", base, item), patch((items) => [...items, { ...item, id: `novo-${Date.now()}` }]));
  const remove = async (item: TripItemView) => {
    setEditing(null);
    if (await run(() => api("DELETE", `${base}/${item.id}`), patch((items) => items.filter((i) => i.id !== item.id)))) setRemoved(item);
  };

  const tabs = [...trip.people.map((p) => ({ id: p.id, name: p.name })), { id: EVERYONE, name: trip.people.length > 1 ? "Em conjunto" : "Geral" }];
  const left = countdown(trip);
  const snowy = left !== null && /nova (iorque|york)|new york/.test(norm(trip.name));

  return (
    <>
      <header className={`relative pt-[env(safe-area-inset-top)] ${snowy ? "bg-[#14284b] text-white" : "bg-[#f7b900]"}`}>
        {snowy && <NovaIorqueNeve daysLeft={left.days} />}
        <div className={`relative mx-auto max-w-2xl px-4 pt-2 ${snowy ? "pb-[150px]" : "pb-4"}`}>
          {data.isOwner && <AppTabs />}
          {data.isOwner && (
            <div className="mb-4 flex items-center gap-2">
              <select
                aria-label="Viagem"
                className={`min-h-11 min-w-0 flex-1 truncate rounded-lg border px-2 text-base font-semibold ${snowy ? "border-white/50 bg-[#14284b] [color-scheme:dark]" : "border-[#191919]/40 bg-transparent"}`}
                value={trip.id}
                onChange={(e) => (e.target.value === "nova" ? onNew() : onSelect(e.target.value))}
              >
                {data.trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                <option value="nova">+ Nova viagem…</option>
              </select>
              {trip.people.some((p) => p.key) && (
                <button className={`min-h-11 rounded-lg px-4 font-semibold ${snowy ? "bg-[#f7b900] text-[#191919]" : "bg-[#191919] text-white"}`} onClick={() => setSheet("partilhar")}>
                  Partilhar
                </button>
              )}
            </div>
          )}
          <h1 className="break-words text-[40px] font-extrabold leading-none tracking-tight">{trip.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 font-medium">
            {[dates(trip), left?.text].filter(Boolean).join(" · ")}
            {data.isOwner && (
              <button className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setSheet("viagem")}>
                {trip.startDate ? "Editar" : "Pôr as datas"}
              </button>
            )}
          </p>
        </div>
        <div
          aria-hidden
          className="relative h-3 bg-white"
          style={{ backgroundImage: "conic-gradient(#191919 25%,transparent 0 50%,#191919 0 75%,transparent 0)", backgroundSize: "12px 12px" }}
        />
      </header>

      <nav aria-label="Listas" className="sticky top-0 z-[5] border-b border-[#dcdcd7] bg-white">
        <div className="mx-auto flex max-w-2xl overflow-x-auto px-2">
          {tabs.map((t) => {
            const l = listOf(t.id === EVERYONE ? null : t.id);
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                aria-pressed={on}
                onClick={() => setTab(t.id)}
                className={`min-h-[52px] flex-1 whitespace-nowrap border-b-4 px-3 ${on ? "border-[#191919] font-bold" : "border-transparent text-[#5c5c58]"}`}
              >
                {t.name}{" "}
                <span className="text-sm font-normal tabular-nums">
                  {l.filter((i) => i.done).length}/{l.length}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-2xl px-4 pb-44">
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-red-800">
            {error}
          </p>
        )}
        <div className="flex min-h-14 items-center justify-between gap-3 pt-2">
          <p className="font-semibold">{list.length === 0 ? "Lista vazia" : done === list.length ? "Está tudo pronto" : `Faltam ${list.length - done}`}</p>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[#191919]" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
            Só o que falta
          </label>
        </div>

        {CATEGORIES.map((c) => {
          const rows = list.filter((i) => i.category === c && !(onlyMissing && i.done));
          return (
            rows.length > 0 && (
              <section key={c} className="mb-5">
                <h2 className="border-b-2 border-[#191919] pb-1 text-lg font-bold">{c}</h2>
                <ul>
                  {rows.map((i) => (
                    <li key={i.id} className="flex items-center border-b border-[#e6e6e1]">
                      <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
                        <input
                          type="checkbox"
                          className="h-6 w-6 shrink-0 accent-[#191919]"
                          checked={i.done}
                          disabled={i.id.startsWith("novo-")}
                          onChange={() => void update(i.id, { done: !i.done })}
                        />
                        <span className={`min-w-0 break-words text-[17px] ${i.done ? "text-[#6e6e69] line-through" : ""}`}>{i.name}</span>
                        {i.private && <span className="shrink-0 rounded bg-[#ffe89a] px-1.5 py-0.5 text-[13px]">Só tu vês</span>}
                      </label>
                      <button
                        aria-label={`Editar ${i.name}`}
                        disabled={i.id.startsWith("novo-")}
                        onClick={() => setEditing(i)}
                        className="flex h-12 w-11 shrink-0 items-center justify-center text-[#5c5c58]"
                      >
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
                          <circle cx="5" cy="12" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="19" cy="12" r="2" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          );
        })}

        {ideas.length > 0 && (
          <Ideas ideas={ideas} onAdd={(i) => void add({ ...i, personId, done: false })} />
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-[6] border-t border-[#dcdcd7] bg-white pb-[env(safe-area-inset-bottom)]">
        {removed && (
          <div role="status" className="mx-auto flex max-w-2xl items-center justify-between gap-3 bg-[#191919] px-4 text-white">
            <span className="min-w-0 truncate">Tirado: {removed.name}</span>
            <button
              className="min-h-11 shrink-0 font-semibold text-[#f7b900]"
              onClick={() => {
                const { id: _id, ...item } = removed;
                setRemoved(null);
                void add(item);
              }}
            >
              Anular
            </button>
          </div>
        )}
        <AddBar
          key={tab}
          canHide={mine}
          listName={tabs.find((t) => t.id === tab)?.name ?? ""}
          exists={(n) => names.has(norm(n))}
          categoryOf={(n) => data.ideas.find((i) => norm(i.name) === norm(n))?.category}
          onAdd={(i) => add({ ...i, personId, done: false })}
        />
      </div>

      {editing && (
        <EditItem
          item={editing}
          canHide={editing.personId === trip.meId}
          onClose={() => setEditing(null)}
          onRemove={() => void remove(editing)}
          onSave={(body) => {
            setEditing(null);
            void update(editing.id, body);
          }}
        />
      )}
      {sheet === "partilhar" && <Share trip={trip} onClose={() => setSheet(null)} />}
      {sheet === "viagem" && (
        <EditTrip
          trip={trip}
          onClose={() => setSheet(null)}
          onSave={async (body) => {
            const ok = await run(() => api("PUT", `/${trip.id}`, body));
            if (ok) setSheet(null);
            return ok;
          }}
          onDelete={() => {
            if (confirm(`Apagar a viagem “${trip.name}”? O link partilhado deixa de funcionar.`)) {
              setSheet(null);
              void run(() => api("DELETE", `/${trip.id}`));
            }
          }}
        />
      )}
    </>
  );
}

function Ideas({ ideas, onAdd }: { ideas: Idea[]; onAdd: (i: Idea) => void }) {
  return (
    <details className="mt-8 rounded-xl bg-[#f3f3ef] px-4">
      <summary className="min-h-12 cursor-pointer py-3 font-bold">Outras ideias ({ideas.length})</summary>
      {CATEGORIES.map((c) => {
        const rows = ideas.filter((i) => i.category === c);
        return (
          rows.length > 0 && (
            <div key={c} className="pb-4">
              <h3 className="mb-2 text-[15px] text-[#5c5c58]">{c}</h3>
              <div className="flex flex-wrap gap-2">
                {rows.map((i) => (
                  <button key={i.name} onClick={() => onAdd(i)} className="min-h-11 rounded-lg border border-[#b9b9b4] bg-white px-3 text-left">
                    + {i.name}
                    {i.private && " (só tu vês)"}
                  </button>
                ))}
              </div>
            </div>
          )
        );
      })}
    </details>
  );
}

function AddBar({
  canHide,
  listName,
  exists,
  categoryOf,
  onAdd,
}: {
  canHide: boolean;
  listName: string;
  exists: (name: string) => boolean;
  categoryOf: (name: string) => string | undefined;
  onAdd: (i: Idea) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [hide, setHide] = useState(false);
  const [busy, setBusy] = useState(false);
  const repeated = name.trim() !== "" && exists(name);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || repeated || busy) return;
    setBusy(true);
    // Só limpa depois de gravar, para não perder o texto se falhar.
    if (await onAdd({ name: name.trim(), category: category || categoryOf(name) || "Outros", private: hide })) {
      setName("");
      setHide(false);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-2 px-4 py-3">
      <div className="flex gap-2">
        <input
          aria-label={`Acrescentar à lista ${listName}`}
          className={`${field} min-w-0 flex-1`}
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Acrescentar: ${listName}`}
          enterKeyHint="done"
        />
        <button className={primary} disabled={!name.trim() || repeated || busy}>
          Juntar
        </button>
      </div>
      {name.trim() &&
        (repeated ? (
          <p className="text-[15px]">Já está nesta lista.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <select aria-label="Categoria" className="min-h-11 rounded-lg border border-[#b9b9b4] bg-white px-2 text-base" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{categoryOf(name) ?? "Categoria"}</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            {canHide && (
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" className="h-5 w-5 accent-[#191919]" checked={hide} onChange={(e) => setHide(e.target.checked)} />
                Só eu vejo
              </label>
            )}
          </div>
        ))}
    </form>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-0 text-[#191919] backdrop:bg-black/50 sm:mb-auto sm:rounded-2xl"
    >
      <div className="space-y-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold">{title}</h2>
          <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={onClose}>
            Fechar
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const Label = ({ text, children }: { text: string; children: ReactNode }) => (
  <label className="block space-y-1 font-medium">
    <span>{text}</span>
    {children}
  </label>
);

function EditItem({
  item,
  canHide,
  onClose,
  onSave,
  onRemove,
}: {
  item: TripItemView;
  canHide: boolean;
  onClose: () => void;
  onSave: (body: Partial<NewItem>) => void;
  onRemove: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [hide, setHide] = useState(item.private);
  return (
    <Sheet title="Editar" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave({ name: name.trim(), category, ...(canHide ? { private: hide } : {}) });
        }}
      >
        <Label text="Nome">
          <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </Label>
        <Label text="Categoria">
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Label>
        {canHide && (
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[#191919]" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            Só eu vejo (não aparece aos outros)
          </label>
        )}
        <div className="flex gap-2">
          <button className={`${primary} flex-1`} disabled={!name.trim()}>
            Guardar
          </button>
          <button type="button" className={`${secondary} text-red-700`} onClick={onRemove}>
            Tirar da lista
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function Share({ trip, onClose }: { trip: TripView; onClose: () => void }) {
  const [copied, setCopied] = useState("");
  const send = async (id: string, url: string) => {
    if (navigator.share) {
      // Se cancelar a partilha, não faz nada.
      await navigator.share({ title: `Viagem: ${trip.name}`, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).then(() => setCopied(id), () => {});
  };
  return (
    <Sheet title="Partilhar" onClose={onClose}>
      <p>Cada link é pessoal: abre só esta viagem e deixa marcar, acrescentar e tirar coisas. O que marcaste como “Só tu vês” não aparece.</p>
      {trip.people.map((p) => {
        if (!p.key) return null;
        const url = `${window.location.origin}/viagens?v=${p.key}`;
        return (
          <div key={p.id} className="space-y-2">
            <Label text={p.name}>
              <input className={field} readOnly value={url} onFocus={(e) => e.target.select()} />
            </Label>
            <button className={`${primary} w-full`} onClick={() => void send(p.id, url)}>
              {copied === p.id ? "Link copiado" : `Enviar link: ${p.name}`}
            </button>
          </div>
        );
      })}
    </Sheet>
  );
}

type TripFields = { name: string; whenLabel: string; startDate: string; endDate: string };
const tripBody = (f: TripFields) => ({ ...f, startDate: f.startDate || null, endDate: f.endDate || null });

function TripInputs({ value, onChange }: { value: TripFields; onChange: (v: TripFields) => void }) {
  const set = (k: keyof TripFields) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <>
      <Label text="Destino">
        <input className={field} required maxLength={80} value={value.name} onChange={set("name")} />
      </Label>
      <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
        <Label text="Ida">
          <input type="date" className={field} value={value.startDate} onChange={set("startDate")} />
        </Label>
        <Label text="Volta">
          <input type="date" className={field} min={value.startDate || undefined} value={value.endDate} onChange={set("endDate")} />
        </Label>
      </div>
      {!value.startDate && (
        <Label text="Ou só a altura">
          <input className={field} maxLength={60} value={value.whenLabel} onChange={set("whenLabel")} placeholder="Agosto de 2027" />
        </Label>
      )}
    </>
  );
}

function EditTrip({
  trip,
  onClose,
  onSave,
  onDelete,
}: {
  trip: TripView;
  onClose: () => void;
  onSave: (body: unknown) => Promise<boolean>;
  onDelete: () => void;
}) {
  const [f, setF] = useState<TripFields>({ name: trip.name, whenLabel: trip.whenLabel, startDate: trip.startDate ?? "", endDate: trip.endDate ?? "" });
  const [failed, setFailed] = useState(false);
  return (
    <Sheet title="Viagem" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setFailed(!(await onSave(tripBody(f))));
        }}
      >
        <TripInputs value={f} onChange={setF} />
        {failed && <p className="text-red-700">Não foi possível guardar. Confirma as datas e a ligação.</p>}
        <button className={`${primary} w-full`}>Guardar</button>
        <button type="button" className="min-h-11 w-full text-red-700" onClick={onDelete}>
          Apagar viagem
        </button>
      </form>
    </Sheet>
  );
}

// Primeiro pergunta quem vai (cada um fica com a sua lista), depois o resto.
function NewTrip({ known, onClose, onSave }: { known: string[]; onClose: () => void; onSave: (body: unknown) => Promise<boolean> }) {
  const [f, setF] = useState<TripFields>({ name: "", whenLabel: "", startDate: "", endDate: "" });
  const [step, setStep] = useState<"quem" | "viagem">("quem");
  const [names, setNames] = useState(known);
  const [going, setGoing] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [kids, setKids] = useState(false);
  const [types, setTypes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const check = (label: string, on: boolean, toggle: () => void) => (
    <label key={label} className="flex min-h-11 items-center gap-2">
      <input type="checkbox" className="h-5 w-5 accent-[#191919]" checked={on} onChange={toggle} />
      {label}
    </label>
  );
  const everyone = ["Tu", ...going, ...(kids ? ["os gordos"] : [])];
  const summary = everyone.length > 1 ? `${everyone.slice(0, -1).join(", ")} e ${everyone[everyone.length - 1]}` : "Só tu";
  const flip = (n: string) => setGoing(going.includes(n) ? going.filter((x) => x !== n) : [...going, n]);
  const addOther = () => {
    const n = other.trim();
    if (!n) return;
    const same = names.find((x) => norm(x) === norm(n)) ?? n;
    if (!names.includes(same)) setNames([...names, same]);
    if (!going.includes(same)) setGoing([...going, same]);
    setOther("");
  };

  if (step === "quem") {
    const choice = (label: string, on: boolean, toggle: () => void) => (
      <button
        key={label}
        type="button"
        aria-pressed={on}
        onClick={toggle}
        className={`min-h-12 rounded-lg border-2 px-4 text-[17px] font-semibold ${on ? "border-[#191919] bg-[#f7b900]" : "border-[#b9b9b4] bg-white"}`}
      >
        {on && "✓ "}
        {label}
      </button>
    );
    return (
      <Sheet key="quem" title="Quem vai?" onClose={onClose}>
        <p>Além de ti. Cada pessoa fica com a sua lista.</p>
        <div className="flex flex-wrap gap-2">
          {names.map((n) => choice(n, going.includes(n), () => flip(n)))}
          {choice("Os gordos", kids, () => setKids(!kids))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addOther();
          }}
        >
          <input aria-label="Outra pessoa" className={`${field} min-w-0 flex-1`} maxLength={80} value={other} onChange={(e) => setOther(e.target.value)} placeholder="Outra pessoa" />
          <button className={secondary} disabled={!other.trim()}>
            Juntar
          </button>
        </form>
        <button
          type="button"
          className={`${primary} w-full`}
          onClick={() => {
            addOther(); // nome escrito mas ainda não junto
            setStep("viagem");
          }}
        >
          {everyone.length > 1 || other.trim() ? "Continuar" : "Vou só eu"}
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet key="viagem" title="Nova viagem" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const ok = await onSave({ ...tripBody(f), companions: going, kids, types });
          setBusy(false);
          setFailed(!ok);
        }}
      >
        <p className="flex flex-wrap items-center gap-x-3">
          Vão: {summary}
          <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setStep("quem")}>
            Mudar
          </button>
        </p>
        <TripInputs value={f} onChange={setF} />
        <fieldset>
          <legend className="font-medium">Como é a viagem</legend>
          <div className="grid grid-cols-2 gap-x-3">
            {Object.entries(TRIP_TYPES).map(([id, label]) =>
              check(label, types.includes(id), () => setTypes(types.includes(id) ? types.filter((t) => t !== id) : [...types, id])),
            )}
          </div>
        </fieldset>
        {failed && <p className="text-red-700">Não foi possível criar. Confirma as datas e a ligação.</p>}
        <button className={`${primary} w-full`} disabled={busy}>
          Criar lista
        </button>
      </form>
    </Sheet>
  );
}
