import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

import { useAuth } from "./use-auth";

async function ensureCartId(userId: string): Promise<string> {
  const { data: existing } = await supabase.from("carts").select("id").eq("user_id", userId).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await supabase.from("carts").insert({ user_id: userId }).select("id").single();
  if (error) throw error;
  return data.id;
}

/** The signed-in student's cart: which products are in it, plus add and remove. Prices are never stored here. */
export function useCart() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = ["cart", user?.id ?? "guest"];

  const items = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("cart_items").select("id,product_id").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["cart"] });

  const add = useMutation({
    mutationFn: async (productId: string) => {
      if (!user) throw new Error("SIGN_IN_REQUIRED");
      const cartId = await ensureCartId(user.id);
      const { error } = await supabase
        .from("cart_items")
        .upsert({ cart_id: cartId, product_id: productId }, { onConflict: "cart_id,product_id", ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (productId: string) => {
      const { error } = await supabase.from("cart_items").delete().eq("product_id", productId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const productIds = (items.data ?? []).map((item) => item.product_id);
  return { productIds, count: productIds.length, isLoading: items.isLoading, add, remove };
}
