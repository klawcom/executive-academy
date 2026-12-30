import { Link, useRouterState } from "@tanstack/react-router";
import {
  FileText,
  FolderTree,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Tag,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";

import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/produtos", label: "Produtos", icon: Package, exact: false },
  { to: "/admin/categorias", label: "Categorias", icon: FolderTree, exact: false },
  { to: "/admin/alunos", label: "Alunos", icon: Users, exact: false },
  { to: "/admin/pedidos", label: "Pedidos e Pagamentos", icon: Receipt, exact: false },
  { to: "/admin/cupons", label: "Cupons", icon: Tag, exact: false },
  { to: "/admin/atendimento", label: "Atendimento", icon: LifeBuoy, exact: false },
  { to: "/admin/conteudo", label: "Conteúdo do site", icon: FileText, exact: false },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings, exact: false },
] as const;

export function AdminLayout({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string | undefined;
  actions?: ReactNode | undefined;
  children: ReactNode;
}) {
  const { isAdmin, loading } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <SiteLayout>
      <Container className="py-8 lg:py-10">
        {!loading && !isAdmin ? (
          <div className="surface-flat mx-auto max-w-xl p-8 text-center">
            <ShieldAlert className="mx-auto mb-4 size-10 text-destructive" aria-hidden />
            <h1 className="text-2xl font-extrabold">Acesso restrito</h1>
            <p className="mt-2 text-muted-foreground">
              Esta área é exclusiva para administradores autorizados da EXECUTIVE ACADEMY.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline">
                <Link to="/">Voltar ao início</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
            {/* Mobile horizontal nav */}
            <nav aria-label="Painel administrativo" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 lg:hidden">
              {ADMIN_NAV.map((item) => {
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
                  </Link>
                );
              })}
            </nav>

            {/* Desktop sidebar */}
            <aside className="hidden lg:block">
              <nav aria-label="Painel administrativo" className="surface-flat sticky top-24 flex flex-col gap-1 p-3">
                <p className="eyebrow px-3 py-2">Administração</p>
                {ADMIN_NAV.map((item) => {
                  const active = item.exact
                    ? pathname === item.to || pathname === `${item.to}/`
                    : pathname.startsWith(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                        active ? "bg-primary text-primary-foreground" : "text-foreground/85 hover:bg-accent",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span>{item.label}</span>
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
