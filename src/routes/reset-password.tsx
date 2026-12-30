import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthCard, authMessage, FormError } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Nova senha — EXECUTIVE ACADEMY" },
      { name: "description", content: "Defina uma nova senha para a sua conta EXECUTIVE ACADEMY." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (isRecovery && session)) setReady(true);
    });
    supabase.auth.getSession().then(({ data: current }) => setReady((prev) => prev ?? (isRecovery && !!current.session)));
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return setError(authMessage(updateError));
    toast.success("Senha alterada.");
    navigate({ to: "/conta" });
  };

  if (ready === false) {
    return (
      <AuthCard title="Link inválido ou expirado" description="Peça um novo link para redefinir sua senha.">
        <Button asChild className="h-11 w-full"><Link to="/recuperar-senha">Pedir novo link</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Nova senha" description="Escolha a nova senha da sua conta.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="password">Nova senha</Label>
          <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
        </div>
        <FormError message={error} />
        <Button type="submit" className="h-11 w-full text-base" disabled={busy || ready !== true}>{busy ? "Salvando…" : "Salvar nova senha"}</Button>
      </form>
    </AuthCard>
  );
}
