import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Seal } from "@/components/brand/Seal";
import { BRAND } from "@/lib/brand";
import { siteSettingsQuery } from "@/lib/catalog.functions";

import { InstallAppButton } from "./InstallApp";

const SOCIAL: { key: string; label: string }[] = [
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
  { key: "facebook", label: "Facebook" },
];

export function SiteFooter() {
  const { data } = useQuery(siteSettingsQuery);
  const contact = data?.contact ?? {};
  const legal = data?.legal ?? {};
  const pages = (data?.pages ?? []).filter((p) => p.slug !== "sobre");
  const socials = SOCIAL.filter((s) => /^https:\/\//.test(contact[s.key] ?? ""));

  return (
    <footer className="mt-24 border-t bg-background/60 backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Seal decorative className="size-12" />
            <div>
              <p className="font-display text-base font-extrabold tracking-[0.14em]">{BRAND.name}</p>
              <p className="text-sm text-muted-foreground">{BRAND.slogan}</p>
            </div>
          </div>
          <p className="eyebrow">{BRAND.tagline}</p>
          <InstallAppButton />
        </div>

        <nav aria-label="Catálogo" className="space-y-2 text-sm">
          <p className="font-bold">Catálogo</p>
          <Link to="/cursos" className="block text-muted-foreground hover:text-foreground">Cursos</Link>
          <Link to="/ebooks" className="block text-muted-foreground hover:text-foreground">E-books</Link>
          <Link to="/combos" className="block text-muted-foreground hover:text-foreground">Combos e ofertas</Link>
          <Link to="/sobre" className="block text-muted-foreground hover:text-foreground">Sobre</Link>
        </nav>

        <nav aria-label="Institucional" className="space-y-2 text-sm">
          <p className="font-bold">Institucional</p>
          {pages.map((page) => (
            <Link
              key={page.slug}
              to="/institucional/$slug"
              params={{ slug: page.slug }}
              className="block text-muted-foreground hover:text-foreground"
            >
              {page.title}
            </Link>
          ))}
        </nav>

        <div className="space-y-2 text-sm">
          <p className="font-bold">Atendimento</p>
          <Link to="/conta/suporte" className="block text-muted-foreground hover:text-foreground">
            Abrir solicitação de suporte
          </Link>
          {contact["support_email"] ? (
            <a href={`mailto:${contact["support_email"]}`} className="block text-muted-foreground hover:text-foreground">
              {contact["support_email"]}
            </a>
          ) : null}
          {contact["phone"] ? <p className="text-muted-foreground">{contact["phone"]}</p> : null}
          {socials.map((s) => (
            <a key={s.key} href={contact[s.key]} target="_blank" rel="noreferrer" className="block text-muted-foreground hover:text-foreground">
              {s.label}
            </a>
          ))}
        </div>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} {legal["company_name"] || BRAND.name}
          {legal["tax_id"] ? ` · CNPJ ${legal["tax_id"]}` : ""}
          {legal["address"] ? ` · ${legal["address"]}` : ""}
        </p>
      </div>
    </footer>
  );
}
