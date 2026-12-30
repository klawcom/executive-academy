import { Link } from "@tanstack/react-router";

import { Seal } from "@/components/brand/Seal";
import { BRAND } from "@/lib/brand";

import { InstallAppButton } from "./InstallApp";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-background/80">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 text-center sm:px-6 lg:flex-row lg:text-left">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
          <Seal decorative className="size-11 shrink-0" />
          <div>
            <p className="font-display text-sm font-extrabold tracking-[0.14em]">{BRAND.name}</p>
            <p className="text-xs text-muted-foreground">
              {BRAND.slogan} · {BRAND.tagline}
            </p>
          </div>
          <InstallAppButton />
        </div>

        <nav aria-label="Links institucionais" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <Link to="/sobre" className="text-muted-foreground transition-colors hover:text-foreground">
            Sobre
          </Link>
          <Link
            to="/institucional/$slug"
            params={{ slug: "politica-de-privacidade" }}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Política de Privacidade (LGPD)
          </Link>
          <Link
            to="/institucional/$slug"
            params={{ slug: "termos-de-uso" }}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Termos de Uso
          </Link>
          <Link
            to="/institucional/$slug"
            params={{ slug: "politica-de-reembolso" }}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Política de Reembolso
          </Link>
        </nav>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {BRAND.name}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
