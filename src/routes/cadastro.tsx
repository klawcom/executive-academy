import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { AuthCard, authMessage, FormError } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { PRIMARY_ADMIN_EMAIL } from "@/lib/brand";
import { returnSearch } from "@/lib/oauth-return-path";

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(120, "Nome muito longo."),
  email: z.string().trim().email("Informe um e-mail válido.").max(255),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72, "Senha muito longa."),
});

export const Route = createFileRoute("/cadastro")({
  staticData: { sitemap: false },
  validateSearch: returnSearch,
  head: () => ({
    meta: [
      { title: "Criar conta — EXECUTIVE ACADEMY" },
      { name: "description", content: "Crie sua conta na EXECUTIVE ACADEMY para comprar e acessar cursos e e-books." },
      { property: "og:title", content: "Criar conta — EXECUTIVE ACADEMY" },
      { property: "og:description", content: "Crie sua conta na EXECUTIVE ACADEMY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const search = Route.useSearch();
  const back = search.redirect ? { redirect: search.redirect } : {};
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    if (search.redirect) window.location.replace(search.redirect);
    else navigate({ to: "/conta", replace: true });
  }, [loading, user, navigate, search.redirect]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = schema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Confira os dados informados.");
    if (parsed.data.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      return setError("Esta conta entra somente com o Google. Use o botão “Continuar com Google”.");
    }
    setBusy(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { emailRedirectTo: search.redirect ? new URL(search.redirect, window.location.origin).href : window.location.origin, data: { full_name: parsed.data.name } },
    });
    setBusy(false);
    if (signUpError) return setError(authMessage(signUpError));
    if (!data.session) setSentTo(parsed.data.email);
  };

  if (sentTo) {
    return (
      <AuthCard title="Confirme seu e-mail" description={`Enviamos um link de confirmação para ${sentTo}. Abra o link para ativar sua conta e entrar.`}>
        <Button asChild variant="outline" className="h-11 w-full"><Link to="/entrar" search={back}>Ir para a tela de entrada</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Criar conta"
      description="Compre uma vez e acesse quando quiser."
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/entrar" search={back} className="font-bold text-foreground underline-offset-4 hover:underline">Entrar</Link>
        </>
      }
    >
      <GoogleButton onError={setError} onSignedIn={() => undefined} returnTo={search.redirect} />
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-11" />
          <p className="text-sm text-muted-foreground">Pelo menos 8 caracteres.</p>
        </div>
        <FormError message={error} />
        <Button type="submit" className="h-11 w-full text-base" disabled={busy}>{busy ? "Criando conta…" : "Criar conta"}</Button>
      </form>
    </AuthCard>
  );
}
