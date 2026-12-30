import { z } from "zod";

export const catalogSearchSchema = z.object({
  q: z.string().optional(),
  categoria: z.string().optional(),
  ordem: z.string().optional(),
  tipo: z.string().optional(),
});

export interface CatalogSearch {
  q?: string | undefined;
  categoria?: string | undefined;
  ordem?: string | undefined;
  tipo?: string | undefined;
}

/** Applies a change to the catalog filters, dropping the ones that were cleared. */
export function mergeCatalogSearch(prev: CatalogSearch, patch: Record<string, string | undefined>): CatalogSearch {
  const merged: Record<string, string | undefined> = { ...prev, ...patch };
  const next: CatalogSearch = {};
  for (const key of ["q", "categoria", "ordem", "tipo"] as const) {
    const value = merged[key];
    if (value) next[key] = value;
  }
  return next;
}

export const SORT_OPTIONS = [
  { value: "recentes", label: "Lançamentos" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "destaques", label: "Em destaque" },
] as const;
