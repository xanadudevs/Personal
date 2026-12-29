import { z } from "zod";

// Partilhado entre o servidor e o painel /casa. As datas são sempre AAAA-MM-DD.

export const KINDS = ["EVENTO", "TAREFA", "COMPRA", "RECADO", "REFEICAO", "FISCAL", "RECEITA"] as const;
export type Kind = (typeof KINDS)[number];
export const PEOPLE = ["Todos", "Bruno", "Francisco", "Manuel"];
export const REPEATS = {
  SEMANAL: "Todas as semanas",
  MENSAL: "Todos os meses",
  TRIMESTRAL: "De 3 em 3 meses",
  SEMESTRAL: "De 6 em 6 meses",
  ANUAL: "Todos os anos",
} as const;
export type Repeat = keyof typeof REPEATS;
const REPEAT_MONTHS: Record<string, number> = { MENSAL: 1, TRIMESTRAL: 3, SEMESTRAL: 6, ANUAL: 12 };

const MS = 86400000;
const parse = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const isIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s)) && new Date(parse(s)).toISOString().slice(0, 10) === s;
export const addDays = (iso: string, n: number) => new Date(parse(iso) + n * MS).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((parse(a) - parse(b)) / MS);
export const weekday = (iso: string) => new Date(parse(iso)).getUTCDay(); // 0 = domingo

// A n-ésima repetição, contada sempre da data original (31 jan → 28 fev → 31 mar).
export function nthRepeat(start: string, repeat: string, n: number) {
  if (repeat === "SEMANAL") return addDays(start, 7 * n);
  const [y, m, d] = start.split("-").map(Number);
  const month = m - 1 + (REPEAT_MONTHS[repeat] ?? 12) * n;
  const last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, month, Math.min(d, last))).toISOString().slice(0, 10);
}

// Primeira repetição depois de `after` (e sempre depois da data original).
export function nextRepeat(start: string, repeat: string, after: string) {
  let n = 1;
  while (nthRepeat(start, repeat, n) <= after) n++;
  return nthRepeat(start, repeat, n);
}

