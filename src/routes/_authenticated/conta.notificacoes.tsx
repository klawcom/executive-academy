import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead, notificationsQuery } from "@/lib/student.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/conta/notificacoes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Notificações — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(notificationsQuery);
  const markOneFn = useServerFn(markNotificationRead);
  const markAllFn = useServerFn(markAllNotificationsRead);

  const unreadCount = (data ?? []).filter((n) => !n.read_at).length;

  const markOne = useMutation({
    mutationFn: (id: string) => markOneFn({ data: { id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["student", "notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["student", "dashboard"] });
    },
  });

  const markAll = useMutation({
    mutationFn: () => markAllFn(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["student", "notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["student", "dashboard"] });
      toast.success("Todas as notificações foram marcadas como lidas.");
    },
  });

  return (
    <StudentLayout
      title="Notificações"
      description="Avisos sobre compras, acessos liberados e atendimento."
      unreadNotifications={unreadCount}
      actions={
        unreadCount > 0 ? (
          <Button variant="outline" size="sm" disabled={markAll.isPending} onClick={() => markAll.mutate()}>
            <CheckCheck className="mr-1.5 size-4" aria-hidden /> Marcar todas como lidas
          </Button>
        ) : null
      }
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          title="Nenhuma notificação"
          description="Você verá aqui atualizações importantes sobre seus pedidos e chamados."
        />
      ) : (
        <div className="space-y-3">
          {data.map((item) => {
            const unread = !item.read_at;
            return (
              <div
                key={item.id}
                className={cn(
                  "surface-flat flex flex-wrap items-start justify-between gap-3 p-4",
                  unread && "border-brand/50",
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Bell className={cn("size-4", unread ? "text-brand" : "text-muted-foreground")} aria-hidden />
                    <p className="font-bold">{item.title}</p>
                    {unread ? <Badge>Nova</Badge> : null}
                  </div>
                  {item.body ? <p className="text-sm text-muted-foreground">{item.body}</p> : null}
                  <p className="text-xs text-muted-foreground">{formatDate(item.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {item.link ? (
                    <Button asChild variant="outline" size="sm">
                      <Link to={item.link}>Abrir</Link>
                    </Button>
                  ) : null}
                  {unread ? (
                    <Button variant="ghost" size="sm" onClick={() => markOne.mutate(item.id)}>
                      Marcar como lida
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
