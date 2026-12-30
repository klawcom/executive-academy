import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/States";
import { PdfReader } from "@/components/student/PdfReader";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { downloadProtectedEbook } from "@/lib/ebook-download";
import { ebookDetailQuery } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/ebook/$productId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Leitor de E-book — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: EbookReaderPage,
});

function EbookReaderPage() {
  const { productId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useQuery(ebookDetailQuery(productId));

  const handleDownload = async () => {
    try {
      await downloadProtectedEbook(productId, data?.fileName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível baixar o PDF.");
    }
  };

  return (
    <StudentLayout
      title={data?.product.title ?? "E-book"}
      description={data?.author ? `Autor(a): ${data.author}` : undefined}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/conta/biblioteca">
            <ArrowLeft className="mr-1.5 size-4" aria-hidden /> Voltar à biblioteca
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data ? (
        <EmptyState
          title="Acesso não encontrado"
          description="Você não possui acesso ativo a este e-book."
          action={
            <Button asChild>
              <Link to="/conta/biblioteca">Minha Biblioteca</Link>
            </Button>
          }
        />
      ) : !data.allowRead ? (
        <EmptyState
          title="Leitura online desabilitada"
          description="O administrador desabilitou a leitura no navegador para este material."
        />
      ) : (
        <PdfReader
          productId={productId}
          title={data.product.title}
          allowDownload={data.allowDownload}
          onDownload={() => void handleDownload()}
        />
      )}
    </StudentLayout>
  );
}
