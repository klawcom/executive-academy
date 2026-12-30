import { Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { createMobileEbookTicket, getMobileEbookDetail, type GetMobileEbookDetailOutput } from "@/lib/api.gen";
import { SAMPLE_EBOOK, useSampleData } from "@/lib/sample-data";
import { getAccessToken } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

declare const URL: {
  createObjectURL(blob: unknown): string;
  revokeObjectURL(url: string): void;
};
declare const document: {
  createElement(tag: string): { href: string; download: string; click(): void; remove(): void };
  body: { appendChild(node: unknown): void };
};
declare const window: {
  open(url: string, target?: string): void;
};

export default function EbookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sample = useSampleData();
  const colors = useThemeColors();
  const [ebook, setEbook] = useState<GetMobileEbookDetailOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (sample) {
      setError(null);
      setEbook(SAMPLE_EBOOK);
      setLoading(false);
      return;
    }
    setLoading(true);
    getMobileEbookDetail({ id })
      .then(setEbook)
      .catch((err) => setError(err instanceof Error ? err.message : "Não foi possível carregar este e-book."))
      .finally(() => setLoading(false));
  }, [id, sample]);

  const openProtectedPdf = useCallback(
    async (action: "read" | "download") => {
      if (!id) return;
      setOpening(true);
      setActionError(null);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Sessão expirada. Faça login novamente.");
        const baseUrl = (process.env.EXPO_PUBLIC_LOVABLE_API_URL || "").replace(/\/+$/, "");
        if (!baseUrl) {
          throw new Error("Endereço da API não configurado (EXPO_PUBLIC_LOVABLE_API_URL).");
        }
        const endpoint = `${baseUrl}/api/ebooks/${encodeURIComponent(id)}?action=${action}`;

        if (Platform.OS === "web") {
          const res = await fetch(endpoint, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) {
            const payload = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(payload?.error || "Não foi possível abrir o PDF.");
          }
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          if (action === "download") {
            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = ebook?.fileName || `ebook-${id}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
          } else {
            window.open(blobUrl, "_blank");
          }
          return;
        }

        const { ticket } = await createMobileEbookTicket({ id, action });
        const signedUrl = `${endpoint}&ticket=${encodeURIComponent(ticket)}`;
        await WebBrowser.openBrowserAsync(signedUrl);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Não foi possível abrir o e-book.");
      } finally {
        setOpening(false);
      }
    },
    [id],
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: ebook?.title ?? "E-book",
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.foreground,
        }}
      />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 16, gap: 16 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} className="py-10" />
        ) : error || !ebook ? (
          <View className="rounded-2xl border border-border bg-card p-5">
            <Text className="text-destructive">{error || "E-book indisponível."}</Text>
          </View>
        ) : (
          <View className="rounded-2xl border border-border bg-card p-5 gap-4">
            <Text className="text-xs font-bold uppercase tracking-wider text-primary">
              E-book · Acesso vitalício
            </Text>
            <Text variant="title" className="font-bold text-card-foreground">
              {ebook.title}
            </Text>
            {ebook.author ? (
              <Text className="text-sm text-muted-foreground">Autor(a): {ebook.author}</Text>
            ) : null}
            {ebook.shortDescription ? (
              <Text className="text-sm text-muted-foreground">{ebook.shortDescription}</Text>
            ) : null}

            {actionError ? (
              <View className="rounded-xl bg-destructive/15 p-3">
                <Text className="text-sm text-destructive">{actionError}</Text>
              </View>
            ) : null}

            <View className="gap-2.5 pt-2">
              {ebook.allowRead ? (
                <Pressable
                  disabled={opening}
                  onPress={() => void openProtectedPdf("read")}
                  className="items-center rounded-xl bg-primary py-3.5 disabled:opacity-50"
                >
                  {opening ? (
                    <ActivityIndicator color={colors.primaryForeground} />
                  ) : (
                    <Text className="font-bold text-primary-foreground">LER E-BOOK (PDF)</Text>
                  )}
                </Pressable>
              ) : (
                <Text className="text-sm text-muted-foreground">
                  Leitura online desabilitada pelo administrador para este e-book.
                </Text>
              )}

              {ebook.allowDownload ? (
                <Pressable
                  disabled={opening}
                  onPress={() => void openProtectedPdf("download")}
                  className="items-center rounded-xl border border-border bg-secondary py-3.5 disabled:opacity-50"
                >
                  <Text className="font-semibold text-secondary-foreground">BAIXAR PDF</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      </ScrollView>
    </>
  );
}
