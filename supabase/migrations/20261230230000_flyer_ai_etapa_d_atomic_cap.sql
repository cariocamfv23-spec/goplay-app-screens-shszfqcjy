-- ============================================================================
-- Etapa D — fechamento do Goplay Flyer AI em "modo preparado".
-- NADA é ativado: flyer_ai_enabled continua 0, teto pago continua 0.
--
-- 1) Correção de config: modelo descontinuado (gemini-2.5-flash-image /
--    apelido gemini-nano-banana-2.1) → gemini-3.1-flash-image (Nano Banana 2),
--    custo referencial 0,067 USD/imagem 1K.
-- 2) Bloqueio ATÔMICO global: RPC flyer_ai_claim_slot com advisory lock —
--    requisições simultâneas NÃO ultrapassam o teto global nem o limite
--    diário por usuário. O slot é reservado (status='reserved') dentro do
--    lock e finalizado pelo gateway; reservas abandonadas (>10 min) não
--    contam para o teto nem para o limite por usuário.
-- 3) Leitura admin das métricas (painel só-leitura, sem botão de ativação).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Correção do modelo + custo referencial (só texto/config; flags intocadas)
-- ----------------------------------------------------------------------------
update public.app_configs
set value_text = 'gemini-3.1-flash-image',
    description =
      'Flyer AI Etapa D: modelo de geração de imagens (Nano Banana 2 — sucessor do gemini-2.5-flash-image, descontinuado pela Google em 02/10/2026; US$ 0,067/imagem 1K)'
where key = 'flyer_ai_model'
  and coalesce(value_text, '') <> 'gemini-3.1-flash-image';

update public.app_configs
set description =
      'Flyer AI Etapa D: resolução de saída do provedor (1 = ~1MP/1K; 2 = ~2K; 4 = ~4K) — piloto em 1K, custo referencial US$ 0,067/imagem'
where key = 'flyer_ai_image_size'
  and position('0,0336' in coalesce(description, '')) > 0;

-- ----------------------------------------------------------------------------
-- 2) RPC atômico de concessão de slot (bloqueio contra corrida simultânea)
-- ----------------------------------------------------------------------------
create or replace function public.flyer_ai_claim_slot(
  p_user_id uuid,
  p_kind text,
  p_prompt_length integer,
  p_user_limit integer default null,
  p_global_cap integer default null
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_count integer;
begin
  -- Lock atômico: serializa QUALQUER par de solicitações simultâneas —
  -- o teto global não pode ser ultrapassado por corrida de leitura/escrita.
  perform pg_advisory_xact_lock(hashtext('goplay_flyer_ai_cap'));

  -- Limite POR USUÁRIO (24h), lido de app_configs pelo gateway.
  if p_user_limit is not null then
    select count(*) into v_count
    from public.flyer_ai_requests
    where user_id = p_user_id
      and kind = p_kind
      and status in ('reserved', 'registered')
      and created_at > now() - interval '24 hours'
      and (status = 'registered' or created_at > now() - interval '10 minutes');
    if v_count >= p_user_limit then
      insert into public.flyer_ai_requests
        (user_id, kind, status, prompt_length, rejected_reason)
      values
        (p_user_id, p_kind, 'rate_limited', p_prompt_length, 'user_daily_limit')
      returning id into v_id;
      return json_build_object('status', 'rate_limited', 'id', v_id);
    end if;
  end if;

  -- Teto GLOBAL do piloto (controle financeiro; hoje = 0 → nada passa).
  if p_global_cap is not null then
    select count(*) into v_count
    from public.flyer_ai_requests
    where kind in ('generate_background', 'edit_image')
      and status in ('reserved', 'registered')
      and (status = 'registered' or created_at > now() - interval '10 minutes');
    if v_count >= p_global_cap then
      insert into public.flyer_ai_requests
        (user_id, kind, status, prompt_length, rejected_reason)
      values
        (p_user_id, p_kind, 'rate_limited', p_prompt_length, 'global_cap_reached')
      returning id into v_id;
      return json_build_object('status', 'global_cap_reached', 'id', v_id);
    end if;
  end if;

  -- Slot concedido: RESERVA atômica; o gateway finaliza com o resultado.
  insert into public.flyer_ai_requests (user_id, kind, status, prompt_length)
  values (p_user_id, p_kind, 'reserved', p_prompt_length)
  returning id into v_id;
  return json_build_object('status', 'registered', 'id', v_id);
end;
$$;

revoke execute on function public.flyer_ai_claim_slot(uuid, text, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.flyer_ai_claim_slot(uuid, text, integer, integer, integer)
  to service_role;

-- ----------------------------------------------------------------------------
-- 3) Leitura admin (painel de métricas só-leitura)
-- ----------------------------------------------------------------------------
alter table public.flyer_ai_requests enable row level security;

drop policy if exists "Admins read flyer AI usage" on public.flyer_ai_requests;
create policy "Admins read flyer AI usage" on public.flyer_ai_requests
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

grant select on public.flyer_ai_requests to authenticated;
