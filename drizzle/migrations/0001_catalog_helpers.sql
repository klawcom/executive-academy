ALTER TABLE public.products
  ADD COLUMN effective_price numeric(12,2) GENERATED ALWAYS AS (COALESCE(promo_price, price)) STORED;
CREATE INDEX products_effective_price_idx ON public.products (effective_price);

CREATE OR REPLACE FUNCTION public.create_product_children() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.type = 'course' THEN
    INSERT INTO public.courses (product_id) VALUES (NEW.id) ON CONFLICT (product_id) DO NOTHING;
  ELSIF NEW.type = 'bundle' THEN
    INSERT INTO public.bundles (product_id) VALUES (NEW.id) ON CONFLICT (product_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_product_children() FROM public, anon, authenticated;
CREATE TRIGGER products_create_children AFTER INSERT ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.create_product_children();

-- Best sellers from paid orders only; returns product ids and units, never buyer data.
CREATE OR REPLACE FUNCTION public.get_best_sellers(_limit integer DEFAULT 8)
RETURNS TABLE (product_id uuid, units bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT oi.product_id, SUM(oi.quantity)::bigint AS units
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  JOIN public.products p ON p.id = oi.product_id
  WHERE o.status IN ('paid','partially_refunded') AND oi.refunded_at IS NULL
    AND ((p.status = 'published' AND (p.published_at IS NULL OR p.published_at <= now()))
      OR (p.status = 'scheduled' AND p.published_at <= now()))
  GROUP BY oi.product_id
  ORDER BY units DESC, oi.product_id
  LIMIT LEAST(GREATEST(_limit, 1), 24)
$$;
GRANT EXECUTE ON FUNCTION public.get_best_sellers(integer) TO anon, authenticated, service_role;