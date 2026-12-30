import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  Heart,
  Home,
  LifeBuoy,
  PlayCircle,
  Receipt,
  ShieldAlert,
  User,
} from "lucide-react";
import type { ReactNode } from "react";

import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const STUDENT_NAV = [
  { to: "/conta", label: "Início", icon: Home, exact: true },
  { to: "/conta/cursos", label: "Meus Cursos", icon: PlayCircle, exact: false },
  { to: "/conta/biblioteca", label: "Minha Biblioteca", icon: BookOpen, exact: false },
  { to: "/conta/compras", label: "Minhas Compras", icon: Receipt, exact: false },
  { to: "/conta/favoritos", label: "Favoritos", icon: Heart, exact: false },
  { to: "/conta/suporte", label: "Suporte", icon: LifeBuoy, exact: false },
  { to: "/conta/notificacoes", label: "Notificações", icon: Bell, exact: false },
  { to: "/conta/perfil", label: "Meu Perfil", icon: User, exact: false },
] as const;

export function StudentLayout({
  title,
  description,
  actions,
  unreadNotifications = 0,
  children,
}: {
  title: string;
  description?: string | undefined;
  actions?: ReactNode | undefined;
  unreadNotifications?: number | undefined;
  children: ReactNode;
}) {
  const { isBlocked, signOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <SiteLayout>
      <Container className="py-8 lg:py-10">
        {isBlocked ? (
          <div className="surface-flat mx-auto max-w-xl p-8 text-center">
            <ShieldAlert className="mx-auto mb-4 size-10 text-destructive" aria-hidden />
            <h1 className="text-2xl font-extrabold">Conta bloqueada</h1>
            <p className="mt-2 text-muted-foreground">
              Sua conta está temporariamente suspensa. Caso precise de esclarecimentos, entre em contato com o suporte.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button variant="outline" onClick={() => void signOut()}>
                Encerrar sessão
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
            {/* Mobile horizontal nav */}
            <nav aria-label="Área do aluno" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 lg:hidden">
              {STUDENT_NAV.map((item) => {
                const active = item.exact
                  ? pathname === item.to || pathname === `${item.to}/`
                  : pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                      active ? "bg-primary text-primary-foreground" : "surface-flat hover:bg-accent",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    <span>{item.label}</span>
                    {item.to === "/conta/notificacoes" && unreadNotifications > 0 ? (
                      <Badge variant="secondary" className="ml-0.5 px-1.5 py-0 text-[11px]">
                        {unreadNotifications}
                      </Badge>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop sidebar */}
            <aside className="hidden lg:block">
              <nav aria-label="Área do aluno" className="surface-flat sticky top-24 flex flex-col gap-1 p-3">
                <p className="eyebrow px-3 py-2">Área do Aluno</p>
                {STUDENT_NAV.map((item) => {
                  const active = item.exact
                    ? pathname === item.to || pathname === `${item.to}/`
                    : pathname.startsWith(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                        active ? "bg-primary text-primary-foreground" : "text-foreground/85 hover:bg-accent",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="size-4 shrink-0" aria-hidden />
                        <span>{item.label}</span>
                      </span>
                      {item.to === "/conta/notificacoes" && unreadNotifications > 0 ? (
                        <Badge variant={active ? "secondary" : "default"} className="px-1.5 py-0 text-[11px]">
                          {unreadNotifications}
                        </Badge>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </aside>

            {/* Main content */}
            <div className="min-w-0 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
                <div>
                  <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
                  {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
                </div>
                {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
              </div>
              {children}
            </div>
          </div>
        )}
      </Container>
    </SiteLayout>
  );
}
