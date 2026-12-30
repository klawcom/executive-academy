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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminCouponsQuery, deleteAdminCoupon, upsertAdminCoupon } from "@/lib/admin.functions";
import { formatDate, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/cupons")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Cupons Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminCouponsPage,
});

function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminCouponsQuery);
  const upsertFn = useServerFn(upsertAdminCoupon);
  const deleteFn = useServerFn(deleteAdminCoupon);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setType("percent");
    setValue("10");
    setMaxRedemptions("");
    setMinOrderAmount("");
    setExpiresAt("");
    setIsActive(true);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      upsertFn({
        data: {
          ...(editingId ? { id: editingId } : {}),
          code,
          type,
          value: Number.parseFloat(value.replace(",", ".")) || 0,
          maxRedemptions: maxRedemptions ? Number.parseInt(maxRedemptions, 10) : null,
          minOrderAmount: minOrderAmount ? Number.parseFloat(minOrderAmount.replace(",", ".")) : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          isActive,
        },
      }),
    onSuccess: () => {
      toast.success(editingId ? "Cupom atualizado." : "Cupom criado.");
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar cupom."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Cupom excluído.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao excluir cupom."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AdminLayout title="Cupons" description="Crie cupons percentuais ou de valor fixo para o checkout.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={onSubmit} className="surface-flat h-fit space-y-4 p-5">
          <h2 className="text-lg font-bold">{editingId ? "Editar cupom" : "Novo cupom"}</h2>
          <div className="space-y-2">
            <Label htmlFor="cup-code">Código</Label>
            <Input
              id="cup-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EX: EXECUTIVO20"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="cup-type">Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger id="cup-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percentual (%)</SelectItem>
                  <SelectItem value="fixed">Valor fixo (R$)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cup-val">Valor</Label>
              <Input id="cup-val" type="number" step="0.01" min={0.01} required value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="cup-max">Limite de usos</Label>
              <Input id="cup-max" type="number" min={1} value={maxRedemptions} onChange={(e) => setMaxRedemptions(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cup-min">Pedido mínimo (R$)</Label>
              <Input id="cup-min" type="number" step="0.01" min={0} value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cup-exp">Validade (opcional)</Label>
            <Input id="cup-exp" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(Boolean(v))} />
            Cupom ativo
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
            <EmptyState title="Nenhum cupom cadastrado" />
          ) : (
            data.map((c) => (
              <div key={c.id} className="surface-flat flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-lg font-extrabold">{c.code}</p>
                    <Badge variant={c.is_active ? "default" : "outline"}>{c.is_active ? "Ativo" : "Inativo"}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Desconto: {c.type === "percent" ? `${c.value}%` : formatMoney(Number(c.value))}
                    {c.expires_at ? ` · Expira em ${formatDate(c.expires_at)}` : ""}
                    {c.max_redemptions ? ` · Máx ${c.max_redemptions} usos` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(c.id);
                      setCode(c.code);
                      setType(c.type as "percent" | "fixed");
                      setValue(String(c.value));
                      setMaxRedemptions(c.max_redemptions ? String(c.max_redemptions) : "");
                      setMinOrderAmount(c.min_order_amount ? String(c.min_order_amount) : "");
                      setExpiresAt(c.expires_at ? c.expires_at.slice(0, 10) : "");
                      setIsActive(c.is_active);
                    }}
                  >
                    <Pencil className="mr-1 size-3.5" /> Editar
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => deleteMutation.mutate(c.id)}>
                    <Trash2 className="size-3.5 text-destructive" />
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
