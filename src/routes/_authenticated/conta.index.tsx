import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Heart, LifeBuoy, PlayCircle, Receipt } from "lucide-react";

import { ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";
import { studentDashboardQuery } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Minha conta — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: StudentDashboardPage,
});

function StudentDashboardPage() {
  const { user, fullName } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery(studentDashboardQuery);

  const displayName = data?.profile?.full_name || fullName || user?.email?.split("@")[0] || "Aluno";

  return (
    <StudentLayout
      title={`Olá, ${displayName}`}
      description="Acesse seus cursos, e-books, compras e suporte em um só lugar."
      unreadNotifications={data?.unreadNotifications ?? 0}
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link to="/conta/cursos" className="surface group p-5 transition-transform hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <span className="eyebrow">Cursos desbloqueados</span>
                <PlayCircle className="size-5 text-brand" aria-hidden />
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold">{data?.courseCount ?? 0}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground group-hover:text-foreground">
                Acessar cursos <ArrowRight className="size-4" aria-hidden />
              </p>
            </Link>

            <Link to="/conta/biblioteca" className="surface group p-5 transition-transform hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <span className="eyebrow">E-books desbloqueados</span>
                <BookOpen className="size-5 text-brand" aria-hidden />
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold">{data?.ebookCount ?? 0}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground group-hover:text-foreground">
                Abrir biblioteca <ArrowRight className="size-4" aria-hidden />
              </p>
            </Link>

            <div className="surface-flat flex flex-col justify-between p-5 sm:col-span-2 lg:col-span-1">
              <div>
                <span className="eyebrow">Perfil</span>
                <p className="mt-2 truncate font-bold">{displayName}</p>
                <p className="truncate text-sm text-muted-foreground">{data?.profile?.email || user?.email}</p>
              </div>
              <div className="mt-4">
                <Button asChild variant="outline" size="sm">
                  <Link to="/conta/perfil">Editar perfil</Link>
                </Button>
              </div>
            </div>
          </div>

          <section aria-labelledby="atalhos-heading" className="space-y-3">
            <h2 id="atalhos-heading" className="text-lg font-bold">
              Atalhos rápidos
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/conta/cursos">
                  <PlayCircle className="mr-1.5 size-4" aria-hidden /> Meus Cursos
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/conta/biblioteca">
                  <BookOpen className="mr-1.5 size-4" aria-hidden /> Minha Biblioteca
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/conta/favoritos">
                  <Heart className="mr-1.5 size-4" aria-hidden /> Favoritos
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/conta/suporte">
                  <LifeBuoy className="mr-1.5 size-4" aria-hidden /> Abrir chamado
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/catalogo">Explorar catálogo</Link>
              </Button>
            </div>
          </section>

          <section aria-labelledby="compras-recentes-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="compras-recentes-heading" className="text-lg font-bold">
                Últimas compras
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/conta/compras">
                  Ver todas <ArrowRight className="ml-1 size-4" aria-hidden />
                </Link>
              </Button>
            </div>

            {!data?.recentOrders.length ? (
              <div className="surface-flat flex flex-col items-center gap-2 p-6 text-center">
                <Receipt className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">Você ainda não realizou compras na plataforma.</p>
                <Button asChild variant="outline" size="sm" className="mt-1">
                  <Link to="/catalogo">Conhecer catálogo</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {data.recentOrders.map((order) => (
                  <div key={order.id} className="surface-flat flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-bold">Pedido {order.order_number}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">{ORDER_STATUS_LABEL[order.status] ?? order.status}</Badge>
                      <span className="font-display font-bold">{formatMoney(Number(order.total), order.currency)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </StudentLayout>
  );
}
