-- ========== Helpers ==========
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ========== Identity ==========
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text,
  phone text,
  avatar_url text,
  theme_preference text NOT NULL DEFAULT 'glass' CHECK (theme_preference IN ('glass','dark')),
  is_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX profiles_email_idx ON public.profiles (lower(email));
CREATE INDEX profiles_created_idx ON public.profiles (created_at DESC);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url, theme_preference) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id,
          COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
          NEW.email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_email_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_user_email_change() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_email_changed AFTER UPDATE OF email ON auth.users
  FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email)
  EXECUTE FUNCTION public.handle_user_email_change();

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== Catalog ==========
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  short_description text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  included_content text NOT NULL DEFAULT '',
  type text NOT NULL CHECK (type IN ('course','ebook','bundle')),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  cover_url text,
  author text,
  page_count integer,
  price numeric(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  promo_price numeric(12,2) CHECK (promo_price IS NULL OR promo_price >= 0),
  currency char(3) NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived','scheduled')),
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  keywords text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (promo_price IS NULL OR promo_price <= price),
  CHECK (status <> 'scheduled' OR published_at IS NOT NULL)
);
CREATE INDEX products_category_idx ON public.products (category_id);
CREATE INDEX products_status_idx ON public.products (status, published_at DESC);
CREATE INDEX products_type_idx ON public.products (type);

CREATE TABLE public.product_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  alt text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_media_product_idx ON public.product_media (product_id, sort_order);

-- ========== Education ==========
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  instructor_name text,
  instructor_bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX course_modules_course_idx ON public.course_modules (course_id, sort_order);

CREATE TABLE public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  youtube_video_id text,
  source_url text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lessons_module_idx ON public.lessons (module_id, sort_order);

CREATE TABLE public.digital_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('ebook_pdf','lesson_material')),
  title text NOT NULL DEFAULT '',
  google_drive_file_id text NOT NULL,
  file_name text,
  mime_type text,
  size_bytes bigint,
  validated_at timestamptz,
  validation_error text,
  allow_read boolean NOT NULL DEFAULT true,
  allow_download boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'ebook_pdf' AND product_id IS NOT NULL) OR (kind = 'lesson_material' AND lesson_id IS NOT NULL))
);
CREATE INDEX digital_assets_product_idx ON public.digital_assets (product_id);
CREATE INDEX digital_assets_lesson_idx ON public.digital_assets (lesson_id);
CREATE UNIQUE INDEX digital_assets_one_pdf_per_ebook ON public.digital_assets (product_id) WHERE kind = 'ebook_pdf';

-- ========== Bundles ==========
CREATE TABLE public.bundles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bundle_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id uuid NOT NULL REFERENCES public.bundles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (bundle_id, product_id)
);
CREATE INDEX bundle_items_product_idx ON public.bundle_items (product_id);

-- ========== Commerce ==========
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(code)),
  type text NOT NULL CHECK (type IN ('percent','fixed')),
  value numeric(12,2) NOT NULL CHECK (value > 0),
  starts_at timestamptz,
  expires_at timestamptz,
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  max_per_user integer CHECK (max_per_user IS NULL OR max_per_user > 0),
  min_order_amount numeric(12,2),
  eligible_product_ids uuid[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (type <> 'percent' OR value <= 100)
);

CREATE TABLE public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  coupon_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity = 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);
CREATE INDEX cart_items_product_idx ON public.cart_items (product_id);

CREATE SEQUENCE public.order_number_seq START 1001;
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE DEFAULT ('EA-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting_payment','paid','canceled','refunded','partially_refunded','failed')),
  subtotal numeric(12,2) NOT NULL CHECK (subtotal >= 0),
  discount_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  total numeric(12,2) NOT NULL CHECK (total >= 0),
  currency char(3) NOT NULL DEFAULT 'BRL',
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code text,
  payment_method text,
  paid_at timestamptz,
  canceled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_status_idx ON public.orders (status, created_at DESC);
