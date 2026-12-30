import { createFileRoute } from "@tanstack/react-router";

import { PendingArea } from "@/components/site/PendingArea";

export const Route = createFileRoute("/_authenticated/conta/suporte")({
  head: () => ({ meta: [{ title: "Suporte — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <PendingArea title="Suporte" />,
});
