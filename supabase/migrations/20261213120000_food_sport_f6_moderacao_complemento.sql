-- F6 complemento: RPCs aplicadas após a versão base já registrada
-- (food_reports_admin_list + food_report_dangerous_content).
-- Idempotente — pode rodar novamente sem efeito colateral.

create or replace function public.food_reports_admin_list()
returns table (
  id uuid,
  content_id uuid,
  content_type text,
  reason text,
  description text,
  status text,
  created_at timestamptz,
  resolved_at timestamptz,
  reporter_name text,
  action text,
  justification text
)
language sql
security definer
set search_path to 'public'
stable
as $fn$
  select
    fr.id,
    fr.content_id,
    fr.content_type,
    fr.reason,
    fr.description,
    fr.status,
    fr.created_at,
    fr.resolved_at,
    coalesce(pp.full_name, 'Usuário') as reporter_name,
    ml.action,
    ml.justification
  from public.food_reports fr
  left join public.profiles pp on pp.id = fr.reporter_id
  left join lateral (
    select fml.action, fml.justification
    from public.food_moderation_log fml
    where fml.report_id = fr.id
    order by fml.created_at desc
    limit 1
  ) ml on true
  where public.is_current_user_admin()
  order by
    case when fr.status in ('pendente','em_analise') then 0 else 1 end,
    fr.created_at desc
  limit 300;
$fn$;

grant execute on function public.food_reports_admin_list() to authenticated;

-- F6.5 — Proteção de conteúdo nutricional perigoso (revisão HUMANA):
-- apenas SINALIZA padrões objetivos (promessa garantida, medicamento/substância
-- sem orientação, alegação terapêutica). NUNCA remove automaticamente, não
-- classifica opinião como perigosa, preserva conteúdo científico legítimo.
create or replace function public.food_report_dangerous_content(
  p_content_id uuid,
  p_content_type text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_user uuid := auth.uid();
  v_text text;
  v_patterns text[] := array[
    '(emagre[cç]a|perca|sec[aã])\s+[0-9]+\s*(kg|quilos?).*(garantid[oa]|sem\s+esfor[cç]o|de\s+vez)',
    '(garantid[oa]).*(emagrec|secar|perder\s+(peso|barriga))',
    '(ozempic|mounjaro|sibutramina|anfebutamona|clenbuterol|dinitrofenol|dnp)\b',
    '(anabolizante|esteroide|horm[oô]nio)\s+(sem\s+(receita|orienta[cç][aã]o)|caseiro|por\s+conta)',
    '(cura|trata|reverte)\s+(d[oã]es)?\s*(diabetes|c[aâ]ncer|hipertens[aã]o|obesidade)',
    'ch[aá]\s+detox.*limpa\s+o?\s*organismo'
  ];
  v_hits int := 0;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para denunciar.');
  end if;
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito.');
  end if;

  if p_content_type = 'post' then
    select fp.content into v_text from public.food_posts fp
    where fp.id = p_content_id and fp.status = 'publicado';
  elsif p_content_type = 'comment' then
    select fc.content into v_text from public.food_post_comments fc
    where fc.id = p_content_id and fc.status = 'publicado';
  else
    select coalesce(na.summary, '') || ' ' || na.title into v_text
    from public.news_articles na
    where na.id = p_content_id and na.status = 'published';
  end if;

  if v_text is null then
    return jsonb_build_object('ok', false, 'error', 'Conteúdo não encontrado.');
  end if;

  select count(*) into v_hits
  from unnest(v_patterns) as pat
  where v_text ~* pat;

  return jsonb_build_object('ok', true, 'dangerous', v_hits > 0, 'hits', v_hits);
end;
$fn$;

grant execute on function public.food_report_dangerous_content(uuid, text)
  to authenticated;

notify pgrst, 'reload schema';
