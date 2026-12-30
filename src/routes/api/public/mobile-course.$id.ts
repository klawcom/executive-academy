import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const handlers = apiHandlers(
  apiGet({
    name: "getMobileCourseDetail",
    input: z.object({ id: z.string().uuid() }),
    output: z.object({
      productId: z.string(),
      title: z.string(),
      instructorName: z.string().nullable(),
      modules: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          lessons: z.array(
            z.object({
              id: z.string(),
              title: z.string(),
              description: z.string().nullable(),
              youtubeVideoId: z.string().nullable(),
            }),
          ),
        }),
      ),
    }),
    handler: async ({ supabase, userId, input }) => {
      const { data: allowed } = await supabase.rpc("has_access", {
        _user_id: userId,
        _product_id: input.id,
      });
      if (!allowed) throw apiError(403, "Você não possui acesso ativo a este curso.");

      const [{ data: product }, { data: course }] = await Promise.all([
        supabase.from("products").select("id, title").eq("id", input.id).maybeSingle(),
        supabase.from("courses").select("id, instructor_name").eq("product_id", input.id).maybeSingle(),
      ]);
      if (!product || !course) throw apiError(404, "Curso não encontrado.");

      const { data: modules } = await supabase
        .from("course_modules")
        .select("id, title")
        .eq("course_id", course.id)
        .eq("status", "published")
        .order("sort_order")
        .order("created_at");

      const modIds = (modules ?? []).map((m) => m.id);
      const { data: lessons } =
        modIds.length > 0
          ? await supabase
              .from("lessons")
              .select("id, module_id, title, description, youtube_video_id")
              .in("module_id", modIds)
              .eq("status", "published")
              .order("sort_order")
              .order("created_at")
          : { data: [] };

      const byMod = new Map<
        string,
        { id: string; title: string; description: string | null; youtubeVideoId: string | null }[]
      >();
      for (const l of lessons ?? []) {
        const list = byMod.get(l.module_id) ?? [];
        list.push({
          id: l.id,
          title: l.title,
          description: l.description,
          youtubeVideoId: l.youtube_video_id,
        });
        byMod.set(l.module_id, list);
      }

      return {
        productId: product.id,
        title: product.title,
        instructorName: course.instructor_name,
        modules: (modules ?? []).map((m) => ({
          id: m.id,
          title: m.title,
          lessons: byMod.get(m.id) ?? [],
        })),
      };
    },
  }),
);

export const Route = createFileRoute("/api/public/mobile-course/$id")({
  staticData: { sitemap: false },
  server: { handlers },
});
