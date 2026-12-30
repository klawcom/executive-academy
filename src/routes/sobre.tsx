import { createFileRoute } from "@tanstack/react-router";

import { InstitutionalPage } from "@/components/site/InstitutionalPage";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState } from "@/components/site/States";
import { pageQuery } from "@/lib/catalog.functions";

export const Route = createFileRoute("/sobre")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(pageQuery("sobre")),
  head: () => ({
    meta: [
      { title: "Sobre — EXECUTIVE ACADEMY" },
      { name: "description", content: "Conheça a EXECUTIVE ACADEMY. Capacitação Executiva." },
      { property: "og:title", content: "Sobre — EXECUTIVE ACADEMY" },
      { property: "og:description", content: "Conheça a EXECUTIVE ACADEMY. Capacitação Executiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12"><EmptyState title="Não foi possível carregar esta página" /></div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12"><EmptyState title="Página não encontrada" /></div>
    </SiteLayout>
  ),
  component: () => (
    <SiteLayout>
      <InstitutionalPage slug="sobre" />
    </SiteLayout>
  ),
});
