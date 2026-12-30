import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ErrorState, ListSkeleton } from "@/components/site/States";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { applyTheme, type AppTheme } from "@/hooks/use-theme";
import { supabase } from "@/integrations/supabase/client";
import { deleteStudentAccount, studentDashboardQuery, updateStudentProfile } from "@/lib/student.functions";

export const Route = createFileRoute("/_authenticated/conta/perfil")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Meu Perfil — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, refreshAccess, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(studentDashboardQuery);
  const updateFn = useServerFn(updateStudentProfile);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [themePreference, setThemePreference] = useState<AppTheme>("glass");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const deleteAccountFn = useServerFn(deleteStudentAccount);

  useEffect(() => {
    if (!data?.profile) return;
    setFullName(data.profile.full_name ?? "");
    setPhone(data.profile.phone ?? "");
    setThemePreference(data.profile.theme_preference === "dark" ? "dark" : "glass");
  }, [data?.profile]);

  const profileMutation = useMutation({
    mutationFn: () => updateFn({ data: { fullName, phone, themePreference } }),
    onSuccess: async () => {
      applyTheme(themePreference);
      await refreshAccess();
      void queryClient.invalidateQueries({ queryKey: ["student", "dashboard"] });
      toast.success("Perfil atualizado com sucesso.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar o perfil.");
    },
  });

  const onSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    profileMutation.mutate();
  };

  const onChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.email) {
      toast.error("Não foi possível identificar seu e-mail.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("A confirmação da nova senha não confere.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyError) {
        throw new Error("A senha atual informada está incorreta.");
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) {
        throw new Error(updateError.message || "Não foi possível alterar a senha.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Senha alterada com sucesso.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <StudentLayout
      title="Meu Perfil"
      description="Gerencie seus dados pessoais, tema visual e segurança da conta."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await signOut();
            navigate({ to: "/" });
          }}
        >
          <LogOut className="mr-1.5 size-4" aria-hidden /> Encerrar sessão
        </Button>
      }
    >
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Dados pessoais */}
          <form onSubmit={onSaveProfile} className="surface-flat space-y-4 p-5">
            <h2 className="text-lg font-bold">Dados pessoais e aparência</h2>
            <div className="space-y-2">
              <Label htmlFor="prof-name">Nome completo</Label>
              <Input
                id="prof-name"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prof-email">E-mail</Label>
              <Input id="prof-email" value={data?.profile?.email || user?.email || ""} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prof-phone">Telefone (opcional)</Label>
              <Input
                id="prof-phone"
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prof-theme">Tema visual</Label>
              <Select value={themePreference} onValueChange={(v) => setThemePreference(v as AppTheme)}>
                <SelectTrigger id="prof-theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="glass">Liquid Glass (Claro)</SelectItem>
                  <SelectItem value="dark">Dark Perfectionist (Escuro)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={profileMutation.isPending}>
              <Save className="mr-1.5 size-4" aria-hidden />
              {profileMutation.isPending ? "Salvando..." : "Salvar alterações"}
            </Button>
          </form>

          {/* Segurança */}
          <form onSubmit={onChangePassword} className="surface-flat space-y-4 p-5">
            <h2 className="text-lg font-bold">Alterar senha</h2>
            <p className="text-xs text-muted-foreground">
              Para contas com login por senha, informe sua senha atual antes de definir uma nova.
            </p>
            <div className="space-y-2">
              <Label htmlFor="pwd-current">Senha atual</Label>
              <Input
                id="pwd-current"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pwd-new">Nova senha</Label>
              <Input
                id="pwd-new"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pwd-confirm">Confirmar nova senha</Label>
              <Input
                id="pwd-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" disabled={savingPassword}>
              {savingPassword ? "Alterando..." : "Atualizar senha"}
            </Button>
          </form>

          {/* Excluir minha conta */}
          <div className="surface-flat space-y-4 border-destructive/30 p-5 lg:col-span-2">
            <h2 className="text-lg font-bold text-destructive">Excluir minha conta</h2>
            <p className="text-sm text-muted-foreground">
              Esta ação remove permanentemente seus dados de acesso e perfil pessoal, mantendo apenas registros financeiros exigidos por lei. Para confirmar, digite <strong>EXCLUIR</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="Digite EXCLUIR"
                className="max-w-xs"
                aria-label="Confirmação para excluir conta"
              />
              <Button
                type="button"
                variant="destructive"
                disabled={deletingAccount || deleteConfirm.trim().toUpperCase() !== "EXCLUIR"}
                onClick={async () => {
                  setDeletingAccount(true);
                  try {
                    await deleteAccountFn({ data: { confirm: "EXCLUIR" } });
                    await signOut();
                    toast.success("Conta excluída com sucesso.");
                    navigate({ to: "/" });
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Não foi possível excluir a conta.");
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
              >
                {deletingAccount ? "Excluindo..." : "Excluir minha conta"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
