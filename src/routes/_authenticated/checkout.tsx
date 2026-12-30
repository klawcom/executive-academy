import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CreditCard, Lock, QrCode, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Button } from "@/components/ui/button";
import { cartDetailsQuery, createCheckoutOrder } from "@/lib/checkout.functions";
import { formatMoney, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/checkout")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Checkout — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery(cartDetailsQuery);
  const createOrderFn = useServerFn(createCheckoutOrder);
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card">("pix");

  const baseTotal = data?.total ?? 0;
  const pixDiscount = paymentMethod === "pix" ? Math.round(baseTotal * 20) / 100 : 0;
  const finalTotal = Math.max(0, Math.round((baseTotal - pixDiscount) * 100) / 100);

  const checkoutMutation = useMutation({
    mutationFn: () => createOrderFn({ data: { paymentMethod } }),
    onSuccess: (res) => {
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      toast.info(
        `Pedido ${res.orderNumber} criado. O pagamento aguarda configuração das credenciais InfinitePay no servidor.`,
      );
      void navigate({ to: "/pedido/$id", params: { id: res.orderId } });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível iniciar o pagamento."),
  });

  return (
    <SiteLayout>
      <Container className="py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Finalizar compra</h1>
            <p className="mt-1 text-muted-foreground">
              Os valores são recalculados no servidor e a liberação ocorre após confirmação do pagamento.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/carrinho">
              <ArrowLeft className="mr-1.5 size-4" aria-hidden /> Voltar ao carrinho
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : !data?.items.length ? (
          <EmptyState
            title="Nenhum item para finalizar"
            description="Adicione cursos ou e-books ao carrinho antes de prosseguir."
            action={
              <Button asChild>
                <Link to="/catalogo">Ver catálogo</Link>
              </Button>
            }
          />
        ) : (
          <div className="mx-auto max-w-2xl space-y-6">
            <section className="surface-flat space-y-3 p-6">
              <h2 className="text-lg font-extrabold">Forma de pagamento</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("pix")}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                    paymentMethod === "pix" ? "border-brand bg-brand/10 ring-1 ring-brand" : "hover:bg-accent/50",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <QrCode className="size-5 text-brand" aria-hidden />
                    <div>
                      <p className="font-bold">Pix</p>
                      <p className="text-xs text-success font-semibold">20% de desconto</p>
                    </div>
                  </div>
                  <span className="font-display font-bold">
                    {formatMoney(Math.max(0, Math.round((baseTotal - baseTotal * 0.2) * 100) / 100))}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                    paymentMethod === "card" ? "border-brand bg-brand/10 ring-1 ring-brand" : "hover:bg-accent/50",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="size-5 text-muted-foreground" aria-hidden />
                    <div>
                      <p className="font-bold">Cartão de crédito</p>
                      <p className="text-xs text-muted-foreground">Valor padrão</p>
                    </div>
                  </div>
                  <span className="font-display font-bold">{formatMoney(baseTotal)}</span>
                </button>
              </div>
            </section>

            <section className="surface-flat space-y-4 p-6">
              <h2 className="text-lg font-extrabold">Conferência dos itens</h2>
              <ul className="divide-y">
                {data.items.map((item) => (
                  <li key={item.productId} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-bold">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{PRODUCT_TYPE_LABEL[item.type] ?? item.type}</p>
                    </div>
                    <span className="font-display font-bold">{formatMoney(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-1.5 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatMoney(data.subtotal)}</span>
                </div>
                {data.discountTotal > 0 ? (
                  <div className="flex justify-between text-success">
                    <span>Desconto ({data.couponCode})</span>
                    <span>-{formatMoney(data.discountTotal)}</span>
                  </div>
                ) : null}
                {pixDiscount > 0 ? (
                  <div className="flex justify-between text-success">
                    <span>Desconto Pix (20%)</span>
                    <span>-{formatMoney(pixDiscount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t pt-2 text-lg font-extrabold">
                  <span>Total</span>
                  <span className="font-display text-2xl">{formatMoney(finalTotal)}</span>
                </div>
              </div>
            </section>

            <div className="surface-flat space-y-4 p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="size-5 text-brand shrink-0" aria-hidden />
                <span>Pagamento processado em ambiente seguro via InfinitePay. Acesso vitalício após confirmação.</span>
              </div>
              <Button
                size="lg"
                className="w-full"
                disabled={checkoutMutation.isPending}
                onClick={() => checkoutMutation.mutate()}
              >
                <Lock className="mr-1.5 size-4" aria-hidden />
                {checkoutMutation.isPending ? "Gerando checkout..." : "Ir para pagamento seguro"}
              </Button>
            </div>
          </div>
        )}
      </Container>
    </SiteLayout>
  );
}
