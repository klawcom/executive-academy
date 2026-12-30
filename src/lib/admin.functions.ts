import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { parseYouTubeId, slugify } from "./format";
import { extractDriveFileId, validateDrivePdf } from "./google-drive.server";

async function requireAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (!isAdmin) {
    throw new Error("Acesso restrito a administradores.");
  }
  return supabaseAdmin;
}

// ==================== DASHBOARD ====================

const dashboardPeriodSchema = z.object({
  days: z.number().int().min(1).max(3650).default(30),
});

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => dashboardPeriodSchema.parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const sinceIso = new Date(Date.now() - data.days * 86_400_000).toISOString();

    const [ordersRes, paymentsRes, refundsRes, studentsRes, newStudentsRes, productsRes, topSellersRes, logsRes] =
      await Promise.all([
        db
          .from("orders")
          .select("id, order_number, status, total, created_at, paid_at")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false }),
        db
          .from("payments")
          .select("status, paid_amount, fee_amount, created_at")
          .gte("created_at", sinceIso),
        db
          .from("refunds")
          .select("amount, status, confirmed_at, created_at")
          .eq("status", "confirmed")
          .gte("created_at", sinceIso),
        db.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "student"),
        db
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .gte("created_at", sinceIso),
        db.from("products").select("id, status").eq("status", "published"),
        db.rpc("get_best_sellers", { _limit: 5 }),
        db
          .from("audit_logs")
          .select("id, actor_id, action, entity, entity_id, details, created_at")
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    const orders = ordersRes.data ?? [];
    const paidOrders = orders.filter((o) => o.status === "paid");
    const pendingOrders = orders.filter((o) => o.status === "pending" || o.status === "awaiting_payment");
    const canceledOrders = orders.filter((o) => o.status === "canceled" || o.status === "failed");

    const grossRevenue = paidOrders.reduce((acc, o) => acc + Number(o.total), 0);
    const paidPayments = (paymentsRes.data ?? []).filter((p) => p.status === "paid");
    const hasFees = paidPayments.some((p) => p.fee_amount !== null);
    const totalFees = paidPayments.reduce((acc, p) => acc + Number(p.fee_amount ?? 0), 0);
    const netRevenue = hasFees ? Math.max(0, grossRevenue - totalFees) : null;
    const refundedTotal = (refundsRes.data ?? []).reduce((acc, r) => acc + Number(r.amount), 0);
    const avgTicket = paidOrders.length > 0 ? grossRevenue / paidOrders.length : 0;

    // Group paid sales by date (YYYY-MM-DD)
    const byDayMap = new Map<string, { date: string; revenue: number; count: number }>();
    for (const o of paidOrders) {
      const day = (o.paid_at || o.created_at).slice(0, 10);
      const cur = byDayMap.get(day) ?? { date: day, revenue: 0, count: 0 };
      cur.revenue += Number(o.total);
      cur.count += 1;
      byDayMap.set(day, cur);
    }
    const salesByDay = Array.from(byDayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Resolve top sellers titles
    const topRows = topSellersRes.data ?? [];
    const topIds = topRows.map((t) => t.product_id);
    const { data: topProds } =
      topIds.length > 0 ? await db.from("products").select("id, title, type").in("id", topIds) : { data: [] };
    const prodById = new Map((topProds ?? []).map((p) => [p.id, p]));
    const topSellers = topRows.map((t) => ({
      productId: t.product_id,
      title: prodById.get(t.product_id)?.title ?? "Produto",
      type: prodById.get(t.product_id)?.type ?? "course",
      salesCount: Number(t.units ?? 0),
    }));

    return {
      grossRevenue,
      netRevenue,
      confirmedSales: paidOrders.length,
      pendingOrders: pendingOrders.length,
      canceledOrders: canceledOrders.length,
      refundsCount: (refundsRes.data ?? []).length,
      refundedTotal,
      avgTicket,
      totalStudents: studentsRes.count ?? 0,
      newStudents: newStudentsRes.count ?? 0,
      publishedProducts: (productsRes.data ?? []).length,
      topSellers,
      salesByDay,
      recentActivity: logsRes.data ?? [],
    };
  });

export const adminDashboardQuery = (days = 30) =>
  queryOptions({
    queryKey: ["admin", "dashboard", days],
    queryFn: () => getAdminDashboard({ data: { days } }),
  });

// ==================== CATEGORIES ====================

