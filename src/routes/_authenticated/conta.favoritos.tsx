import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ProductCard } from "@/components/site/ProductCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { myFavoritesQuery, removeFavorite } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/favoritos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Favoritos — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: MyFavoritesPage,
});

function MyFavoritesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(myFavoritesQuery);
  const removeFn = useServerFn(removeFavorite);

  const removeMutation = useMutation({
    mutationFn: (productId: string) => removeFn({ data: { productId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["student", "favorites"] });
      toast.success("Removido dos favoritos.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível remover.");
    },
  });

  return (
    <StudentLayout
      title="Favoritos"
      description="Cursos, e-books e combos salvos para consultar depois."
    >
      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          title="Nenhum favorito salvo"
          description="Marque produtos como favoritos no catálogo para acessá-los rapidamente aqui."
          action={
            <Button asChild>
              <Link to="/catalogo">Explorar catálogo</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((product) => (
            <div key={product.id} className="flex flex-col gap-2">
              <ProductCard product={product} />
              <Button
                variant="outline"
                size="sm"
                disabled={removeMutation.isPending}
                onClick={() => removeMutation.mutate(product.id)}
              >
                <Trash2 className="mr-1.5 size-4" aria-hidden /> Remover dos favoritos
              </Button>
            </div>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
