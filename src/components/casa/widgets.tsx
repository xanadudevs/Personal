"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { addDays, diffDays, entriesBetween, fiscalDates, isFiscalDone, schoolBreaks, weekday, type CasaData, type Entry } from "@/lib/casa";
import { allRecipes, sameName } from "@/lib/receitas";
import { Head, Plus } from "./parts";
import { Receitas } from "./receitas";
import {
  MONTHS, WD, WHO, dueLabel, longDate, money, nextSwap, openPayments, rangeLabel, shortDate, sortedItems, until, useCasa, whoOn, type AppPath,
} from "./shared";

// Tamanhos em quadrados da grelha: largura x altura.
export type Size = "P" | "M" | "A" | "G";
export const SIZES: Record<Size, { w: number; h: number; label: string }> = {
  P: { w: 1, h: 1, label: "Pequeno" },
  M: { w: 2, h: 1, label: "Largo" },
  A: { w: 1, h: 2, label: "Alto" },
  G: { w: 2, h: 2, label: "Grande" },
};
type Props = { size: Size };
export interface WidgetDef {
  title: string;
  sizes: Size[]; // o primeiro é o tamanho inicial
  Body: (p: Props) => ReactNode;
}

const tall = (s: Size) => SIZES[s].h === 2;

export function Check({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button className="check" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}>
      <span>{on && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5" /></svg>}</span>
    </button>
  );
}
const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;
const More = ({ n, onClick }: { n: number; onClick: () => void }) =>
  n > 0 ? <button className="more" onClick={onClick}>Mais {n}</button> : null;