export const getAdminCategories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data } = await db.from("categories").select("*").order("sort_order").order("name");
    return data ?? [];
  });

export const adminCategoriesQuery = queryOptions({
  queryKey: ["admin", "categories"],
  queryFn: () => getAdminCategories(),
});

export const upsertAdminCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(2).max(80),
        slug: z.string().trim().max(80).optional(),
        description: z.string().trim().max(500).optional().default(""),
        sortOrder: z.number().int().min(0).default(0),
        isActive: z.boolean().default(true),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const slug = slugify(data.slug || data.name);
    if (!slug) throw new Error("Slug inválido.");

    const payload = {
      name: data.name,
      slug,
      description: data.description || null,
      sort_order: data.sortOrder,
      is_active: data.isActive,
    };

    if (data.id) {
      const { error } = await db.from("categories").update(payload).eq("id", data.id);
      if (error) throw new Error("Não foi possível atualizar a categoria.");
      return { id: data.id };
    }
    const { data: created, error } = await db.from("categories").insert(payload).select("id").single();
    if (error || !created) throw new Error("Não foi possível criar a categoria. Verifique se o slug já existe.");
    return { id: created.id };
  });

export const deleteAdminCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db.from("categories").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir a categoria.");
    return { ok: true };
  });

// ==================== PRODUCTS ====================

export const getAdminProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data } = await db
      .from("products")
      .select("*, category:categories(id, name)")
      .order("created_at", { ascending: false });
    return data ?? [];
  });

export const adminProductsQuery = queryOptions({
  queryKey: ["admin", "products"],
  queryFn: () => getAdminProducts(),
});

export const upsertAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        title: z.string().trim().min(2).max(160),
        slug: z.string().trim().max(100).optional(),
        shortDescription: z.string().trim().max(500).default(""),
        description: z.string().trim().max(20000).default(""),
        includedContent: z.string().trim().max(10000).default(""),
        type: z.enum(["course", "ebook", "bundle"]),
        categoryId: z.string().uuid().nullable().optional(),
        coverUrl: z.string().trim().max(500).nullable().optional(),
        author: z.string().trim().max(120).nullable().optional(),
        pageCount: z.number().int().min(1).nullable().optional(),
        price: z.number().min(0),
        promoPrice: z.number().min(0).nullable().optional(),
        status: z.enum(["draft", "published", "archived", "scheduled"]).default("draft"),
        isFeatured: z.boolean().default(false),
        publishedAt: z.string().nullable().optional(),
        seoTitle: z.string().trim().max(160).nullable().optional(),
        seoDescription: z.string().trim().max(320).nullable().optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const slug = slugify(data.slug || data.title);
    if (!slug) throw new Error("Slug inválido.");
    if (data.promoPrice !== null && data.promoPrice !== undefined && data.promoPrice > data.price) {
      throw new Error("O preço promocional não pode ser maior que o preço normal.");
    }

    const base = {
      title: data.title,
      slug,
      short_description: data.shortDescription,
      description: data.description,
      included_content: data.includedContent,
      category_id: data.categoryId ?? null,
      cover_url: data.coverUrl ?? null,
      author: data.author ?? null,
      page_count: data.pageCount ?? null,
      price: data.price,
      promo_price: data.promoPrice ?? null,
      status: data.status,
      is_featured: data.isFeatured,
      published_at:
        data.publishedAt ?? (data.status === "published" ? new Date().toISOString() : null),
      seo_title: data.seoTitle ?? null,
      seo_description: data.seoDescription ?? null,
    };

    if (data.id) {
      const { error } = await db.from("products").update(base).eq("id", data.id);
      if (error) {
        if (error.message.includes("EBOOK_PDF_NOT_VALIDATED")) {
          throw new Error("Para publicar um e-book, valide primeiro o PDF do Google Drive.");
        }
        throw new Error(error.message || "Não foi possível atualizar o produto.");
      }
      return { id: data.id };
    }

    const { data: created, error } = await db
      .from("products")
      .insert({ ...base, type: data.type })
      .select("id")
      .single();
    if (error || !created) {
      if (error?.message.includes("EBOOK_PDF_NOT_VALIDATED")) {
        throw new Error("Crie o e-book como rascunho, valide o PDF do Drive e depois publique.");
      }
      throw new Error(error?.message || "Não foi possível criar o produto.");
    }

    // Create child row for course or bundle automatically
    if (data.type === "course") {
      await db.from("courses").insert({ product_id: created.id }).throwOnError();
    } else if (data.type === "bundle") {
      await db.from("bundles").insert({ product_id: created.id }).throwOnError();
    }

    return { id: created.id };
  });

