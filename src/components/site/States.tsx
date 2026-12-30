import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function EmptyState({ title, description, action, className }: { title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("surface-flat flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      <h3 className="text-lg font-bold">{title}</h3>
      {description ? <p className="max-w-md text-base text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title = "Não foi possível carregar", description, onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="surface-flat flex flex-col items-center gap-3 px-6 py-12 text-center">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="max-w-md text-base text-muted-foreground">
        {description ?? "Verifique sua conexão e tente novamente."}
      </p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Tentar novamente
        </button>
      ) : null}
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="surface-flat overflow-hidden">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-6 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-xl" />
      ))}
    </div>
  );
}
