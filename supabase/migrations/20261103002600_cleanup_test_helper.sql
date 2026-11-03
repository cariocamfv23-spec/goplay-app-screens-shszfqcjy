-- Migration: clean up test helper function if it exists
DROP FUNCTION IF EXISTS public.run_ranking_security_tests();
