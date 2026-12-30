import { createFileRoute } from "@tanstack/react-router";

import { CatalogView, catalogFilters } from "@/components/site/CatalogView";
import { SiteLayout } from "@/components/site/SiteLayout";
import { catalogQuery } from "@/lib/catalog.functions";
import { catalogSearchSchema, mergeCatalogSearch } from "@/lib/catalog-search";

const TITLE = "Cursos";
const DESCRIPTION = "Cursos online em vídeo de capacitação executiva, com acesso vitalício e atualizações incluídas.";
const FIXED_TYPE: string | undefined = "course";

export const Route = createFileRoute("/cursos")({
  staticData: { sitemap: true },
  validateSearch: catalogSearchSchema,
  loaderDeps: ({ search }) => mergeCatalogSearch(search, {}),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(catalogQuery(catalogFilters(deps, FIXED_TYPE))),
  head: () => ({
    meta: [
      { title: `${TITLE} — EXECUTIVE ACADEMY` },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: `${TITLE} — EXECUTIVE ACADEMY` },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const search = mergeCatalogSearch(Route.useSearch(), {});
  const navigate = Route.useNavigate();
  return (
    <SiteLayout>
      <CatalogView
        title={TITLE}
        description={DESCRIPTION}
        {...(FIXED_TYPE ? { fixedType: FIXED_TYPE } : {})}
        search={search}
        onSearch={(patch) => navigate({ to: ".", search: mergeCatalogSearch(search, patch) })}
      />
    </SiteLayout>
  );
}