export const uploadProductMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        fileName: z.string().min(1).max(160),
        contentType: z.string().min(1).max(100),
        base64: z.string().min(1),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const cleanName = data.fileName.replace(/[^A-Za-z0-9._-]/g, "-").slice(0, 80);
    const path = `covers/${Date.now()}-${cleanName}`;
    const bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));

    const { error } = await db.storage.from("product-media").upload(path, bytes, {
      contentType: data.contentType,
      upsert: false,
    });
    if (error) throw new Error("Não foi possível enviar a imagem para o bucket product-media.");
    return { url: `/api/public/media/${path}` };
  });

// ==================== COURSES (MODULES & LESSONS) ====================

export const getAdminCourseContent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    let { data: course } = await db
      .from("courses")
      .select("id, instructor_name, instructor_bio")
      .eq("product_id", data.productId)
      .maybeSingle();

    if (!course) {
      const { data: created } = await db
        .from("courses")
        .insert({ product_id: data.productId })
        .select("id, instructor_name, instructor_bio")
        .single();
      course = created;
    }
    if (!course) throw new Error("Curso não encontrado.");

    const { data: modules } = await db
      .from("course_modules")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order")
      .order("created_at");

    const modIds = (modules ?? []).map((m) => m.id);
    const { data: lessons } =
      modIds.length > 0
        ? await db.from("lessons").select("*").in("module_id", modIds).order("sort_order").order("created_at")
        : { data: [] };

    return { course, modules: modules ?? [], lessons: lessons ?? [] };
  });

export const upsertAdminCourseMeta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        courseId: z.string().uuid(),
        instructorName: z.string().trim().max(120).nullable().optional(),
        instructorBio: z.string().trim().max(2000).nullable().optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db
      .from("courses")
      .update({
        instructor_name: data.instructorName ?? null,
        instructor_bio: data.instructorBio ?? null,
      })
      .eq("id", data.courseId);
    if (error) throw new Error("Não foi possível salvar os dados do professor.");
    return { ok: true };
  });

export const upsertAdminModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        courseId: z.string().uuid(),
        title: z.string().trim().min(2).max(160),
        description: z.string().trim().max(1000).nullable().optional(),
        sortOrder: z.number().int().min(0).default(0),
        status: z.enum(["draft", "published"]).default("published"),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const payload = {
      course_id: data.courseId,
      title: data.title,
      description: data.description ?? null,
      sort_order: data.sortOrder,
      status: data.status,
    };
    if (data.id) {
      const { error } = await db.from("course_modules").update(payload).eq("id", data.id);
      if (error) throw new Error("Não foi possível atualizar o módulo.");
      return { id: data.id };
    }
    const { data: created, error } = await db.from("course_modules").insert(payload).select("id").single();
    if (error || !created) throw new Error("Não foi possível criar o módulo.");
    return { id: created.id };
  });

export const deleteAdminModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db.from("course_modules").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir o módulo.");
    return { ok: true };
  });

export const upsertAdminLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        moduleId: z.string().uuid(),
        title: z.string().trim().min(2).max(160),
        description: z.string().trim().max(5000).nullable().optional(),
        sourceUrl: z.string().trim().max(500).nullable().optional(),
        sortOrder: z.number().int().min(0).default(0),
        status: z.enum(["draft", "published"]).default("published"),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const ytId = data.sourceUrl ? parseYouTubeId(data.sourceUrl) : null;
    if (data.sourceUrl && !ytId) {
      throw new Error("Link ou ID do YouTube inválido. Informe um link válido ou ID de 11 caracteres.");
    }
    const payload = {
      module_id: data.moduleId,
      title: data.title,
      description: data.description ?? null,
      source_url: data.sourceUrl ?? null,
      youtube_video_id: ytId,
      sort_order: data.sortOrder,
      status: data.status,
    };
    if (data.id) {
      const { error } = await db.from("lessons").update(payload).eq("id", data.id);
      if (error) throw new Error("Não foi possível atualizar a aula.");
      return { id: data.id };
    }
    const { data: created, error } = await db.from("lessons").insert(payload).select("id").single();
    if (error || !created) throw new Error("Não foi possível criar a aula.");
    return { id: created.id };
  });

