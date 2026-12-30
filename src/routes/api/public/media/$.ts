import { createFileRoute } from "@tanstack/react-router";

// Serves catalog images (covers, galleries, banners) from the private "product-media" bucket.
// Everything in that bucket is public marketing imagery; nothing private is ever stored there.
export const Route = createFileRoute("/api/public/media/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[A-Za-z0-9/_.-]{1,300}$/.test(path) || path.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("product-media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data.stream(), {
          headers: {
            "Content-Type": data.type || "application/octet-stream",
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      },
    },
  },
});
