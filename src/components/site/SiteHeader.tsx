import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Menu, Search, ShieldCheck, ShoppingBag, User } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Wordmark } from "@/components/brand/Seal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";

import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { to: "/", label: "Início" },
  { to: "/cursos", label: "Cursos" },
  { to: "/ebooks", label: "E-books" },
  { to: "/combos", label: "Combos e ofertas" },
  { to: "/sobre", label: "Sobre" },
] as const;

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = term.trim();
    navigate({ to: "/catalogo", search: q ? { q } : {} });
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Buscar cursos e e-books"
        aria-label="Buscar no catálogo"
        className="h-10 pl-9"
      />
    </form>
  );
}

function AccountControl() {
  const { user, loading, isAdmin, fullName, signOut } = useAuth();
  const navigate = useNavigate();
  if (loading) return <Skeleton className="h-10 w-24 rounded-md" />;
  if (!user) {
    return (
      <Button asChild>
        <Link to="/entrar">Entrar</Link>
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="max-w-40 gap-2">
          <User className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{fullName.split(" ")[0] || "Minha conta"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/conta">
            <User className="size-4" aria-hidden /> Minha conta
          </Link>
        </DropdownMenuItem>
        {isAdmin ? (
          <DropdownMenuItem asChild>
            <Link to="/admin">
              <ShieldCheck className="size-4" aria-hidden /> Painel administrativo
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={async () => {
            await signOut();
            navigate({ to: "/" });
          }}
        >
          <LogOut className="size-4" aria-hidden /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SiteHeader() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <SheetHeader>
              <SheetTitle>
                <Wordmark />
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-1 px-4">
              <div className="pb-3">
                <SearchBox onDone={() => setOpen(false)} />
              </div>
              {[...NAV, { to: "/conta", label: "Minha conta" } as const, { to: "/carrinho", label: "Carrinho" } as const].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-3 text-base font-semibold hover:bg-accent"
                  activeProps={{ className: "bg-accent" }}
                  activeOptions={{ exact: item.to === "/" }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>

        <Link to="/" aria-label="EXECUTIVE ACADEMY — página inicial" className="min-w-0 shrink">
          <Wordmark />
        </Link>

        <nav aria-label="Principal" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
              activeProps={{ className: "text-foreground bg-accent" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden w-64 xl:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-1 xl:ml-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link to="/carrinho" aria-label={`Carrinho, ${count} ${count === 1 ? "item" : "itens"}`}>
              <ShoppingBag className="size-5" />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-brand text-xs font-bold text-brand-foreground">
                  {count}
                </span>
              ) : null}
            </Link>
          </Button>
          <div className="ml-1">
            <AccountControl />
          </div>
        </div>
      </div>
    </header>
  );
}
