import { defineTool } from "@lovable.dev/mcp-js";

import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "list_my_notifications",
  title: "Minhas notificações",
  description: "Lista as notificações mais recentes da pessoa conectada, indicando quais ainda não foram lidas.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    const { data, error } = await who.db
      .from("notifications")
      .select("id, type, title, body, link, read_at, created_at")
      .eq("user_id", who.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return failure("Não foi possível consultar suas notificações.");
    const notifications = (data ?? []).map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      read: n.read_at !== null,
      createdAt: n.created_at,
    }));
    return { content: [{ type: "text", text: JSON.stringify(notifications) }], structuredContent: { notifications } };
  },
});
