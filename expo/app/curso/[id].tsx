import { Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { getMobileCourseDetail, type GetMobileCourseDetailOutput } from "@/lib/api.gen";
import { SAMPLE_COURSE, useSampleData } from "@/lib/sample-data";
import { useThemeColors } from "@/lib/theme";

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sample = useSampleData();
  const colors = useThemeColors();
  const [course, setCourse] = useState<GetMobileCourseDetailOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (sample) {
      setError(null);
      setCourse(SAMPLE_COURSE);
      setLoading(false);
      return;
    }
    setLoading(true);
    getMobileCourseDetail({ id })
      .then(setCourse)
      .catch((err) => setError(err instanceof Error ? err.message : "Erro ao carregar o curso."))
      .finally(() => setLoading(false));
  }, [id, sample]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: course?.title ?? "Curso",
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.foreground,
        }}
      />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 16, gap: 16 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} className="py-10" />
        ) : error || !course ? (
          <View className="rounded-2xl border border-border bg-card p-5">
            <Text className="text-destructive">{error || "Curso indisponível."}</Text>
          </View>
        ) : (
          <>
            {course.instructorName ? (
              <Text className="text-sm text-muted-foreground">Professor(a): {course.instructorName}</Text>
            ) : null}
            {course.modules.map((mod, idx) => (
              <View key={mod.id} className="rounded-2xl border border-border bg-card p-4 gap-3">
                <Text className="text-base font-bold">
                  {idx + 1}. {mod.title}
                </Text>
                {mod.lessons.map((lesson) => (
                  <Pressable
                    key={lesson.id}
                    onPress={() => {
                      if (sample || !lesson.youtubeVideoId) return;
                      void WebBrowser.openBrowserAsync(
                        `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0`,
                      );
                    }}
                    className="rounded-xl border border-border bg-background p-3 gap-1"
                  >
                    <Text className="font-semibold text-foreground">{lesson.title}</Text>
                    <Text className="text-xs font-bold text-primary">
                      {lesson.youtubeVideoId ? "Assistir aula" : "Vídeo indisponível"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </>
  );
}
