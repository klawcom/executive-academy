import { createFileRoute, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";

import { AuthCard, FormError } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BRAND } from "@/lib/brand";

const SCOPE_LABEL: Record<string, string> = {
  openid: "Confirmar sua identidade",
  profile: "Ver seu perfil básico (nome)",
  email: "Ver seu endereço de e-mail",
};

export const Route = createFileRoute("/.lovable/oauth/consent")({
  staticData: { sitemap: false },
  // The session lives in the browser, so the server cannot tell who is signed in.
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  head: () => ({
    meta: [{ title: `Autorizar conexão — ${BRAND.name}` }, { name: "robots", content: "noindex" }],
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("O pedido de conexão está incompleto.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/entrar", search: { redirect: location.pathname + location.searchStr } });
    }
    return { email: data.session.user.email ?? "" };
  },
  loader: async ({ location, context }) => {
    const authorizationId = new URLSearchParams(location.searchStr).get("authorization_id") ?? "";
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (error) throw error;
    const details = data as unknown as {
      redirect_url?: string;
      redirect_to?: string;
      client?: { name?: string; client_name?: string };
      redirect_uri?: string;
      scope?: string;
    } | null;
    const immediate = details?.redirect_url ?? details?.redirect_to;
    if (immediate && !details?.client) throw redirect({ href: immediate });
    return {
      clientName: details?.client?.name ?? details?.client?.client_name ?? "um aplicativo",
      redirectUri: details?.redirect_uri ?? "",
      scopes: (details?.scope ?? "").split(/\s+/).filter(Boolean),
      email: context.email,
    };
  },
  component: Consent,
  errorComponent: ConsentError,
});

function ConsentError({ error }: ErrorComponentProps) {
  const detail = error instanceof Error ? error.message : "";
  return (
    <AuthCard
      title="Não foi possível abrir este pedido de conexão"
      description="O pedido pode ter expirado ou já ter sido respondido. Volte ao assistente e inicie a conexão novamente."
    >
      {detail ? <p className="text-sm text-muted-foreground">Detalhe: {detail}</p> : null}
    </AuthCard>
  );
}

function redirectHost(uri: string): string {
  try {
    return new URL(uri).host;
  } catch {
    return uri;
  }
}

function Consent() {
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(approve: boolean) {
    setBusy(approve ? "approve" : "deny");
    setError(null);
    const { data, error: failure } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorization_id)
      : await supabase.auth.oauth.denyAuthorization(authorization_id);
    const result = data as unknown as { redirect_url?: string; redirect_to?: string } | null;
    const target = result?.redirect_url ?? result?.redirect_to;
    if (failure || !target) {
      setBusy(null);
      setError(
        approve
          ? "Não foi possível autorizar a conexão. Tente novamente."
          : "Não foi possível cancelar a conexão. Tente novamente.",
      );
      return;
    }
    window.location.href = target;
  }

  const switchAccount = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  return (
    <AuthCard
      title={`Conectar ${details.clientName} à ${BRAND.name}`}
      description={`Isto permite que ${details.clientName} use a ${BRAND.name} em seu nome.`}
    >
      <dl className="space-y-3 text-base">
        <div>
          <dt className="text-sm font-semibold text-muted-foreground">Conta conectada</dt>
          <dd className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-all font-semibold">{details.email}</span>
            <button type="button" onClick={switchAccount} className="text-sm font-semibold underline underline-offset-4">
              Trocar de conta
            </button>
          </dd>
        </div>
        {details.redirectUri ? (
          <div>
            <dt className="text-sm font-semibold text-muted-foreground">Aplicativo</dt>
            <dd className="break-all">
              {details.clientName} ({redirectHost(details.redirectUri)})
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-muted-foreground">O que será permitido</p>
        <ul className="list-disc space-y-1 pl-5 text-base">
          {details.scopes.map((scope) => (
            <li key={scope}>{SCOPE_LABEL[scope] ?? `Permissão adicional solicitada: ${scope}`}</li>
          ))}
          <li>Consultar o catálogo de cursos, e-books e combos</li>
          <li>Ver seus conteúdos liberados, compras, atendimentos e notificações</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          A conexão é somente para consulta e não ultrapassa as permissões da sua conta.
        </p>
      </div>

      <FormError message={error} />
      <div className="space-y-3">
        <Button className="h-11 w-full text-base" disabled={busy !== null} onClick={() => decide(true)}>
          {busy === "approve" ? "Autorizando…" : "Autorizar conexão"}
        </Button>
        <Button variant="outline" className="h-11 w-full text-base" disabled={busy !== null} onClick={() => decide(false)}>
          {busy === "deny" ? "Cancelando…" : "Cancelar conexão"}
        </Button>
      </div>
    </AuthCard>
  );
}
