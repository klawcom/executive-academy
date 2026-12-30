import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Seal } from "@/components/brand/Seal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInstallApp, type InstallHelp } from "@/hooks/use-install-app";
import { BRAND } from "@/lib/brand";

const DISMISSED_KEY = "ea-install-dismissed";

function InstallHelpDialog({ help, onClose }: { help: InstallHelp | null; onClose: () => void }) {
  return (
    <Dialog open={help !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Instalar o app da {BRAND.name}</DialogTitle>
          <DialogDescription>
            O app fica na tela inicial do seu aparelho e abre direto, sem precisar digitar o endereço.
          </DialogDescription>
        </DialogHeader>
        {help === "ios" ? (
          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <Share className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>No Safari, toque no botão Compartilhar.</span>
            </li>
            <li className="flex items-start gap-3">
              <SquarePlus className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>Escolha “Adicionar à Tela de Início”.</span>
            </li>
            <li className="flex items-start gap-3">
              <Download className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>Confirme em “Adicionar”.</span>
            </li>
          </ol>
        ) : (
          <ol className="list-decimal space-y-3 pl-5 text-sm">
            <li>Abra o menu do navegador (os três pontinhos).</li>
            <li>Escolha “Instalar app” ou “Adicionar à tela inicial”.</li>
            <li>Confirme em “Instalar”.</li>
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Footer entry: always there while the app is not installed on this device. */
export function InstallAppButton() {
  const { available, install } = useInstallApp();
  const [help, setHelp] = useState<InstallHelp | null>(null);
  if (!available) return null;
  return (
    <>
      <Button variant="outline" size="sm" onClick={async () => setHelp(await install())}>
        <Download aria-hidden /> Instalar app
      </Button>
      <InstallHelpDialog help={help} onClose={() => setHelp(null)} />
    </>
  );
}

/** Phone-only invitation shown on arrival until the visitor installs or closes it. */
export function InstallAppBanner() {
  const { available, install } = useInstallApp();
  const [dismissed, setDismissed] = useState(true);
  const [help, setHelp] = useState<InstallHelp | null>(null);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISSED_KEY) === "1");
  }, []);

  const dismiss = () => {
    window.localStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
  };

  return (
    <>
      {available && !dismissed ? (
        <aside
          aria-label="Instalar o app"
          className="surface fixed inset-x-3 bottom-3 z-40 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 p-3 md:hidden"
        >
          <Seal decorative className="size-10 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Baixe o app</p>
            <p className="truncate text-xs text-muted-foreground">Seus cursos e e-books na tela inicial</p>
          </div>
          <Button size="sm" className="shrink-0" onClick={async () => setHelp(await install())}>
            Instalar
          </Button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Fechar"
            className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </aside>
      ) : null}
      <InstallHelpDialog help={help} onClose={() => setHelp(null)} />
    </>
  );
}
