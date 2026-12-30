import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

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

  return (
    <Container className="py-10">
      <header className="mb-8 max-w-3xl space-y-2">
        <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
        <p className="text-lg text-muted-foreground">{description}</p>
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
