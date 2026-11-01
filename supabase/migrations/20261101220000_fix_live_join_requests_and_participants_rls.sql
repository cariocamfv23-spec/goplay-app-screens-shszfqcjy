-- Fix RLS policies for live_join_requests and live_participants
-- Allows stream organizer to update join requests (approve/reject)
-- and manage live participants (co-hosts).

-- 1. Policies for live_join_requests
DROP POLICY IF EXISTS "live_join_requests_update_organizer" ON public.live_join_requests;
CREATE POLICY "live_join_requests_update_organizer"
ON public.live_join_requests
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_join_requests.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_join_requests.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "live_join_requests_delete_own_or_organizer" ON public.live_join_requests;
CREATE POLICY "live_join_requests_delete_own_or_organizer"
ON public.live_join_requests
FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_join_requests.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
);

-- 2. Policies for live_participants
DROP POLICY IF EXISTS "live_participants_insert_organizer" ON public.live_participants;
CREATE POLICY "live_participants_insert_organizer"
ON public.live_participants
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_participants.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "live_participants_update_organizer_or_self" ON public.live_participants;
CREATE POLICY "live_participants_update_organizer_or_self"
ON public.live_participants
FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_participants.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
)
WITH CHECK (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_participants.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "live_participants_delete_organizer_or_self" ON public.live_participants;
CREATE POLICY "live_participants_delete_organizer_or_self"
ON public.live_participants
FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.live_streams ls
    WHERE ls.id = live_participants.live_stream_id
      AND ls.organizer_id = auth.uid()
  )
);
