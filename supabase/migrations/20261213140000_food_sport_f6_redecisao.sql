-- GOPLAY FOOD SPORT — F6 (complemento 3): redecisão sobre denúncia já decidida.
-- Escopo da dona: "Restaurar conteúdo quando a decisão for revertida" — o admin
-- pode reabrir/reverter uma denúncia resolvida/descartada. O log permanece
-- APPEND-ONLY: cada redecisão é uma NOVA linha em food_moderation_log
-- (nunca UPDATE/DELETE do histórico). Nenhum objeto novo criado — grants de
-- tabelas reemitidos ao fim por segurança (padrão do projeto: grants caem).

create or replace function public.food_report_decide(
  p_report_id uuid,
  p_action text,
  p_justification text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_admin uuid := auth.uid();
  v_report public.food_reports;
  v_action text;
  v_justification text;
  v_author uuid := null;
  v_title text;
  v_msg text;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito à moderação.');
  end if;

  -- Redecisão permitida: aceita denúncia em qualquer status existente.
  select * into v_report from public.food_reports where id = p_report_id;

  if v_report.id is null then
    return jsonb_build_object('ok', false, 'error', 'Denúncia não encontrada.');
  end if;

  if p_action not in ('aprovar','ocultar','remover','descartar','restaurar') then
    return jsonb_build_object('ok', false, 'error', 'Ação inválida.');
  end if;

  v_justification := nullif(trim(coalesce(p_justification, '')), '');
  if v_justification is null or char_length(v_justification) < 3 then
    return jsonb_build_object('ok', false, 'error',
      'Justificativa obrigatória (mín. 3 caracteres).');
  end if;

  -- Resolve a ação (restaurar = aprovar = volta ao publicado).
  if p_action in ('aprovar','restaurar') then
    v_action := 'aprovar';
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'publicado' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'publicado'
      where id = v_report.content_id;
    else
      update public.news_articles set status = 'published'
      where id = v_report.content_id and editorial_hub = 'food_sport';
    end if;
    v_title := 'Conteúdo aprovado na Food Sport';
    v_msg := 'Após análise da moderação, seu conteúdo permanece publicado na Food Sport.';
  elsif p_action = 'ocultar' then
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'em_analise' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'em_analise'
      where id = v_report.content_id;
    else
      update public.news_articles set status = 'archived'
      where id = v_report.content_id and editorial_hub = 'food_sport';
    end if;
    v_title := 'Conteúdo ocultado na Food Sport';
    v_msg := 'Seu conteúdo foi ocultado temporariamente durante análise da moderação.';
  elsif p_action = 'remover' then
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'removido' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'removido'
      where id = v_report.content_id;
    else
      update public.news_articles
      set status = 'archived', food_relevance = 'rejeitado'
      where id = v_report.content_id and editorial_hub = 'food_sport';
    end if;
    v_title := 'Conteúdo removido na Food Sport';
    v_msg := 'Sua publicação foi removida após análise da moderação da Food Sport.';
  else
    v_action := 'descartar';
    v_title := null;
  end if;

  update public.food_reports
  set status = case when p_action = 'descartar' then 'descartada' else 'resolvida' end,
      resolved_at = now(),
      resolved_by = v_admin
  where id = v_report.id;

  -- Histórico PERMANENTE (append-only: cada decisão/redecisão = nova linha).
  insert into public.food_moderation_log
    (report_id, admin_id, content_id, content_type, action, justification)
  values
    (v_report.id, v_admin, v_report.content_id, v_report.content_type,
     v_action, v_justification);

  -- Notifica o autor pela fila única do Goplay (nunca revela o denunciante).
  -- Editorial não tem autor no app (fonte externa) — sem notificação.
  -- source_id inclui o timestamp: redecisões diferentes notificam de novo.
  if v_title is not null and v_report.content_type in ('post','comment') then
    if v_report.content_type = 'post' then
      select author_id into v_author from public.food_posts
      where id = v_report.content_id;
    else
      select author_id into v_author from public.food_post_comments
      where id = v_report.content_id;
    end if;

    if v_author is not null and v_author <> v_admin then
      perform public.food_notify_once(
        p_user_id := v_author,
        p_actor_id := v_admin,
        p_type := 'food_moderation',
        p_title := v_title,
        p_message := v_msg,
        p_link := '/food-sport',
        p_source_id := 'food_report_decision:' || v_report.id::text
          || ':' || floor(extract(epoch from clock_timestamp()))::text,
        p_reason := 'food_report_decision'
      );
    end if;
  end if;

  return jsonb_build_object('ok', true);
end;
$fn$;

grant execute on function public.food_report_decide(uuid, text, text)
  to authenticated;

-- Reemissão de grants (padrão do projeto: grants de tabelas novas caem depois
-- das migrations; nada novo aqui, mas reemitir é barato e seguro).
grant select, insert on public.food_reports to authenticated;
grant update (status, resolved_at, resolved_by) on public.food_reports to authenticated;
grant select on public.food_moderation_log to authenticated;

notify pgrst, 'reload schema';
