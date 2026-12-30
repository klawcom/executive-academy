import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { PRODUCT_SUMMARY, toSummary, type ProductSummary } from "./catalog.server";

export interface StudentCourseItem {
  product: ProductSummary;
  instructorName: string | null;
  grantedAt: string;
}

export interface CoursePlayerData {
  product: ProductSummary;
  instructorName: string | null;
  instructorBio: string | null;
  modules: {
    id: string;
    title: string;
    description: string | null;
    lessons: {
      id: string;
      title: string;
      description: string | null;
      youtubeVideoId: string | null;
      materials: {
        id: string;
        title: string;
        fileName: string | null;
        allowRead: boolean;
        allowDownload: boolean;
      }[];
    }[];
  }[];
}

export interface StudentEbookItem {
  product: ProductSummary;
  author: string | null;
  pageCount: number | null;
  grantedAt: string;
  allowRead: boolean;
  allowDownload: boolean;
  validated: boolean;
  fileName: string | null;
  sizeBytes: number | null;
}

export interface StudentOrder {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  discountTotal: number;
  total: number;
  currency: string;
  couponCode: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  items: {
    id: string;
    productId: string | null;
    title: string;
    type: string;
    cover: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    refundedAt: string | null;
  }[];
  payment: {
    status: string;
    captureMethod: string | null;
    installments: number | null;
  } | null;
}

export const SUPPORT_CATEGORIES = [
  { value: "access", label: "Acesso a conteúdos" },
  { value: "payment", label: "Pagamentos e pedidos" },
  { value: "refund", label: "Reembolso" },
  { value: "content", label: "Dúvida sobre curso ou e-book" },
  { value: "account", label: "Conta e cadastro" },
  { value: "other", label: "Outros assuntos" },
] as const;

export const SUPPORT_STATUS_LABEL: Record<string, string> = {
  open: "Aberto",
  in_progress: "Em atendimento",
  waiting_for_student: "Aguardando sua resposta",
  resolved: "Resolvido",
  closed: "Encerrado",
};

async function ensureActiveStudent(
  supabase: Parameters<Parameters<typeof createServerFn>[0] extends never ? never : never> extends never
    ? any
    : any,
  userId: string,
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, phone, avatar_url, theme_preference, is_blocked")
    .eq("id", userId)
    .maybeSingle();
  if (profile?.is_blocked) {
    throw new Error("CONTA_BLOQUEADA");
  }
  return profile;
}

export const getStudentDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [profileRes, entitlementsRes, ordersRes, notifRes] = await Promise.all([
      db
        .from("profiles")
        .select("full_name, email, phone, avatar_url, theme_preference, is_blocked, created_at")
        .eq("id", context.userId)
        .maybeSingle(),
      db
        .from("entitlements")
        .select("product_id, granted_at, product:products(type)")
        .eq("user_id", context.userId)
        .eq("access_status", "active"),
      db
        .from("orders")
        .select("id, order_number, status, total, currency, payment_method, created_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(5),
      db
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", context.userId)
        .is("read_at", null),
    ]);

    const seenCourses = new Set<string>();
    const seenEbooks = new Set<string>();
    for (const row of entitlementsRes.data ?? []) {
      const prod = row.product as unknown as { type?: string } | null;
      if (prod?.type === "course") seenCourses.add(row.product_id);
      if (prod?.type === "ebook") seenEbooks.add(row.product_id);
    }

    return {
      profile: profileRes.data,
      courseCount: seenCourses.size,
      ebookCount: seenEbooks.size,
      recentOrders: ordersRes.data ?? [],
      unreadNotifications: notifRes.count ?? 0,
    };
  });

export const studentDashboardQuery = queryOptions({
  queryKey: ["student", "dashboard"],
  queryFn: () => getStudentDashboard(),
});

export const getMyCourses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudentCourseItem[]> => {
    await ensureActiveStudent(context.supabase, context.userId);
    const { data: ents } = await context.supabase
      .from("entitlements")
      .select(`product_id, granted_at, product:products(${PRODUCT_SUMMARY})`)
      .eq("user_id", context.userId)
      .eq("access_status", "active")
      .order("granted_at", { ascending: false });

    const byId = new Map<string, { product: ProductSummary; grantedAt: string }>();
    for (const row of ents ?? []) {
      const raw = row.product as unknown as (Parameters<typeof toSummary>[0] & { type: string }) | null;
      if (!raw || raw.type !== "course" || byId.has(raw.id)) continue;
      byId.set(raw.id, { product: toSummary(raw), grantedAt: row.granted_at });
    }
    const courseProductIds = Array.from(byId.keys());
    if (courseProductIds.length === 0) return [];

    const { data: courses } = await context.supabase
      .from("courses")
      .select("product_id, instructor_name")
      .in("product_id", courseProductIds);
    const instructorByProduct = new Map((courses ?? []).map((c) => [c.product_id, c.instructor_name]));

    return Array.from(byId.values()).map((item) => ({
      product: item.product,
      instructorName: instructorByProduct.get(item.product.id) ?? null,
      grantedAt: item.grantedAt,
    }));
  });