// ---- Miúdos ---------------------------------------------------------------
function Miudos({ size }: Props) {
  const { data, today, open } = useCasa();
  const m = data.miudos;
  const who = whoOn(m, today);
  const swap = nextSwap(m, today);
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const go = () => open({ t: "app", path: "/", title: "Miúdos" });
  return (
    <div className={`hero who-${who === "?" ? "x" : who}`}>
      <Head title="Miúdos" onOpen={go} />
      <button className="hero-main" onClick={go}>
        <strong>{WHO[who]}</strong>
        <span>{swap ? `${WHO[whoOn(m, swap)]} a partir de ${diffDays(swap, today) === 1 ? "amanhã" : shortDate(swap)}` : "Sem trocas marcadas"}</span>
      </button>
      {size === "M" && (
        <div className="strip">
          {strip.map((d) => (
            <button key={d} className={`sd who-${whoOn(m, d) === "?" ? "x" : whoOn(m, d)}`} onClick={() => open({ t: "dia", date: d })} aria-label={`${longDate(d)}: ${WHO[whoOn(m, d)]}`}>
              <i>{WD[weekday(d)][0]}</i>
              <b>{Number(d.slice(8))}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Calendário -----------------------------------------------------------
export function Month({ big }: { big?: boolean }) {
  const { data, today, open } = useCasa();
  const [ym, setYm] = useState(today.slice(0, 7));
  const first = `${ym}-01`;
  const start = addDays(first, -((weekday(first) + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weeks = days[35].slice(0, 7) === ym ? 6 : 5;
  const entries = useMemo(() => entriesBetween(data, start, addDays(start, 41)), [data, start]);
  const move = (n: number) => {
    const [y, m] = ym.split("-").map(Number);
    setYm(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  };
  return (
    <>
      <Head
        title={`${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`}
        onOpen={big ? undefined : () => open({ t: "calendario" })}
        extra={
          <div className="nav">
            {ym !== today.slice(0, 7) && <button onClick={() => setYm(today.slice(0, 7))}>Hoje</button>}
            <button onClick={() => move(-1)} aria-label="Mês anterior"><svg viewBox="0 0 8 14"><path d="M7 1L1 7l6 6" /></svg></button>
            <button onClick={() => move(1)} aria-label="Mês seguinte"><svg viewBox="0 0 8 14"><path d="M1 1l6 6-6 6" /></svg></button>
          </div>
        }
      />
      <div className={`month ${big ? "big" : ""}`} style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(0, 1fr))` }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="wd">{WD[d]}</span>)}
        {days.slice(0, weeks * 7).map((d) => {
          const list = entries.get(d) ?? [];
          const who = whoOn(data.miudos, d);
          const holiday = data.miudos.holidays[d];
          return (
            <button
              key={d}
              className={`day who-${who === "?" ? "x" : who} ${d.slice(0, 7) !== ym ? "out" : ""} ${d === today ? "today" : ""} ${holiday ? "holiday" : ""}`}
              onClick={() => open({ t: "dia", date: d })}
              aria-label={`${longDate(d)}, ${WHO[who]}, ${list.length === 1 ? "1 coisa" : `${list.length} coisas`}`}
            >
              <b>{Number(d.slice(8))}</b>
              {big ? (
                <span className="lines">
                  {list.slice(0, 3).map((e) => <i key={e.key} className={`t-${e.type} ${e.done ? "done" : ""}`}>{e.time ? `${e.time} ` : ""}{e.title}</i>)}
                  {list.length > 3 && <em>mais {list.length - 3}</em>}
                </span>
              ) : (
                <span className="dots">{Array.from(new Set(list.filter((e) => !e.done).map((e) => e.type))).slice(0, 4).map((t) => <i key={t} className={`t-${t}`} />)}</span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ---- A seguir -------------------------------------------------------------
function Agenda({ size }: Props) {
  const { data, today, open } = useCasa();
  const rows = useMemo(() => {
    const seen = new Set<string>();
    const map = entriesBetween(data, today, addDays(today, 30));
    const out: { day: string; e: Entry }[] = [];
    for (const day of Array.from(map.keys()).sort()) {
      for (const e of map.get(day)!) {
        // Uma viagem ou evento de vários dias aparece só no primeiro.
        const id = `${e.key}|${addDays(day, -1)}`;
        seen.add(`${e.key}|${day}`);
        if (e.done || seen.has(id)) continue;
        out.push({ day, e });
      }
    }
    return out;
  }, [data, today]);
  const max = tall(size) ? 6 : 2;
  return (
    <>
      <Head title="A seguir" onOpen={() => open({ t: "calendario" })} extra={<Plus label="Novo evento" onClick={() => open({ t: "item", item: { kind: "EVENTO", date: today } })} />} />
      {rows.length === 0 && <Empty>Nada marcado nos próximos 30 dias.</Empty>}
      <ul className="rows">
        {rows.slice(0, max).map(({ day, e }) => (
          <li key={day + e.key}>
            <button className="agenda" onClick={() => open({ t: "dia", date: day })}>
              <i className={`bar t-${e.type}`} />
              <span>
                <b>{e.title}</b>
                <small>{diffDays(day, today) < 2 ? until(day, today) : shortDate(day)}{e.time && `, ${e.time}`}{e.person && e.person !== "Todos" && ` · ${e.person}`}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// ---- Contas ---------------------------------------------------------------
function PayRow({ p }: { p: CasaData["payments"][number] }) {
  const { today, hideMoney, togglePayment } = useCasa();
  const late = p.dueDate < today;
  return (
    <li className="row">
      <Check on={p.paid} label={`Marcar ${p.name} como pago`} onClick={() => togglePayment(p)} />
      <span className="grow">
        <b>{p.name}</b>
        <small className={late ? "late" : ""}>{dueLabel(p.dueDate, today)}</small>
      </span>
      {p.cents != null && !hideMoney && <span className="amount">{money(p.cents)}</span>}
    </li>
  );
}
function Contas({ size }: Props) {
  const { data, today, hideMoney, open } = useCasa();
  const rows = openPayments(data, today);
  const total = rows.reduce((s, p) => s + (p.cents ?? 0), 0);
  const go = () => open({ t: "app", path: "/pagamentos", title: "Pagamentos" });
  const max = tall(size) ? 5 : 2;
  return (
    <>
      <Head title="Contas" onOpen={go} />
      {rows.length === 0 ? <Empty>{data.payments.length ? "Está tudo pago." : "Ainda não há pagamentos. Toca em Contas para os criar."}</Empty> : null}
      <ul className="rows">{rows.slice(0, max).map((p) => <PayRow key={p.obligationId + p.dueDate} p={p} />)}</ul>
      {tall(size) && rows.length > 0 && (
        <p className="foot">Próximos 12 meses <b>{hideMoney ? "••••" : money(total)}</b></p>
      )}
    </>
  );
}

// ---- Impostos -------------------------------------------------------------
export function useTaxRows() {
  const { data, today } = useCasa();
  const y = Number(today.slice(0, 4));
  const taxes = openPayments(data, today).filter((p) => p.category === "Impostos").map((p) => ({ date: p.dueDate, p, f: null }));
  const dates = [y, y + 1].flatMap(fiscalDates).filter((f) => f.date >= today).map((f) => ({ date: f.date, p: null, f }));
  return [...taxes, ...dates].sort((a, b) => a.date.localeCompare(b.date));
}
export function TaxRow({ r }: { r: ReturnType<typeof useTaxRows>[number] }) {
  const { data, today, toggleFiscal } = useCasa();
  if (r.p) return <PayRow p={r.p} />;
  const f = r.f!;
  const on = isFiscalDone(data, f);
  return (
    <li className={`row ${on ? "done" : ""}`}>
      <Check on={on} label={`Marcar "${f.title}" como feito`} onClick={() => toggleFiscal(f.id, f.date)} />
      <span className="grow">
        <b>{f.title}</b>
        <small>{dueLabel(f.date, today)}</small>
      </span>
    </li>
  );
}
function Impostos({ size }: Props) {
  const { data, open } = useCasa();
  const rows = useTaxRows().filter((r) => !r.f || !isFiscalDone(data, r.f));
  return (
    <>
      <Head title="Impostos" onOpen={() => open({ t: "impostos" })} />
      <ul className="rows">{rows.slice(0, tall(size) ? 6 : 2).map((r) => <TaxRow key={r.date + (r.f?.id ?? r.p!.obligationId)} r={r} />)}</ul>
    </>
  );
}

// ---- Férias ---------------------------------------------------------------
function Ferias({ size }: Props) {
  const { data, today, open } = useCasa();
  const trips = data.trips.filter((t) => (t.endDate ?? t.startDate ?? "9999") >= today).sort((a, b) => (a.startDate ?? "9998").localeCompare(b.startDate ?? "9998"));
  const trip = trips[0];
  const go = () => open({ t: "app", path: "/viagens", title: "Viagens" });
  const holidays = Object.entries(data.miudos.holidays).filter(([d]) => d >= today).sort().map(([d, label]) => ({ from: d, to: d, label }));
  const next = [...schoolBreaks(data.miudos, today), ...holidays].sort((a, b) => a.from.localeCompare(b.from));
  const side = size === "P" ? 0 : tall(size) ? 4 : 2;
  return (
    <>
      <Head title="Férias" onOpen={go} />
      <div className="ferias">
        {trip ? (
          <button className="trip" onClick={go}>
            {trip.startDate ? (
              <strong>{trip.startDate <= today ? "Boa viagem" : diffDays(trip.startDate, today)}{trip.startDate > today && <em>{diffDays(trip.startDate, today) === 1 ? "dia" : "dias"}</em>}</strong>
            ) : null}
            <b>{trip.name}</b>
            <small>{trip.startDate ? rangeLabel(trip.startDate, trip.endDate) : trip.whenLabel || "Sem datas"}</small>
            {trip.total > 0 && (
              <span className="pack">
                <progress max={trip.total} value={trip.done} aria-label="Mala" />
                <small>Mala: {trip.done} de {trip.total}</small>
              </span>
            )}
          </button>
        ) : (
          <Empty>Sem viagens marcadas.</Empty>
        )}
        {side > 0 && (
          <ul className="breaks">
            {next.slice(0, side).map((r) => (
              <li key={r.from + r.label}>
                <button onClick={() => open({ t: "dia", date: r.from < today ? today : r.from })}>
                  <b>{r.label}</b>
                  <small>{r.from === r.to ? shortDate(r.from) : rangeLabel(r.from, r.to)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

// ---- Tarefas, compras e recados -------------------------------------------
export function QuickAdd({ kind, placeholder }: { kind: string; placeholder: string }) {
  const { add } = useCasa();
  const [v, setV] = useState("");
  return (
    <form
      className="quick"
      onSubmit={async (e) => {
        e.preventDefault();
        const title = v.trim();
        if (!title) return;
        setV("");
        if (!(await add({ kind, title }))) setV(title);
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={200} enterKeyHint="done" />
      {v.trim() && <button>Juntar</button>}
    </form>
  );
}
export function ItemRow({ i }: { i: CasaData["items"][number] }) {
  const { today, toggleItem, open } = useCasa();
  const meta = [i.date && (diffDays(i.date, today) > 30 ? dueLabel(i.date, today) : until(i.date, today)), i.person && i.person !== "Todos" && i.person].filter(Boolean).join(" · ");
  return (
    <li className={`row ${i.done ? "done" : ""}`}>
      <Check on={i.done} label={`${i.done ? "Desmarcar" : "Marcar"} ${i.title}`} onClick={() => toggleItem(i)} />
      <button className="grow" onClick={() => open({ t: "item", item: i })}>
        <b>{i.title}</b>
        {meta && <small className={!i.done && i.date && i.date < today ? "late" : ""}>{meta}</small>}
      </button>
    </li>
  );
}
function List({ size, kind, title, placeholder, empty }: Props & { kind: "TAREFA" | "COMPRA"; title: string; placeholder: string; empty: string }) {
  const { data, open } = useCasa();
  const rows = sortedItems(data, kind).filter((i) => !i.done);
  const max = tall(size) ? 5 : 1;
  const all = () => open({ t: "lista", kind });
  return (
    <>
      <Head title={title} onOpen={all} extra={rows.length > max ? <More n={rows.length - max} onClick={all} /> : undefined} />
      {rows.length === 0 && <Empty>{empty}</Empty>}
      <ul className="rows">{rows.slice(0, max).map((i) => <ItemRow key={i.id} i={i} />)}</ul>
      <QuickAdd kind={kind} placeholder={placeholder} />
    </>
  );
}
const Tarefas = (p: Props) => <List {...p} kind="TAREFA" title="Tarefas" placeholder="Nova tarefa" empty="Nada por fazer." />;
const Compras = (p: Props) => <List {...p} kind="COMPRA" title="Compras" placeholder="O que falta?" empty="A lista está vazia." />;

function Recados({ size }: Props) {
  const { data, open } = useCasa();
  const rows = sortedItems(data, "RECADO").reverse();
  return (
    <>
      <Head title="Recados" onOpen={() => open({ t: "lista", kind: "RECADO" })} extra={<Plus label="Novo recado" onClick={() => open({ t: "item", item: { kind: "RECADO" } })} />} />
      {rows.length === 0 && <Empty>Deixa aqui um recado para a família.</Empty>}
      <ul className="notes">
        {rows.slice(0, tall(size) ? 4 : 1).map((i) => (
          <li key={i.id}><button onClick={() => open({ t: "item", item: i })}><b>{i.title}</b>{i.person && <small>Para {i.person}</small>}</button></li>
        ))}
      </ul>
    </>
  );
}

// ---- Jantares -------------------------------------------------------------
export function DinnerInput({ date }: { date: string }) {
  const { data, add, update, remove } = useCasa();
  const meal = data.items.find((i) => i.kind === "REFEICAO" && i.date === date);
  const saved = meal?.title ?? "";
  const [v, setV] = useState(saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setV(saved), [saved]);
  const save = async () => {
    const title = v.trim();
    if (busy || title === saved) return;
    setBusy(true);
    const ok = await (meal ? (title ? update(meal.id, { title }) : remove(meal.id)) : add({ kind: "REFEICAO", title, date }));
    if (!ok) setV(saved);
    setBusy(false);
  };
  return (
    <input value={v} disabled={busy} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} placeholder="Por decidir" aria-label={`Jantar de ${longDate(date)}`} maxLength={200} enterKeyHint="done" />
  );
}
// Se o jantar tiver receita, abre-a.
export function RecipeLink({ date }: { date: string }) {
  const { data, open } = useCasa();
  const meal = data.items.find((i) => i.kind === "REFEICAO" && i.date === date);
  const r = meal && allRecipes(data.items).find((x) => sameName(x.title, meal.title));
  return r ? <button className="more" onClick={() => open({ t: "receita", title: r.title })} aria-label={`Ver a receita: ${r.title}`}>Receita</button> : null;
}
export function Dinners({ n }: { n: number }) {
  const { data, today } = useCasa();
  return (
    <ul className="dinners">
      {Array.from({ length: n }, (_, i) => addDays(today, i)).map((d) => (
        <li key={d}>
          <span className={`who-${whoOn(data.miudos, d) === "?" ? "x" : whoOn(data.miudos, d)}`} title={WHO[whoOn(data.miudos, d)]}>{d === today ? "hoje" : WD[weekday(d)]}</span>
          <DinnerInput date={d} />
          <RecipeLink date={d} />
        </li>
      ))}
    </ul>
  );
}
function Jantares({ size }: Props) {
  const { open } = useCasa();
  return (
    <div className={size === "M" ? "dinners-2" : undefined}>
      <Head title="Jantares" onOpen={() => open({ t: "jantares" })} />
      <Dinners n={size === "P" ? 2 : size === "M" ? 4 : 6} />
    </div>
  );
}

// ---- Tempo (Open-Meteo, sem chave; só envia as coordenadas de Lisboa) ------
const PLACE = { name: "Lisboa", lat: 38.72, lon: -9.14 };
interface Weather {
  at: number;
  now: number;
  code: number;
  days: { date: string; max: number; min: number; rain: number }[];
}
const sky = (c: number) =>
  c === 0 ? "Céu limpo" : c <= 2 ? "Algumas nuvens" : c === 3 ? "Encoberto" : c <= 48 ? "Nevoeiro" : c <= 57 ? "Chuvisco" : c <= 67 ? "Chuva" : c <= 77 ? "Neve" : c <= 82 ? "Aguaceiros" : c <= 86 ? "Neve" : "Trovoada";
function Tempo({ size }: Props) {
  const { today } = useCasa();
  const [w, setW] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cached: Weather | null = null;
    try {
      cached = JSON.parse(localStorage.getItem("casa:tempo") || "null");
    } catch {}
    if (cached && Date.now() - cached.at < 3 * 3600000) setW(cached);
    const load = async () => {
      try {
        const r = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FLisbon&forecast_days=5`,
          { referrerPolicy: "no-referrer" },
        );
        if (!r.ok) throw new Error();
        const j = await r.json();
        const next: Weather = {
          at: Date.now(),
          now: Math.round(j.current.temperature_2m),
          code: j.current.weather_code,
          days: j.daily.time.map((date: string, i: number) => ({
            date,
            max: Math.round(j.daily.temperature_2m_max[i]),
            min: Math.round(j.daily.temperature_2m_min[i]),
            rain: j.daily.precipitation_probability_max[i] ?? 0,
          })),
        };
        setW(next);
        setFailed(false);
        try {
          localStorage.setItem("casa:tempo", JSON.stringify(next));
        } catch {}
      } catch {
        setFailed(true);
      }
    };
    void load();
    const t = setInterval(load, 30 * 60000);
    return () => clearInterval(t);
  }, []);
  const day = w?.days.find((d) => d.date === today);
  return (
    <>
      <Head title={PLACE.name} />
      {!w || !day ? (
        <Empty>{failed ? "Sem previsão neste momento." : "A ver o tempo…"}</Empty>
      ) : (
        <div className="tempo">
          <div>
            <strong>{w.now}°</strong>
            <span><b>{sky(w.code)}</b><small>{day.min}° a {day.max}°, chuva {day.rain}%</small></span>
          </div>
          {size === "M" && (
            <ul>{w.days.filter((d) => d.date > today).slice(0, 4).map((d) => <li key={d.date}><small>{WD[weekday(d.date)]}</small><b>{d.max}°</b><small>{d.min}°</small><small>{d.rain}%</small></li>)}</ul>
          )}
        </div>
      )}
    </>
  );
}

// ---- Outras apps ----------------------------------------------------------
const APPS: { path: AppPath; title: string; icon: string }[] = [
  { path: "/chat", title: "Tagarela", icon: "/chat-icon-192.png" },
  { path: "/jogo", title: "Desafio Europeu", icon: "/jogo/icon-192.png" },
];
function Apps() {
  const { open } = useCasa();
  return (
    <>
      <Head title="Apps" />
      <div className="apps">
        {APPS.map((a) => (
          <button key={a.path} onClick={() => open({ t: "app", path: a.path, title: a.title })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.icon} alt="" width={60} height={60} />
            {a.title}
          </button>
        ))}
      </div>
    </>
  );
}

export const WIDGETS: Record<string, WidgetDef> = {
  miudos: { title: "Miúdos", sizes: ["M", "P"], Body: Miudos },
  calendario: { title: "Calendário", sizes: ["G"], Body: () => <Month /> },
  agenda: { title: "A seguir", sizes: ["A", "P", "M", "G"], Body: Agenda },
  contas: { title: "Contas", sizes: ["A", "P", "M", "G"], Body: Contas },
  tarefas: { title: "Tarefas", sizes: ["A", "P", "M", "G"], Body: Tarefas },
  compras: { title: "Compras", sizes: ["A", "P", "M", "G"], Body: Compras },
  ferias: { title: "Férias", sizes: ["M", "P", "A", "G"], Body: Ferias },
  impostos: { title: "Impostos", sizes: ["A", "P", "M", "G"], Body: Impostos },
  jantares: { title: "Jantares", sizes: ["A", "M", "P"], Body: Jantares },
  receitas: { title: "Receitas", sizes: ["A", "P", "M", "G"], Body: Receitas },
  tempo: { title: "Tempo", sizes: ["P", "M"], Body: Tempo },
  recados: { title: "Recados", sizes: ["P", "M", "A"], Body: Recados },
  apps: { title: "Apps", sizes: ["P"], Body: Apps },
};
