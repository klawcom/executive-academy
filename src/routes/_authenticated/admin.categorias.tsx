import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminCategoriesQuery, deleteAdminCategory, upsertAdminCategory } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/categorias")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Categorias Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminCategoriesPage,
});

function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminCategoriesQuery);
  const upsertFn = useServerFn(upsertAdminCategory);
  const deleteFn = useServerFn(deleteAdminCategory);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setSortOrder("0");
    setIsActive(true);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      upsertFn({
        data: {
          ...(editingId ? { id: editingId } : {}),
          name,
          slug: slug || undefined,
          description,
          sortOrder: Number.parseInt(sortOrder, 10) || 0,
          isActive,
        },
      }),
    onSuccess: () => {
      toast.success(editingId ? "Categoria atualizada." : "Categoria criada.");
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar categoria."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Categoria excluída.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao excluir categoria."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AdminLayout title="Categorias" description="Organize os produtos do catálogo por área temática.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={onSubmit} className="surface-flat h-fit space-y-4 p-5">
          <h2 className="text-lg font-bold">{editingId ? "Editar categoria" : "Nova categoria"}</h2>
          <div className="space-y-2">
            <Label htmlFor="cat-name">Nome</Label>
            <Input id="cat-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cat-slug">Slug (opcional)</Label>
            <Input id="cat-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="gerado-automaticamente" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cat-desc">Descrição</Label>
            <Textarea id="cat-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cat-order">Ordem</Label>
            <Input id="cat-order" type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(Boolean(v))} />
            Categoria ativa no catálogo
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saveMutation.isPending}>
              <Plus className="mr-1.5 size-4" aria-hidden />
              {saveMutation.isPending ? "Salvando..." : editingId ? "Salvar" : "Criar"}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancelar
              </Button>
            ) : null}
          </div>
        </form>

        <div className="space-y-3">
          {isLoading ? (
            <ListSkeleton rows={4} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : !data?.length ? (
            <EmptyState title="Nenhuma categoria cadastrada" />
          ) : (
            data.map((cat) => (
              <div key={cat.id} className="surface-flat flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold">{cat.name}</p>
                    <Badge variant={cat.is_active ? "secondary" : "outline"}>
                      {cat.is_active ? "Ativa" : "Inativa"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">/{cat.slug} · Ordem {cat.sort_order}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(cat.id);
                      setName(cat.name);
                      setSlug(cat.slug);
                      setDescription(cat.description ?? "");
                      setSortOrder(String(cat.sort_order));
                      setIsActive(cat.is_active);
                    }}
                  >
                    <Pencil className="mr-1 size-3.5" aria-hidden /> Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(cat.id)}
                  >
                    <Trash2 className="size-3.5 text-destructive" aria-label="Excluir" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