export const myCoursesQuery = queryOptions({
  queryKey: ["student", "courses"],
  queryFn: () => getMyCourses(),
});

export const getCoursePlayer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }): Promise<CoursePlayerData | null> => {
    await ensureActiveStudent(context.supabase, context.userId);
    const { data: allowed } = await context.supabase.rpc("has_access", {
      _user_id: context.userId,
      _product_id: data.productId,
    });
    if (!allowed) return null;

    const [{ data: productRow }, { data: courseRow }] = await Promise.all([
      context.supabase.from("products").select(PRODUCT_SUMMARY).eq("id", data.productId).maybeSingle(),
      context.supabase
        .from("courses")
        .select("id, instructor_name, instructor_bio")
        .eq("product_id", data.productId)
        .maybeSingle(),
    ]);
    if (!productRow || !courseRow) return null;

    const { data: moduleRows } = await context.supabase
      .from("course_modules")
      .select("id, title, description, sort_order")
      .eq("course_id", courseRow.id)
      .eq("status", "published")
      .order("sort_order")
      .order("created_at");

    const moduleIds = (moduleRows ?? []).map((m) => m.id);
    const { data: lessonRows } =
      moduleIds.length > 0
        ? await context.supabase
            .from("lessons")
            .select("id, module_id, title, description, youtube_video_id, sort_order")
            .in("module_id", moduleIds)
            .eq("status", "published")
            .order("sort_order")
            .order("created_at")
        : { data: [] };

    const lessonIds = (lessonRows ?? []).map((l) => l.id);
    let materialsByLesson = new Map<
      string,
      { id: string; title: string; fileName: string | null; allowRead: boolean; allowDownload: boolean }[]
    >();
    if (lessonIds.length > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: matRows } = await supabaseAdmin
        .from("digital_assets")
        .select("id, lesson_id, title, file_name, allow_read, allow_download")
        .in("lesson_id", lessonIds)
        .eq("kind", "lesson_material");
      for (const m of matRows ?? []) {
        if (!m.lesson_id) continue;
        const list = materialsByLesson.get(m.lesson_id) ?? [];
        list.push({
          id: m.id,
          title: m.title || m.file_name || "Material complementar",
          fileName: m.file_name,
          allowRead: m.allow_read,
          allowDownload: m.allow_download,
        });
        materialsByLesson.set(m.lesson_id, list);
      }
    }

    const lessonsByModule = new Map<string, CoursePlayerData["modules"][number]["lessons"]>();
    for (const l of lessonRows ?? []) {
      const list = lessonsByModule.get(l.module_id) ?? [];
      list.push({
        id: l.id,
        title: l.title,
        description: l.description,
        youtubeVideoId: l.youtube_video_id,
        materials: materialsByLesson.get(l.id) ?? [],
      });
      lessonsByModule.set(l.module_id, list);
    }

    return {
      product: toSummary(productRow as unknown as Parameters<typeof toSummary>[0]),
      instructorName: courseRow.instructor_name,
      instructorBio: courseRow.instructor_bio,
      modules: (moduleRows ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        lessons: lessonsByModule.get(m.id) ?? [],
      })),
    };
  });

export const coursePlayerQuery = (productId: string) =>
  queryOptions({
    queryKey: ["student", "course-player", productId],
    queryFn: () => getCoursePlayer({ data: { productId } }),
  });

