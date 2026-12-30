import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Infinity as InfinityIcon, PlayCircle } from "lucide-react";

import { ProductCover } from "@/components/site/ProductCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { myCoursesQuery } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/cursos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Meus Cursos — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: MyCoursesPage,
});

function MyCoursesPage() {
  const { data, isLoading, isError, refetch } = useQuery(myCoursesQuery);

  return (
    <StudentLayout
      title="Meus Cursos"
      description="Todos os cursos com acesso vitalício desbloqueado na sua conta."
    >
      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          title="Nenhum curso desbloqueado"
          description="Quando você adquirir um curso ou combo, ele aparecerá aqui com acesso vitalício."
          action={
            <Button asChild>
              <Link to="/cursos">Explorar cursos</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map(({ product, instructorName }) => (
            <article key={product.id} className="surface flex flex-col overflow-hidden">
              <ProductCover product={product} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="gap-1">
                    <InfinityIcon className="size-3.5" aria-hidden /> Acesso vitalício
                  </Badge>
                </div>
                <h2 className="text-lg font-bold leading-snug">{product.title}</h2>
                {instructorName ? (
                  <p className="text-xs font-medium text-muted-foreground">Professor(a): {instructorName}</p>
                ) : null}
                {product.short_description ? (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{product.short_description}</p>
                ) : null}
                <div className="mt-auto pt-3">
                  <Button asChild className="w-full">
                    <Link to="/conta/curso/$productId" params={{ productId: product.id }}>
                      <PlayCircle className="mr-1.5 size-4" aria-hidden /> ACESSAR CURSO
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
