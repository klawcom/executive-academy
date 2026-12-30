import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Text } from "@/components/ui/Text";
import { deleteMobileAccount } from "@/lib/api.gen";
import { SAMPLE_EMAIL, useSampleData } from "@/lib/sample-data";
import { signOut, useSession } from "@/lib/supabase-auth";
import { setAppColorScheme, useAppColorScheme, useThemeColors } from "@/lib/theme";

export default function ProfileScreen() {
  const { session, loading } = useSession();
  const sample = useSampleData();
  const scheme = useAppColorScheme();
  const colors = useThemeColors();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sample && loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!sample && !session) return <AuthGate />;

  const handleDelete = async () => {
    if (confirmText.trim().toUpperCase() !== "EXCLUIR") {
      setError('Digite "EXCLUIR" para confirmar.');
      return;
    }
    setError(null);
    setDeleting(true);
    try {
      await deleteMobileAccount({ confirm: "EXCLUIR" });
      await signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir a conta.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 16, gap: 20 }}>
      <View className="rounded-2xl border border-border bg-card p-5 gap-2">
        <Text className="text-xs font-bold uppercase tracking-wider text-primary">Conta conectada</Text>
        <Text className="text-lg font-bold text-card-foreground">{sample ? SAMPLE_EMAIL : session?.user.email}</Text>
        <Pressable
          onPress={() => void signOut()}
          className="mt-3 items-center rounded-xl border border-border bg-secondary py-3"
        >
          <Text className="font-semibold text-secondary-foreground">Encerrar sessão</Text>
        </Pressable>
      </View>

      <View className="rounded-2xl border border-border bg-card p-5 gap-3">
        <Text className="text-xs font-bold uppercase tracking-wider text-primary">Aparência</Text>
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => void setAppColorScheme("dark")}
            className={`flex-1 items-center rounded-xl border py-3 ${scheme === "dark" ? "border-primary bg-primary" : "border-border bg-secondary"}`}
          >
            <Text className={`font-bold ${scheme === "dark" ? "text-primary-foreground" : "text-secondary-foreground"}`}>
              Obsidian (Escuro)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void setAppColorScheme("light")}
            className={`flex-1 items-center rounded-xl border py-3 ${scheme === "light" ? "border-primary bg-primary" : "border-border bg-secondary"}`}
          >
            <Text className={`font-bold ${scheme === "light" ? "text-primary-foreground" : "text-secondary-foreground"}`}>
              Ivory (Claro)
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="rounded-2xl border border-destructive/40 bg-card p-5 gap-3">
        <Text className="text-base font-bold text-destructive">Excluir conta</Text>
        <Text className="text-sm text-muted-foreground">
          Esta ação remove permanentemente seu acesso e dados de autenticação. Para confirmar, digite EXCLUIR abaixo.
        </Text>
        {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
        <TextInput
          value={confirmText}
          onChangeText={setConfirmText}
          autoCapitalize="characters"
          placeholder="Digite EXCLUIR"
          placeholderTextColor={colors.mutedForeground}
          className="rounded-xl border border-border bg-input px-4 py-3 text-foreground"
        />
        <Pressable
          disabled={deleting}
          onPress={() => {
            Alert.alert("Excluir conta", "Tem certeza que deseja excluir permanentemente sua conta?", [
              { text: "Cancelar", style: "cancel" },
              { text: "Excluir", style: "destructive", onPress: () => void handleDelete() },
            ]);
          }}
          className="items-center rounded-xl bg-destructive py-3 disabled:opacity-50"
        >
          <Text className="font-bold text-destructive-foreground">
            {deleting ? "Excluindo..." : "Excluir minha conta"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
