import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock, Send } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  adminTicketsQuery,
  getAdminTicketDetail,
  replyAdminTicket,
  updateAdminTicketStatus,
} from "@/lib/admin.functions";
import { formatDate } from "@/lib/format";
import { SUPPORT_STATUS_LABEL } from "@/lib/student.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/atendimento")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Atendimento Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminSupportPage,
});

function AdminSupportPage() {
  const queryClient = useQueryClient();
  const { data: tickets, isLoading, isError, refetch } = useQuery(adminTicketsQuery);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const detailFn = useServerFn(getAdminTicketDetail);
  const replyFn = useServerFn(replyAdminTicket);
  const statusFn = useServerFn(updateAdminTicketStatus);

  const filtered = useMemo(
    () => (tickets ?? []).filter((t) => statusFilter === "all" || t.status === statusFilter),
    [tickets, statusFilter],
  );

  const detail = useQuery({
    queryKey: ["admin", "ticket-detail", selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => detailFn({ data: { ticketId: selectedId! } }),
  });

  const replyMutation = useMutation({
    mutationFn: () => replyFn({ data: { ticketId: selectedId!, body, isInternal } }),
    onSuccess: () => {
      setBody("");
      setIsInternal(false);
      toast.success(isInternal ? "Nota interna adicionada." : "Resposta enviada ao aluno.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "ticket-detail", selectedId] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao enviar mensagem."),
  });

  const statusMutation = useMutation({
    mutationFn: (status: "open" | "in_progress" | "waiting_for_student" | "resolved" | "closed") =>
      statusFn({ data: { ticketId: selectedId!, status } }),
    onSuccess: () => {
      toast.success("Status atualizado.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "ticket-detail", selectedId] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] });
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !selectedId) return;
    replyMutation.mutate();
  };

  return (
    <AdminLayout
      title="Atendimento"
      description="Responda chamados de alunos e registre observações internas."
      actions={
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {Object.entries(SUPPORT_STATUS_LABEL).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !filtered.length ? (
        <EmptyState title="Nenhum chamado encontrado" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-2">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "surface-flat w-full space-y-1 p-3.5 text-left transition-colors",
                  selectedId === t.id ? "ring-2 ring-primary" : "hover:bg-accent/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted-foreground">#{t.ticket_number}</span>
                  <Badge variant="secondary">{SUPPORT_STATUS_LABEL[t.status] ?? t.status}</Badge>
                </div>
                <p className="line-clamp-1 font-bold">{t.subject}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.student?.full_name || t.student?.email || t.user_id}
                </p>
              </button>
            ))}
          </div>

          <div className="surface-flat p-5">
            {!selectedId ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Selecione um chamado para visualizar e responder.
              </p>
            ) : detail.isLoading || !detail.data ? (
              <ListSkeleton rows={4} />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                  <div>
                    <p className="text-xs font-bold text-muted-foreground">
                      Chamado #{detail.data.ticket.ticket_number} · {detail.data.student?.full_name || detail.data.student?.email}
                    </p>
                    <h2 className="text-xl font-extrabold">{detail.data.ticket.subject}</h2>
                  </div>
                  <Select
                    value={detail.data.ticket.status}
                    onValueChange={(v) =>
                      statusMutation.mutate(v as "open" | "in_progress" | "waiting_for_student" | "resolved" | "closed")
                    }
                  >
                    <SelectTrigger className="w-52">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SUPPORT_STATUS_LABEL).map(([k, label]) => (
                        <SelectItem key={k} value={k}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  {detail.data.messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "rounded-xl border p-4",
                        m.is_internal
                          ? "border-amber-500/40 bg-amber-500/10"
                          : m.author_role === "admin"
                            ? "ml-4 bg-secondary/60"
                            : "mr-4 bg-background/70",
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-bold text-foreground">
                          {m.is_internal ? (
                            <>
                              <Lock className="size-3.5" aria-hidden /> Nota interna (invisível ao aluno)
                            </>
                          ) : m.author_role === "admin" ? (
                            "Administrador"
                          ) : (
                            "Aluno"
                          )}
                        </span>
                        <span>{formatDate(m.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-line text-sm">{m.body}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={onSubmit} className="space-y-3 border-t pt-4">
                  <Textarea
                    rows={3}
                    required
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={isInternal ? "Escreva uma observação interna..." : "Responder ao aluno..."}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <Checkbox checked={isInternal} onCheckedChange={(v) => setIsInternal(Boolean(v))} />
                      Observação interna (não visível ao aluno)
                    </label>
                    <Button type="submit" disabled={replyMutation.isPending}>
                      <Send className="mr-1.5 size-4" aria-hidden />
                      {replyMutation.isPending ? "Enviando..." : isInternal ? "Salvar nota" : "Enviar resposta"}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
