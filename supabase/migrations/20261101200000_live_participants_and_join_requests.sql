-- Migration: live_participants_and_join_requests
-- Date: 20261101200000
-- Description: Adiciona tabelas aditivas live_participants e live_join_requests
-- para co-transmissão estilo Instagram (convite de perfil, cena compartilhada,
-- fila de pedidos de entrada com autorização/recusa pelo organizador).
-- Respeita estritamente RLS, idempotência e integridade referencial.

-- 1. Enum para status de participação
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'live_participant_status') THEN
    CREATE TYPE public.live_participant_status AS ENUM ('invited', 'accepted', 'active', 'left', 'removed', 'declined');
  END IF;
END $$;

-- 2. Enum para status de pedido de entrada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'live_join_request_status') THEN
    CREATE TYPE public.live_join_request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
  END IF;
END $$;

-- 3. Tabela de participantes da live (coanfitriões/convidados na cena)
CREATE TABLE IF NOT EXISTS public.live_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  live_stream_id UUID NOT NULL REFERENCES public.live_streams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'co_host',
  status public.live_participant_status NOT NULL DEFAULT 'invited',
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ,
  left_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_live_participant_user UNIQUE (live_stream_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_live_participants_stream ON public.live_participants(live_stream_id);
CREATE INDEX IF NOT EXISTS idx_live_participants_user ON public.live_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_live_participants_status ON public.live_participants(status);

-- 4. Tabela de pedidos de entrada de espectadores (fila de autorização)
CREATE TABLE IF NOT EXISTS public.live_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  live_stream_id UUID NOT NULL REFERENCES public.live_streams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status public.live_join_request_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_live_join_request_user UNIQUE (live_stream_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_live_join_requests_stream ON public.live_join_requests(live_stream_id);
CREATE INDEX IF NOT EXISTS idx_live_join_requests_user ON public.live_join_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_live_join_requests_status ON public.live_join_requests(status);

-- 5. Triggers de updated_at
DROP TRIGGER IF EXISTS "set_live_participants_updated_at" ON public.live_participants;
CREATE TRIGGER "set_live_participants_updated_at"
  BEFORE UPDATE ON public.live_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS "set_live_join_requests_updated_at" ON public.live_join_requests;
CREATE TRIGGER "set_live_join_requests_updated_at"
  BEFORE UPDATE ON public.live_join_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 6. Habilitar RLS
ALTER TABLE public.live_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_join_requests ENABLE ROW LEVEL SECURITY;

-- 7. Políticas de RLS para live_participants
-- Leitura pública: qualquer um pode ver participantes ativos ou aceitos (para exibir na cena compartilhada)
-- ou o organizador / o próprio usuário convidado pode ver qualquer status
DROP POLICY IF EXISTS "live_participants_select" ON public.live_participants;
CREATE POLICY "live_participants_select" ON public.live_participants
  FOR SELECT TO public
  USING (
    status IN ('active', 'accepted')
    OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR (auth.uid() IS NOT NULL AND invited_by = auth.uid())
    OR (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_participants.live_stream_id AND ls.organizer_id = auth.uid()
    ))
  );

-- Inserção: organizador da live pode convidar participantes
DROP POLICY IF EXISTS "live_participants_insert_organizer" ON public.live_participants;
CREATE POLICY "live_participants_insert_organizer" ON public.live_participants
  FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_participants.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- Atualização: organizador pode alterar status (remover/desativar) ou o próprio convidado (aceitar/recusar/sair)
DROP POLICY IF EXISTS "live_participants_update" ON public.live_participants;
CREATE POLICY "live_participants_update" ON public.live_participants
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_participants.live_stream_id AND ls.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_participants.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- Deleção: organizador ou o próprio convidado
DROP POLICY IF EXISTS "live_participants_delete" ON public.live_participants;
CREATE POLICY "live_participants_delete" ON public.live_participants
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_participants.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- 8. Políticas de RLS para live_join_requests
-- Leitura: o próprio solicitante ou o organizador da live
DROP POLICY IF EXISTS "live_join_requests_select" ON public.live_join_requests;
CREATE POLICY "live_join_requests_select" ON public.live_join_requests
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- Inserção: qualquer usuário autenticado pode solicitar entrada em uma live ativa
DROP POLICY IF EXISTS "live_join_requests_insert_own" ON public.live_join_requests;
CREATE POLICY "live_join_requests_insert_own" ON public.live_join_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id AND ls.status = 'live'
    )
  );

-- Atualização: organizador pode aprovar/rejeitar; solicitante pode cancelar
DROP POLICY IF EXISTS "live_join_requests_update" ON public.live_join_requests;
CREATE POLICY "live_join_requests_update" ON public.live_join_requests
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id AND ls.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- Deleção: solicitante ou organizador
DROP POLICY IF EXISTS "live_join_requests_delete" ON public.live_join_requests;
CREATE POLICY "live_join_requests_delete" ON public.live_join_requests
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id AND ls.organizer_id = auth.uid()
    )
  );

-- 9. Grants
GRANT SELECT ON public.live_participants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_participants TO authenticated;
GRANT ALL ON public.live_participants TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_join_requests TO authenticated;
GRANT ALL ON public.live_join_requests TO service_role;
