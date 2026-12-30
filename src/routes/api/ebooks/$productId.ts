import { createFileRoute } from "@tanstack/react-router";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { authenticateApiRequest, ApiAuthError } from "@/lib/api-auth.server";
import { verifyEbookTicket } from "@/lib/ebook-ticket.server";
import { fetchDriveFileStream } from "@/lib/google-drive.server";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Range",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Disposition",
};

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status, headers: CORS_HEADERS });
}

/**
 * Protected e-book PDF endpoint.
 * Always verifies session (or short-lived signed ticket) + active entitlement + allow_read / allow_download on the server,
 * logs access to asset_access_logs, and proxies from Google Drive (Item 6).
 */
export const Route = createFileRoute("/api/ebooks/$productId")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      GET: async ({ request, params }) => {
        try {
          const productId = params.productId;
          if (!/^[0-9a-f-]{36}$/i.test(productId)) {
            return jsonError("Produto inválido.", 400);
          }

          const url = new URL(request.url);
          const action = url.searchParams.get("action") === "download" ? "download" : "read";
          const ticket = url.searchParams.get("ticket");

          let userId: string | null = null;
          if (ticket) {
            userId = await verifyEbookTicket(ticket, productId, action);
            if (!userId) {
              return jsonError("Link temporário expirado ou inválido.", 401);
            }
          } else {
            const auth = await authenticateApiRequest(request, false);
            userId = auth.userId;
          }

          if (!userId) {
            return jsonError("Autenticação necessária.", 401);
          }

          const { data: allowed } = await supabaseAdmin.rpc("has_access", {
            _user_id: userId,
            _product_id: productId,
          });
          if (!allowed) {
            return jsonError("Você não possui acesso ativo a este e-book.", 403);
          }

          const { data: asset } = await supabaseAdmin
            .from("digital_assets")
            .select("id, google_drive_file_id, file_name, mime_type, allow_read, allow_download, validated_at")
            .eq("product_id", productId)
            .eq("kind", "ebook_pdf")
            .maybeSingle();

          if (!asset || !asset.google_drive_file_id) {
            return jsonError("Arquivo PDF ainda não vinculado a este e-book.", 404);
          }

          if (action === "read" && !asset.allow_read) {
            return jsonError("Leitura online não habilitada para este e-book.", 403);
          }
          if (action === "download" && !asset.allow_download) {
            return jsonError("Download não habilitado para este e-book.", 403);
          }

          const rangeHeader = request.headers.get("range");
          let driveRes: Response;
          try {
            driveRes = await fetchDriveFileStream(asset.google_drive_file_id, rangeHeader);
          } catch (err) {
            if (err instanceof Error && err.message === "DRIVE_NOT_CONFIGURED") {
              return jsonError(
                "A integração com o Google Drive ainda está configurada incorretamente no servidor. Solicite ao administrador a conexão do Google Drive.",
                503,
              );
            }
            throw err;
          }

          if (!driveRes.ok || !driveRes.body) {
            const errBody = await driveRes.text().catch(() => "");
            console.error(`[ebooks] Drive error ${driveRes.status} for ${asset.google_drive_file_id}:`, errBody.slice(0, 300));
            return jsonError(
              `Não foi possível carregar o PDF no Google Drive (HTTP ${driveRes.status}): ${errBody.slice(0, 180) || "verifique o conector Google Drive."}`,
              driveRes.status === 404 ? 404 : 502,
            );
          }

          await supabaseAdmin.from("asset_access_logs").insert({
            user_id: userId,
            asset_id: asset.id,
            product_id: productId,
            action,
          });

          const headers = new Headers(CORS_HEADERS);
          headers.set("Content-Type", asset.mime_type || "application/pdf");
          headers.set("Cache-Control", "private, no-store");
          const contentLength = driveRes.headers.get("content-length");
          if (contentLength) headers.set("Content-Length", contentLength);
          const contentRange = driveRes.headers.get("content-range");
          if (contentRange) headers.set("Content-Range", contentRange);
          const acceptRanges = driveRes.headers.get("accept-ranges");
          if (acceptRanges) headers.set("Accept-Ranges", acceptRanges);

          const safeName = (asset.file_name || "ebook.pdf").replace(/["\r\n]/g, "");
          headers.set(
            "Content-Disposition",
            action === "download" ? `attachment; filename="${safeName}"` : `inline; filename="${safeName}"`,
          );

          return new Response(driveRes.body, { status: driveRes.status, headers });
        } catch (err) {
          if (err instanceof ApiAuthError) {
            return jsonError(err.message, err.status);
          }
          return jsonError("Erro interno ao acessar o e-book.", 500);
        }
      },
    },
  },
});
