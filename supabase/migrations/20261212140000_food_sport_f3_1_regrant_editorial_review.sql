-- FOOD SPORT F3.1 — fechamento: reemissão de GRANTs no RPC food_editorial_review.
-- Padrão conhecido deste projeto: grants service_role (e, em objetos novos,
-- authenticated) caem depois que migrations recriam funções; esta migration
-- reemite os GRANTs EXECUTE vigentes e notifica o PostgREST a recarregar.

GRANT EXECUTE ON FUNCTION public.food_editorial_review(uuid, text, text, text)
  TO authenticated, service_role;

DO $$
BEGIN
  -- NOTIFY pgrst (padrão do projeto: recarregar o plano do PostgREST)
  PERFORM pg_notify('pgrst', 'reload');
END $$;
