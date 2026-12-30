import { createFileRoute } from "@tanstack/react-router";

import { PendingArea } from "@/components/site/PendingArea";

export const Route = createFileRoute("/_authenticated/conta/biblioteca")({
  head: () => ({ meta: [{ title: "Minha Biblioteca — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <PendingArea title="Minha Biblioteca" />,
});
