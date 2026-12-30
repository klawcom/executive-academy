import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Seal } from "@/components/brand/Seal";
import { ProductGrid } from "@/components/site/ProductCard";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState } from "@/components/site/States";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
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
    <section className="py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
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
        <Link to={to} className="text-sm font-bold underline-offset-4 hover:underline">
          {cta}
        </Link>
      }
    >
      <ProductGrid products={products.slice(0, 4)} />
    </Section>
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
      <section className="pt-10 sm:pt-16">
        <Container>
          <div className="surface relative grid items-center gap-8 overflow-hidden p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:p-14">
            {hero?.image_url ? (
              <img src={hero.image_url} alt="" aria-hidden fetchPriority="high" className="absolute inset-0 size-full object-cover opacity-25" />
            ) : null}
            <div className="relative space-y-6">
              <p className="eyebrow">{BRAND.tagline}</p>
              <h1 className="text-3xl font-extrabold leading-[1.1] sm:text-4xl lg:text-5xl">
                {hero?.title || home["hero_title"] || BRAND.slogan}
              </h1>
              {hero?.subtitle || home["hero_subtitle"] ? (
                <p className="max-w-xl text-base text-muted-foreground">{hero?.subtitle || home["hero_subtitle"]}</p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                {hero?.cta_label && hero.cta_url ? (
                  <Button asChild size="lg">
                    <a href={hero.cta_url}>{hero.cta_label}</a>
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link to="/cursos">Ver cursos</Link>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline">
                  <Link to="/ebooks">Ver e-books</Link>
                </Button>
              </div>
            </div>
            <div className="relative hidden justify-center lg:flex">
              <Seal className="size-72 drop-shadow-2xl" />
            </div>
          </div>
        </Container>
      </section>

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
