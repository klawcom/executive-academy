import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { InstitutionalPage } from "@/components/site/InstitutionalPage";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState } from "@/components/site/States";
import { Button } from "@/components/ui/button";
import { pageQuery } from "@/lib/catalog.functions";

export const Route = createFileRoute("/institucional/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const page = await context.queryClient.ensureQueryData(pageQuery(params.slug));
    if (!page) throw notFound();
    return { title: page.title };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — EXECUTIVE ACADEMY` },
          { name: "description", content: `${loaderData.title} da EXECUTIVE ACADEMY.` },
          { property: "og:title", content: `${loaderData.title} — EXECUTIVE ACADEMY` },
          { property: "og:description", content: `${loaderData.title} da EXECUTIVE ACADEMY.` },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: "EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12"><EmptyState title="Não foi possível carregar esta página" /></div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Página não encontrada"
          action={
            <Button asChild>
              <Link to="/">Voltar ao início</Link>
            </Button>
          }
        />
      </div>
    </SiteLayout>
  ),
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  return (
    <SiteLayout>
      <InstitutionalPage slug={slug} />
    </SiteLayout>
  );
}
