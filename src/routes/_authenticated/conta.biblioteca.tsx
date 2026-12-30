import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Download, Infinity as InfinityIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ProductCover } from "@/components/site/ProductCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadProtectedEbook } from "@/lib/ebook-download";
import { myEbooksQuery } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/biblioteca")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Minha Biblioteca — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: MyLibraryPage,
});

function MyLibraryPage() {
  const { data, isLoading, isError, refetch } = useQuery(myEbooksQuery);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = async (productId: string, fileName: string | null) => {
    setDownloadingId(productId);
    try {
      await downloadProtectedEbook(productId, fileName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível baixar o e-book.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <StudentLayout
      title="Minha Biblioteca"
      description="Seus e-books digitais em PDF com acesso vitalício."
    >
      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          title="Nenhum e-book desbloqueado"
          description="Quando você adquirir um e-book ou combo, ele ficará disponível aqui para leitura."
          action={
            <Button asChild>
              <Link to="/ebooks">Explorar e-books</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map(({ product, author, allowRead, allowDownload, fileName }) => (
            <article key={product.id} className="surface flex flex-col overflow-hidden">
              <ProductCover product={product} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <Badge variant="secondary" className="w-fit gap-1">
                  <InfinityIcon className="size-3.5" aria-hidden /> Acesso vitalício
                </Badge>
                <h2 className="text-lg font-bold leading-snug">{product.title}</h2>
                {author ? <p className="text-xs font-medium text-muted-foreground">Autor(a): {author}</p> : null}
                {product.short_description ? (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{product.short_description}</p>
                ) : null}
                <div className="mt-auto flex flex-col gap-2 pt-3">
                  {allowRead ? (
                    <Button asChild className="w-full">
                      <Link to="/conta/ebook/$productId" params={{ productId: product.id }}>
                        <BookOpen className="mr-1.5 size-4" aria-hidden /> LER E-BOOK
                      </Link>
                    </Button>
                  ) : null}
                  {allowDownload ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={downloadingId === product.id}
                      onClick={() => void handleDownload(product.id, fileName)}
                    >
                      <Download className="mr-1.5 size-4" aria-hidden />
                      {downloadingId === product.id ? "Baixando..." : "BAIXAR PDF"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
