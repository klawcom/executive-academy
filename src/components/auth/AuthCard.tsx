import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Seal } from "@/components/brand/Seal";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { BRAND } from "@/lib/brand";

export function AuthCard({ title, description, children, footer }: { title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <Link to="/" className="mb-6 flex flex-col items-center gap-2" aria-label={`${BRAND.name} — página inicial`}>
        <Seal decorative className="size-20" />
        <span className="font-display text-sm font-extrabold tracking-[0.18em]">{BRAND.name}</span>
      </Link>
      <div className="surface w-full max-w-md space-y-6 p-6 sm:p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {description ? <p className="text-base text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </div>
      {footer ? <div className="mt-5 text-center text-base text-muted-foreground">{footer}</div> : null}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
      {message}
    </p>
  );
}

/** Turns the sign-in service's messages into plain Portuguese. */
export function authMessage(error: { message?: string } | null | undefined): string {
  const message = (error?.message ?? "").toLowerCase();
  if (message.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (message.includes("email not confirmed")) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (message.includes("already registered") || message.includes("already been registered")) return "Já existe uma conta com este e-mail.";
  if (message.includes("banned")) return "Esta conta está bloqueada. Fale com o atendimento.";
  if (message.includes("weak") || message.includes("pwned") || message.includes("password should")) return "Escolha uma senha mais forte, com pelo menos 8 caracteres.";
  if (message.includes("rate limit") || message.includes("too many")) return "Muitas tentativas. Aguarde um instante e tente de novo.";
  if (message.includes("same password") || message.includes("different from the old")) return "A nova senha precisa ser diferente da atual.";
  return "Não foi possível concluir. Tente novamente.";
}
