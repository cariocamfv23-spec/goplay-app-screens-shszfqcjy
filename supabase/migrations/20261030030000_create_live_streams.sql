-- Migration: create_live_streams_table
-- Date: 20261030030000
-- Creates live_streams table with strict RLS: organizer manages own streams; public can only view authorized streams ('live' or 'ended');
-- stream_key is NEVER exposed to public queries (either retrieved only on creation or column restricted to organizer).

-- 1. Create live stream status enum if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'live_stream_status') THEN
    CREATE TYPE public.live_stream_status AS ENUM ('scheduled', 'created', 'live', 'ended', 'failed');
  END IF;
END $$;

-- 2. Create live_streams table
CREATE TABLE IF NOT EXISTS public.live_streams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  sport TEXT DEFAULT 'Futebol',
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  cloudflare_video_id TEXT, -- Cloudflare Stream liveInput uid or video uid
  playback_url TEXT,         -- HLS playback m3u8 url
  rtmps_url TEXT,            -- Ingest RTMPS base URL (NO stream key here)
  status public.live_stream_status NOT NULL DEFAULT 'created',
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Indexes for fast filtering
CREATE INDEX IF NOT EXISTS idx_live_streams_organizer ON public.live_streams(organizer_id);
CREATE INDEX IF NOT EXISTS idx_live_streams_status ON public.live_streams(status);
CREATE INDEX IF NOT EXISTS idx_live_streams_sport ON public.live_streams(sport);
CREATE INDEX IF NOT EXISTS idx_live_streams_created_at ON public.live_streams(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_streams_event_id ON public.live_streams(event_id);

-- 4. Enable RLS
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
-- Organizers can select their own streams (any status: scheduled, created, live, ended, failed)
DROP POLICY IF EXISTS "live_streams_select_own" ON public.live_streams;
CREATE POLICY "live_streams_select_own" ON public.live_streams
  FOR SELECT TO authenticated
  USING (organizer_id = auth.uid());

-- Public / Authenticated users can view live or ended streams (NEVER exposing created/scheduled/failed drafts)
DROP POLICY IF EXISTS "live_streams_select_public" ON public.live_streams;
CREATE POLICY "live_streams_select_public" ON public.live_streams
  FOR SELECT TO public
  USING (status IN ('live', 'ended'));

-- Organizers can insert their own streams (or service role)
DROP POLICY IF EXISTS "live_streams_insert_own" ON public.live_streams;
CREATE POLICY "live_streams_insert_own" ON public.live_streams
  FOR INSERT TO authenticated
  WITH CHECK (organizer_id = auth.uid());

-- Organizers can update their own streams
DROP POLICY IF EXISTS "live_streams_update_own" ON public.live_streams;
CREATE POLICY "live_streams_update_own" ON public.live_streams
  FOR UPDATE TO authenticated
  USING (organizer_id = auth.uid())
  WITH CHECK (organizer_id = auth.uid());

-- Organizers can delete their own streams
DROP POLICY IF EXISTS "live_streams_delete_own" ON public.live_streams;
CREATE POLICY "live_streams_delete_own" ON public.live_streams
  FOR DELETE TO authenticated
  USING (organizer_id = auth.uid());

-- 6. Trigger for updated_at
DROP TRIGGER IF EXISTS "set_live_streams_updated_at" ON public.live_streams;
CREATE TRIGGER "set_live_streams_updated_at"
  BEFORE UPDATE ON public.live_streams
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 7. Grant access to public, authenticated and service_role
GRANT SELECT ON public.live_streams TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_streams TO authenticated;
GRANT ALL ON public.live_streams TO service_role;