export const getMyEbooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudentEbookItem[]> => {
    await ensureActiveStudent(context.supabase, context.userId);
    const { data: ents } = await context.supabase
      .from("entitlements")
      .select(`product_id, granted_at, product:products(${PRODUCT_SUMMARY}, author, page_count)`)
      .eq("user_id", context.userId)
      .eq("access_status", "active")
      .order("granted_at", { ascending: false });

    const byId = new Map<
      string,
      { product: ProductSummary; author: string | null; pageCount: number | null; grantedAt: string }
    >();
    for (const row of ents ?? []) {
      const raw = row.product as unknown as
        | (Parameters<typeof toSummary>[0] & { type: string; author: string | null; page_count: number | null })
        | null;
      if (!raw || raw.type !== "ebook" || byId.has(raw.id)) continue;
      byId.set(raw.id, {
        product: toSummary(raw),
        author: raw.author ?? null,
        pageCount: raw.page_count ?? null,
        grantedAt: row.granted_at,
      });
    }

    const ids = Array.from(byId.keys());
    if (ids.length === 0) return [];

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: assets } = await supabaseAdmin
      .from("digital_assets")
      .select("product_id, file_name, size_bytes, allow_read, allow_download, validated_at")
      .in("product_id", ids)
      .eq("kind", "ebook_pdf");

    const assetByProduct = new Map((assets ?? []).map((a) => [a.product_id, a]));
    return Array.from(byId.values()).map((item) => {
      const asset = assetByProduct.get(item.product.id);
      return {
        ...item,
        allowRead: asset?.allow_read ?? true,
        allowDownload: asset?.allow_download ?? false,
        validated: Boolean(asset?.validated_at),
        fileName: asset?.file_name ?? null,
        sizeBytes: asset?.size_bytes ?? null,
      };
    });
  });

export const myEbooksQuery = queryOptions({
  queryKey: ["student", "ebooks"],
  queryFn: () => getMyEbooks(),
});

export const getEbookDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }): Promise<StudentEbookItem | null> => {
    await ensureActiveStudent(context.supabase, context.userId);
    const { data: allowed } = await context.supabase.rpc("has_access", {
      _user_id: context.userId,
      _product_id: data.productId,
    });
    if (!allowed) return null;

    const [{ data: productRow }, { data: entRow }] = await Promise.all([
      context.supabase
        .from("products")
        .select(`${PRODUCT_SUMMARY}, author, page_count`)
        .eq("id", data.productId)
        .eq("type", "ebook")
        .maybeSingle(),
      context.supabase
        .from("entitlements")
        .select("granted_at")
        .eq("user_id", context.userId)
        .eq("product_id", data.productId)
        .eq("access_status", "active")
        .order("granted_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (!productRow) return null;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: asset } = await supabaseAdmin
      .from("digital_assets")
      .select("file_name, size_bytes, allow_read, allow_download, validated_at")
      .eq("product_id", data.productId)
      .eq("kind", "ebook_pdf")
      .maybeSingle();

    const raw = productRow as unknown as Parameters<typeof toSummary>[0] & {
      author: string | null;
      page_count: number | null;
    };
    return {
      product: toSummary(raw),
      author: raw.author ?? null,
      pageCount: raw.page_count ?? null,
      grantedAt: entRow?.granted_at ?? new Date().toISOString(),
      allowRead: asset?.allow_read ?? true,
      allowDownload: asset?.allow_download ?? false,
      validated: Boolean(asset?.validated_at),
      fileName: asset?.file_name ?? null,
      sizeBytes: asset?.size_bytes ?? null,
    };
  });

export const ebookDetailQuery = (productId: string) =>
  queryOptions({
    queryKey: ["student", "ebook-detail", productId],
    queryFn: () => getEbookDetail({ data: { productId } }),
  });

export const getMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudentOrder[]> => {
    const { data: orders } = await context.supabase
      .from("orders")
      .select(
        "id, order_number, status, subtotal, discount_total, total, currency, coupon_code, payment_method, paid_at, created_at, order_items(id, product_id, title_snapshot, type_snapshot, cover_snapshot, unit_price, quantity, line_total, refunded_at), payments(status, capture_method, installments)",
      )
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    return (orders ?? []).map((o) => {
      const payments = Array.isArray(o.payments) ? o.payments : [];
      const latestPayment = payments[0] ?? null;
      const items = Array.isArray(o.order_items) ? o.order_items : [];
      return {
        id: o.id,
        orderNumber: o.order_number,
        status: o.status,
        subtotal: Number(o.subtotal),
        discountTotal: Number(o.discount_total),
        total: Number(o.total),
        currency: o.currency,
        couponCode: o.coupon_code,
        paymentMethod: o.payment_method,
        paidAt: o.paid_at,
        createdAt: o.created_at,
        items: items.map((it) => ({
          id: it.id,
          productId: it.product_id,
          title: it.title_snapshot,
          type: it.type_snapshot,
          cover: it.cover_snapshot,
          unitPrice: Number(it.unit_price),
          quantity: it.quantity,
          lineTotal: Number(it.line_total),
          refundedAt: it.refunded_at,
        })),
        payment: latestPayment
          ? {
              status: latestPayment.status,
              captureMethod: latestPayment.capture_method,
              installments: latestPayment.installments,
            }
          : null,
      };
    });
  });

export const myOrdersQuery = queryOptions({
  queryKey: ["student", "orders"],
  queryFn: () => getMyOrders(),
});

export const getMyFavorites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ProductSummary[]> => {
    const { data } = await context.supabase
      .from("favorites")
      .select(`product:products(${PRODUCT_SUMMARY})`)
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    return (data ?? []).flatMap((row) => {
      const prod = row.product as unknown as Parameters<typeof toSummary>[0] | null;
      return prod ? [toSummary(prod)] : [];
    });
  });

