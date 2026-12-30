import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { lovable } from "@/integrations/lovable";
import { signIn } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

export function AuthGate() {
  const colors = useThemeColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  };

  const handleOAuth = async (provider: "google" | "apple") => {
    setError(null);
    setBusy(true);
    try {
      const res = await lovable.auth.signInWithOAuth(provider);
      if (res.error) setError(res.error.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível autenticar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}
      className="bg-background"
    >
      <View className="items-center mb-8">
        <Image
          source={require("../assets/selo.png")}
          style={{ width: 72, height: 72, marginBottom: 14 }}
          contentFit="contain"
        />
        <Text variant="title" className="text-center font-bold tracking-wide">
          EXECUTIVE ACADEMY
        </Text>
        <Text className="mt-1 text-center text-muted-foreground">Capacitação Executiva.</Text>
      </View>

      <View className="rounded-2xl border border-border bg-card p-5 gap-4">
        <Text className="text-lg font-bold text-card-foreground">Entrar na sua conta</Text>

        {error ? (
          <View className="rounded-lg bg-destructive/15 p-3">
            <Text className="text-sm text-destructive">{error}</Text>
          </View>
        ) : null}

        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-muted-foreground">E-mail</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="seu@email.com"
            placeholderTextColor={colors.mutedForeground}
            className="rounded-xl border border-border bg-input px-4 py-3 text-foreground"
          />
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase text-muted-foreground">Senha</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Sua senha"
            placeholderTextColor={colors.mutedForeground}
            className="rounded-xl border border-border bg-input px-4 py-3 text-foreground"
          />
        </View>

        <Pressable
          disabled={busy || !email.trim() || !password}
          onPress={() => void handleEmailSignIn()}
          className="items-center rounded-xl bg-primary py-3.5 disabled:opacity-50"
        >
          {busy ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text className="font-bold text-primary-foreground">Entrar</Text>
          )}
        </Pressable>

        <View className="my-1 flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Text className="text-xs text-muted-foreground">ou continue com</Text>
          <View className="h-px flex-1 bg-border" />
        </View>

        <View className="gap-2.5">
          <Pressable
            disabled={busy}
            onPress={() => void handleOAuth("google")}
            className="items-center rounded-xl border border-border bg-secondary py-3"
          >
            <Text className="font-semibold text-secondary-foreground">Entrar com Google</Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => void handleOAuth("apple")}
            className="items-center rounded-xl border border-border bg-secondary py-3"
          >
            <Text className="font-semibold text-secondary-foreground">Entrar com Apple</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
