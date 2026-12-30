import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Ban, CheckCircle2, KeyRound, Search, ShieldOff } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  adminStudentsQuery,
  getAdminStudentDetail,
  grantManualEntitlement,
  revokeManualEntitlement,
  toggleStudentBlock,
} from "@/lib/admin.functions";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/alunos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Alunos Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminStudentsPage,
});

function AdminStudentsPage() {
  const queryClient = useQueryClient();
  const { data: students, isLoading, isError, refetch } = useQuery(adminStudentsQuery);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [blockReason, setBlockReason] = useState("");
  const [grantProductId, setGrantProductId] = useState("");
  const [grantReason, setGrantReason] = useState("");
  const [revokeReason, setRevokeReason] = useState("");

  const detailFn = useServerFn(getAdminStudentDetail);
  const blockFn = useServerFn(toggleStudentBlock);
  const grantFn = useServerFn(grantManualEntitlement);
  const revokeFn = useServerFn(revokeManualEntitlement);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students ?? [];
    return (students ?? []).filter(
      (s) => s.full_name.toLowerCase().includes(q) || (s.email ?? "").toLowerCase().includes(q),
    );
  }, [students, search]);

  const detail = useQuery({
    queryKey: ["admin", "student-detail", selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => detailFn({ data: { userId: selectedId! } }),
  });

  const blockMutation = useMutation({
    mutationFn: (isBlocked: boolean) => blockFn({ data: { userId: selectedId!, isBlocked, reason: blockReason } }),
    onSuccess: () => {
      setBlockReason("");
      toast.success("Status da conta atualizado e auditado.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "students"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "student-detail", selectedId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao atualizar bloqueio."),
  });

  const grantMutation = useMutation({
    mutationFn: () => grantFn({ data: { userId: selectedId!, productId: grantProductId, reason: grantReason } }),
    onSuccess: () => {
      setGrantReason("");
      toast.success("Acesso manual concedido e auditado.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "student-detail", selectedId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao conceder acesso."),
  });

  const revokeMutation = useMutation({
    mutationFn: (entitlementId: string) => revokeFn({ data: { entitlementId, reason: revokeReason } }),
    onSuccess: () => {
      setRevokeReason("");
      toast.success("Acesso revogado e auditado.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "student-detail", selectedId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao revogar acesso."),
  });

  return (
    <AdminLayout title="Alunos" description="Gerencie contas, bloqueios e concessões/revogações manuais auditadas.">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou e-mail..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !filtered.length ? (
        <EmptyState title="Nenhum aluno encontrado" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-2">
            {filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  "surface-flat w-full space-y-1 p-3.5 text-left transition-colors",
                  selectedId === s.id ? "ring-2 ring-primary" : "hover:bg-accent/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-bold">{s.full_name || "Sem nome"}</p>
                  {s.is_blocked ? <Badge variant="destructive">Bloqueado</Badge> : null}
                </div>
                <p className="truncate text-xs text-muted-foreground">{s.email}</p>
              </button>
            ))}
          </div>

          <div className="surface-flat p-5">
            {!selectedId ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Selecione um aluno para ver a ficha completa.
              </p>
            ) : detail.isLoading || !detail.data?.profile ? (
              <ListSkeleton rows={4} />
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                  <div>
                    <h2 className="text-xl font-extrabold">{detail.data.profile.full_name || "Sem nome"}</h2>
                    <p className="text-sm text-muted-foreground">{detail.data.profile.email}</p>
                    <p className="text-xs text-muted-foreground">
                      Cadastro em {formatDate(detail.data.profile.created_at)}
                    </p>
                  </div>
                  <Badge variant={detail.data.profile.is_blocked ? "destructive" : "secondary"}>
                    {detail.data.profile.is_blocked ? "Bloqueado" : "Ativo"}
                  </Badge>
                </div>

                {/* Block / Unblock */}
                <div className="space-y-2 rounded-lg border p-4">
                  <Label htmlFor="block-reason">Bloquear / reativar conta (motivo obrigatório)</Label>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      id="block-reason"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      placeholder="Motivo do bloqueio ou reativação"
                      className="flex-1"
                    />
                    <Button
                      variant={detail.data.profile.is_blocked ? "default" : "destructive"}
                      size="sm"
                      disabled={blockMutation.isPending}
                      onClick={() => blockMutation.mutate(!detail.data!.profile!.is_blocked)}
                    >
                      {detail.data.profile.is_blocked ? (
                        <>
                          <CheckCircle2 className="mr-1.5 size-4" /> Reativar conta
                        </>
                      ) : (
                        <>
                          <Ban className="mr-1.5 size-4" /> Bloquear conta
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Grant manual entitlement */}
                <div className="space-y-2 rounded-lg border p-4">
                  <Label>Conceder acesso manual (motivo obrigatório)</Label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Select value={grantProductId} onValueChange={setGrantProductId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Escolha o produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {detail.data.products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={grantReason}
                      onChange={(e) => setGrantReason(e.target.value)}
                      placeholder="Motivo da concessão"
                    />
                    <Button
                      size="sm"
                      disabled={!grantProductId || grantMutation.isPending}
                      onClick={() => grantMutation.mutate()}
                    >
                      <KeyRound className="mr-1.5 size-4" /> Conceder acesso
                    </Button>
                  </div>
                </div>

                {/* Entitlements */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold">Entitlements</h3>
                    <Input
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="Motivo para revogação (se for revogar)"
                      className="max-w-xs h-8 text-xs"
                    />
                  </div>
                  {detail.data.entitlements.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum entitlement registrado.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.data.entitlements.map((e) => {
                        const prod = e.product as unknown as { title?: string } | null;
                        return (
                          <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                            <div>
                              <p className="font-semibold">{prod?.title ?? e.product_id}</p>
                              <p className="text-xs text-muted-foreground">
                                Origem: {e.source} · Concedido em {formatDate(e.granted_at)}
                                {e.grant_reason ? ` · Motivo: ${e.grant_reason}` : ""}
                                {e.revocation_reason ? ` · Revogação: ${e.revocation_reason}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={e.access_status === "active" ? "default" : "outline"}>
                                {e.access_status === "active" ? "Ativo" : "Revogado"}
                              </Badge>
                              {e.access_status === "active" ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={revokeMutation.isPending}
                                  onClick={() => revokeMutation.mutate(e.id)}
                                >
                                  <ShieldOff className="mr-1 size-3.5 text-destructive" /> Revogar
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Orders */}
                <div className="space-y-2">
                  <h3 className="font-bold">Pedidos do aluno</h3>
                  {detail.data.orders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum pedido.</p>
                  ) : (
                    detail.data.orders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                        <span>
                          {o.order_number} · {formatDate(o.created_at)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{ORDER_STATUS_LABEL[o.status] ?? o.status}</Badge>
                          <span className="font-bold">{formatMoney(Number(o.total), o.currency)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
