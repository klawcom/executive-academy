import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Text } from "@/components/ui/Text";
import { getMobileMyContents, type GetMobileMyContentsOutput } from "@/lib/api.gen";
import { resolveMediaUrl } from "@/lib/media";
import { SAMPLE_CONTENTS, useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

export default function MyContentsScreen() {
  const { session, loading: authLoading } = useSession();
  const sample = useSampleData();
  const router = useRouter();
  const colors = useThemeColors();
  const [data, setData] = useState<GetMobileMyContentsOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (sample) {
      setError(null);
      setData(SAMPLE_CONTENTS);
      return;
    }
    if (!session) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getMobileMyContents();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar seus conteúdos.");
    } finally {
      setLoading(false);
    }
  }, [session, sample]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!sample && authLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!sample && !session) {
    return <AuthGate />;
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 16, gap: 20 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.primary} />}
    >
      <View className="items-center gap-1 py-2">
        <Text className="text-center text-xs font-bold uppercase tracking-widest text-primary">Acesso vitalício</Text>
        <Text variant="title" className="text-center font-bold">
          Olá{data?.fullName ? `, ${data.fullName.split(" ")[0]}` : ""}
        </Text>
      </View>

      {error ? (
        <View className="rounded-2xl border border-destructive/40 bg-card p-4 gap-3">
          <Text className="text-sm text-destructive">{error}</Text>
          <Pressable onPress={() => void load()} className="self-start rounded-lg bg-primary px-4 py-2">
            <Text className="text-sm font-bold text-primary-foreground">Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="gap-3">
        <Text className="text-lg font-bold">Meus Cursos</Text>
        {!data?.courses.length ? (
          <View className="rounded-2xl border border-border bg-card p-5">
            <Text className="text-sm text-muted-foreground">
              Você ainda não possui cursos desbloqueados na sua conta.
            </Text>
          </View>
        ) : (
          data.courses.map((course) => (
            <Pressable
              key={course.productId}
              onPress={() => router.push({ pathname: "/curso/[id]", params: { id: course.productId } })}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              {resolveMediaUrl(course.coverUrl) ? (
                <Image source={{ uri: resolveMediaUrl(course.coverUrl)! }} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" />
              ) : null}
              <View className="items-center p-4 gap-1.5">
                <Text className="text-center text-xs font-bold uppercase text-primary">Curso · Acesso vitalício</Text>
                <Text className="text-center text-base font-bold text-card-foreground">{course.title}</Text>
                {course.shortDescription ? (
                  <Text className="text-center text-sm text-muted-foreground" numberOfLines={2}>
                    {course.shortDescription}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))
        )}
      </View>

      <View className="gap-3">
        <Text className="text-lg font-bold">Minha Biblioteca (E-books)</Text>
        {!data?.ebooks.length ? (
          <View className="rounded-2xl border border-border bg-card p-5">
            <Text className="text-sm text-muted-foreground">
              Você ainda não possui e-books desbloqueados na sua conta.
            </Text>
          </View>
        ) : (
          data.ebooks.map((ebook) => (
            <Pressable
              key={ebook.productId}
              onPress={() => router.push({ pathname: "/ebook/[id]", params: { id: ebook.productId } })}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              {resolveMediaUrl(ebook.coverUrl) ? (
                <Image source={{ uri: resolveMediaUrl(ebook.coverUrl)! }} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" />
              ) : null}
              <View className="items-center p-4 gap-1.5">
                <Text className="text-center text-xs font-bold uppercase text-primary">E-book · Acesso vitalício</Text>
                <Text className="text-center text-base font-bold text-card-foreground">{ebook.title}</Text>
                {ebook.author ? <Text className="text-center text-xs text-muted-foreground">Autor(a): {ebook.author}</Text> : null}
                {ebook.shortDescription ? (
                  <Text className="text-center text-sm text-muted-foreground" numberOfLines={2}>
                    {ebook.shortDescription}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}
