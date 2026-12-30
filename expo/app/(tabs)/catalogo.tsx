import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { getMobileCatalog, type GetMobileCatalogOutput } from "@/lib/api.gen";
import { resolveMediaUrl } from "@/lib/media";
import { sampleCatalog, useSampleData } from "@/lib/sample-data";
import { useThemeColors } from "@/lib/theme";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "course", label: "Cursos" },
  { key: "ebook", label: "E-books" },
  { key: "bundle", label: "Combos" },
] as const;

const TYPE_LABEL: Record<string, string> = {
  course: "Curso",
  ebook: "E-book",
  bundle: "Combo",
};

export default function CatalogScreen() {
  const sample = useSampleData();
  const colors = useThemeColors();
  const [type, setType] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<GetMobileCatalogOutput["items"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (sample) {
      setError(null);
      setItems(sampleCatalog(type, query));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getMobileCatalog({ type, q: query.trim() || undefined });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o catálogo.");
    } finally {
      setLoading(false);
    }
  }, [type, query, sample]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.primary} />}
    >
      <View className="gap-2">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar cursos e e-books..."
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          onSubmitEditing={() => void load()}
          className="rounded-xl border border-border bg-card px-4 py-3 text-foreground"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((f) => {
            const active = type === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setType(f.key)}
                className={`rounded-full px-4 py-2 ${active ? "bg-primary" : "border border-border bg-card"}`}
              >
                <Text className={`text-sm font-semibold ${active ? "text-primary-foreground" : "text-foreground"}`}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View className="rounded-xl border border-border bg-card p-3.5">
        <Text className="text-xs text-muted-foreground">
          Catálogo informativo. Os conteúdos adquiridos no portal ficam disponíveis automaticamente em Meus conteúdos.
        </Text>
      </View>

      {loading && items.length === 0 ? (
        <ActivityIndicator color={colors.primary} className="py-8" />
      ) : error ? (
        <View className="rounded-2xl border border-border bg-card p-5 gap-3">
          <Text className="text-sm text-destructive">{error}</Text>
          <Pressable onPress={() => void load()} className="self-start rounded-lg bg-primary px-4 py-2">
            <Text className="text-sm font-bold text-primary-foreground">Tentar novamente</Text>
          </Pressable>
        </View>
      ) : items.length === 0 ? (
        <View className="rounded-2xl border border-border bg-card p-6">
          <Text className="text-center text-muted-foreground">Nenhum produto publicado encontrado.</Text>
        </View>
      ) : (
        items.map((item) => (
          <View key={item.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            {resolveMediaUrl(item.coverUrl) ? (
              <Image source={{ uri: resolveMediaUrl(item.coverUrl)! }} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" />
            ) : null}
            <View className="items-center p-4 gap-1.5">
              <Text className="text-center text-xs font-bold uppercase text-primary">
                {TYPE_LABEL[item.type] ?? item.type}
                {item.categoryName ? ` · ${item.categoryName}` : ""}
              </Text>
              <Text className="text-center text-base font-bold text-card-foreground">{item.title}</Text>
              {item.shortDescription ? (
                <Text className="text-center text-sm text-muted-foreground" numberOfLines={3}>
                  {item.shortDescription}
                </Text>
              ) : null}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}
