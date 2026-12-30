import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AuthCard, authMessage, FormError } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { PRIMARY_ADMIN_EMAIL } from "@/lib/brand";
import { returnSearch } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/entrar")({
  staticData: { sitemap: false },
  validateSearch: returnSearch,
  head: () => ({
    meta: [
      { title: "Entrar — EXECUTIVE ACADEMY" },
      { name: "description", content: "Entre na sua conta da EXECUTIVE ACADEMY para acessar seus cursos e e-books." },
      { property: "og:title", content: "Entrar — EXECUTIVE ACADEMY" },
      { property: "og:description", content: "Entre na sua conta da EXECUTIVE ACADEMY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    // A full load keeps the query string of the page the person was sent here from.
    if (search.redirect) window.location.replace(search.redirect);
    else navigate({ to: "/conta", replace: true });
  }, [loading, user, navigate, search.redirect]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      return setError("Esta conta entra somente com o Google. Use o botão “Continuar com Google”.");
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) setError(authMessage(signInError));
  };

  return (
    <AuthCard
      title="Entrar"
      description="Acesse seus cursos e e-books."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to="/cadastro" search={search.redirect ? { redirect: search.redirect } : {}} className="font-bold text-foreground underline-offset-4 hover:underline">Criar conta</Link>
        </>
      }
    >
      <GoogleButton onError={setError} onSignedIn={() => undefined} returnTo={search.redirect} />
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Senha</Label>
            <Link to="/recuperar-senha" className="text-sm font-semibold underline-offset-4 hover:underline">Esqueci minha senha</Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
        </div>
        <FormError message={error} />
        <Button type="submit" className="h-11 w-full text-base" disabled={busy || !email || !password}>
          {busy ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </AuthCard>
  );
}
