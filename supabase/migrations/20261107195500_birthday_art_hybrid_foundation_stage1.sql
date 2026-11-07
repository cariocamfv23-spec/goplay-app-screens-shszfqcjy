-- Migration: birthday_art_hybrid_foundation_stage1
-- Purpose: Stage 1 foundation for Goplay Birthday Double Exposure hybrid architecture.
-- Creates:
--   1. Table birthday_art_library (modality catalog, dimensions, approval, active constraint)
--   2. Table birthday_art_requests (generation audit logs, cost, retries, concurrency partial index)
--   3. Storage bucket 'birthday-art' (public select, admin/backend write only)
--   4. RLS policies:
--        - birthday_art_library: public read for active items; admin read all; admin write
--        - birthday_art_requests: admin-only read/write (strict protection, no user costs)
--        - storage.objects for 'birthday-art': public select; admin insert/update/delete
--   5. Seeds for initial modalities (futebol, natacao, jiu-jitsu, universal) with pending status and null file_path.

-- ============================================================================
-- 1. Table: birthday_art_library
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.birthday_art_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modality_key TEXT NOT NULL,
  file_path TEXT,
  format TEXT,
  width INTEGER,
  height INTEGER,
  size_bytes BIGINT,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovada', 'ativa', 'desativada')),
  origin TEXT NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual', 'ai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT
);

-- Index for searching modalities and filtering by status
CREATE INDEX IF NOT EXISTS idx_birthday_art_library_modality_status
  ON public.birthday_art_library (modality_key, status);

-- Unique partial index: exactly one "ativa" art per modality_key
CREATE UNIQUE INDEX IF NOT EXISTS uq_birthday_art_library_active_modality
  ON public.birthday_art_library (modality_key)
  WHERE (status = 'ativa');

-- Trigger to maintain updated_at
DROP TRIGGER IF EXISTS trg_birthday_art_library_updated_at ON public.birthday_art_library;
CREATE TRIGGER trg_birthday_art_library_updated_at
  BEFORE UPDATE ON public.birthday_art_library
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 2. Table: birthday_art_requests
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.birthday_art_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modality_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'done', 'failed')),
  prompt_used TEXT,
  error TEXT,
  cost_cents INTEGER,
  retries INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Index for modality request queries and status
CREATE INDEX IF NOT EXISTS idx_birthday_art_requests_modality_status
  ON public.birthday_art_requests (modality_key, status);

-- Idempotency partial unique index: prevents duplicate pending/queued or processing requests per modality
CREATE UNIQUE INDEX IF NOT EXISTS uq_birthday_art_requests_in_flight
  ON public.birthday_art_requests (modality_key)
  WHERE (status IN ('queued', 'processing'));

-- Trigger to maintain updated_at
DROP TRIGGER IF EXISTS trg_birthday_art_requests_updated_at ON public.birthday_art_requests;
CREATE TRIGGER trg_birthday_art_requests_updated_at
  BEFORE UPDATE ON public.birthday_art_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. Storage Bucket: birthday-art
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'birthday-art',
  'birthday-art',
  true,
  20971520, -- 20MB limit (high quality webp/png)
  ARRAY['image/webp', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['image/webp', 'image/png', 'image/jpeg'];

-- ============================================================================
-- 4. RLS: birthday_art_library
-- ============================================================================
ALTER TABLE public.birthday_art_library ENABLE ROW LEVEL SECURITY;

-- 4.1 SELECT: Public (anon and authenticated) can view active artwork
-- Admins can view all artwork (pending, approved, active, deactivated)
DROP POLICY IF EXISTS "birthday_art_library_select_public_active" ON public.birthday_art_library;
CREATE POLICY "birthday_art_library_select_public_active"
  ON public.birthday_art_library
  FOR SELECT
  TO public
  USING (
    status = 'ativa'
    OR public.is_current_user_admin() = true
  );

-- 4.2 INSERT: Only authorized admins (or service_role) can insert into library
DROP POLICY IF EXISTS "birthday_art_library_admin_insert" ON public.birthday_art_library;
CREATE POLICY "birthday_art_library_admin_insert"
  ON public.birthday_art_library
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_current_user_admin() = true);

-- 4.3 UPDATE: Only authorized admins (or service_role) can update library
DROP POLICY IF EXISTS "birthday_art_library_admin_update" ON public.birthday_art_library;
CREATE POLICY "birthday_art_library_admin_update"
  ON public.birthday_art_library
  FOR UPDATE
  TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

-- 4.4 DELETE: Only authorized admins (or service_role) can delete from library
DROP POLICY IF EXISTS "birthday_art_library_admin_delete" ON public.birthday_art_library;
CREATE POLICY "birthday_art_library_admin_delete"
  ON public.birthday_art_library
  FOR DELETE
  TO authenticated
  USING (public.is_current_user_admin() = true);

