import { supabase } from "@/integrations/supabase/client";

/** Downloads a protected e-book PDF via the authenticated backend route. */
export async function downloadProtectedEbook(productId: string, filename?: string | null): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Faça login novamente para baixar este e-book.");

  const res = await fetch(`/api/ebooks/${productId}?action=download`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Não foi possível baixar o PDF.");
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "ebook.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
