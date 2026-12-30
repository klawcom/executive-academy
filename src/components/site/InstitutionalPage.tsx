import { useSuspenseQuery } from "@tanstack/react-query";

import { pageQuery } from "@/lib/catalog.functions";

import { Container } from "./SiteLayout";
import { EmptyState } from "./States";

export function InstitutionalPage({ slug }: { slug: string }) {
  const { data: page } = useSuspenseQuery(pageQuery(slug));
  if (!page) return null;
  return (
    <Container className="max-w-3xl py-12">
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">{page.title}</h1>
      {page.body.trim() ? (
        <article className="surface-flat whitespace-pre-line p-6 text-base leading-relaxed sm:p-8">{page.body}</article>
      ) : (
        <EmptyState title="Conteúdo ainda não publicado" description="O texto desta página será disponibilizado pela EXECUTIVE ACADEMY." />
      )}
    </Container>
  );
}
