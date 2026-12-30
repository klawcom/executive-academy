import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquarePlus, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import {
  createSupportTicket,
  getSupportTicketDetail,
  replySupportTicket,
  SUPPORT_CATEGORIES,
  SUPPORT_STATUS_LABEL,
  supportTicketsQuery,
} from "@/lib/student.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/conta/suporte")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Suporte — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: SupportPage,
});

function SupportPage() {
  const queryClient = useQueryClient();
  const { data: tickets, isLoading, isError, refetch } = useQuery(supportTicketsQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const [category, setCategory] = useState<(typeof SUPPORT_CATEGORIES)[number]["value"]>("access");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [replyBody, setReplyBody] = useState("");

  const detailFn = useServerFn(getSupportTicketDetail);
  const createFn = useServerFn(createSupportTicket);
  const replyFn = useServerFn(replySupportTicket);

  const activeDetail = useQuery({
    queryKey: ["student", "ticket-detail", selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => detailFn({ data: { ticketId: selectedId! } }),
  });

  const createMutation = useMutation({
    mutationFn: () => createFn({ data: { category, subject, body } }),
    onSuccess: (created) => {
      toast.success(`Chamado #${created.ticket_number} aberto com sucesso.`);
      setSubject("");
      setBody("");
      setShowNewForm(false);
      setSelectedId(created.id);
      void queryClient.invalidateQueries({ queryKey: ["student", "tickets"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível abrir o chamado.");
    },
  });

  const replyMutation = useMutation({
    mutationFn: () => replyFn({ data: { ticketId: selectedId!, body: replyBody } }),
    onSuccess: () => {
      setReplyBody("");
      void queryClient.invalidateQueries({ queryKey: ["student", "ticket-detail", selectedId] });
      void queryClient.invalidateQueries({ queryKey: ["student", "tickets"] });
      toast.success("Resposta enviada.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível enviar a resposta.");
    },
  });

  const onCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  const onReplySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !selectedId) return;
    replyMutation.mutate();
  };

  return (
    <StudentLayout
      title="Suporte"
      description="Atendimento interno da EXECUTIVE ACADEMY."
      actions={
        <Button onClick={() => setShowNewForm((v) => !v)}>
          <MessageSquarePlus className="mr-1.5 size-4" aria-hidden />
          {showNewForm ? "Fechar formulário" : "Novo chamado"}
        </Button>
      }
    >
      {showNewForm ? (
        <form onSubmit={onCreateSubmit} className="surface-flat space-y-4 p-5">
          <h2 className="text-lg font-bold">Abrir nova solicitação</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sup-category">Assunto / Categoria</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as typeof category)}>
                <SelectTrigger id="sup-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORT_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sup-subject">Título</Label>
              <Input
                id="sup-subject"
                required
                minLength={3}
                maxLength={160}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Resumo da solicitação"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sup-body">Mensagem</Label>
            <Textarea
              id="sup-body"
              required
              rows={4}
              maxLength={5000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Descreva sua dúvida ou solicitação com detalhes."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowNewForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Enviando..." : "Enviar solicitação"}
            </Button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !tickets?.length ? (
        <EmptyState
          title="Nenhum chamado aberto"
          description="Se precisar de ajuda com acesso, pagamentos ou conteúdos, abra um chamado."
          action={<Button onClick={() => setShowNewForm(true)}>Abrir primeiro chamado</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          {/* Ticket list */}
          <div className="space-y-2">
            {tickets.map((t) => {
              const active = selectedId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={cn(
                    "surface-flat w-full space-y-1.5 p-4 text-left transition-colors",
                    active ? "ring-2 ring-primary" : "hover:bg-accent/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-muted-foreground">#{t.ticket_number}</span>
                    <Badge variant={t.status === "closed" ? "outline" : "secondary"}>
                      {SUPPORT_STATUS_LABEL[t.status] ?? t.status}
                    </Badge>
                  </div>
                  <p className="line-clamp-1 font-bold">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">Atualizado em {formatDate(t.updated_at)}</p>
                </button>
              );
            })}
          </div>

          {/* Conversation */}
          <div className="surface-flat p-5">
            {!selectedId ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Selecione um chamado ao lado para acompanhar a conversa.
              </p>
            ) : activeDetail.isLoading ? (
              <ListSkeleton rows={3} />
            ) : !activeDetail.data ? (
              <ErrorState title="Chamado não encontrado" />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-4">
                  <div>
                    <p className="text-xs font-bold text-muted-foreground">
                      Chamado #{activeDetail.data.ticket.ticket_number}
                    </p>
                    <h2 className="text-xl font-extrabold">{activeDetail.data.ticket.subject}</h2>
                  </div>
                  <Badge variant={activeDetail.data.ticket.status === "closed" ? "outline" : "secondary"}>
                    {SUPPORT_STATUS_LABEL[activeDetail.data.ticket.status] ?? activeDetail.data.ticket.status}
                  </Badge>
                </div>

                <div className="space-y-3">
                  {activeDetail.data.messages.map((msg) => {
                    const isStudent = msg.author_role === "student";
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "rounded-xl border p-4",
                          isStudent ? "ml-4 bg-background/70" : "mr-4 bg-secondary/60",
                        )}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="font-bold text-foreground">
                            {isStudent ? "Você" : "Equipe EXECUTIVE ACADEMY"}
                          </span>
                          <span>{formatDate(msg.created_at)}</span>
                        </div>
                        <p className="whitespace-pre-line text-sm">{msg.body}</p>
                      </div>
                    );
                  })}
                </div>

                {activeDetail.data.ticket.status === "closed" ? (
                  <p className="rounded-lg border bg-muted/40 p-3 text-center text-xs text-muted-foreground">
                    Este chamado foi encerrado. Caso precise de mais ajuda, abra um novo chamado.
                  </p>
                ) : (
                  <form onSubmit={onReplySubmit} className="space-y-3 border-t pt-4">
                    <Label htmlFor="reply-body">Responder</Label>
                    <Textarea
                      id="reply-body"
                      rows={3}
                      required
                      maxLength={5000}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Escreva sua resposta..."
                    />
                    <div className="flex justify-end">
                      <Button type="submit" disabled={replyMutation.isPending}>
                        <Send className="mr-1.5 size-4" aria-hidden />
                        {replyMutation.isPending ? "Enviando..." : "Enviar resposta"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
