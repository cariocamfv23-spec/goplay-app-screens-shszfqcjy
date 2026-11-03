-- Goplay Etapa 2.4: Execução da Suite de Testes do Marketplace de Recompensas

CREATE TABLE IF NOT EXISTS public._test_suite_rewards_execution_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  results JSONB NOT NULL
);

DO $$
DECLARE
  v_results JSONB;
BEGIN
  v_results := public.execute_rewards_stage24_test_suite();
  INSERT INTO public._test_suite_rewards_execution_log (results) VALUES (v_results);
END $$;
