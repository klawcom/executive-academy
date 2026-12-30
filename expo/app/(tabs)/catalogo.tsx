import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";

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

type CatalogItem = GetMobileCatalogOutput["items"][number];

export default function CatalogScreen() {
  const sample = useSampleData();
  const colors = useThemeColors();
  const [type, setType] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [selected, setSelected] = useState<CatalogItem | null>(null);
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
    <>
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.primary} />}
      >
        <View className="gap-2.5">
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
            Catálogo informativo. Toque em um item para ver os detalhes. Os conteúdos adquiridos no portal ficam disponíveis em Meus conteúdos.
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
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
            {items.map((item) => {
              const cover = resolveMediaUrl(item.coverUrl);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelected(item)}
                  style={{ width: "48.5%" }}
                  className="overflow-hidden rounded-2xl border border-border bg-card"
                >
                  {cover ? (
                    <Image source={{ uri: cover }} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" />
                  ) : null}
                  <View className="items-center p-3 gap-1">
                    <Text className="text-center text-[11px] font-bold uppercase text-primary">
                      {TYPE_LABEL[item.type] ?? item.type}
                      {item.categoryName ? ` · ${item.categoryName}` : ""}
                    </Text>
                    <Text className="text-center text-sm font-bold text-card-foreground" numberOfLines={2}>
                      {item.title}
                    </Text>
                    {item.shortDescription ? (
                      <Text className="text-center text-xs text-muted-foreground" numberOfLines={2}>
                        {item.shortDescription}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={selected !== null} animationType="slide" transparent onRequestClose={() => setSelected(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" }}>
          <View className="max-h-[85%] rounded-t-3xl border-t border-border bg-card p-5 gap-4">
            <ScrollView contentContainerStyle={{ gap: 12 }}>
              {selected && resolveMediaUrl(selected.coverUrl) ? (
                <Image
                  source={{ uri: resolveMediaUrl(selected.coverUrl)! }}
                  style={{ width: "100%", aspectRatio: 1, borderRadius: 14 }}
                  contentFit="contain"
                />
              ) : null}
              {selected ? (
                <>
                  <Text className="text-xs font-bold uppercase tracking-wider text-primary">
                    {TYPE_LABEL[selected.type] ?? selected.type}
                    {selected.categoryName ? ` · ${selected.categoryName}` : ""}
                  </Text>
                  <Text variant="title" className="font-bold text-card-foreground">
                    {selected.title}
                  </Text>
                  <Text className="text-sm leading-relaxed text-muted-foreground">
                    {selected.shortDescription ||
                      "Conteúdo digital com acesso vitalício na plataforma EXECUTIVE ACADEMY."}
                  </Text>
                </>
              ) : null}
            </ScrollView>
            <Pressable onPress={() => setSelected(null)} className="items-center rounded-xl bg-primary py-3.5">
              <Text className="font-bold text-primary-foreground">Fechar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
