import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminOrdersQuery } from "@/lib/admin.functions";
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/pedidos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Pedidos e Pagamentos Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminOrdersPage,
});

function AdminOrdersPage() {
  const { data: orders, isLoading, isError, refetch } = useQuery(adminOrdersQuery);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders ?? []).filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        (o.student?.full_name ?? "").toLowerCase().includes(q) ||
        (o.student?.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const exportCsv = () => {
    downloadCsv(
      "pedidos-executive-academy.csv",
      ["Pedido", "Data", "Aluno", "E-mail", "Status", "Subtotal", "Desconto", "Total", "Método"],
      filtered.map((o) => [
        o.order_number,
        o.created_at,
        o.student?.full_name ?? "",
        o.student?.email ?? "",
        ORDER_STATUS_LABEL[o.status] ?? o.status,
        Number(o.subtotal).toFixed(2),
        Number(o.discount_total).toFixed(2),
        Number(o.total).toFixed(2),
        o.payment_method ?? "",
      ]),
    );
  };

  return (
    <AdminLayout
      title="Pedidos e Pagamentos"
      description="Consulte pedidos, snapshots de itens, identificadores InfinitePay e reembolsos."
      actions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="mr-1.5 size-4" aria-hidden /> Exportar CSV
        </Button>
      }
    >
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número do pedido ou aluno..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {Object.entries(ORDER_STATUS_LABEL).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <ListSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !filtered.length ? (
        <EmptyState title="Nenhum pedido encontrado" />
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const items = Array.isArray(o.order_items) ? o.order_items : [];
            const payments = Array.isArray(o.payments) ? o.payments : [];
            return (
              <article key={o.id} className="surface-flat space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <p className="text-lg font-extrabold">{o.order_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.student?.full_name || "Aluno"} ({o.student?.email || o.user_id}) · {formatDate(o.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={o.status === "paid" ? "default" : "secondary"}>
                      {ORDER_STATUS_LABEL[o.status] ?? o.status}
                    </Badge>
                    <span className="font-display text-lg font-extrabold">{formatMoney(Number(o.total), o.currency)}</span>
                  </div>
                </div>

                <ul className="space-y-1 text-sm">
                  {items.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span>
                        {it.title_snapshot} ({it.type_snapshot})
                      </span>
                      <span className="font-medium">{formatMoney(Number(it.line_total), o.currency)}</span>
                    </li>
                  ))}
                </ul>

                {payments.length > 0 ? (
                  <div className="border-t pt-2 text-xs text-muted-foreground space-y-1">
                    {payments.map((pay) => (
                      <p key={pay.id}>
                        Gateway: {pay.gateway} · NSU: {pay.gateway_order_nsu}
                        {pay.transaction_nsu ? ` · TX: ${pay.transaction_nsu}` : ""}
                        {pay.capture_method ? ` · ${pay.capture_method}` : ""}
                      </p>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
