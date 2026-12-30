import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminDashboardQuery } from "@/lib/admin.functions";
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatMoney, PRODUCT_TYPE_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Dashboard Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError, refetch } = useQuery(adminDashboardQuery(days));

  const exportSummaryCsv = () => {
    if (!data) return;
    downloadCsv(
      `dashboard-executive-academy-${days}d.csv`,
      ["Indicador", "Valor"],
      [
        ["Período (dias)", days],
        ["Faturamento bruto (BRL)", data.grossRevenue.toFixed(2)],
        ["Faturamento líquido (BRL)", data.netRevenue !== null ? data.netRevenue.toFixed(2) : "Sem dados de taxas"],
        ["Vendas confirmadas", data.confirmedSales],
        ["Pedidos pendentes", data.pendingOrders],
        ["Pedidos cancelados/falhos", data.canceledOrders],
        ["Reembolsos confirmados", data.refundsCount],
        ["Total reembolsado (BRL)", data.refundedTotal.toFixed(2)],
        ["Ticket médio (BRL)", data.avgTicket.toFixed(2)],
        ["Total de alunos", data.totalStudents],
        ["Novos alunos no período", data.newStudents],
        ["Produtos publicados", data.publishedProducts],
      ],
    );
  };

  return (
    <AdminLayout
      title="Dashboard"
      description="Indicadores reais de vendas, alunos e operação da plataforma."
      actions={
        <>
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="w-40" aria-label="Período">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
              <SelectItem value="365">Últimos 12 meses</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportSummaryCsv} disabled={!data}>
            <Download className="mr-1.5 size-4" aria-hidden /> Exportar CSV
          </Button>
        </>
      }
    >
      {isLoading ? (
        <ListSkeleton rows={5} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Faturamento bruto" value={formatMoney(data.grossRevenue)} />
            <MetricCard
              label="Faturamento líquido"
              value={data.netRevenue !== null ? formatMoney(data.netRevenue) : "—"}
              hint={data.netRevenue === null ? "Sem taxas registradas" : undefined}
            />
            <MetricCard label="Vendas confirmadas" value={String(data.confirmedSales)} />
            <MetricCard label="Ticket médio" value={formatMoney(data.avgTicket)} />
            <MetricCard label="Pedidos pendentes" value={String(data.pendingOrders)} />
            <MetricCard label="Cancelados / falhos" value={String(data.canceledOrders)} />
            <MetricCard
              label="Reembolsos"
              value={String(data.refundsCount)}
              hint={data.refundedTotal > 0 ? formatMoney(data.refundedTotal) : undefined}
            />
            <MetricCard
              label="Alunos"
              value={String(data.totalStudents)}
              hint={`+${data.newStudents} no período · ${data.publishedProducts} produtos publicados`}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Sales by day */}
            <section className="surface-flat space-y-3 p-5">
              <h2 className="text-lg font-bold">Vendas por dia</h2>
              {data.salesByDay.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma venda confirmada no período selecionado.</p>
              ) : (
                <div className="space-y-2">
                  {data.salesByDay.map((row) => (
                    <div key={row.date} className="flex items-center justify-between border-b pb-2 text-sm last:border-0">
                      <span className="font-medium">{row.date}</span>
                      <span className="text-muted-foreground">{row.count} pedido(s)</span>
                      <span className="font-display font-bold">{formatMoney(row.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Top sellers */}
            <section className="surface-flat space-y-3 p-5">
              <h2 className="text-lg font-bold">Produtos mais vendidos</h2>
              {data.topSellers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ainda não há vendas pagas registradas.</p>
              ) : (
                <div className="space-y-2">
                  {data.topSellers.map((item) => (
                    <div key={item.productId} className="flex items-center justify-between gap-2 border-b pb-2 text-sm last:border-0">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{PRODUCT_TYPE_LABEL[item.type] ?? item.type}</p>
                      </div>
                      <Badge variant="secondary">{item.salesCount} venda(s)</Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent activity */}
          <section className="surface-flat space-y-3 p-5">
            <h2 className="text-lg font-bold">Atividade recente (auditoria)</h2>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum registro de auditoria ainda.</p>
            ) : (
              <div className="space-y-2">
                {data.recentActivity.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0">
                    <div>
                      <span className="font-semibold">{log.action}</span>{" "}
                      <span className="text-muted-foreground">({log.entity})</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(log.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string | undefined }) {
  return (
    <div className="surface-flat p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-2xl font-extrabold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
