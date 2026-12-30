import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  // Page gate only: every admin write is also blocked on the server and in the database for anyone without the admin role.
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!data) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Painel administrativo — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <Outlet />,
});
