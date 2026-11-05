-- Migration: storage_public_assets_store_policies
-- Authorizes admins to upload, update, and delete product images in the 'public-assets' bucket under the 'store/' prefix.
-- Allows public SELECT access to 'public-assets' so product images (and general public assets) can be loaded publicly.

-- 1. SELECT: Public read access for public-assets bucket
-- Justification for broad bucket read: public-assets is a public bucket already containing public root assets (e.g. icon-192.png, icon-512.png)
-- and store product images accessed by unauthenticated and authenticated users without login.
DROP POLICY IF EXISTS "public_assets_public_select" ON storage.objects;
CREATE POLICY "public_assets_public_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'public-assets');

-- 2. INSERT: Only admins can insert objects into public-assets, restricted strictly to 'store/' prefix
DROP POLICY IF EXISTS "public_assets_admin_insert_store" ON storage.objects;
CREATE POLICY "public_assets_admin_insert_store" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'store'
    AND public.is_current_user_admin()
  );

-- 3. UPDATE: Only admins can update objects in public-assets under 'store/' prefix
DROP POLICY IF EXISTS "public_assets_admin_update_store" ON storage.objects;
CREATE POLICY "public_assets_admin_update_store" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'store'
    AND public.is_current_user_admin()
  )
  WITH CHECK (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'store'
    AND public.is_current_user_admin()
  );

-- 4. DELETE: Only admins can delete objects in public-assets under 'store/' prefix
DROP POLICY IF EXISTS "public_assets_admin_delete_store" ON storage.objects;
CREATE POLICY "public_assets_admin_delete_store" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'store'
    AND public.is_current_user_admin()
  );
