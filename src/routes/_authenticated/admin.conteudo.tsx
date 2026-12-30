import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { ErrorState, ListSkeleton } from "@/components/site/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  adminSiteContentQuery,
  deleteAdminBanner,
  deleteAdminFaq,
  deleteAdminTestimonial,
  upsertAdminBanner,
  upsertAdminFaq,
  upsertAdminPage,
  upsertAdminTestimonial,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/conteudo")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Conteúdo do site Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminSiteContentPage,
});

function AdminSiteContentPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminSiteContentQuery);

  const saveBannerFn = useServerFn(upsertAdminBanner);
  const delBannerFn = useServerFn(deleteAdminBanner);
  const saveFaqFn = useServerFn(upsertAdminFaq);
  const delFaqFn = useServerFn(deleteAdminFaq);
  const saveTestFn = useServerFn(upsertAdminTestimonial);
  const delTestFn = useServerFn(deleteAdminTestimonial);
  const savePageFn = useServerFn(upsertAdminPage);

  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [testName, setTestName] = useState("");
  const [testRole, setTestRole] = useState("");
  const [testQuote, setTestQuote] = useState("");

  const [editingPage, setEditingPage] = useState<{ id: string; title: string; body: string; isPublished: boolean } | null>(null);

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "site-content"] });

  const addBanner = useMutation({
    mutationFn: () => saveBannerFn({ data: { title: bannerTitle, subtitle: bannerSubtitle || null } }),
    onSuccess: () => {
      setBannerTitle("");
      setBannerSubtitle("");
      toast.success("Banner criado.");
      invalidate();
    },
  });

  const addFaq = useMutation({
    mutationFn: () => saveFaqFn({ data: { question: faqQuestion, answer: faqAnswer } }),
    onSuccess: () => {
      setFaqQuestion("");
      setFaqAnswer("");
      toast.success("FAQ adicionada.");
      invalidate();
    },
  });

  const addTestimonial = useMutation({
    mutationFn: () => saveTestFn({ data: { authorName: testName, authorRole: testRole || null, quote: testQuote } }),
    onSuccess: () => {
      setTestName("");
      setTestRole("");
      setTestQuote("");
      toast.success("Depoimento adicionado.");
      invalidate();
    },
  });

  const savePage = useMutation({
    mutationFn: () => savePageFn({ data: editingPage! }),
    onSuccess: () => {
      toast.success("Página institucional salva.");
      setEditingPage(null);
      invalidate();
    },
  });

  return (
    <AdminLayout title="Conteúdo do site" description="Gerencie banners, FAQ, depoimentos e páginas institucionais.">
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <Tabs defaultValue="banners" className="space-y-4">
          <TabsList>
            <TabsTrigger value="banners">Banners</TabsTrigger>
            <TabsTrigger value="faqs">FAQ</TabsTrigger>
            <TabsTrigger value="testimonials">Depoimentos</TabsTrigger>
            <TabsTrigger value="pages">Páginas institucionais</TabsTrigger>
          </TabsList>

          <TabsContent value="banners" className="space-y-4">
            <div className="surface-flat grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
              <Input value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} placeholder="Título do banner" />
              <Input value={bannerSubtitle} onChange={(e) => setBannerSubtitle(e.target.value)} placeholder="Subtítulo" />
              <Button onClick={() => bannerTitle.trim() && addBanner.mutate()}>
                <Plus className="mr-1.5 size-4" /> Adicionar banner
              </Button>
            </div>
            {data.banners.map((b) => (
              <div key={b.id} className="surface-flat flex items-center justify-between p-4">
                <div>
                  <p className="font-bold">{b.title}</p>
                  {b.subtitle ? <p className="text-sm text-muted-foreground">{b.subtitle}</p> : null}
                </div>
                <Button variant="ghost" size="sm" onClick={async () => { await delBannerFn({ data: { id: b.id } }); invalidate(); }}>
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="faqs" className="space-y-4">
            <div className="surface-flat space-y-3 p-4">
              <Input value={faqQuestion} onChange={(e) => setFaqQuestion(e.target.value)} placeholder="Pergunta" />
              <Textarea rows={2} value={faqAnswer} onChange={(e) => setFaqAnswer(e.target.value)} placeholder="Resposta" />
              <Button onClick={() => faqQuestion.trim() && faqAnswer.trim() && addFaq.mutate()}>
                <Plus className="mr-1.5 size-4" /> Adicionar pergunta
              </Button>
            </div>
            {data.faqs.map((f) => (
              <div key={f.id} className="surface-flat flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{f.question}</p>
                  <p className="text-sm text-muted-foreground">{f.answer}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={async () => { await delFaqFn({ data: { id: f.id } }); invalidate(); }}>
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="testimonials" className="space-y-4">
            <div className="surface-flat space-y-3 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="Nome do autor" />
                <Input value={testRole} onChange={(e) => setTestRole(e.target.value)} placeholder="Cargo / empresa (opcional)" />
              </div>
              <Textarea rows={2} value={testQuote} onChange={(e) => setTestQuote(e.target.value)} placeholder="Depoimento" />
              <Button onClick={() => testName.trim() && testQuote.trim() && addTestimonial.mutate()}>
                <Plus className="mr-1.5 size-4" /> Adicionar depoimento
              </Button>
            </div>
            {data.testimonials.map((t) => (
              <div key={t.id} className="surface-flat flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">
                    {t.author_name} {t.author_role ? `· ${t.author_role}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">“{t.quote}”</p>
                </div>
                <Button variant="ghost" size="sm" onClick={async () => { await delTestFn({ data: { id: t.id } }); invalidate(); }}>
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="pages" className="space-y-4">
            {editingPage ? (
              <div className="surface-flat space-y-4 p-5">
                <div className="space-y-2">
                  <Label>Título</Label>
                  <Input
                    value={editingPage.title}
                    onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Conteúdo</Label>
                  <Textarea
                    rows={10}
                    value={editingPage.body}
                    onChange={(e) => setEditingPage({ ...editingPage, body: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={editingPage.isPublished}
                    onCheckedChange={(v) => setEditingPage({ ...editingPage, isPublished: Boolean(v) })}
                  />
                  Página publicada
                </label>
                <div className="flex gap-2">
                  <Button onClick={() => savePage.mutate()} disabled={savePage.isPending}>
                    <Save className="mr-1.5 size-4" /> Salvar página
                  </Button>
                  <Button variant="outline" onClick={() => setEditingPage(null)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              {data.pages.map((p) => (
                <div key={p.id} className="surface-flat flex items-center justify-between p-4">
                  <div>
                    <p className="font-bold">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      /{p.slug} · {p.is_published ? "Publicada" : "Rascunho"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEditingPage({ id: p.id, title: p.title, body: p.body, isPublished: p.is_published })
                    }
                  >
                    Editar
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}
    </AdminLayout>
  );
}
