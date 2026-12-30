import { createFileRoute } from "@tanstack/react-router";

import { PendingArea } from "@/components/site/PendingArea";

export const Route = createFileRoute("/_authenticated/conta/cursos")({
  head: () => ({ meta: [{ title: "Meus Cursos — EXECUTIVE ACADEMY" }, { name: "robots", content: "noindex" }] }),
  component: () => <PendingArea title="Meus Cursos" />,
});