export const deleteAdminLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db.from("lessons").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir a aula.");
    return { ok: true };
  });

// ==================== E-BOOKS (DRIVE ASSET) ====================

export const getAdminEbookAsset = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { data: asset } = await db
      .from("digital_assets")
      .select("*")
      .eq("product_id", data.productId)
      .eq("kind", "ebook_pdf")
      .maybeSingle();
    return asset ?? null;
  });

export const saveAdminEbookAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        productId: z.string().uuid(),
        driveInput: z.string().trim().min(5),
        allowRead: z.boolean().default(true),
        allowDownload: z.boolean().default(false),
        validateNow: z.boolean().default(false),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const fileId = extractDriveFileId(data.driveInput);
    if (!fileId) {
      throw new Error("Link ou ID do Google Drive inválido.");
    }

    let fileName: string | null = null;
    let mimeType: string | null = null;
    let sizeBytes: number | null = null;
    let validatedAt: string | null = null;
    let validationError: string | null = null;

    if (data.validateNow) {
      const meta = await validateDrivePdf(fileId);
      fileName = meta.fileName;
      mimeType = meta.mimeType;
      sizeBytes = meta.sizeBytes;
      validatedAt = meta.validatedAt;
      validationError = meta.validationError;
    }

    const { data: existing } = await db
      .from("digital_assets")
      .select("id")
      .eq("product_id", data.productId)
      .eq("kind", "ebook_pdf")
      .maybeSingle();

    const payload = {
      product_id: data.productId,
      kind: "ebook_pdf" as const,
      google_drive_file_id: fileId,
      allow_read: data.allowRead,
      allow_download: data.allowDownload,
      ...(data.validateNow
        ? {
            file_name: fileName,
            mime_type: mimeType,
            size_bytes: sizeBytes,
            validated_at: validatedAt,
            validation_error: validationError,
          }
        : {}),
    };

    if (existing) {
      await db.from("digital_assets").update(payload).eq("id", existing.id).throwOnError();
    } else {
      await db.from("digital_assets").insert(payload).throwOnError();
    }

    return { fileId, validatedAt, validationError, fileName, sizeBytes };
  });

// ==================== BUNDLES ====================

export const getAdminBundleItems = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    let { data: bundle } = await db.from("bundles").select("id").eq("product_id", data.productId).maybeSingle();
    if (!bundle) {
      const { data: created } = await db.from("bundles").insert({ product_id: data.productId }).select("id").single();
      bundle = created;
    }
    if (!bundle) throw new Error("Combo não encontrado.");

    const [{ data: items }, { data: candidates }] = await Promise.all([
      db.from("bundle_items").select("id, product_id, sort_order").eq("bundle_id", bundle.id).order("sort_order"),
      db.from("products").select("id, title, type, status").in("type", ["course", "ebook"]).order("title"),
    ]);

    return {
      bundleId: bundle.id,
      selectedIds: (items ?? []).map((i) => i.product_id),
      candidates: candidates ?? [],
    };
  });

export const saveAdminBundleItems = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        bundleId: z.string().uuid(),
        productIds: z.array(z.string().uuid()),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db.from("bundle_items").delete().eq("bundle_id", data.bundleId).throwOnError();
    if (data.productIds.length > 0) {
      await db
        .from("bundle_items")
        .insert(data.productIds.map((pid, idx) => ({ bundle_id: data.bundleId, product_id: pid, sort_order: idx })))
        .throwOnError();
    }
    return { ok: true };
  });

// ==================== STUDENTS & ENTITLEMENTS ====================

export const getAdminStudents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data } = await db
      .from("profiles")
      .select("id, full_name, email, phone, is_blocked, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    return data ?? [];
  });

export const adminStudentsQuery = queryOptions({
  queryKey: ["admin", "students"],
  queryFn: () => getAdminStudents(),
});

export const getAdminStudentDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ userId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const [profileRes, ordersRes, entsRes, productsRes] = await Promise.all([
      db.from("profiles").select("*").eq("id", data.userId).maybeSingle(),
      db.from("orders").select("id, order_number, status, total, currency, created_at").eq("user_id", data.userId).order("created_at", { ascending: false }),
      db
        .from("entitlements")
        .select("id, product_id, source, access_status, granted_at, revoked_at, grant_reason, revocation_reason, product:products(title, type)")
        .eq("user_id", data.userId)
        .order("created_at", { ascending: false }),
      db.from("products").select("id, title, type").in("type", ["course", "ebook"]).order("title"),
    ]);
    return {
      profile: profileRes.data,
      orders: ordersRes.data ?? [],
      entitlements: entsRes.data ?? [],
      products: productsRes.data ?? [],
    };
  });