CREATE INDEX orders_coupon_idx ON public.orders (coupon_id);

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  title_snapshot text NOT NULL,
  type_snapshot text NOT NULL,
  cover_snapshot text,
  list_price numeric(12,2) NOT NULL,
  unit_price numeric(12,2) NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  discount_amount numeric(12,2) NOT NULL DEFAULT 0,
  line_total numeric(12,2) NOT NULL,
  bundle_snapshot jsonb,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_items_order_idx ON public.order_items (order_id);
CREATE INDEX order_items_product_idx ON public.order_items (product_id);

-- ========== Payments ==========
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  gateway text NOT NULL DEFAULT 'infinitepay',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting_payment','paid','canceled','refunded','partially_refunded','failed')),
  expected_amount numeric(12,2) NOT NULL,
  paid_amount numeric(12,2),
  fee_amount numeric(12,2),
  currency char(3) NOT NULL DEFAULT 'BRL',
  gateway_order_nsu text NOT NULL UNIQUE,
  transaction_nsu text,
  checkout_slug text,
  checkout_url text,
  capture_method text,
  installments integer,
  receipt_url text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_order_idx ON public.payments (order_id);
CREATE UNIQUE INDEX payments_transaction_idx ON public.payments (gateway, transaction_nsu) WHERE transaction_nsu IS NOT NULL;

CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  gateway text NOT NULL DEFAULT 'infinitepay',
  event_type text NOT NULL,
  dedupe_key text NOT NULL UNIQUE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz,
  processing_result text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_events_payment_idx ON public.payment_events (payment_id);
CREATE INDEX payment_events_order_idx ON public.payment_events (order_id, created_at DESC);

CREATE TABLE public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  is_full boolean NOT NULL DEFAULT false,
  order_item_ids uuid[] NOT NULL DEFAULT '{}',
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','rejected')),
  created_by uuid,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refunds_order_idx ON public.refunds (order_id);
CREATE INDEX refunds_payment_idx ON public.refunds (payment_id);

-- ========== Access ==========
CREATE TABLE public.entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE RESTRICT,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('purchase','bundle','manual')),
  access_status text NOT NULL DEFAULT 'active' CHECK (access_status IN ('active','revoked')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revocation_reason text,
  grant_reason text,
  granted_by uuid,
  revoked_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source = 'manual' OR order_item_id IS NOT NULL)
);
-- One access per origin: the same order item never grants the same product twice,
-- and a student holds at most one active manual grant per product.
CREATE UNIQUE INDEX entitlements_origin_uidx ON public.entitlements (user_id, product_id, order_item_id) WHERE order_item_id IS NOT NULL;
CREATE UNIQUE INDEX entitlements_manual_active_uidx ON public.entitlements (user_id, product_id) WHERE source = 'manual' AND access_status = 'active';
CREATE INDEX entitlements_user_active_idx ON public.entitlements (user_id, access_status, product_id);
CREATE INDEX entitlements_product_idx ON public.entitlements (product_id);
CREATE INDEX entitlements_order_idx ON public.entitlements (order_id);
CREATE INDEX entitlements_order_item_idx ON public.entitlements (order_item_id);

CREATE OR REPLACE FUNCTION public.has_access(_user_id uuid, _product_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.entitlements e
    JOIN public.profiles p ON p.id = e.user_id
    WHERE e.user_id = _user_id AND e.product_id = _product_id
      AND e.access_status = 'active' AND p.is_blocked = false)
