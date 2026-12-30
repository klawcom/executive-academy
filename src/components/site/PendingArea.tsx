import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

import { Container, SiteLayout } from "./SiteLayout";
import { EmptyState } from "./States";

/** Honest stand-in for an area whose screens are not built yet (see docs/CONTINUITY_REPORT.md). */
export function PendingArea({ title }: { title: string }) {
  return (
    <SiteLayout>
      <Container className="py-12">
        <h1 className="mb-6 text-4xl font-extrabold">{title}</h1>
        <EmptyState
          title="Área em construção"
          description="Esta parte da plataforma ainda não foi concluída."
          action={
            <Button asChild variant="outline">
              <Link to="/">Voltar ao início</Link>
            </Button>
          }
        />
      </Container>
    </SiteLayout>
  );
}
