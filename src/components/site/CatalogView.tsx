import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useWebMCP } from "use-webmcp-tool";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { catalogQuery } from "@/lib/catalog.functions";
import { SORT_OPTIONS, type CatalogSearch } from "@/lib/catalog-search";

import { ProductGrid } from "./ProductCard";
import { Container } from "./SiteLayout";
import { EmptyState } from "./States";

const TYPES = [
  { value: "todos", label: "Todos" },
  { value: "course", label: "Cursos" },
  { value: "ebook", label: "E-books" },
  { value: "bundle", label: "Combos" },
];

export function catalogFilters(search: CatalogSearch, fixedType?: string) {
  return { type: fixedType ?? search.tipo, category: search.categoria, q: search.q, sort: search.ordem };
}

interface Props {
  title: string;
  description: string;
  fixedType?: string;
  search: CatalogSearch;
  onSearch: (patch: Record<string, string | undefined>) => void;
}

export function CatalogView({ title, description, fixedType, search, onSearch }: Props) {
  const { data } = useSuspenseQuery(catalogQuery(catalogFilters(search, fixedType)));
  const [term, setTerm] = useState(search.q ?? "");
  useEffect(() => setTerm(search.q ?? ""), [search.q]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch({ q: term.trim() || undefined });
  };
  const filtered = Boolean(search.q || search.categoria || (!fixedType && search.tipo));

  // Browser assistants can read and filter this list through the same controls a visitor uses.
  useWebMCP({
    name: "read_catalog_results",
    description: "Lê os produtos (cursos, e-books e combos) mostrados agora na lista do catálogo, com preço, e os filtros ativos.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
    execute: async () =>
      JSON.stringify({
        filtros: { pesquisa: search.q ?? "", tipo: fixedType ?? search.tipo ?? "todos", categoria: search.categoria ?? "todas", ordem: search.ordem ?? "recentes" },
        categorias: data.categories.map((c) => ({ slug: c.slug, nome: c.name })),
        produtos: data.products.map((p) => ({ slug: p.slug, titulo: p.title, tipo: p.type, preco: p.promo_price ?? p.price, moeda: p.currency })),
      }),
  });
  useWebMCP({
    name: "filter_catalog",
    description:
      "Filtra a lista do catálogo na tela por texto, tipo, categoria e ordenação. Informe só o que quer mudar; use read_catalog_results para ver as categorias e o resultado.",
    inputSchema: {
      type: "object",
      properties: {
        pesquisa: { type: "string", description: "Texto a pesquisar; vazio limpa a pesquisa." },
        tipo: { type: "string", enum: ["todos", "course", "ebook", "bundle"], description: "Tipo de produto. Indisponível nas páginas de um só tipo." },
        categoria: { type: "string", description: "Slug da categoria, ou \"todas\"." },
        ordem: { type: "string", enum: ["recentes", "menor-preco", "maior-preco", "destaques"], description: "Ordenação da lista." },
      },
      additionalProperties: false,
    },
    execute: async (args: Record<string, unknown>) => {
      const patch: Record<string, string | undefined> = {};
      for (const key of ["pesquisa", "tipo", "categoria", "ordem"]) {
        if (args[key] !== undefined && typeof args[key] !== "string") throw new Error(`"${key}" precisa ser um texto.`);
      }
      const { pesquisa, tipo, categoria, ordem } = args as Record<string, string | undefined>;
      if (pesquisa !== undefined) patch["q"] = pesquisa.trim() || undefined;
      if (tipo !== undefined) {
        if (fixedType) throw new Error("Esta página mostra um único tipo de produto; o tipo não pode ser alterado aqui.");
        if (!TYPES.some((t) => t.value === tipo)) throw new Error("Tipo inválido.");
        patch["tipo"] = tipo === "todos" ? undefined : tipo;
      }
      if (categoria !== undefined) {
        if (categoria !== "todas" && !data.categories.some((c) => c.slug === categoria)) throw new Error("Categoria não encontrada nesta página.");
        patch["categoria"] = categoria === "todas" ? undefined : categoria;
      }
      if (ordem !== undefined) {
        if (!SORT_OPTIONS.some((o) => o.value === ordem)) throw new Error("Ordenação inválida.");
        patch["ordem"] = ordem === "recentes" ? undefined : ordem;
      }
      if (Object.keys(patch).length === 0) throw new Error("Informe ao menos um filtro para alterar.");
      onSearch(patch);
      return "Filtros aplicados. Use read_catalog_results para ver a lista atualizada.";
    },
  });

  return (
    <Container className="py-10">
      <header className="mx-auto mb-8 max-w-2xl space-y-2 text-center">
        <h1 className="text-gold-gradient text-2xl font-extrabold uppercase sm:text-3xl">{title}</h1>
        <p className="text-sm sm:text-base text-muted-foreground">{description}</p>
      </header>

      <div className="surface-flat mb-8 grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto_auto_auto] md:items-center">
        <form onSubmit={submit} role="search" className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Pesquisar por título ou palavra-chave"
            aria-label="Pesquisar"
            className="h-11 pl-9"
          />
        </form>
        {!fixedType ? (
          <Select value={search.tipo ?? "todos"} onValueChange={(v) => onSearch({ tipo: v === "todos" ? undefined : v })}>
            <SelectTrigger className="h-11 md:w-40" aria-label="Tipo de produto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <Select value={search.categoria ?? "todas"} onValueChange={(v) => onSearch({ categoria: v === "todas" ? undefined : v })}>
          <SelectTrigger className="h-11 md:w-52" aria-label="Categoria">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as categorias</SelectItem>
            {data.categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={search.ordem ?? "recentes"} onValueChange={(v) => onSearch({ ordem: v === "recentes" ? undefined : v })}>
          <SelectTrigger className="h-11 md:w-44" aria-label="Ordenar por">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {data.products.length > 0 ? (
        <ProductGrid products={data.products} />
      ) : filtered ? (
        <EmptyState
          title="Nenhum produto encontrado"
          description="Ajuste a pesquisa ou os filtros para ver outros resultados."
          action={
            <Button variant="outline" onClick={() => onSearch({ q: undefined, categoria: undefined, tipo: undefined })}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <EmptyState title="Ainda não há produtos publicados aqui" description="Novos conteúdos aparecerão nesta página assim que forem publicados." />
      )}
    </Container>
  );
}