$$;
REVOKE EXECUTE ON FUNCTION public.has_access(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_access(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.asset_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  asset_id uuid REFERENCES public.digital_assets(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('read','download')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX asset_access_logs_user_idx ON public.asset_access_logs (user_id, created_at DESC);
CREATE INDEX asset_access_logs_asset_idx ON public.asset_access_logs (asset_id);
CREATE INDEX asset_access_logs_product_idx ON public.asset_access_logs (product_id);

-- ========== Marketing ==========
CREATE TABLE public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coupon_redemptions_coupon_idx ON public.coupon_redemptions (coupon_id, user_id);

CREATE TABLE public.favorites (
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX favorites_product_idx ON public.favorites (product_id);

-- ========== Communication ==========
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  link text,
  dedupe_key text UNIQUE,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications (user_id, created_at DESC);

CREATE TABLE public.email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  to_email text NOT NULL,
  template text NOT NULL,
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','delivered','failed')),
  provider_message_id text,
  dedupe_key text NOT NULL UNIQUE,
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_logs_status_idx ON public.email_logs (status, created_at DESC);
CREATE INDEX email_logs_user_idx ON public.email_logs (user_id);

-- ========== Support ==========
CREATE SEQUENCE public.ticket_number_seq START 1;
CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number integer NOT NULL UNIQUE DEFAULT nextval('public.ticket_number_seq'),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  category text NOT NULL CHECK (category IN ('access','payment','refund','content','account','other')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 160),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','waiting_for_student','resolved','closed')),
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_tickets_user_idx ON public.support_tickets (user_id, created_at DESC);
CREATE INDEX support_tickets_status_idx ON public.support_tickets (status, updated_at DESC);

CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  author_role text NOT NULL DEFAULT 'student' CHECK (author_role IN ('student','admin')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  is_internal boolean NOT NULL DEFAULT false,
  attachment_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_messages_ticket_idx ON public.support_messages (ticket_id, created_at);

-- ========== Site content & admin ==========
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  image_url text,
  cta_label text,
  cta_url text,
  placement text NOT NULL DEFAULT 'hero' CHECK (placement IN ('hero','promo')),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  answer text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name text NOT NULL,
  author_role text,
  quote text NOT NULL,
  avatar_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_created_idx ON public.audit_logs (created_at DESC);
CREATE INDEX audit_logs_entity_idx ON public.audit_logs (entity, entity_id);

-- ========== Grants ==========
GRANT SELECT ON public.categories, public.products, public.product_media, public.courses, public.course_modules,
  public.bundles, public.bundle_items, public.app_settings, public.banners, public.faqs, public.testimonials, public.pages
  TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products, public.product_media, public.courses,
  public.course_modules, public.lessons, public.digital_assets, public.bundles, public.bundle_items, public.coupons,
  public.app_settings, public.banners, public.faqs, public.testimonials, public.pages,
  public.carts, public.cart_items, public.favorites TO authenticated;
GRANT SELECT ON public.orders, public.order_items, public.payments, public.payment_events, public.refunds,
  public.entitlements, public.asset_access_logs, public.coupon_redemptions, public.email_logs, public.audit_logs,
  public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT SELECT, INSERT ON public.support_tickets, public.support_messages TO authenticated;
GRANT UPDATE (status, closed_at) ON public.support_tickets TO authenticated;
GRANT USAGE ON SEQUENCE public.ticket_number_seq TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- ========== RLS ==========
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- products: live for everyone; owners keep archived ones; admin sees all
CREATE POLICY "products_anon_live" ON public.products FOR SELECT TO anon
  USING ((status = 'published' AND (published_at IS NULL OR published_at <= now()))
      OR (status = 'scheduled' AND published_at <= now()));
CREATE POLICY "products_auth_select" ON public.products FOR SELECT TO authenticated
  USING ((status = 'published' AND (published_at IS NULL OR published_at <= now()))
      OR (status = 'scheduled' AND published_at <= now())
      OR (select public.has_role((select auth.uid()), 'admin'))
      OR id IN (SELECT e.product_id FROM public.entitlements e
                WHERE e.user_id = (select auth.uid()) AND e.access_status = 'active'));
CREATE POLICY "products_admin_insert" ON public.products FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "products_admin_update" ON public.products FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "products_admin_delete" ON public.products FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- Generic helper pattern: public read (condition), admin write
CREATE POLICY "categories_anon" ON public.categories FOR SELECT TO anon USING (is_active);
CREATE POLICY "categories_auth_select" ON public.categories FOR SELECT TO authenticated
  USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "categories_admin_insert" ON public.categories FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "categories_admin_update" ON public.categories FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "categories_admin_delete" ON public.categories FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- children of products: visible when the parent product is visible to the caller (products RLS applies in the subquery)
CREATE POLICY "product_media_anon" ON public.product_media FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "product_media_auth_select" ON public.product_media FOR SELECT TO authenticated
  USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "product_media_admin_insert" ON public.product_media FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product_media_admin_update" ON public.product_media FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product_media_admin_delete" ON public.product_media FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "courses_anon" ON public.courses FOR SELECT TO anon USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "courses_auth_select" ON public.courses FOR SELECT TO authenticated USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "courses_admin_insert" ON public.courses FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "courses_admin_update" ON public.courses FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "courses_admin_delete" ON public.courses FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "course_modules_anon" ON public.course_modules FOR SELECT TO anon
  USING (status = 'published' AND course_id IN (SELECT id FROM public.courses));
CREATE POLICY "course_modules_auth_select" ON public.course_modules FOR SELECT TO authenticated
  USING ((status = 'published' AND course_id IN (SELECT id FROM public.courses))
      OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "course_modules_admin_insert" ON public.course_modules FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "course_modules_admin_update" ON public.course_modules FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "course_modules_admin_delete" ON public.course_modules FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- lessons carry the video id: only admin or a student with active access reads them
CREATE POLICY "lessons_select_entitled_or_admin" ON public.lessons FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))
      OR (status = 'published' AND module_id IN (
            SELECT m.id FROM public.course_modules m
            JOIN public.courses c ON c.id = m.course_id
            JOIN public.entitlements e ON e.product_id = c.product_id
            JOIN public.profiles p ON p.id = e.user_id
            WHERE e.user_id = (select auth.uid()) AND e.access_status = 'active' AND p.is_blocked = false)));
CREATE POLICY "lessons_admin_insert" ON public.lessons FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "lessons_admin_update" ON public.lessons FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "lessons_admin_delete" ON public.lessons FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- digital assets hold Drive file ids: admin only (students reach files through the server)
CREATE POLICY "digital_assets_admin_select" ON public.digital_assets FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "digital_assets_admin_insert" ON public.digital_assets FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "digital_assets_admin_update" ON public.digital_assets FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "digital_assets_admin_delete" ON public.digital_assets FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "bundles_anon" ON public.bundles FOR SELECT TO anon USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "bundles_auth_select" ON public.bundles FOR SELECT TO authenticated USING (product_id IN (SELECT id FROM public.products));
CREATE POLICY "bundles_admin_insert" ON public.bundles FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bundles_admin_update" ON public.bundles FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bundles_admin_delete" ON public.bundles FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "bundle_items_anon" ON public.bundle_items FOR SELECT TO anon USING (bundle_id IN (SELECT id FROM public.bundles));
CREATE POLICY "bundle_items_auth_select" ON public.bundle_items FOR SELECT TO authenticated USING (bundle_id IN (SELECT id FROM public.bundles));
CREATE POLICY "bundle_items_admin_insert" ON public.bundle_items FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bundle_items_admin_update" ON public.bundle_items FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bundle_items_admin_delete" ON public.bundle_items FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- coupons: admin only (checkout validates them on the server)
CREATE POLICY "coupons_admin_select" ON public.coupons FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "coupons_admin_insert" ON public.coupons FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "coupons_admin_update" ON public.coupons FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "coupons_admin_delete" ON public.coupons FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- carts & favorites: owner only
CREATE POLICY "carts_own_select" ON public.carts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "carts_own_insert" ON public.carts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "carts_own_update" ON public.carts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "carts_own_delete" ON public.carts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "cart_items_own_select" ON public.cart_items FOR SELECT TO authenticated USING (cart_id IN (SELECT id FROM public.carts WHERE user_id = (select auth.uid())));
CREATE POLICY "cart_items_own_insert" ON public.cart_items FOR INSERT TO authenticated WITH CHECK (cart_id IN (SELECT id FROM public.carts WHERE user_id = (select auth.uid())));
CREATE POLICY "cart_items_own_update" ON public.cart_items FOR UPDATE TO authenticated USING (cart_id IN (SELECT id FROM public.carts WHERE user_id = (select auth.uid()))) WITH CHECK (cart_id IN (SELECT id FROM public.carts WHERE user_id = (select auth.uid())));
CREATE POLICY "cart_items_own_delete" ON public.cart_items FOR DELETE TO authenticated USING (cart_id IN (SELECT id FROM public.carts WHERE user_id = (select auth.uid())));
CREATE POLICY "favorites_own_select" ON public.favorites FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "favorites_own_insert" ON public.favorites FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "favorites_own_delete" ON public.favorites FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- financial & access records: read own or admin; written only by the server
CREATE POLICY "orders_select" ON public.orders FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "order_items_select" ON public.order_items FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders));
CREATE POLICY "payments_select" ON public.payments FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders));
CREATE POLICY "refunds_select" ON public.refunds FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders));
CREATE POLICY "payment_events_admin_select" ON public.payment_events FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "entitlements_select" ON public.entitlements FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "asset_access_logs_admin_select" ON public.asset_access_logs FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "coupon_redemptions_select" ON public.coupon_redemptions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "email_logs_admin_select" ON public.email_logs FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "notifications_own_select" ON public.notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "notifications_own_update" ON public.notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- support
CREATE POLICY "tickets_select" ON public.support_tickets FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "tickets_insert_own" ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'open');
CREATE POLICY "tickets_admin_update" ON public.support_tickets FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "messages_select" ON public.support_messages FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))
      OR (is_internal = false AND ticket_id IN (SELECT id FROM public.support_tickets WHERE user_id = (select auth.uid()))));
