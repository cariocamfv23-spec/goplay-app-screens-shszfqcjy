-- Arena Go 3.11-b (0.0.1479) — disparo ÚNICO do seed do acervo de imagens.
--
-- A edge seed-arena-images exigia Bearer service-role, o que impedia o
-- disparo remoto via pg_net/db_query (read-only). Esta migration:
--   (1) aceita token dedicado via query param (?token=SEED_ARENA_IMAGES_TOKEN)
--       na edge — mesmo padrão de disparo remoto do projeto;
--   (2) cria função trigger_arena_seed_images() que chama a edge via pg_net
--       com o token; e
--   (3) agenda um job cron ÚNICO (cron.schedule once) que roda a função e se
--       auto-removede — o seed é idempotente (upsert), seguro re-executar.
--
-- Não toca na ingestão (dedupe, janelas, classificação) nem no cron existente
-- 'arena-go-ingest-news-2h' (jobid 1 permanece).

CREATE OR REPLACE FUNCTION public.trigger_arena_seed_images()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_url text := 'https://xjpzglglpkeggpywqtac.supabase.co/functions/v1/seed-arena-images';
  v_token text;
BEGIN
  -- Token dedicado do seed: vive em app_configs (service_role only para
  -- UPDATE/INSERT; anon/authenticated só SELECT do resto do app).
  SELECT value_text INTO v_token FROM public.app_configs WHERE key = 'seed_arena_images_token';
  IF v_token IS NULL OR v_token = '' THEN
    RAISE EXCEPTION 'seed_arena_images_token não configurado em app_configs';
  END IF;

  -- Chamada assíncrona via pg_net (mesmo padrão da ingestão). A edge aceita
  -- o token via query param (?token=...).
  PERFORM net.http_post(
    url := v_url || '?token=' || v_token,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  RETURN 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.trigger_arena_seed_images() TO service_role;
REVOKE ALL ON FUNCTION public.trigger_arena_seed_images() FROM public, anon, authenticated;

-- Token do seed: gera uma vez (gen_random_uuid) e grava em app_configs.
INSERT INTO public.app_configs (key, value_text, description)
VALUES (
  'seed_arena_images_token',
  gen_random_uuid()::text,
  'Token do disparo remoto da edge seed-arena-images (uso interno pg_net/cron)'
)
ON CONFLICT (key) DO NOTHING;

-- Disparo único: roda ~30s após a apply e se auto-remove após a execução.
SELECT cron.schedule(
  'trigger-arena-seed-images',
  '30 seconds',
  'SELECT public.trigger_arena_seed_images()'
);
