import { ChevronLeft, ChevronRight, Download, Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useCallback, useEffect, useRef, useState } from "react";

import { ErrorState } from "@/components/site/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function PdfReader({
  productId,
  title,
  allowDownload,
  onDownload,
}: {
  productId: string;
  title: string;
  allowDownload: boolean;
  onDownload?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState(1.1);
  const [fitWidth, setFitWidth] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) {
          throw new Error("Sessão expirada. Faça login novamente para ler este e-book.");
        }

        const res = await fetch(`/api/ebooks/${productId}?action=read`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(payload?.error || "Não foi possível carregar o arquivo PDF.");
        }

        const buffer = await res.arrayBuffer();
        loadingTask = pdfjsLib.getDocument({ data: buffer });
        const doc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPage(1);
        setPageInput("1");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erro ao abrir o PDF.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [productId, reloadKey]);

  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;
    const pdfPage = await pdfDoc.getPage(page);
    const baseViewport = pdfPage.getViewport({ scale: 1 });
    const availableWidth = Math.max(280, containerRef.current.clientWidth - 32);
    const effectiveScale = fitWidth ? availableWidth / baseViewport.width : scale;
    const viewport = pdfPage.getViewport({ scale: effectiveScale });
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    await pdfPage.render({ canvas, canvasContext: ctx, viewport }).promise;
  }, [pdfDoc, page, scale, fitWidth]);

  useEffect(() => {
    void renderPage();
  }, [renderPage]);

  useEffect(() => {
    const onResize = () => {
      if (fitWidth) void renderPage();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fitWidth, renderPage]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await containerRef.current.requestFullscreen();
    }
  };

  const goToPage = (next: number) => {
    const clamped = Math.max(1, Math.min(numPages || 1, next));
    setPage(clamped);
    setPageInput(String(clamped));
  };

  if (loading) {
    return (
      <div className="surface-flat space-y-4 p-6" aria-busy="true" aria-label="Carregando e-book">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[65vh] w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Não foi possível abrir o e-book" description={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  return (
    <div ref={containerRef} className="surface-flat flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background/80 px-3 py-2 backdrop-blur">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" onClick={() => goToPage(page - 1)} disabled={page <= 1} aria-label="Página anterior">
            <ChevronLeft className="size-4" />
          </Button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1.5 text-sm"
          >
            <Input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Número da página"
              className="h-8 w-14 text-center"
            />
            <span className="text-muted-foreground">/ {numPages}</span>
          </form>
          <Button variant="outline" size="icon" onClick={() => goToPage(page + 1)} disabled={page >= numPages} aria-label="Próxima página">
            <ChevronRight className="size-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              setFitWidth(false);
              setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))));
            }}
            aria-label="Diminuir zoom"
          >
            <ZoomOut className="size-4" />
          </Button>
          <span className="min-w-12 text-center text-xs font-semibold text-muted-foreground">
            {fitWidth ? "Largura" : `${Math.round(scale * 100)}%`}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              setFitWidth(false);
              setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))));
            }}
            aria-label="Aumentar zoom"
          >
            <ZoomIn className="size-4" />
          </Button>
          <Button variant={fitWidth ? "secondary" : "outline"} size="sm" onClick={() => setFitWidth((v) => !v)}>
            <RotateCcw className="mr-1.5 size-3.5" aria-hidden /> Ajustar à largura
          </Button>
          <Button variant="outline" size="icon" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}>
            {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </Button>
          {allowDownload && onDownload ? (
            <Button size="sm" onClick={onDownload}>
              <Download className="mr-1.5 size-4" aria-hidden /> Baixar PDF
            </Button>
          ) : null}
        </div>
      </div>

      {/* Canvas area */}
      <div className="flex max-h-[78vh] justify-center overflow-auto bg-muted/40 p-4">
        <canvas ref={canvasRef} aria-label={title} className="rounded shadow-md" />
      </div>
    </div>
  );
}
