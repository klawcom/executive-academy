import { defineTool } from "@lovable.dev/mcp-js";

import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "list_my_support_tickets",
  title: "Meus atendimentos",
  description: "Lista os atendimentos abertos pela pessoa conectada, com assunto e situação.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    const { data, error } = await who.db
      .from("support_tickets")
      .select("id, ticket_number, category, subject, status, closed_at, created_at, updated_at")
      .eq("user_id", who.userId)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) return failure("Não foi possível consultar seus atendimentos.");
    const tickets = (data ?? []).map((t) => ({
      id: t.id,
      ticketNumber: t.ticket_number,
      category: t.category,
      subject: t.subject,
      status: t.status,
      closedAt: t.closed_at,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    }));
    return { content: [{ type: "text", text: JSON.stringify(tickets) }], structuredContent: { tickets } };
  },
});
