-- Migration: allow_join_requests_when_created_or_live
-- Date: 20261101210000
-- Description: Permite que espectadores autenticados enviem pedido de entrada
-- tanto em transmissões 'live' quanto em 'created' (antes do sinal conectar),
-- garantindo que a fila do organizador receba os pedidos feitos durante o pré-ao-vivo.

DROP POLICY IF EXISTS "live_join_requests_insert_own" ON public.live_join_requests;
CREATE POLICY "live_join_requests_insert_own" ON public.live_join_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.live_streams ls
      WHERE ls.id = live_join_requests.live_stream_id
        AND ls.status IN ('created', 'live')
    )
  );
