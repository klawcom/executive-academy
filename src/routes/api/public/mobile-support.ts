import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const TicketSchema = z.object({
  id: z.string(),
  ticketNumber: z.number(),
  category: z.string(),
  subject: z.string(),
  status: z.string(),
  updatedAt: z.string(),
});

export const handlers = apiHandlers(
  apiGet({
    name: "getMobileSupportTickets",
    output: z.object({ tickets: z.array(TicketSchema) }),
    handler: async ({ supabase, userId }) => {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("id, ticket_number, category, subject, status, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return {
        tickets: (data ?? []).map((t) => ({
          id: t.id,
          ticketNumber: t.ticket_number,
          category: t.category,
          subject: t.subject,
          status: t.status,
          updatedAt: t.updated_at,
        })),
      };
    },
  }),
  apiPost({
    name: "createMobileSupportTicket",
    input: z.object({
      category: z.enum(["access", "payment", "refund", "content", "account", "other"]),
      subject: z.string().trim().min(3).max(160),
      body: z.string().trim().min(1).max(5000),
    }),
    output: z.object({ id: z.string(), ticketNumber: z.number() }),
    handler: async ({ supabase, userId, input }) => {
      const { data: ticket, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: userId,
          category: input.category,
          subject: input.subject,
        })
        .select("id, ticket_number")
        .single();
      if (error || !ticket) throw apiError(400, "Não foi possível abrir o chamado.");

      const { error: msgError } = await supabase.from("support_messages").insert({
        ticket_id: ticket.id,
        author_id: userId,
        author_role: "student",
        body: input.body,
        is_internal: false,
      });
      if (msgError) throw apiError(400, "Chamado aberto, mas houve erro ao salvar a mensagem.");
      return { id: ticket.id, ticketNumber: ticket.ticket_number };
    },
  }),
);

export const Route = createFileRoute("/api/public/mobile-support")({
  staticData: { sitemap: false },
  server: { handlers },
});
