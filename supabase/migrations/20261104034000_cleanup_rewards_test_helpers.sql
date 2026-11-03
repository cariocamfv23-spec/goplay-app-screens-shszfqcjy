-- Goplay Etapa 2.4: Limpeza do log temporário da suíte de testes de rewards
DROP TABLE IF EXISTS public._test_suite_rewards_execution_log;
DROP FUNCTION IF EXISTS public.execute_rewards_stage24_test_suite();
