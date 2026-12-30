import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { Seal } from "@/components/brand/Seal";
import { ProductGrid } from "@/components/site/ProductCard";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState } from "@/components/site/States";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BRAND } from "@/lib/brand";
import { homeQuery, siteSettingsQuery, type ProductSummary } from "@/lib/catalog.functions";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  head: () => ({
    meta: [
      { title: "EXECUTIVE ACADEMY — Capacitação Executiva." },
      { name: "description", content: "Cursos online e e-books de capacitação executiva. Compre uma vez e acesse para sempre, com atualizações incluídas." },
      { property: "og:title", content: "EXECUTIVE ACADEMY — Capacitação Executiva." },
      { property: "og:description", content: "Cursos online e e-books de capacitação executiva. Compre uma vez e acesse para sempre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Section({ title, link, children }: { title: string; link?: ReactNode; children: ReactNode }) {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
          {link}
        </div>
        {children}
      </Container>
    </section>
  );
}

function Shelf({ title, products, to, cta }: { title: string; products: ProductSummary[]; to: "/cursos" | "/ebooks" | "/combos" | "/catalogo"; cta: string }) {
  if (products.length === 0) return null;
  return (
    <Section
      title={title}
      link={
        <Link to={to} className="text-xs font-bold uppercase tracking-wider text-brand underline-offset-4 hover:underline">
          {cta}
        </Link>
      }
    >
      <ProductGrid products={products.slice(0, 4)} />
    </Section>
  );
}

function HomeSearchBar() {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = term.trim();
    navigate({ to: "/catalogo", search: q ? { q } : {} });
  };
  return (
    <section className="pt-6 pb-2">
      <Container>
        <form onSubmit={submit} role="search" className="mx-auto flex w-full max-w-3xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar cursos e e-books..."
              aria-label="Buscar cursos e e-books"
              className="h-14 rounded-full border-brand/30 bg-card/80 pl-13 pr-5 text-base shadow-sm focus-visible:border-brand"
            />
          </div>
          <Button type="submit" className="h-14 shrink-0 rounded-full px-7 text-sm font-bold">
            Buscar
          </Button>
        </form>
      </Container>
    </section>
  );
}

function Index() {
  const { data } = useSuspenseQuery(homeQuery);
  const { data: settings } = useSuspenseQuery(siteSettingsQuery);
  const home = settings.home;
  const hero = data.banners.find((b) => b.placement === "hero");
  const promos = data.banners.filter((b) => b.placement === "promo");
  const hasProducts = data.newest.length > 0;

  return (
    <SiteLayout>
      <section className="pt-6 sm:pt-8">
        <Container>
          <div className="surface relative overflow-hidden px-5 py-5 sm:px-8 sm:py-6">
            {hero?.image_url ? (
              <img src={hero.image_url} alt="" aria-hidden fetchPriority="high" className="absolute inset-0 size-full object-cover opacity-20" />
            ) : null}
            {/* Subtle golden circuit lines matching the official seal aesthetic */}
            <svg
              aria-hidden
              viewBox="0 0 1200 220"
              fill="none"
              className="pointer-events-none absolute inset-0 size-full opacity-25"
              preserveAspectRatio="xMidYMid slice"
            >
              <path d="M0 50 H140 L185 95 H260" stroke="var(--color-brand)" strokeWidth="1.5" />
              <circle cx="265" cy="95" r="4" stroke="var(--color-brand)" strokeWidth="1.5" />
              <path d="M1200 50 H1060 L1015 95 H940" stroke="var(--color-brand)" strokeWidth="1.5" />
              <circle cx="935" cy="95" r="4" stroke="var(--color-brand)" strokeWidth="1.5" />
            </svg>

            <div className="relative flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:gap-6 md:text-left">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
                <Seal className="size-16 shrink-0 drop-shadow-[0_8px_22px_rgba(226,180,62,0.35)] sm:size-20" />
                <div className="space-y-1">
                  <p className="eyebrow">{BRAND.tagline}</p>
                  <h1 className="text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-3xl">
                    <span className="text-gold-gradient">{hero?.title || home["hero_title"] || BRAND.slogan}</span>
                  </h1>
                  {hero?.subtitle || home["hero_subtitle"] ? (
                    <p className="max-w-xl text-sm text-muted-foreground">{hero?.subtitle || home["hero_subtitle"]}</p>
                  ) : (
                    <p className="max-w-xl text-sm text-muted-foreground">
                      Mais fácil, mais prático e com acesso vitalício na plataforma.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-center gap-2.5 md:justify-end">
                {hero?.cta_label && hero.cta_url ? (
                  <Button asChild>
                    <a href={hero.cta_url}>{hero.cta_label}</a>
                  </Button>
                ) : (
                  <Button asChild>
                    <Link to="/cursos">Ver cursos</Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link to="/ebooks">Ver e-books</Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <HomeSearchBar />

      {!hasProducts ? (
        <Section title="Catálogo">
          <EmptyState
            title="Catálogo em preparação"
            description="Os primeiros cursos e e-books aparecerão aqui assim que forem publicados."
          />
        </Section>
      ) : null}

      <Shelf title="Cursos em destaque" products={data.featuredCourses} to="/cursos" cta="Ver todos os cursos" />
      <Shelf title="E-books em destaque" products={data.featuredEbooks} to="/ebooks" cta="Ver todos os e-books" />
      <Shelf title="Combos e ofertas" products={data.bundles} to="/combos" cta="Ver todos os combos" />

      {promos.length > 0 ? (
        <Section title="Ofertas">
          <div className="grid gap-5 md:grid-cols-2">
            {promos.map((promo) => (
              <div key={promo.id} className="surface relative overflow-hidden p-8">
                {promo.image_url ? <img src={promo.image_url} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full object-cover opacity-20" /> : null}
                <div className="relative space-y-3">
                  <h3 className="text-xl font-extrabold">{promo.title}</h3>
                  {promo.subtitle ? <p className="text-muted-foreground">{promo.subtitle}</p> : null}
                  {promo.cta_label && promo.cta_url ? (
                    <Button asChild>
                      <a href={promo.cta_url}>{promo.cta_label}</a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {data.categories.length > 0 ? (
        <Section title="Categorias">
          <div className="flex flex-wrap gap-3">
            {data.categories.map((category) => (
              <Link
                key={category.id}
                to="/catalogo"
                search={{ categoria: category.slug }}
                className="surface-flat px-5 py-3 text-base font-bold hover:bg-accent"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      <Shelf title="Mais vendidos" products={data.bestSellers} to="/catalogo" cta="Ver catálogo" />
      <Shelf title="Novidades" products={data.newest} to="/catalogo" cta="Ver catálogo" />

      {home["about_body"] ? (
        <Section title={home["about_title"] || `Sobre a ${BRAND.name}`}>
          <div className="surface-flat max-w-3xl space-y-4 p-6 sm:p-8">
            <p className="whitespace-pre-line text-lg text-muted-foreground">{home["about_body"]}</p>
            <Button asChild variant="outline">
              <Link to="/sobre">Conhecer a academia</Link>
            </Button>
          </div>
        </Section>
      ) : null}

      {data.testimonials.length > 0 ? (
        <Section title="Depoimentos">
          <div className="grid gap-5 md:grid-cols-3">
            {data.testimonials.map((t) => (
              <figure key={t.id} className="surface-flat space-y-4 p-6">
                <blockquote className="text-base">“{t.quote}”</blockquote>
                <figcaption className="text-sm">
                  <span className="font-bold">{t.author_name}</span>
                  {t.author_role ? <span className="text-muted-foreground"> · {t.author_role}</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      ) : null}

      {data.faqs.length > 0 ? (
        <Section title="Perguntas frequentes">
          <Accordion type="single" collapsible className="surface-flat max-w-3xl px-6">
            {data.faqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger className="text-left text-base font-bold">{faq.question}</AccordionTrigger>
                <AccordionContent className="whitespace-pre-line text-base text-muted-foreground">{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>
      ) : null}
    </SiteLayout>
  );
}
