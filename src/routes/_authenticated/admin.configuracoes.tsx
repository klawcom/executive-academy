import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Save, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { ErrorState, ListSkeleton } from "@/components/site/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminSettingsQuery, updateAdminSettings } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/configuracoes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Configurações Admin — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: AdminSettingsPage,
});

function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminSettingsQuery);
  const updateFn = useServerFn(updateAdminSettings);

  const [contact, setContact] = useState<Record<string, string>>({});
  const [legal, setLegal] = useState<Record<string, string>>({});
  const [home, setHome] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data) return;
    setContact(data.contact);
    setLegal(data.legal);
    setHome(data.home);
  }, [data]);

  const saveGroup = useMutation({
    mutationFn: ({ key, value }: { key: "contact" | "legal" | "home"; value: Record<string, string> }) =>
      updateFn({ data: { key, value } }),
    onSuccess: () => {
      toast.success("Configurações salvas.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      void queryClient.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar configurações."),
  });

  return (
    <AdminLayout title="Configurações" description="Dados institucionais, contatos, textos da home e estado das integrações.">
      {isLoading ? (
        <ListSkeleton rows={5} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-6">
          {/* Integrations status */}
          <section className="surface-flat space-y-3 p-5">
            <h2 className="text-lg font-bold">Estado das integrações</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <IntegrationBadge label="InfinitePay" active={data.integrations.infinitepayConfigured} />
              <IntegrationBadge label="Google Drive (PDFs)" active={data.integrations.googleDriveConfigured} />
              <IntegrationBadge label="Resend (E-mails)" active={data.integrations.resendConfigured} />
            </div>
          </section>

          {/* Home texts */}
          <section className="surface-flat space-y-4 p-5">
            <h2 className="text-lg font-bold">Textos da página inicial</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Título principal</Label>
                <Input value={home["hero_title"] ?? ""} onChange={(e) => setHome({ ...home, hero_title: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Subtítulo</Label>
                <Input value={home["hero_subtitle"] ?? ""} onChange={(e) => setHome({ ...home, hero_subtitle: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Título institucional</Label>
                <Input value={home["about_title"] ?? ""} onChange={(e) => setHome({ ...home, about_title: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Texto institucional</Label>
              <Textarea rows={3} value={home["about_body"] ?? ""} onChange={(e) => setHome({ ...home, about_body: e.target.value })} />
            </div>
            <Button size="sm" onClick={() => saveGroup.mutate({ key: "home", value: home })}>
              <Save className="mr-1.5 size-4" /> Salvar textos da home
            </Button>
          </section>

          {/* Contact */}
          <section className="surface-flat space-y-4 p-5">
            <h2 className="text-lg font-bold">Contatos e redes sociais</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  ["support_email", "E-mail de atendimento"],
                  ["phone", "Telefone"],
                  ["whatsapp", "WhatsApp"],
                  ["instagram", "Instagram URL"],
                  ["linkedin", "LinkedIn URL"],
                  ["youtube", "YouTube URL"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1.5">
                  <Label>{label}</Label>
                  <Input
                    value={contact[field] ?? ""}
                    onChange={(e) => setContact({ ...contact, [field]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <Button size="sm" onClick={() => saveGroup.mutate({ key: "contact", value: contact })}>
              <Save className="mr-1.5 size-4" /> Salvar contatos
            </Button>
          </section>

          {/* Legal */}
          <section className="surface-flat space-y-4 p-5">
            <h2 className="text-lg font-bold">Dados empresariais (rodapé e termos)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Razão social</Label>
                <Input value={legal["company_name"] ?? ""} onChange={(e) => setLegal({ ...legal, company_name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>CNPJ</Label>
                <Input value={legal["tax_id"] ?? ""} onChange={(e) => setLegal({ ...legal, tax_id: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Endereço</Label>
                <Input value={legal["address"] ?? ""} onChange={(e) => setLegal({ ...legal, address: e.target.value })} />
              </div>
            </div>
            <Button size="sm" onClick={() => saveGroup.mutate({ key: "legal", value: legal })}>
              <Save className="mr-1.5 size-4" /> Salvar dados empresariais
            </Button>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

function IntegrationBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3 text-sm">
      <span className="font-semibold">{label}</span>
      <Badge variant={active ? "default" : "outline"} className="gap-1">
        {active ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
        {active ? "Configurada" : "Pendente"}
      </Badge>
    </div>
  );
}