CREATE POLICY "messages_insert" ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (author_id = (select auth.uid()) AND (
        ((select public.has_role((select auth.uid()), 'admin')) AND author_role = 'admin')
     OR (author_role = 'student' AND is_internal = false
         AND ticket_id IN (SELECT id FROM public.support_tickets
                           WHERE user_id = (select auth.uid()) AND status <> 'closed'))));

-- A student reply reopens the conversation for the team; an admin public reply hands it back to the student.
CREATE OR REPLACE FUNCTION public.on_support_message() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_internal THEN RETURN NEW; END IF;
  UPDATE public.support_tickets
     SET status = CASE WHEN NEW.author_role = 'admin' THEN 'waiting_for_student'
                       WHEN status IN ('waiting_for_student','resolved') THEN 'in_progress'
                       ELSE status END,
         updated_at = now()
   WHERE id = NEW.ticket_id AND status <> 'closed';
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.on_support_message() FROM public, anon, authenticated;
CREATE TRIGGER support_message_status AFTER INSERT ON public.support_messages
  FOR EACH ROW EXECUTE FUNCTION public.on_support_message();

-- site content: public reads what is live; admin manages
CREATE POLICY "app_settings_anon" ON public.app_settings FOR SELECT TO anon USING (is_public);
CREATE POLICY "app_settings_auth_select" ON public.app_settings FOR SELECT TO authenticated USING (is_public OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "app_settings_admin_insert" ON public.app_settings FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "app_settings_admin_update" ON public.app_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "app_settings_admin_delete" ON public.app_settings FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "banners_anon" ON public.banners FOR SELECT TO anon USING (is_active);
CREATE POLICY "banners_auth_select" ON public.banners FOR SELECT TO authenticated USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "banners_admin_insert" ON public.banners FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "banners_admin_update" ON public.banners FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "banners_admin_delete" ON public.banners FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "faqs_anon" ON public.faqs FOR SELECT TO anon USING (is_active);
CREATE POLICY "faqs_auth_select" ON public.faqs FOR SELECT TO authenticated USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faqs_admin_insert" ON public.faqs FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faqs_admin_update" ON public.faqs FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faqs_admin_delete" ON public.faqs FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "testimonials_anon" ON public.testimonials FOR SELECT TO anon USING (is_active);
CREATE POLICY "testimonials_auth_select" ON public.testimonials FOR SELECT TO authenticated USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "testimonials_admin_insert" ON public.testimonials FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "testimonials_admin_update" ON public.testimonials FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "testimonials_admin_delete" ON public.testimonials FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "pages_anon" ON public.pages FOR SELECT TO anon USING (is_published);
CREATE POLICY "pages_auth_select" ON public.pages FOR SELECT TO authenticated USING (is_published OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "pages_admin_insert" ON public.pages FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "pages_admin_update" ON public.pages FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "pages_admin_delete" ON public.pages FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- ========== Business-rule triggers ==========
-- An e-book cannot go live until its PDF was validated against Google Drive.
CREATE OR REPLACE FUNCTION public.enforce_ebook_asset() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.type = 'ebook' AND NEW.status IN ('published','scheduled')
     AND NOT EXISTS (SELECT 1 FROM public.digital_assets a
                     WHERE a.product_id = NEW.id AND a.kind = 'ebook_pdf' AND a.validated_at IS NOT NULL) THEN
    RAISE EXCEPTION 'EBOOK_PDF_NOT_VALIDATED' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER products_enforce_ebook_asset BEFORE INSERT OR UPDATE OF status, type ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.enforce_ebook_asset();

-- A product's type never changes after it exists (courses, PDFs and combos hang off it).
CREATE OR REPLACE FUNCTION public.lock_product_type() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.type <> OLD.type THEN RAISE EXCEPTION 'PRODUCT_TYPE_IMMUTABLE' USING ERRCODE = 'check_violation'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER products_lock_type BEFORE UPDATE OF type ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.lock_product_type();

-- A combo holds courses and e-books only, never another combo.
CREATE OR REPLACE FUNCTION public.enforce_bundle_item() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (SELECT type FROM public.products WHERE id = NEW.product_id) = 'bundle' THEN
    RAISE EXCEPTION 'BUNDLE_CANNOT_CONTAIN_BUNDLE' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bundle_items_enforce BEFORE INSERT OR UPDATE ON public.bundle_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_bundle_item();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['categories','products','courses','course_modules','lessons','digital_assets','coupons','carts',
    'orders','payments','refunds','entitlements','email_logs','support_tickets','banners','faqs','testimonials','pages']
  LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated_at', t);
  END LOOP;
END $$;

-- Public course outline (titles only — never the video ids) for a product page.
CREATE OR REPLACE FUNCTION public.get_course_outline(_product_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', m.id, 'title', m.title, 'description', m.description,
           'lessons', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title) ORDER BY l.sort_order, l.created_at), '[]'::jsonb)
                       FROM public.lessons l WHERE l.module_id = m.id AND l.status = 'published')
         ) ORDER BY m.sort_order, m.created_at), '[]'::jsonb)
  FROM public.course_modules m
  JOIN public.courses c ON c.id = m.course_id
  JOIN public.products p ON p.id = c.product_id
  WHERE p.id = _product_id AND m.status = 'published'
    AND ((p.status = 'published' AND (p.published_at IS NULL OR p.published_at <= now()))
      OR (p.status = 'scheduled' AND p.published_at <= now()))
