"use client";

import { useMemo, useState } from "react";
import { addDays, diffDays } from "@/lib/casa";
import { allRecipes, packRecipe, sameName, type Recipe } from "@/lib/receitas";
import type { Size } from "./widgets";
import { Head, Plus } from "./parts";
import { Shell } from "./shell";
import { shortDate, useCasa } from "./shared";

const time = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ""}` : `${min} min`);

function RecipeRow({ r }: { r: Recipe }) {
  const { open } = useCasa();
  return (
    <li>
      <button className="recipe" onClick={() => open({ t: "receita", title: r.title })}>
        <b>{r.title}</b>
        {r.min > 0 && <small>{time(r.min)}</small>}
      </button>
    </li>
  );
}

// Todos os dias começa numa receita diferente, para dar ideias.
export function Receitas({ size }: { size: Size }) {
  const { data, today, open } = useCasa();
  const all = useMemo(() => allRecipes(data.items), [data.items]);
  const n = Math.min(size === "A" || size === "G" ? 6 : 2, all.length);
  const start = (diffDays(today, "2026-01-01") * n) % all.length;
  return (
    <>
      <Head title="Receitas" onOpen={() => open({ t: "receitas" })} extra={<Plus label="Nova receita" onClick={() => open({ t: "receita-editar" })} />} />
      <ul className="rows">{Array.from({ length: n }, (_, i) => all[(start + i) % all.length]).map((r) => <RecipeRow key={r.title} r={r} />)}</ul>
    </>
  );
}

export function RecipeList({ onClose }: { onClose: () => void }) {
  const { data, open } = useCasa();
  const [q, setQ] = useState("");
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rows = allRecipes(data.items).filter((r) => plain([r.title, ...r.ingredients].join(" ")).includes(plain(q.trim())));
  return (
    <Shell title="Receitas" onClose={onClose} actions={<button className="btn main" onClick={() => open({ t: "receita-editar" })}>Nova receita</button>}>
      <div className="quick"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar receita ou ingrediente" aria-label="Procurar receita ou ingrediente" /></div>
      <ul className="rows">{rows.map((r) => <RecipeRow key={r.id ?? r.title} r={r} />)}</ul>
      {rows.length === 0 && <p className="empty">Nenhuma receita com isso.</p>}
    </Shell>
  );
}

export function RecipeView({ title, onClose }: { title: string; onClose: () => void }) {
  const { data, today, add, update, open } = useCasa();
  const r = allRecipes(data.items).find((x) => sameName(x.title, title));
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (!r) return <Shell title={title} onClose={onClose}><p className="empty">Esta receita já não existe.</p></Shell>;

  const onList = (x: string) => data.items.some((i) => i.kind === "COMPRA" && !i.done && sameName(i.title, x));
  const dinner = (d: string) => data.items.find((i) => i.kind === "REFEICAO" && i.date === d);
  const available = r.ingredients.filter((x) => !onList(x));
  const chosen = available.filter((x) => missing.includes(x));
  const buy = chosen.length ? chosen : available;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  return (
    <Shell title={r.title} onClose={onClose} actions={<button className="btn" onClick={() => open({ t: "receita-editar", title: r.title })}>Editar</button>}>
      {r.min > 0 && <p className="empty">{time(r.min)}{!r.id && ", para 4 pessoas"}</p>}
      {r.ingredients.length > 0 && (
        <section>
          <h3>Ingredientes</h3>
          <p className="empty">Toca no que falta em casa.</p>
          <ul className="ingredients">
            {r.ingredients.map((x, k) => (
              <li key={k}>
                <button
                  aria-pressed={chosen.includes(x)}
                  disabled={onList(x)}
                  onClick={() => setMissing(missing.includes(x) ? missing.filter((m) => m !== x) : [...missing, x])}
                >
                  {x}{onList(x) && <small> já nas compras</small>}
                </button>
              </li>
            ))}
          </ul>
          <button
            className="btn"
            disabled={busy || !available.length}
            onClick={() => run(async () => {
              await Promise.all(Array.from(new Set(buy)).map((x) => add({ kind: "COMPRA", title: x })));
              setMissing([]);
            })}
          >
            {!available.length ? "Está tudo nas compras" : chosen.length ? `Juntar ${chosen.length} às compras` : "Juntar tudo às compras"}
          </button>
        </section>
      )}
      {r.steps.length > 0 && (
        <section>
          <h3>Como se faz</h3>
          <ol className="steps">{r.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
        </section>
      )}
      <section>
        <h3>Pôr num jantar</h3>
        <div className="nights">
          {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => {
            const meal = dinner(d);
            const here = !!meal && sameName(meal.title, r.title);
            return (
              <button key={d} aria-pressed={here} disabled={busy || here} onClick={() => run(() => (meal ? update(meal.id, { title: r.title }) : add({ kind: "REFEICAO", title: r.title, date: d })))}>
                <b>{d === today ? "Hoje" : shortDate(d)}</b>
                <small>{here ? "É este o jantar" : meal ? `Trocar ${meal.title}` : "Livre"}</small>
              </button>
            );
          })}
        </div>
      </section>
    </Shell>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
export function RecipeForm({ title, onClose, onRenamed }: { title?: string; onClose: () => void; onRenamed: (title: string | null) => void }) {
  const { data, add, update, remove } = useCasa();
  const [r] = useState(() => (title ? allRecipes(data.items).find((x) => sameName(x.title, title)) : undefined));
  const [f, setF] = useState({ title: r?.title ?? "", min: r?.min ? String(r.min) : "", ingredients: r?.ingredients.join("\n") ?? "", steps: r?.steps.join("\n") ?? "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const name = f.title.trim();
  const taken = allRecipes(data.items).some((x) => sameName(x.title, name) && !(r && sameName(r.title, name)));
  const notes = packRecipe({ min: Math.min(999, Math.max(0, Math.round(Number(f.min)) || 0)), ingredients: lines(f.ingredients), steps: lines(f.steps) });
  const long = notes.length > 6000;
  const act = async (fn: () => Promise<boolean>, next: string | null) => {
    setBusy(true);
    if (await fn()) onRenamed(next);
    else setBusy(false);
  };
  return (
    <Shell title={r ? "Editar receita" : "Nova receita"} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void act(() => (r?.id ? update(r.id, { title: name, notes }) : add({ kind: "RECEITA", title: name, notes })), name);
        }}
      >
        <div className="cols">
          <label>Nome<input value={f.title} onChange={set("title")} required maxLength={200} autoFocus={!r} /></label>
          <label>Minutos (opcional)<input value={f.min} onChange={set("min")} type="number" min={1} max={999} inputMode="numeric" /></label>
        </div>
        <label>Ingredientes, um por linha<textarea value={f.ingredients} onChange={set("ingredients")} rows={6} /></label>
        <label>Passos, um por linha<textarea value={f.steps} onChange={set("steps")} rows={6} /></label>
        {taken && <p className="late">Já há uma receita com este nome.</p>}
        {long && <p className="late">A receita está muito comprida. Encurta os passos.</p>}
        <div className="split">
          {r?.id && (
            <button type="button" className="btn danger" disabled={busy} onClick={() => act(() => remove(r.id!), r.isBase ? r.title : null)}>
              {r.isBase ? "Repor original" : "Apagar"}
            </button>
          )}
          <button className="btn main" disabled={busy || !name || taken || long}>Guardar</button>
        </div>
      </form>
    </Shell>
  );
}
