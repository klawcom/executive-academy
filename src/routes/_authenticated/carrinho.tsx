import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowRight, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/hooks/use-cart";
import { applyCartCoupon, cartDetailsQuery } from "@/lib/checkout.functions";
import { formatMoney, PRODUCT_TYPE_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/carrinho")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Carrinho — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: CartPage,
});

function CartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cart = useCart();
  const { data, isLoading, isError, refetch } = useQuery(cartDetailsQuery);
  const applyCouponFn = useServerFn(applyCartCoupon);

  const [couponInput, setCouponInput] = useState("");

  const couponMutation = useMutation({
    mutationFn: (code: string) => applyCouponFn({ data: { code } }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      if (res.applied) toast.success(`Cupom ${res.code} aplicado.`);
      else toast.success("Cupom removido.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível aplicar o cupom."),
  });

  const handleRemoveItem = async (productId: string) => {
    await cart.remove.mutateAsync(productId);
    void queryClient.invalidateQueries({ queryKey: ["cart", "details"] });
    toast.success("Item removido do carrinho.");
  };

  const onApplyCoupon = (e: FormEvent) => {
    e.preventDefault();
    couponMutation.mutate(couponInput);
  };

  return (
    <SiteLayout>
      <Container className="py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Carrinho</h1>
          <p className="mt-1 text-muted-foreground">Revise os conteúdos selecionados antes de finalizar a compra.</p>
        </div>

        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : !data?.items.length ? (
          <EmptyState
            title="Seu carrinho está vazio"
            description="Explore nossos cursos, e-books e combos executivos."
            action={
              <Button asChild>
                <Link to="/catalogo">
                  <ShoppingBag className="mr-1.5 size-4" aria-hidden /> Explorar catálogo
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-3">
              {data.items.map((item) => (
                <article key={item.productId} className="surface-flat flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="size-16 rounded-lg object-cover bg-muted shrink-0"
                      />
                    ) : (
                      <div className="flex size-16 items-center justify-center rounded-lg bg-muted shrink-0">
                        <ShoppingBag className="size-6 text-muted-foreground" aria-hidden />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <Badge variant="outline">{PRODUCT_TYPE_LABEL[item.type] ?? item.type}</Badge>
                      <Link to="/produto/$slug" params={{ slug: item.slug }} className="block truncate font-bold hover:underline">
                        {item.title}
                      </Link>
                      {item.alreadyOwned ? (
                        <p className="flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                          <AlertCircle className="size-3.5" aria-hidden /> Você já possui acesso ativo a este produto.
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-display font-bold">{formatMoney(item.lineTotal)}</p>
                      {item.discountAmount > 0 ? (
                        <p className="text-xs text-muted-foreground line-through">{formatMoney(item.unitPrice)}</p>
                      ) : null}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${item.title}`}
                      onClick={() => void handleRemoveItem(item.productId)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            {/* Summary */}
            <aside className="surface-flat h-fit space-y-5 p-5">
              <h2 className="text-lg font-extrabold">Resumo do pedido</h2>

              <form onSubmit={onApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Código do cupom"
                    aria-label="Código do cupom"
                  />
                  <Button type="submit" variant="outline" disabled={couponMutation.isPending}>
                    <Tag className="mr-1.5 size-4" aria-hidden /> Aplicar
                  </Button>
                </div>
                {data.couponCode && !data.couponError ? (
                  <div className="flex items-center justify-between text-xs text-success">
                    <span>Cupom aplicado: {data.couponCode}</span>
                    <button type="button" className="underline" onClick={() => couponMutation.mutate("")}>
                      Remover
                    </button>
                  </div>
                ) : null}
                {data.couponError ? <p className="text-xs text-destructive">{data.couponError}</p> : null}
              </form>

              <div className="space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatMoney(data.subtotal)}</span>
                </div>
                {data.discountTotal > 0 ? (
                  <div className="flex justify-between text-success">
                    <span>Descontos</span>
                    <span>-{formatMoney(data.discountTotal)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t pt-2 text-base font-extrabold">
                  <span>Total</span>
                  <span className="font-display text-xl">{formatMoney(data.total)}</span>
                </div>
              </div>

              <Button className="w-full" size="lg" onClick={() => navigate({ to: "/checkout" })}>
                Prosseguir para checkout <ArrowRight className="ml-1.5 size-4" aria-hidden />
              </Button>
            </aside>
          </div>
        )}
      </Container>
    </SiteLayout>
  );
}
