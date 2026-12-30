import sealAsset from "@/assets/selo-executive-academy.png.asset.json";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The official seal, always at its own proportions. Decorative when a visible name sits beside it. */
export function Seal({ className, decorative = false }: { className?: string; decorative?: boolean }) {
  return (
    <img
      src={sealAsset.url}
      alt={decorative ? "" : `Selo ${BRAND.name}`}
      aria-hidden={decorative || undefined}
      width={96}
      height={96}
      className={cn("aspect-square shrink-0 object-contain", className)}
    />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Seal decorative className="size-9" />
      <span className="truncate font-display text-[0.95rem] font-extrabold tracking-[0.14em]">{BRAND.name}</span>
    </span>
  );
}