export const toggleStudentBlock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        userId: z.string().uuid(),
        isBlocked: z.boolean(),
        reason: z.string().trim().min(3, "Informe o motivo."),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db.from("profiles").update({ is_blocked: data.isBlocked }).eq("id", data.userId).throwOnError();
    await db.from("audit_logs").insert({
      actor_id: context.userId,
      action: data.isBlocked ? "student_blocked" : "student_unblocked",
      entity: "profiles",
      entity_id: data.userId,
      details: { reason: data.reason },
    });
    return { ok: true };
  });

export const grantManualEntitlement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        userId: z.string().uuid(),
        productId: z.string().uuid(),
        reason: z.string().trim().min(3, "Informe o motivo da concessão."),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { data: ent, error } = await db
      .from("entitlements")
      .insert({
        user_id: data.userId,
        product_id: data.productId,
        source: "manual",
        access_status: "active",
        grant_reason: data.reason,
        granted_by: context.userId,
      })
      .select("id")
      .single();
    if (error) {
      throw new Error("Não foi possível conceder o acesso. Verifique se o aluno já possui concessão manual ativa para este item.");
    }
    await db.from("audit_logs").insert({
      actor_id: context.userId,
      action: "entitlement_manual_granted",
      entity: "entitlements",
      entity_id: ent.id,
      details: { user_id: data.userId, product_id: data.productId, reason: data.reason },
    });
    return { id: ent.id };
  });

export const revokeManualEntitlement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        entitlementId: z.string().uuid(),
        reason: z.string().trim().min(3, "Informe o motivo da revogação."),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db
      .from("entitlements")
      .update({
        access_status: "revoked",
        revoked_at: new Date().toISOString(),
        revocation_reason: data.reason,
        revoked_by: context.userId,
      })
      .eq("id", data.entitlementId)
      .eq("access_status", "active");
    if (error) throw new Error("Não foi possível revogar o acesso.");
    await db.from("audit_logs").insert({
      actor_id: context.userId,
      action: "entitlement_revoked",
      entity: "entitlements",
      entity_id: data.entitlementId,
      details: { reason: data.reason },
    });
    return { ok: true };
  });

// ==================== ORDERS & PAYMENTS ====================

export const getAdminOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data: orders } = await db
      .from("orders")
      .select(
        "*, order_items(*), payments(*), refunds(*)",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    const userIds = Array.from(new Set((orders ?? []).map((o) => o.user_id)));
    const { data: profiles } =
      userIds.length > 0 ? await db.from("profiles").select("id, full_name, email").in("id", userIds) : { data: [] };
    const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

    return (orders ?? []).map((o) => ({
      ...o,
      student: profMap.get(o.user_id) ?? null,
    }));
  });

export const adminOrdersQuery = queryOptions({
  queryKey: ["admin", "orders"],
  queryFn: () => getAdminOrders(),
});

// ==================== COUPONS ====================

export const getAdminCoupons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data } = await db.from("coupons").select("*").order("created_at", { ascending: false });
    return data ?? [];
  });

export const adminCouponsQuery = queryOptions({
  queryKey: ["admin", "coupons"],
  queryFn: () => getAdminCoupons(),
});

export const upsertAdminCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        code: z.string().trim().min(2).max(40),
        type: z.enum(["percent", "fixed"]),
        value: z.number().positive(),
        expiresAt: z.string().nullable().optional(),
        maxRedemptions: z.number().int().positive().nullable().optional(),
        maxPerUser: z.number().int().positive().nullable().optional(),
        minOrderAmount: z.number().min(0).nullable().optional(),
        isActive: z.boolean().default(true),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    if (data.type === "percent" && data.value > 100) {
      throw new Error("Cupom percentual não pode exceder 100%.");
    }
    const payload = {
      code: data.code.toUpperCase(),
      type: data.type,
      value: data.value,
      expires_at: data.expiresAt || null,
      max_redemptions: data.maxRedemptions ?? null,
      max_per_user: data.maxPerUser ?? null,
      min_order_amount: data.minOrderAmount ?? null,
      is_active: data.isActive,
    };
    if (data.id) {
      const { error } = await db.from("coupons").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message || "Não foi possível atualizar o cupom.");
      return { id: data.id };
    }
    const { data: created, error } = await db.from("coupons").insert(payload).select("id").single();
    if (error || !created) throw new Error(error?.message || "Não foi possível criar o cupom.");
    return { id: created.id };
  });

