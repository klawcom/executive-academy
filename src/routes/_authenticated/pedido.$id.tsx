import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, ExternalLink, RefreshCw, XCircle } from "lucide-react";
import { useEffect, useRef } from "react";

import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { orderStatusQuery, verifyOrderPayment } from "@/lib/checkout.functions";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/pedido/$id")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Status do Pedido — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: OrderStatusPage,
});

function OrderStatusPage() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const verifyFn = useServerFn(verifyOrderPayment);
  const checkedRef = useRef(false);

  const { data: order, isLoading, isError, refetch, isFetching } = useQuery({
    ...orderStatusQuery(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "pending" || status === "awaiting_payment" ? 5000 : false;
    },
  });

  const runServerCheck = async () => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const transactionNsu = params?.get("transaction_nsu") || params?.get("transaction_id") || undefined;
    const slug = params?.get("slug") || params?.get("invoice_slug") || undefined;
    await verifyFn({ data: { orderId: id, ...(transactionNsu ? { transactionNsu } : {}), ...(slug ? { slug } : {}) } });
    await queryClient.invalidateQueries({ queryKey: ["order", "status", id] });
    await queryClient.invalidateQueries({ queryKey: ["cart"] });
  };

  useEffect(() => {
    if (!order || checkedRef.current) return;
    if (order.status === "pending" || order.status === "awaiting_payment") {
      checkedRef.current = true;
      void runServerCheck();
    }
  }, [order]);

  const payments = Array.isArray(order?.payments) ? order.payments : [];
  const checkoutUrl = payments[0]?.checkout_url ?? null;
  const items = Array.isArray(order?.order_items) ? order.order_items : [];

  return (
    <SiteLayout>
      <Container className="py-12">
        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : !order ? (
          <EmptyState
            title="Pedido não encontrado"
            description="Verifique o link ou consulte seu histórico em Minhas Compras."
            action={
              <Button asChild>
                <Link to="/conta/compras">Minhas Compras</Link>
              </Button>
            }
          />
        ) : (
          <div className="mx-auto max-w-2xl space-y-6">
            <section className="surface-flat space-y-4 p-8 text-center">
              {order.status === "paid" ? (
                <>
                  <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden />
                  <h1 className="text-3xl font-extrabold">Compra confirmada</h1>
                  <p className="text-muted-foreground">
                    Seu pagamento foi validado pelo servidor e o acesso vitalício aos conteúdos já está disponível.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Button asChild>
                      <Link to="/conta/cursos">Meus Cursos</Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link to="/conta/biblioteca">Minha Biblioteca</Link>
                    </Button>
                  </div>
                </>
              ) : order.status === "pending" || order.status === "awaiting_payment" ? (
                <>
                  <Clock className="mx-auto size-12 text-brand" aria-hidden />
                  <h1 className="text-3xl font-extrabold">Pagamento aguardando confirmação</h1>
                  <p className="text-muted-foreground">
                    Assim que a InfinitePay confirmar a compensação, seus produtos serão liberados automaticamente.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    {checkoutUrl ? (
                      <Button asChild>
                        <a href={checkoutUrl}>
                          Continuar pagamento <ExternalLink className="ml-1.5 size-4" aria-hidden />
                        </a>
                      </Button>
                    ) : null}
                    <Button variant="outline" disabled={isFetching} onClick={() => void runServerCheck().then(() => refetch())}>
                      <RefreshCw className="mr-1.5 size-4" aria-hidden />
                      {isFetching ? "Atualizando..." : "Atualizar status"}
                    </Button>
                  </div>
                </>
              ) : order.status === "canceled" ? (
                <>
                  <XCircle className="mx-auto size-12 text-muted-foreground" aria-hidden />
                  <h1 className="text-3xl font-extrabold">Compra cancelada</h1>
                  <p className="text-muted-foreground">
                    Este pedido foi cancelado. Você pode iniciar uma nova compra quando desejar.
                  </p>
                  <div className="pt-2">
                    <Button asChild>
                      <Link to="/catalogo">Voltar ao catálogo</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <XCircle className="mx-auto size-12 text-destructive" aria-hidden />
                  <h1 className="text-3xl font-extrabold">
                    {order.status === "failed" ? "Pagamento não aprovado" : ORDER_STATUS_LABEL[order.status] ?? order.status}
                  </h1>
                  <p className="text-muted-foreground">
                    Não houve liberação de acesso para este pedido. Caso tenha dúvidas, fale com o suporte.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Button asChild>
                      <Link to="/carrinho">Tentar novamente</Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link to="/conta/suporte">Suporte</Link>
                    </Button>
                  </div>
                </>
              )}
            </section>

            <section className="surface-flat space-y-3 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <p className="font-extrabold">Pedido {order.order_number}</p>
                  <p className="text-xs text-muted-foreground">Criado em {formatDate(order.created_at)}</p>
                </div>
                <Badge variant="secondary">{ORDER_STATUS_LABEL[order.status] ?? order.status}</Badge>
              </div>
              <ul className="space-y-2 text-sm">
                {items.map((it) => (
                  <li key={it.id} className="flex justify-between">
                    <span>{it.title_snapshot}</span>
                    <span className="font-semibold">{formatMoney(Number(it.line_total), order.currency)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t pt-3 font-extrabold">
                <span>Total</span>
                <span className="font-display text-lg">{formatMoney(Number(order.total), order.currency)}</span>
              </div>
            </section>
          </div>
        )}
      </Container>
    </SiteLayout>
  );
}
