import { z } from "zod";

// Partilhado entre o servidor e a página. A lista base está em
// viagensCatalogo.ts (só no servidor, porque tem coisas privadas).

export const CATEGORIES = [
  "Antes de sair",
  "Documentos e dinheiro",
  "Roupa",
  "Higiene e saúde",
  "Tecnologia",
  "Lazer",
  "Praia e piscina",
  "Miúdos",
  "Comida e bebida",
  "Outros",
] as const;

export const TRIP_TYPES = {
  estrangeiro: "Estrangeiro",
  eua: "Estados Unidos",
  frio: "Frio",
  praia: "Praia ou piscina",
  carro: "De carro",
  casa: "Casa com cozinha",
  elegante: "Ocasião formal",
  desporto: "Desporto e jogos",
} as const;
export type TripType = keyof typeof TRIP_TYPES;

const isoDate = z.string().refine((s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
});
const name = z.string().trim().min(1).max(80);

const tripFields = z.object({
  name,
  whenLabel: z.string().trim().max(60).default(""),
  startDate: isoDate.nullable().default(null),
  endDate: isoDate.nullable().default(null),
});
const datesInOrder = (t: { startDate: string | null; endDate: string | null }) => !t.startDate || !t.endDate || t.startDate <= t.endDate;

export const tripUpdateSchema = tripFields.refine(datesInOrder);
export const tripCreateSchema = tripFields
  .extend({
    types: z.array(z.enum(Object.keys(TRIP_TYPES) as [TripType, ...TripType[]])).default([]),
    companions: z.array(name).max(10).default([]),
    kids: z.boolean().default(false),
  })
  .refine(datesInOrder);

export const itemCreateSchema = z.object({
  name,
  category: z.enum(CATEGORIES).default("Outros"),
  personId: z.string().nullable(), // null = todos
  private: z.boolean().default(false),
  done: z.boolean().default(false),
});
export const itemUpdateSchema = z
  .object({ name, category: z.enum(CATEGORIES), private: z.boolean(), done: z.boolean() })
  .partial();

export interface TripPersonView {
  id: string;
  name: string;
  kind: string;
  key?: string; // só enviado ao dono, para partilhar o link
}
export interface TripItemView {
  id: string;
  personId: string | null;
  name: string;
  category: string;
  done: boolean;
  private: boolean;
}
export interface TripView {
  id: string;
  name: string;
  whenLabel: string;
  startDate: string | null;
  endDate: string | null;
  meId: string;
  people: TripPersonView[];
  items: TripItemView[];
}
export interface Idea {
  name: string;
  category: string;
  private: boolean;
}
export interface ViagensData {
  isOwner: boolean;
  trips: TripView[];
  ideas: Idea[];
}
