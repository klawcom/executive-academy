import { Link } from "@tanstack/react-router";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { parseYouTubeId } from "@/lib/format";

export function YouTubePlayer({ videoIdOrUrl, title }: { videoIdOrUrl: string | null; title: string }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const videoId = videoIdOrUrl ? parseYouTubeId(videoIdOrUrl) : null;

  if (!videoId || failed) {
    return (
      <div className="surface-flat flex aspect-video w-full flex-col items-center justify-center gap-3 p-6 text-center">
        <AlertTriangle className="size-8 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-bold">Vídeo indisponível no momento</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          {!videoId
            ? "Esta aula ainda não possui um vídeo vinculado."
            : "Não foi possível carregar o player incorporado (vídeo removido, privado ou com incorporação desativada)."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {videoId ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              <RefreshCw className="mr-1.5 size-4" aria-hidden /> Tentar novamente
            </Button>
          ) : null}
          <Button asChild variant="secondary" size="sm">
            <Link to="/conta/suporte">Reportar ao suporte</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-black shadow-sm">
      <iframe
        key={`${videoId}-${attempt}`}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="size-full border-0"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
