"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PEOPLE, REPEATS, addDays, entriesBetween, type HouseItemView } from "@/lib/casa";
import { DinnerInput, Dinners, ItemRow, Month, QuickAdd, TaxRow, useTaxRows } from "./widgets";
import { WHO, longDate, money, sortedItems, useCasa, whoOn, type Sheet } from "./shared";

function Shell({ title, wide, onClose, children, actions }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sheet ${wide ? "wide" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-in">
        <header>
          <h2>{title}</h2>
          {actions}
          <button className="btn" onClick={onClose}>Fechar</button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}

const LISTS = {
  TAREFA: { title: "Tarefas", placeholder: "Nova tarefa" },
  COMPRA: { title: "Compras", placeholder: "O que falta?" },
  RECADO: { title: "Recados", placeholder: "Novo recado" },
};

export function SheetView({ sheet, onClose }: { sheet: Sheet; onClose: () => void }) {
  switch (sheet.t) {
    case "app":
      return (
        <Shell title={sheet.title} wide onClose={onClose}>
          <iframe src={sheet.path} title={sheet.title} allow="microphone; fullscreen; clipboard-write; web-share" />
        </Shell>
      );
    case "calendario":
      return <Shell title="Calendário" wide onClose={onClose}><div className="cal-big"><Month big /></div></Shell>;
    case "jantares":
      return <Shell title="Jantares" onClose={onClose}><Dinners n={14} /></Shell>;
    case "dia":
      return <Day date={sheet.date} onClose={onClose} />;
    case "impostos":
      return <Taxes onClose={onClose} />;
    case "lista":
      return <FullList kind={sheet.kind} onClose={onClose} />;
    case "item":
      return <ItemForm initial={sheet.item} onClose={onClose} />;
  }
}

function FullList({ kind, onClose }: { kind: "TAREFA" | "COMPRA" | "RECADO"; onClose: () => void }) {
  const { data, remove, open } = useCasa();
  const rows = sortedItems(data, kind);
  const done = rows.filter((i) => i.done);
  const { title, placeholder } = LISTS[kind];
  return (
    <Shell
      title={title}
      onClose={onClose}
      actions={kind === "TAREFA" && <button className="btn" onClick={() => open({ t: "item", item: { kind } })}>Com prazo ou pessoa</button>}
    >
      <QuickAdd kind={kind} placeholder={placeholder} />
      {kind === "RECADO" ? (
        <ul className="notes">{[...rows].reverse().map((i) => <li key={i.id}><button onClick={() => open({ t: "item", item: i })}><b>{i.title}</b>{i.person && <small>Para {i.person}</small>}</button></li>)}</ul>
      ) : (
        <ul className="rows">{rows.map((i) => <ItemRow key={i.id} i={i} />)}</ul>
      )}
      {rows.length === 0 && <p className="empty">Ainda não há nada aqui.</p>}
      {done.length > 0 && (
        <button className="btn" onClick={async () => { for (const i of done) if (!(await remove(i.id))) break; }}>
          Limpar {done.length === 1 ? "a que está feita" : `as ${done.length} feitas`}
        </button>
      )}
    </Shell>
  );
}

function Day({ date, onClose }: { date: string; onClose: () => void }) {
  const { data, hideMoney, open, toggleItem } = useCasa();
  const who = whoOn(data.miudos, date);
  const list = entriesBetween(data, date, date).get(date) ?? [];
  const cents = (key: string) => data.payments.find((p) => `p${p.obligationId}${p.dueDate}` === key)?.cents;
  return (
    <Shell title={longDate(date)} onClose={onClose} actions={<button className="btn main" onClick={() => open({ t: "item", item: { kind: "EVENTO", date } })}>Novo evento</button>}>
      <p className={`whoband who-${who === "?" ? "x" : who}`}>
        {WHO[who]}{date >= data.miudos.provisionalFrom && " (provisório)"}
        <button onClick={() => open({ t: "app", path: "/", title: "Miúdos" })}>Alterar</button>
      </p>
      <ul className="rows">
        {list.map((e) =>
          e.type === "tarefa" ? <ItemRow key={e.key} i={e.item!} /> : (
            <li key={e.key} className={`row ${e.done ? "done" : ""}`}>
              <i className={`bar t-${e.type}`} />
              <button
                className="grow"
                onClick={() => {
                  if (e.item) open({ t: "item", item: e.item });
                  else if (e.type === "pagamento") open({ t: "app", path: "/pagamentos", title: "Pagamentos" });
                  else if (e.type === "viagem") open({ t: "app", path: "/viagens", title: "Viagens" });
                  else if (e.type === "fiscal") open({ t: "impostos" });
                  else open({ t: "app", path: "/", title: "Miúdos" });
                }}
              >
                <b>{e.title}</b>
                {(e.time || e.item?.notes || (e.person && e.person !== "Todos")) && <small>{[e.time, e.person !== "Todos" && e.person, e.item?.notes].filter(Boolean).join(" · ")}</small>}
              </button>
              {e.type === "pagamento" && !hideMoney && cents(e.key) != null && <span className="amount">{money(cents(e.key)!)}</span>}
            </li>
          ),
        )}
      </ul>
      {list.length === 0 && <p className="empty">Nada marcado neste dia.</p>}
      <label className="dinner-day">Jantar <DinnerInput date={date} /></label>
      <div className="split">
        <button className="btn" onClick={() => open({ t: "dia", date: addDays(date, -1) })}>Dia anterior</button>
        <button className="btn" onClick={() => open({ t: "dia", date: addDays(date, 1) })}>Dia seguinte</button>
      </div>
    </Shell>
  );
}

function Taxes({ onClose }: { onClose: () => void }) {
  const { open } = useCasa();
  const rows = useTaxRows();
  return (
    <Shell title="Impostos" onClose={onClose} actions={<button className="btn" onClick={() => open({ t: "app", path: "/pagamentos", title: "Pagamentos" })}>Pagamentos</button>}>
      <ul className="rows">
        {rows.map((r) => (
          <div key={r.date + (r.f?.id ?? r.p!.obligationId)}>
            <TaxRow r={r} />
            {r.f && <p className="hint">{r.f.hint}</p>}
          </div>
        ))}
      </ul>
      <p className="empty">Prazos gerais para quem trabalha por conta de outrem. Confirma sempre no Portal das Finanças.</p>
    </Shell>
  );
}

const NAMES: Record<string, string> = { EVENTO: "evento", TAREFA: "tarefa", COMPRA: "compra", RECADO: "recado" };
function ItemForm({ initial, onClose }: { initial: Partial<HouseItemView> & { kind: string }; onClose: () => void }) {
  const { add, update, remove } = useCasa();
  const { kind, id } = initial;
  const [f, setF] = useState({
    title: initial.title ?? "",
    date: initial.date ?? "",
    endDate: initial.endDate ?? "",
    time: initial.time ?? "",
    person: initial.person ?? "",
    notes: initial.notes ?? "",
    repeat: initial.repeat ?? "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const isEvent = kind === "EVENTO";
  const dated = isEvent || kind === "TAREFA";
  const badEnd = !!f.endDate && f.endDate < f.date;
  const act = async (fn: () => Promise<boolean>) => {
    setBusy(true);
    if (await fn()) onClose();
    else setBusy(false);
  };
  return (
    <Shell title={`${id ? "Editar" : kind === "EVENTO" || kind === "RECADO" ? "Novo" : "Nova"} ${NAMES[kind]}`} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const body = {
            title: f.title.trim(),
            date: f.date || null,
            endDate: (isEvent && f.endDate) || null,
            time: f.time || null,
            person: f.person || null,
            notes: f.notes.trim() || null,
            repeat: ((f.date && f.repeat) || null) as string | null,
          };
          void act(() => (id ? update(id, body) : add({ kind, ...body })));
        }}
      >
        <label>{kind === "RECADO" ? "Recado" : "O quê"}<input value={f.title} onChange={set("title")} required maxLength={200} autoFocus={!id} /></label>
        {dated && (
          <div className="cols">
            <label>{isEvent ? "Dia" : "Prazo (opcional)"}<input type="date" value={f.date} onChange={set("date")} required={isEvent} /></label>
            {isEvent && <label>Até (opcional)<input type="date" value={f.endDate} min={f.date} onChange={set("endDate")} /></label>}
            {isEvent && <label>Hora (opcional)<input type="time" value={f.time} onChange={set("time")} /></label>}
          </div>
        )}
        <div className="cols">
          {kind !== "COMPRA" && (
            <label>Quem
              <select value={f.person} onChange={set("person")}>
                <option value="">Sem indicação</option>
                {PEOPLE.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          )}
          {dated && (
            <label>Repetir
              <select value={f.date ? f.repeat : ""} onChange={set("repeat")} disabled={!f.date}>
                <option value="">Não repete</option>
                {Object.entries(REPEATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          )}
        </div>
        {kind !== "RECADO" && <label>Notas<textarea value={f.notes} onChange={set("notes")} rows={3} maxLength={2000} /></label>}
        {badEnd && <p className="late">O fim é antes do início.</p>}
        <div className="split">
          {id && <button type="button" className="btn danger" disabled={busy} onClick={() => act(() => remove(id))}>Apagar</button>}
          <button className="btn main" disabled={busy || !f.title.trim() || badEnd}>Guardar</button>
        </div>
      </form>
    </Shell>
  );
}
