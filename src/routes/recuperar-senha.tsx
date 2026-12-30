import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthCard, authMessage, FormError } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/recuperar-senha")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Recuperar senha — EXECUTIVE ACADEMY" },
      { name: "description", content: "Receba um link para criar uma nova senha da sua conta EXECUTIVE ACADEMY." },
      { property: "og:title", content: "Recuperar senha — EXECUTIVE ACADEMY" },
      { property: "og:description", content: "Receba um link para criar uma nova senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (resetError) return setError(authMessage(resetError));
    setSent(true);
  };

  return (
    <AuthCard
      title="Recuperar senha"
      description={sent ? "Se houver uma conta com este e-mail, você receberá um link para criar uma nova senha." : "Informe seu e-mail para receber o link de redefinição."}
      footer={<Link to="/entrar" className="font-bold text-foreground underline-offset-4 hover:underline">Voltar para a entrada</Link>}
    >
      {sent ? null : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          <FormError message={error} />
          <Button type="submit" className="h-11 w-full text-base" disabled={busy || !email}>{busy ? "Enviando…" : "Enviar link"}</Button>
        </form>
      )}
    </AuthCard>
  );
}