export const deleteAdminCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db.from("coupons").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir o cupom.");
    return { ok: true };
  });

// ==================== SUPPORT (ADMIN) ====================

export const getAdminTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data: tickets } = await db
      .from("support_tickets")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(200);
    const userIds = Array.from(new Set((tickets ?? []).map((t) => t.user_id)));
    const { data: profiles } =
      userIds.length > 0 ? await db.from("profiles").select("id, full_name, email").in("id", userIds) : { data: [] };
    const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));
    return (tickets ?? []).map((t) => ({
      ...t,
      student: profMap.get(t.user_id) ?? null,
    }));
  });

export const adminTicketsQuery = queryOptions({
  queryKey: ["admin", "tickets"],
  queryFn: () => getAdminTickets(),
});

export const getAdminTicketDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ ticketId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const [{ data: ticket }, { data: messages }] = await Promise.all([
      db.from("support_tickets").select("*").eq("id", data.ticketId).maybeSingle(),
      db.from("support_messages").select("*").eq("ticket_id", data.ticketId).order("created_at", { ascending: true }),
    ]);
    if (!ticket) return null;
    const { data: student } = await db.from("profiles").select("full_name, email").eq("id", ticket.user_id).maybeSingle();
    return { ticket, student, messages: messages ?? [] };
  });

export const replyAdminTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        ticketId: z.string().uuid(),
        body: z.string().trim().min(1).max(5000),
        isInternal: z.boolean().default(false),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db.from("support_messages").insert({
      ticket_id: data.ticketId,
      author_id: context.userId,
      author_role: "admin",
      body: data.body,
      is_internal: data.isInternal,
    });
    if (error) throw new Error("Não foi possível enviar a mensagem.");

    if (!data.isInternal) {
      const { data: ticket } = await db
        .from("support_tickets")
        .select("user_id, ticket_number, subject")
        .eq("id", data.ticketId)
        .maybeSingle();
      if (ticket) {
        await db.from("notifications").insert({
          user_id: ticket.user_id,
          type: "support_reply",
          title: `Resposta no chamado #${ticket.ticket_number}`,
          body: ticket.subject,
          link: "/conta/suporte",
        });
        const { data: student } = await db
          .from("profiles")
          .select("email, full_name")
          .eq("id", ticket.user_id)
          .maybeSingle();
        if (student?.email) {
          const { queueAndSendEmail } = await import("./email.server");
          await queueAndSendEmail({
            userId: ticket.user_id,
            toEmail: student.email,
            template: "support_reply",
            subject: `Nova resposta no chamado #${ticket.ticket_number} — EXECUTIVE ACADEMY`,
            dedupeKey: `support_reply_${data.ticketId}_${Date.now()}`,
            title: `Chamado #${ticket.ticket_number} respondido`,
            bodyLines: [
              `Olá${student.full_name ? `, ${student.full_name}` : ""}.`,
              `Nossa equipe respondeu ao seu chamado "${ticket.subject}".`,
              "Acesse a área de suporte da sua conta para visualizar a resposta completa.",
            ],
            ctaLabel: "Ver chamado",
            ctaPath: "/conta/suporte",
          });
        }
      }
    }
    return { ok: true };
  });

export const updateAdminTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        ticketId: z.string().uuid(),
        status: z.enum(["open", "in_progress", "waiting_for_student", "resolved", "closed"]),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const { error } = await db
      .from("support_tickets")
      .update({
        status: data.status,
        closed_at: data.status === "closed" ? new Date().toISOString() : null,
      })
      .eq("id", data.ticketId);
    if (error) throw new Error("Não foi possível alterar o status do chamado.");
    return { ok: true };
  });

// ==================== SITE CONTENT ====================

export const getAdminSiteContent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const [banners, faqs, testimonials, pages] = await Promise.all([
      db.from("banners").select("*").order("sort_order"),
      db.from("faqs").select("*").order("sort_order"),
      db.from("testimonials").select("*").order("sort_order"),
      db.from("pages").select("*").order("title"),
    ]);
    return {
      banners: banners.data ?? [],
      faqs: faqs.data ?? [],
      testimonials: testimonials.data ?? [],
      pages: pages.data ?? [],
    };
  });

