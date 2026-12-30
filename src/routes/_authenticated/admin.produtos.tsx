import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, ExternalLink, Layers, Pencil, PlayCircle, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  adminCategoriesQuery,
  adminProductsQuery,
  deleteAdminLesson,
  deleteAdminModule,
  getAdminBundleItems,
  getAdminCourseContent,
  getAdminEbookAsset,
  saveAdminBundleItems,
  saveAdminEbookAsset,
  uploadProductMedia,
  upsertAdminCourseMeta,
  upsertAdminLesson,
  upsertAdminModule,
  upsertAdminProduct,
} from "@/lib/admin.functions";
import { formatMoney, PRODUCT_STATUS_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/produtos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Produtos Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminProductsPage,
});

function AdminProductsPage() {
  const queryClient = useQueryClient();
  const { data: products, isLoading, isError, refetch } = useQuery(adminProductsQuery);
  const { data: categories } = useQuery(adminCategoriesQuery);

  const upsertProductFn = useServerFn(upsertAdminProduct);
  const uploadMediaFn = useServerFn(uploadProductMedia);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [contentProduct, setContentProduct] = useState<{ id: string; title: string; type: string } | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState<"course" | "ebook" | "bundle">("course");
  const [categoryId, setCategoryId] = useState<string>("none");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [includedContent, setIncludedContent] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [author, setAuthor] = useState("");
  const [pageCount, setPageCount] = useState("");
  const [price, setPrice] = useState("0");
  const [promoPrice, setPromoPrice] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "archived" | "scheduled">("draft");
  const [isFeatured, setIsFeatured] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setType("course");
    setCategoryId("none");
    setShortDescription("");
    setDescription("");
    setIncludedContent("");
    setCoverUrl("");
    setAuthor("");
    setPageCount("");
    setPrice("0");
    setPromoPrice("");
    setStatus("draft");
    setIsFeatured(false);
    setShowForm(false);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      upsertProductFn({
        data: {
          ...(editingId ? { id: editingId } : {}),
          title,
          slug: slug || undefined,
          type,
          categoryId: categoryId === "none" ? null : categoryId,
          shortDescription,
          description,
          includedContent,
          coverUrl: coverUrl || null,
          author: author || null,
          pageCount: pageCount ? Number.parseInt(pageCount, 10) : null,
          price: Number.parseFloat(price.replace(",", ".")) || 0,
          promoPrice: promoPrice ? Number.parseFloat(promoPrice.replace(",", ".")) : null,
          status,
          isFeatured,
        },
      }),
    onSuccess: () => {
      toast.success(editingId ? "Produto atualizado." : "Produto criado.");
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar produto."),
  });

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const buffer = await file.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(buffer);
      for (const b of bytes) binary += String.fromCharCode(b);
      const base64 = btoa(binary);
      const res = await uploadMediaFn({
        data: { fileName: file.name, contentType: file.type || "image/png", base64 },
      });
      setCoverUrl(res.url);
      toast.success("Capa enviada para product-media.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro no upload.");
    } finally {
      setUploadingCover(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AdminLayout
      title="Produtos"
      description="Gerencie cursos, e-books, combos, preços, capas e conteúdos."
      actions={
        <Button
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
        >
          <Plus className="mr-1.5 size-4" aria-hidden />
          {showForm ? "Fechar formulário" : "Novo produto"}
        </Button>
      }
    >
      {showForm ? (
        <form onSubmit={onSubmit} className="surface-flat space-y-4 p-5">
          <h2 className="text-lg font-bold">{editingId ? "Editar produto" : "Cadastrar produto"}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="prod-title">Título</Label>
              <Input id="prod-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-slug">Slug</Label>
              <Input id="prod-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="automatico" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-type">Tipo</Label>
              <Select value={type} disabled={Boolean(editingId)} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger id="prod-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="course">Curso</SelectItem>
                  <SelectItem value="ebook">E-book</SelectItem>
                  <SelectItem value="bundle">Combo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-cat">Categoria</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="prod-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {(categories ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-price">Preço normal (R$)</Label>
              <Input id="prod-price" type="number" step="0.01" min={0} required value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-promo">Preço promocional (opcional)</Label>
              <Input id="prod-promo" type="number" step="0.01" min={0} value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-status">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
                <SelectTrigger id="prod-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Rascunho</SelectItem>
                  <SelectItem value="published">Publicado</SelectItem>
                  <SelectItem value="scheduled">Agendado</SelectItem>
                  <SelectItem value="archived">Arquivado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="prod-cover">Capa (URL ou upload)</Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="prod-cover"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="/api/public/media/..."
                  className="flex-1"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent">
                  <Upload className="size-4" aria-hidden />
                  {uploadingCover ? "Enviando..." : "Enviar imagem"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleCoverUpload(e)} />
                </label>
              </div>
            </div>
            {type === "ebook" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="prod-author">Autor</Label>
                  <Input id="prod-author" value={author} onChange={(e) => setAuthor(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prod-pages">Páginas</Label>
                  <Input id="prod-pages" type="number" min={1} value={pageCount} onChange={(e) => setPageCount(e.target.value)} />
                </div>
              </>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-short">Descrição curta</Label>
            <Input id="prod-short" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prod-desc">Descrição completa</Label>
            <Textarea id="prod-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prod-inc">Conteúdo incluído</Label>
            <Textarea id="prod-inc" rows={3} value={includedContent} onChange={(e) => setIncludedContent(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox checked={isFeatured} onCheckedChange={(v) => setIsFeatured(Boolean(v))} />
            Destacar na página inicial
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Salvando..." : editingId ? "Salvar alterações" : "Criar produto"}
            </Button>
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : null}

      {contentProduct ? (
        <ProductContentPanel
          product={contentProduct}
          onClose={() => setContentProduct(null)}
        />
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !products?.length ? (
        <EmptyState title="Nenhum produto cadastrado" description="Crie seu primeiro curso, e-book ou combo." />
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="surface-flat flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{PRODUCT_TYPE_LABEL[p.type] ?? p.type}</Badge>
                  <Badge variant={p.status === "published" ? "default" : "secondary"}>
                    {PRODUCT_STATUS_LABEL[p.status] ?? p.status}
                  </Badge>
                  {p.is_featured ? <Badge variant="secondary">Destaque</Badge> : null}
                </div>
                <p className="truncate text-lg font-bold">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatMoney(Number(p.price))}
                  {p.promo_price ? ` · Promo: ${formatMoney(Number(p.promo_price))}` : ""}
                  {p.category ? ` · ${(p.category as { name: string }).name}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setContentProduct({ id: p.id, title: p.title, type: p.type })}
                >
                  {p.type === "course" ? (
                    <PlayCircle className="mr-1.5 size-4" aria-hidden />
                  ) : p.type === "ebook" ? (
                    <BookOpen className="mr-1.5 size-4" aria-hidden />
                  ) : (
                    <Layers className="mr-1.5 size-4" aria-hidden />
                  )}
                  Conteúdo
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingId(p.id);
                    setTitle(p.title);
                    setSlug(p.slug);
                    setType(p.type as "course" | "ebook" | "bundle");
                    setCategoryId(p.category_id ?? "none");
                    setShortDescription(p.short_description);
                    setDescription(p.description);
                    setIncludedContent(p.included_content);
                    setCoverUrl(p.cover_url ?? "");
                    setAuthor(p.author ?? "");
                    setPageCount(p.page_count ? String(p.page_count) : "");
                    setPrice(String(p.price));
                    setPromoPrice(p.promo_price !== null ? String(p.promo_price) : "");
                    setStatus(p.status as typeof status);
                    setIsFeatured(p.is_featured);
                    setShowForm(true);
                  }}
                >
                  <Pencil className="mr-1 size-3.5" aria-hidden /> Editar
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/produto/$slug" params={{ slug: p.slug }}>
                    <ExternalLink className="size-4" aria-label="Ver página pública" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

function ProductContentPanel({
  product,
  onClose,
}: {
  product: { id: string; title: string; type: string };
  onClose: () => void;
}) {
  return (
    <div className="surface-flat space-y-4 border-brand/40 p-5">
      <div className="flex items-center justify-between gap-2 border-b pb-3">
        <div>
          <p className="eyebrow">Conteúdo de {PRODUCT_TYPE_LABEL[product.type] ?? product.type}</p>
          <h2 className="text-xl font-extrabold">{product.title}</h2>
        </div>
        <Button variant="outline" size="sm" onClick={onClose}>
          Fechar
        </Button>
      </div>
      {product.type === "course" ? <CourseContentEditor productId={product.id} /> : null}
      {product.type === "ebook" ? <EbookContentEditor productId={product.id} /> : null}
      {product.type === "bundle" ? <BundleContentEditor productId={product.id} /> : null}
    </div>
  );
}

function CourseContentEditor({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const getFn = useServerFn(getAdminCourseContent);
  const saveMetaFn = useServerFn(upsertAdminCourseMeta);
  const saveModFn = useServerFn(upsertAdminModule);
  const delModFn = useServerFn(deleteAdminModule);
  const saveLesFn = useServerFn(upsertAdminLesson);
  const delLesFn = useServerFn(deleteAdminLesson);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "course-content", productId],
    queryFn: () => getFn({ data: { productId } }),
  });

  const [instructorName, setInstructorName] = useState("");
  const [modTitle, setModTitle] = useState("");
  const [lessonModuleId, setLessonModuleId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonUrl, setLessonUrl] = useState("");

  useEffect(() => {
    if (data?.course) setInstructorName(data.course.instructor_name ?? "");
    if (data?.modules[0] && !lessonModuleId) setLessonModuleId(data.modules[0].id);
  }, [data, lessonModuleId]);

  if (isLoading || !data) return <ListSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 space-y-1">
          <Label>Professor / responsável</Label>
          <Input value={instructorName} onChange={(e) => setInstructorName(e.target.value)} />
        </div>
        <Button
          size="sm"
          onClick={async () => {
            await saveMetaFn({ data: { courseId: data.course.id, instructorName } });
            toast.success("Dados do curso salvos.");
            void queryClient.invalidateQueries({ queryKey: ["admin", "course-content", productId] });
          }}
        >
          Salvar professor
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 border-t pt-4">
        <div className="flex-1 space-y-1">
          <Label>Novo módulo</Label>
          <Input value={modTitle} onChange={(e) => setModTitle(e.target.value)} placeholder="Ex: Módulo 1 — Estratégia" />
        </div>
        <Button
          size="sm"
          onClick={async () => {
            if (!modTitle.trim()) return;
            await saveModFn({
              data: { courseId: data.course.id, title: modTitle, sortOrder: data.modules.length },
            });
            setModTitle("");
            toast.success("Módulo criado.");
            void queryClient.invalidateQueries({ queryKey: ["admin", "course-content", productId] });
          }}
        >
          Adicionar módulo
        </Button>
      </div>

      {data.modules.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-3">
          <Select value={lessonModuleId} onValueChange={setLessonModuleId}>
            <SelectTrigger>
              <SelectValue placeholder="Módulo" />
            </SelectTrigger>
            <SelectContent>
              {data.modules.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="Título da aula" />
          <div className="flex gap-2">
            <Input value={lessonUrl} onChange={(e) => setLessonUrl(e.target.value)} placeholder="Link ou ID YouTube" />
            <Button
              size="sm"
              onClick={async () => {
                if (!lessonModuleId || !lessonTitle.trim()) return;
                try {
                  await saveLesFn({
                    data: {
                      moduleId: lessonModuleId,
                      title: lessonTitle,
                      sourceUrl: lessonUrl || null,
                      sortOrder: data.lessons.filter((l) => l.module_id === lessonModuleId).length,
                    },
                  });
                  setLessonTitle("");
                  setLessonUrl("");
                  toast.success("Aula adicionada.");
                  void queryClient.invalidateQueries({ queryKey: ["admin", "course-content", productId] });
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Erro ao criar aula.");
                }
              }}
            >
              Adicionar
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {data.modules.map((m) => (
          <div key={m.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-bold">{m.title}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await delModFn({ data: { id: m.id } });
                  void queryClient.invalidateQueries({ queryKey: ["admin", "course-content", productId] });
                }}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
            <ul className="space-y-1 pl-3">
              {data.lessons
                .filter((l) => l.module_id === m.id)
                .map((l) => (
                  <li key={l.id} className="flex items-center justify-between text-sm">
                    <span>
                      {l.title}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({l.youtube_video_id ? `YT: ${l.youtube_video_id}` : "sem vídeo"})
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await delLesFn({ data: { id: l.id } });
                        void queryClient.invalidateQueries({ queryKey: ["admin", "course-content", productId] });
                      }}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function EbookContentEditor({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const getFn = useServerFn(getAdminEbookAsset);
  const saveFn = useServerFn(saveAdminEbookAsset);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "ebook-asset", productId],
    queryFn: () => getFn({ data: { productId } }),
  });

  const [driveInput, setDriveInput] = useState("");
  const [allowRead, setAllowRead] = useState(true);
  const [allowDownload, setAllowDownload] = useState(false);

  useEffect(() => {
    if (data) {
      setDriveInput(data.google_drive_file_id);
      setAllowRead(data.allow_read);
      setAllowDownload(data.allow_download);
    }
  }, [data]);

  if (isLoading) return <ListSkeleton rows={2} />;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Link ou File ID do Google Drive</Label>
        <Input
          value={driveInput}
          onChange={(e) => setDriveInput(e.target.value)}
          placeholder="https://drive.google.com/file/d/.../view ou ID"
        />
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={allowRead} onCheckedChange={(v) => setAllowRead(Boolean(v))} />
          Permitir leitura online (PDF.js)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={allowDownload} onCheckedChange={(v) => setAllowDownload(Boolean(v))} />
          Permitir download do PDF
        </label>
      </div>
      {data?.validated_at ? (
        <p className="text-sm text-success font-medium">
          PDF validado: {data.file_name} ({data.size_bytes ? `${Math.round(data.size_bytes / 1024)} KB` : "tamanho n/d"})
        </p>
      ) : data?.validation_error ? (
        <p className="text-sm text-destructive">{data.validation_error}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={async () => {
            try {
              const res = await saveFn({
                data: { productId, driveInput, allowRead, allowDownload, validateNow: true },
              });
              void queryClient.invalidateQueries({ queryKey: ["admin", "ebook-asset", productId] });
              if (res.validationError) toast.warning(res.validationError);
              else toast.success("PDF validado e salvo.");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Erro ao salvar PDF.");
            }
          }}
        >
          Salvar e validar no Drive
        </Button>
      </div>
    </div>
  );
}

function BundleContentEditor({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const getFn = useServerFn(getAdminBundleItems);
  const saveFn = useServerFn(saveAdminBundleItems);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "bundle-items", productId],
    queryFn: () => getFn({ data: { productId } }),
  });

  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    if (data?.selectedIds) setSelected(data.selectedIds);
  }, [data?.selectedIds]);

  if (isLoading || !data) return <ListSkeleton rows={3} />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Selecione os cursos e e-books incluídos neste combo:</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {data.candidates.map((c) => {
          const checked = selected.includes(c.id);
          return (
            <label key={c.id} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
              <Checkbox
                checked={checked}
                onCheckedChange={(v) =>
                  setSelected((prev) => (v ? [...prev, c.id] : prev.filter((id) => id !== c.id)))
                }
              />
              <span className="font-medium">{c.title}</span>
              <Badge variant="outline" className="ml-auto">
                {PRODUCT_TYPE_LABEL[c.type] ?? c.type}
              </Badge>
            </label>
          );
        })}
      </div>
      <Button
        size="sm"
        onClick={async () => {
          await saveFn({ data: { bundleId: data.bundleId, productIds: selected } });
          toast.success("Itens do combo atualizados.");
          void queryClient.invalidateQueries({ queryKey: ["admin", "bundle-items", productId] });
        }}
      >
        Salvar composição do combo
      </Button>
    </div>
  );
}
