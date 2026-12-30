import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { myOrdersQuery } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/compras")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Minhas Compras — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { data, isLoading, isError, refetch } = useQuery(myOrdersQuery);

  return (
    <StudentLayout
      title="Minhas Compras"
      description="Histórico completo dos seus pedidos e pagamentos."
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          title="Nenhuma compra registrada"
          description="Seus pedidos e recibos aparecerão aqui após a primeira compra."
          action={
            <Button asChild>
              <Link to="/catalogo">Ver catálogo</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {data.map((order) => (
            <article key={order.id} className="surface-flat space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div>
                  <p className="text-lg font-extrabold">Pedido {order.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">Realizado em {formatDate(order.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={order.status === "paid" ? "default" : "secondary"}>
                    {ORDER_STATUS_LABEL[order.status] ?? order.status}
                  </Badge>
                  <span className="font-display text-lg font-extrabold">
                    {formatMoney(order.total, order.currency)}
                  </span>
                </div>
              </div>

              <ul className="space-y-2">
                {order.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{PRODUCT_TYPE_LABEL[item.type] ?? item.type}</Badge>
                      <span className="font-semibold">{item.title}</span>
                      {item.refundedAt ? (
                        <Badge variant="destructive" className="text-[11px]">
                          Reembolsado
                        </Badge>
                      ) : null}
                    </div>
                    <span className="font-medium text-muted-foreground">
                      {formatMoney(item.lineTotal, order.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                <span>
                  Forma de pagamento:{" "}
                  <strong className="text-foreground">
                    {order.payment?.captureMethod || order.paymentMethod || "A definir"}
                  </strong>
                  {order.payment?.installments && order.payment.installments > 1
                    ? ` (${order.payment.installments}x)`
                    : ""}
                </span>
                {order.couponCode ? <span>Cupom: {order.couponCode}</span> : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