export const adminSiteContentQuery = queryOptions({
  queryKey: ["admin", "site-content"],
  queryFn: () => getAdminSiteContent(),
});

export const upsertAdminBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        title: z.string().trim().min(2).max(160),
        subtitle: z.string().trim().max(400).nullable().optional(),
        imageUrl: z.string().trim().max(500).nullable().optional(),
        ctaLabel: z.string().trim().max(60).nullable().optional(),
        ctaUrl: z.string().trim().max(300).nullable().optional(),
        placement: z.enum(["hero", "promo"]).default("hero"),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const payload = {
      title: data.title,
      subtitle: data.subtitle ?? null,
      image_url: data.imageUrl ?? null,
      cta_label: data.ctaLabel ?? null,
      cta_url: data.ctaUrl ?? null,
      placement: data.placement,
      sort_order: data.sortOrder,
      is_active: data.isActive,
    };
    if (data.id) {
      await db.from("banners").update(payload).eq("id", data.id).throwOnError();
    } else {
      await db.from("banners").insert(payload).throwOnError();
    }
    return { ok: true };
  });

export const deleteAdminBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db.from("banners").delete().eq("id", data.id).throwOnError();
    return { ok: true };
  });

export const upsertAdminFaq = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        question: z.string().trim().min(3).max(300),
        answer: z.string().trim().min(3).max(4000),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const payload = {
      question: data.question,
      answer: data.answer,
      sort_order: data.sortOrder,
      is_active: data.isActive,
    };
    if (data.id) {
      await db.from("faqs").update(payload).eq("id", data.id).throwOnError();
    } else {
      await db.from("faqs").insert(payload).throwOnError();
    }
    return { ok: true };
  });

export const deleteAdminFaq = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db.from("faqs").delete().eq("id", data.id).throwOnError();
    return { ok: true };
  });

export const upsertAdminTestimonial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        authorName: z.string().trim().min(2).max(120),
        authorRole: z.string().trim().max(120).nullable().optional(),
        quote: z.string().trim().min(5).max(1000),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    const payload = {
      author_name: data.authorName,
      author_role: data.authorRole ?? null,
      quote: data.quote,
      sort_order: data.sortOrder,
      is_active: data.isActive,
    };
    if (data.id) {
      await db.from("testimonials").update(payload).eq("id", data.id).throwOnError();
    } else {
      await db.from("testimonials").insert(payload).throwOnError();
    }
    return { ok: true };
  });

export const deleteAdminTestimonial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db.from("testimonials").delete().eq("id", data.id).throwOnError();
    return { ok: true };
  });

export const upsertAdminPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid(),
        title: z.string().trim().min(2).max(120),
        body: z.string().max(30000),
        isPublished: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db
      .from("pages")
      .update({ title: data.title, body: data.body, is_published: data.isPublished })
      .eq("id", data.id)
      .throwOnError();
    return { ok: true };
  });

// ==================== SETTINGS & INTEGRATIONS ====================

export const getAdminSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId);
    const { data: rows } = await db
      .from("app_settings")
      .select("key, value")
      .in("key", ["brand", "contact", "legal", "home"]);
    const map = new Map((rows ?? []).map((r) => [r.key, (r.value ?? {}) as Record<string, string>]));

    return {
      brand: map.get("brand") ?? {},
      contact: map.get("contact") ?? {},
      legal: map.get("legal") ?? {},
      home: map.get("home") ?? {},
      integrations: {
        infinitepayConfigured: Boolean(process.env["INFINITEPAY_API_KEY"] || process.env["INFINITEPAY_HANDLE"]),
        googleDriveConfigured: Boolean(process.env["LOVABLE_API_KEY"]),
        resendConfigured: Boolean(process.env["LOVABLE_API_KEY"] || process.env["RESEND_API_KEY"]),
      },
    };
  });

export const adminSettingsQuery = queryOptions({
  queryKey: ["admin", "settings"],
  queryFn: () => getAdminSettings(),
});

export const updateAdminSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        key: z.enum(["brand", "contact", "legal", "home"]),
        value: z.record(z.string(), z.string()),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const db = await requireAdmin(context.userId);
    await db
      .from("app_settings")
      .upsert(
        {
          key: data.key,
          value: data.value,
          is_public: true,
          updated_by: context.userId,
        },
        { onConflict: "key" },
      )
      .throwOnError();
    return { ok: true };
  });
