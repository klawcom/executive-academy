import { createFileRoute, redirect } from "@tanstack/react-router";

import { PendingArea } from "@/components/site/PendingArea";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  // Page gate only: every admin write is also blocked in the database for anyone without the admin role.
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!data) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Painel administrativo — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <PendingArea title="Painel administrativo" />,
});
