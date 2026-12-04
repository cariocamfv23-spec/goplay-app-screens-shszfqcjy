-- Arena Go 3.9 / Central de Oportunidades — correção pós-validação do usuário.
-- Sintoma real (Galaxy A54, 0.0.1500): ao enviar o cadastro em
-- /arena/organizador o toast exibiu "permission denied for table
-- organizer_profiles". Diagnóstico: as tabelas organizer_profiles e
-- organizer_validation_history (migration 20261204130000) receberam GRANT
-- apenas para service_role — o role authenticated ficou sem SELECT/INSERT/
-- UPDATE, e o PostgREST bloqueia a operação antes mesmo da RLS ser avaliada.
-- Padrão já ocorrido neste projeto (profiles, events, news_*): grants caem
-- após migrations. Convenção: reemitir os GRANTs na própria migration.
--
-- As policies RLS da migration original já estão corretas e NÃO mudam aqui:
--   * dono cria o próprio cadastro somente em 'iniciado';
--   * dono edita dados institucionais apenas em 'iniciado'/'aguardando_validacao'
--     e nunca altera validation_state (WITH CHECK trava o estado);
--   * histórico é append-only, gravado só pelos RPCs SECURITY DEFINER;
--   * nenhuma auto-aprovação possível pelo dono.

-- ============ 1. SCHEMA ============
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ============ 2. organizer_profiles ============
-- O formulário lê o próprio cadastro (getMine), cria (insert em 'iniciado')
-- e edita dados institucionais (update). Admin lê tudo para o painel.
GRANT SELECT, INSERT, UPDATE ON TABLE public.organizer_profiles TO authenticated;
GRANT SELECT ON TABLE public.organizer_profiles TO service_role;

-- ============ 3. organizer_validation_history ============
-- O dono LÊ o próprio histórico (acompanhamento da validação). Escrita é
-- exclusiva dos RPCs SECURITY DEFINER (roda como dono/owner, sem GRANT
-- de DML para authenticated — histórico permanece imutável pelo usuário).
GRANT SELECT ON TABLE public.organizer_validation_history TO authenticated;
GRANT ALL ON TABLE public.organizer_validation_history TO service_role;

-- ============ 4. RPCs de validação (reemitir por segurança) ============
GRANT EXECUTE ON FUNCTION public.current_organizer_profile_id() TO service_role, authenticated;
GRANT EXECUTE ON FUNCTION public.organizer_submit_for_validation() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.organizer_admin_decide(uuid, text, text) TO authenticated, service_role;

-- ============ 5. Sequências ============
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
