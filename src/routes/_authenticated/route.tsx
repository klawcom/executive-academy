import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

// Everything under this folder needs a signed-in person. The session lives in the browser, so the gate runs there.
export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/entrar", search: { redirect: location.href } });
    return { userId: data.user.id };
  },
  component: () => <Outlet />,
});