$$;
GRANT EXECUTE ON FUNCTION public.get_course_outline(uuid) TO anon, authenticated, service_role;

-- ========== Storage policies (buckets are created separately) ==========
CREATE POLICY "product_media_public_read" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-media');
CREATE POLICY "product_media_admin_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-media' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product_media_admin_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-media' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product_media_admin_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-media' AND (select public.has_role((select auth.uid()), 'admin')));

-- ========== Starting rows (official brand facts from the specification; everything else stays empty) ==========
INSERT INTO public.app_settings (key, value, is_public) VALUES
  ('brand', '{"name":"EXECUTIVE ACADEMY","slogan":"Capacitação Executiva.","tagline":"KNOWLEDGE. STRATEGY. EVOLUTION."}', true),
  ('contact', '{"support_email":"","phone":"","whatsapp":"","address":"","instagram":"","linkedin":"","youtube":"","facebook":""}', true),
  ('legal', '{"company_name":"","tax_id":"","address":""}', true),
  ('home', '{"hero_title":"Capacitação Executiva.","hero_subtitle":"","about_title":"","about_body":""}', true);
INSERT INTO public.pages (slug, title) VALUES
  ('sobre', 'Sobre'),
  ('termos-de-uso', 'Termos de uso'),
  ('politica-de-privacidade', 'Política de privacidade'),
  ('politica-de-reembolso', 'Política de reembolso'),
  ('informacoes-comerciais', 'Informações comerciais'),
  ('contato', 'Contato'),
  ('exclusao-de-conta', 'Solicitação de exclusão de conta');
