DROP POLICY IF EXISTS product_media_public_read ON storage.objects;

CREATE POLICY product_media_admin_read ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'product-media' AND (select public.has_role((select auth.uid()), 'admin')));