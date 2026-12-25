import { timingSafeEqual } from "crypto";
import {
  BASE_NOTES, BASE_NOTES_2027, BASE_S, BASE_S_2027, HOLIDAYS, HOLIDAYS_2027, MIUDOS_YEAR, PROVISIONAL_FROM,
} from "@/lib/miudosData";

// Anos suportados: 2026 e 2027 (2027 provisório). O índice de um dia conta
// desde 1 de janeiro de 2026.
export const MIUDOS_YEARS = [MIUDOS_YEAR, MIUDOS_YEAR + 1];

// Chave de acesso à app /miudos (sem login). Define MIUDOS_TOKEN na Vercel;
// sem ela a app fica desligada. Vai no cabeçalho x-miudos-token.
export const MIUDOS_TOKEN_HEADER = "x-miudos-token";

export function isValidMiudosToken(candidate: string | null | undefined) {
  const expected = process.env.MIUDOS_TOKEN;
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isMiudosDate(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso && MIUDOS_YEARS.includes(d.getUTCFullYear());
}

export interface MiudosOverride {
  date: string;
  who: string | null;
  notes: string | null;
}

// Calendário base + alterações manuais.
export function mergeMiudos(overrides: MiudosOverride[]) {
  const d0 = Date.UTC(MIUDOS_YEAR, 0, 1);
  const S = (BASE_S + BASE_S_2027).split("");
  const notes: Record<string, string> = { ...BASE_NOTES, ...BASE_NOTES_2027 };
  for (const o of overrides) {
    if (o.who === "B" || o.who === "R") {
      const i = Math.round((Date.parse(`${o.date}T00:00:00Z`) - d0) / 86400000);
      if (i >= 0 && i < S.length) S[i] = o.who;
    }
    if (o.notes !== null) {
      if (o.notes) notes[o.date] = o.notes;
      else delete notes[o.date];
    }
  }
  return {
    year: MIUDOS_YEAR,
    years: MIUDOS_YEARS,
    provisionalFrom: PROVISIONAL_FROM,
    S: S.join(""),
    notes,
    holidays: { ...HOLIDAYS, ...HOLIDAYS_2027 },
    manual: overrides.map((o) => o.date),
  };
}
