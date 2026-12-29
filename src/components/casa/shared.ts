"use client";

import { createContext, useContext } from "react";
import { addDays, diffDays, weekday, type CasaData, type HouseItemView } from "@/lib/casa";

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const WDL = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

export const localToday = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};
export const dayMonth = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1].slice(0, 3)}`;
export const shortDate = (iso: string) => `${WD[weekday(iso)]}, ${dayMonth(iso)}`;
export const longDate = (iso: string) => `${WDL[weekday(iso)]}, ${Number(iso.slice(8))} de ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const rangeLabel = (a: string, b: string | null) =>
  !b || a === b ? dayMonth(a) : a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))} a ${dayMonth(b)}` : `${dayMonth(a)} a ${dayMonth(b)}`;
export const until = (iso: string, today: string) => {
  const d = diffDays(iso, today);
  return d === 0 ? "hoje" : d === 1 ? "amanhã" : d === -1 ? "ontem" : d < 0 ? `há ${-d} dias` : `faltam ${d} dias`;
};
// Prazos distantes só com a data: "31 mai", e não "31 mai, faltam 156 dias".
export const dueLabel = (iso: string, today: string) => (diffDays(iso, today) > 30 ? dayMonth(iso) : `${dayMonth(iso)}, ${until(iso, today)}`);
const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
export const money = (cents: number) => eur.format(cents / 100);

// "B" (Bruno), "R" (Rita) ou "?" (sem indicação / fora do calendário).
export const whoOn = (m: CasaData["miudos"], iso: string) => m.S[diffDays(iso, m.start)] ?? "?";
export const WHO: Record<string, string> = { B: "Com o Bruno", R: "Com a Rita", "?": "Por definir" };
export function nextSwap(m: CasaData["miudos"], today: string) {
  const now = whoOn(m, today);
  for (let d = addDays(today, 1); whoOn(m, d) !== "?"; d = addDays(d, 1)) if (whoOn(m, d) !== now) return d;
  return null;
}

export type AppPath = "/" | "/pagamentos" | "/viagens" | "/chat" | "/jogo";
export type Sheet =
  | { t: "app"; path: AppPath; title: string }
  | { t: "calendario" }
  | { t: "dia"; date: string }
  | { t: "lista"; kind: "TAREFA" | "COMPRA" | "RECADO" }
  | { t: "jantares" }
  | { t: "receitas" }
  | { t: "receita"; title: string }
  | { t: "receita-editar"; title?: string }
  | { t: "impostos" }
  | { t: "item"; item: Partial<HouseItemView> & { kind: string } };

export interface Casa {
  data: CasaData;
  today: string;
  hideMoney: boolean;
  open: (s: Sheet) => void;
  add: (item: Partial<HouseItemView> & { kind: string; title: string }) => Promise<boolean>;
  update: (id: string, patch: Partial<HouseItemView>) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  toggleItem: (item: HouseItemView) => void;
  togglePayment: (p: CasaData["payments"][number]) => void;
  toggleFiscal: (id: string, date: string) => void;
}
export const CasaContext = createContext<Casa | null>(null);
export const useCasa = () => useContext(CasaContext)!;

// Por fazer primeiro (com prazo antes, por ordem), feitas no fim.
export const sortedItems = (d: CasaData, kind: string) =>
  d.items
    .filter((i) => i.kind === kind)
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.date ?? "9999").localeCompare(b.date ?? "9999"));
// Os mais antigos (mais de 45 dias por pagar) ficam só na app Pagamentos.
export const openPayments = (d: CasaData, today: string) => d.payments.filter((p) => !p.paid && diffDays(p.dueDate, today) >= -45 && diffDays(p.dueDate, today) <= 365);