-- ============================================================================
-- 5. RLS: birthday_art_requests
-- ============================================================================
ALTER TABLE public.birthday_art_requests ENABLE ROW LEVEL SECURITY;

-- 5.1 SELECT: Strict admin-only access (contains prompt costs, internal prompts and errors)
DROP POLICY IF EXISTS "birthday_art_requests_admin_select" ON public.birthday_art_requests;
CREATE POLICY "birthday_art_requests_admin_select"
  ON public.birthday_art_requests
  FOR SELECT
  TO authenticated
  USING (public.is_current_user_admin() = true);

-- 5.2 INSERT: Only authorized admins (or service_role) can create requests (users never incur AI cost)
DROP POLICY IF EXISTS "birthday_art_requests_admin_insert" ON public.birthday_art_requests;
CREATE POLICY "birthday_art_requests_admin_insert"
  ON public.birthday_art_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_current_user_admin() = true);

-- 5.3 UPDATE: Only authorized admins (or service_role) can update requests
DROP POLICY IF EXISTS "birthday_art_requests_admin_update" ON public.birthday_art_requests;
CREATE POLICY "birthday_art_requests_admin_update"
  ON public.birthday_art_requests
  FOR UPDATE
  TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

-- 5.4 DELETE: Only authorized admins (or service_role) can delete requests
DROP POLICY IF EXISTS "birthday_art_requests_admin_delete" ON public.birthday_art_requests;
CREATE POLICY "birthday_art_requests_admin_delete"
  ON public.birthday_art_requests
  FOR DELETE
  TO authenticated
  USING (public.is_current_user_admin() = true);

-- ============================================================================
-- 6. Storage RLS Policies: birthday-art bucket
-- ============================================================================
-- 6.1 SELECT: Public access to read objects in birthday-art bucket
DROP POLICY IF EXISTS "birthday_art_storage_public_select" ON storage.objects;
CREATE POLICY "birthday_art_storage_public_select"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'birthday-art');

-- 6.2 INSERT: Only authorized admins (or service_role) can upload to birthday-art
DROP POLICY IF EXISTS "birthday_art_storage_admin_insert" ON storage.objects;
CREATE POLICY "birthday_art_storage_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'birthday-art'
    AND public.is_current_user_admin() = true
  );

-- 6.3 UPDATE: Only authorized admins (or service_role) can update in birthday-art
DROP POLICY IF EXISTS "birthday_art_storage_admin_update" ON storage.objects;
CREATE POLICY "birthday_art_storage_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'birthday-art'
    AND public.is_current_user_admin() = true
  )
  WITH CHECK (
    bucket_id = 'birthday-art'
    AND public.is_current_user_admin() = true
  );

-- 6.4 DELETE: Only authorized admins (or service_role) can delete in birthday-art
DROP POLICY IF EXISTS "birthday_art_storage_admin_delete" ON storage.objects;
CREATE POLICY "birthday_art_storage_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'birthday-art'
    AND public.is_current_user_admin() = true
  );

-- ============================================================================
-- 7. Seeds: Initial modalities in library (pendente, file_path null, no fake files)
-- ============================================================================
DO $$
BEGIN
  -- Insert seed rows idempotently if not already present for the modality_key
  IF NOT EXISTS (SELECT 1 FROM public.birthday_art_library WHERE modality_key = 'futebol') THEN
    INSERT INTO public.birthday_art_library (
      modality_key, file_path, format, width, height, size_bytes, version, status, origin, notes
    ) VALUES (
      'futebol', NULL, NULL, NULL, NULL, NULL, 1, 'pendente', 'manual', 'Seed inicial Stage 1 - aguardando arte Double Exposure'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.birthday_art_library WHERE modality_key = 'natacao') THEN
    INSERT INTO public.birthday_art_library (
      modality_key, file_path, format, width, height, size_bytes, version, status, origin, notes
    ) VALUES (
      'natacao', NULL, NULL, NULL, NULL, NULL, 1, 'pendente', 'manual', 'Seed inicial Stage 1 - aguardando arte Double Exposure'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.birthday_art_library WHERE modality_key = 'jiu-jitsu') THEN
    INSERT INTO public.birthday_art_library (
      modality_key, file_path, format, width, height, size_bytes, version, status, origin, notes
    ) VALUES (
      'jiu-jitsu', NULL, NULL, NULL, NULL, NULL, 1, 'pendente', 'manual', 'Seed inicial Stage 1 - aguardando arte Double Exposure'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.birthday_art_library WHERE modality_key = 'universal') THEN
    INSERT INTO public.birthday_art_library (
      modality_key, file_path, format, width, height, size_bytes, version, status, origin, notes
    ) VALUES (
      'universal', NULL, NULL, NULL, NULL, NULL, 1, 'pendente', 'manual', 'Seed inicial Stage 1 - arte universal neutra/cinematográfica Goplay'
    );
  END IF;
END $$;