const isoDate = z.string().refine(isIso);
const fields = z.object({
  title: z.string().trim().min(1).max(200),
  date: isoDate.nullable(),
  endDate: isoDate.nullable(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  person: z.string().trim().max(40).nullable(),
  notes: z.string().trim().max(6000).nullable(),
  repeat: z.enum(Object.keys(REPEATS) as [Repeat, ...Repeat[]]).nullable(),
  done: z.boolean(),
});
export const itemCreateSchema = fields.partial().required({ title: true }).extend({ kind: z.enum(KINDS) });
export const itemUpdateSchema = fields.partial();

// Regras que dependem do conjunto (na alteração, já com os valores guardados).
export function itemProblem(i: { kind: string; date?: string | null; endDate?: string | null; repeat?: string | null }) {
  if ((i.kind === "EVENTO" || i.kind === "REFEICAO" || i.kind === "FISCAL") && !i.date) return "Falta a data";
  if (i.repeat && !i.date) return "Para repetir é preciso uma data";
  if (i.date && i.endDate && i.endDate < i.date) return "O fim é antes do início";
  return null;
}

export interface HouseItemView {
  id: string;
  kind: string;
  title: string;
  date: string | null;
  endDate: string | null;
  time: string | null;
  person: string | null;
  notes: string | null;
  repeat: string | null;
  done: boolean;
}
export interface CasaData {
  miudos: { start: string; S: string; notes: Record<string, string>; holidays: Record<string, string>; provisionalFrom: string };
  payments: { obligationId: string; name: string; category: string; dueDate: string; paid: boolean; cents: number | null }[];
  trips: { id: string; name: string; whenLabel: string; startDate: string | null; endDate: string | null; done: number; total: number }[];
  items: HouseItemView[];
}

// ---- Calendário fiscal ----------------------------------------------------
// Prazos gerais de quem trabalha por conta de outrem. O IMI, o IUC e o resto do
// que se paga estão nos Pagamentos; aqui o IUC só lembra o novo calendário
// (DL 161/2026: em 2027 paga-se em outubro até 500 €; desde 2028 em abril, com
// 2.ª prestação em outubro acima de 100 €). Confirmar no Portal das Finanças.
export interface FiscalDate {
  id: string;
  date: string;
  title: string;
  hint: string;
}
export function fiscalDates(year: number): FiscalDate[] {
  const feb = new Date(Date.UTC(year, 2, 0)).getUTCDate();
  return [
    { id: "agregado", date: `${year}-02-${feb}`, title: "IRS: confirmar o agregado", hint: "Inclui a guarda dos miúdos e a divisão das despesas" },
    { id: "faturas", date: `${year}-02-${feb}`, title: "IRS: validar faturas", hint: `e-Fatura, despesas de ${year - 1}` },
    { id: "reclamar", date: `${year}-03-31`, title: "IRS: rever as deduções", hint: "Reclamar de erros, desde meio de março" },
    { id: "entrega", date: `${year}-06-30`, title: "IRS: entregar a declaração", hint: "Aberto desde 1 de abril" },
    { id: "pagar-irs", date: `${year}-08-31`, title: "IRS: pagar ou receber", hint: "Só se a nota de liquidação disser que há a pagar" },
    ...(year === 2027 ? [{ id: "iuc", date: "2027-10-31", title: "IUC: novo prazo", hint: "Em 2027 passa para outubro (até 500 €)" }] : []),
    ...(year >= 2028 ? [{ id: "iuc", date: `${year}-04-30`, title: "IUC: novo prazo", hint: "Desde 2028 em abril; acima de 100 € há 2.ª prestação em outubro" }] : []),
  ];
}

// ---- Férias e feriados ----------------------------------------------------
export interface Range {
  from: string;
  to: string;
  label: string;
}
// Junta os dias marcados "Férias…" ou "sem aulas"; fins de semana e feriados
// pelo meio não partem o período.
export function schoolBreaks(m: CasaData["miudos"], from: string): Range[] {
  const days = Object.keys(m.notes)
    .filter((d) => d >= addDays(from, -30))
    .sort()
    .flatMap((d) => {
      const n = m.notes[d].split(" | ").find((x) => /férias|sem aulas/i.test(x) && !/^início/i.test(x));
      return n ? [{ d, n }] : [];
    });
  const out: Range[] = [];
  for (const { d, n } of days) {
    const last = out[out.length - 1];
    let gap = last ? addDays(last.to, 1) : d;
    while (last && gap < d && (weekday(gap) % 6 === 0 || m.holidays[gap])) gap = addDays(gap, 1);
    if (last && gap === d && last.label === n) last.to = d;
    else out.push({ from: d, to: d, label: n });
  }
  return out.filter((r) => r.to >= from);
}

// ---- Tudo o que acontece num dia ------------------------------------------
export type EntryType = "evento" | "feriado" | "miudos" | "pagamento" | "fiscal" | "tarefa" | "viagem";
export interface Entry {
  key: string;
  type: EntryType;
  title: string;
  time: string | null;
  person?: string | null;
  done?: boolean;
  item?: HouseItemView;
}
const ORDER: EntryType[] = ["feriado", "viagem", "evento", "miudos", "tarefa", "pagamento", "fiscal"];

export function entriesBetween(d: CasaData, from: string, to: string): Map<string, Entry[]> {
  const out = new Map<string, Entry[]>();
  const add = (day: string, e: Entry) => {
    if (day < from || day > to) return;
    const list = out.get(day);
    if (list) list.push(e);
    else out.set(day, [e]);
  };
  const span = (a: string, b: string, e: Entry) => {
    for (let x = a < from ? from : a; x <= b && x <= to; x = addDays(x, 1)) add(x, e);
  };
  for (const [day, h] of Object.entries(d.miudos.holidays)) add(day, { key: `h${day}`, type: "feriado", title: h, time: null });
  for (const [day, text] of Object.entries(d.miudos.notes)) {
    if (day < from || day > to) continue;
    text.split(" | ").filter(Boolean).forEach((n, k) => {
      const t = n.match(/^(\d{1,2}):(\d{2}) (.+)$/);
      add(day, { key: `n${day}${k}`, type: "miudos", title: t ? t[3] : n, time: t ? `${t[1].padStart(2, "0")}:${t[2]}` : null });
    });
  }
  for (const t of d.trips) {
    if (t.startDate) span(t.startDate, t.endDate ?? t.startDate, { key: `v${t.id}`, type: "viagem", title: t.name, time: null });
  }
  for (const p of d.payments) {
    add(p.dueDate, { key: `p${p.obligationId}${p.dueDate}`, type: "pagamento", title: p.name, time: null, done: p.paid });
  }
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    for (const f of fiscalDates(y)) add(f.date, { key: `f${f.id}${y}`, type: "fiscal", title: f.title, time: null, done: isFiscalDone(d, f) });
  }
  for (const i of d.items) {
    if (!i.date) continue;
    if (i.kind === "TAREFA") add(i.date, { key: i.id, type: "tarefa", title: i.title, time: null, person: i.person, done: i.done, item: i });
    if (i.kind !== "EVENTO") continue;
    const length = i.endDate ? diffDays(i.endDate, i.date) : 0;
    for (let n = 0; ; n++) {
      const start = n === 0 ? i.date : nthRepeat(i.date, i.repeat!, n);
      if (start > to) break;
      span(start, addDays(start, length), { key: i.id, type: "evento", title: i.title, time: i.time, person: i.person, item: i });
      if (!i.repeat) break;
    }
  }
  for (const list of out.values()) {
    list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
  }
  return out;
}

export const isFiscalDone = (d: CasaData, f: FiscalDate) => d.items.some((i) => i.kind === "FISCAL" && i.title === f.id && i.date === f.date);