export const myFavoritesQuery = queryOptions({
  queryKey: ["student", "favorites"],
  queryFn: () => getMyFavorites(),
});

export const removeFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("favorites")
      .delete()
      .eq("user_id", context.userId)
      .eq("product_id", data.productId);
    if (error) throw new Error("Não foi possível remover dos favoritos.");
    return { ok: true };
  });

export const getSupportTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("support_tickets")
      .select("id, ticket_number, category, subject, status, closed_at, created_at, updated_at")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });
    return data ?? [];
  });

export const supportTicketsQuery = queryOptions({
  queryKey: ["student", "tickets"],
  queryFn: () => getSupportTickets(),
});

export const getSupportTicketDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ ticketId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const [{ data: ticket }, { data: messages }] = await Promise.all([
      context.supabase
        .from("support_tickets")
        .select("id, ticket_number, category, subject, status, closed_at, created_at, updated_at")
        .eq("id", data.ticketId)
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("support_messages")
        .select("id, author_role, body, created_at")
        .eq("ticket_id", data.ticketId)
        .eq("is_internal", false)
        .order("created_at", { ascending: true }),
    ]);
    if (!ticket) return null;
    return { ticket, messages: messages ?? [] };
  });

export const createSupportTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        category: z.enum(["access", "payment", "refund", "content", "account", "other"]),
        subject: z.string().trim().min(3, "Assunto muito curto.").max(160),
        body: z.string().trim().min(1, "Escreva uma mensagem.").max(5000),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const { data: ticket, error: ticketError } = await context.supabase
      .from("support_tickets")
      .insert({
        user_id: context.userId,
        category: data.category,
        subject: data.subject,
      })
      .select("id, ticket_number")
      .single();
    if (ticketError || !ticket) throw new Error("Não foi possível abrir o chamado.");

    const { error: msgError } = await context.supabase.from("support_messages").insert({
      ticket_id: ticket.id,
      author_id: context.userId,
      author_role: "student",
      body: data.body,
      is_internal: false,
    });
    if (msgError) throw new Error("Chamado criado, mas não foi possível salvar a mensagem.");
    return ticket;
  });

export const replySupportTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        ticketId: z.string().uuid(),
        body: z.string().trim().min(1, "Escreva uma resposta.").max(5000),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("support_messages").insert({
      ticket_id: data.ticketId,
      author_id: context.userId,
      author_role: "student",
      body: data.body,
      is_internal: false,
    });
    if (error) throw new Error("Não foi possível enviar a resposta. Verifique se o chamado não foi encerrado.");
    return { ok: true };
  });

export const getNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("notifications")
      .select("id, type, title, body, link, read_at, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    return data ?? [];
  });

export const notificationsQuery = queryOptions({
  queryKey: ["student", "notifications"],
  queryFn: () => getNotifications(),
});

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .is("read_at", null);
    if (error) throw new Error("Não foi possível marcar a notificação como lida.");
    return { ok: true };
  });

export const markAllNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .is("read_at", null);
    if (error) throw new Error("Não foi possível atualizar as notificações.");
    return { ok: true };
  });

export const updateStudentProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        fullName: z.string().trim().min(2, "Informe seu nome completo.").max(120),
        phone: z.string().trim().max(30).optional().default(""),
        avatarUrl: z.string().trim().max(500).optional().default(""),
        themePreference: z.enum(["glass", "dark"]),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({
        full_name: data.fullName,
        phone: data.phone || null,
        avatar_url: data.avatarUrl || null,
        theme_preference: data.themePreference,
      })
      .eq("id", context.userId);
    if (error) throw new Error("Não foi possível salvar seu perfil.");
    return { ok: true };
  });

export const deleteStudentAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ confirm: z.literal("EXCLUIR") }).parse(data))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      actor_id: context.userId,
      action: "account_self_deleted",
      entity: "auth.users",
      entity_id: context.userId,
      details: { source: "web_portal" },
    });
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error("Não foi possível excluir a conta neste momento.");
    return { ok: true };
  });
