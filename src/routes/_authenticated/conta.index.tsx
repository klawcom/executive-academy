import { createFileRoute } from "@tanstack/react-router";

import { PendingArea } from "@/components/site/PendingArea";

export const Route = createFileRoute("/_authenticated/conta/")({
  head: () => ({ meta: [{ title: "Minha conta — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <PendingArea title="Minha conta" />,
});
