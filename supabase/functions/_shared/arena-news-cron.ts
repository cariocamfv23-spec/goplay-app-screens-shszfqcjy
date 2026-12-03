// Arena Go 3.11 (0.0.1478) — agendamento automático da ingestão de notícias.
//
// Mecanismo escolhido: pg_cron + pg_net (disponíveis no cluster Supabase e
// instalados pela migration 20261205193000). O cron nativo do Builder está
// BLOQUEADO neste projeto (comprovado em rodadas anteriores); o pg_cron é o
// mecanismo de agendamento oficialmente suportado no banco Supabase e dispara
// a edge function ingest-news via HTTP a cada 2 horas, SEM disparo manual.
//
// A edge ingest-news já trata chamada sem Authorization como triggered_by=
// 'cron' e registra cada execução/falha em news_ingestion_runs /
// news_source_runs / news_sources.last_error — a ingestão em si NÃO foi
// tocada (dedupe, janelas por fonte e classificação World/Amateur intactos).
// Se uma execução falha, fica registrada e a próxima janela (2h) re-tenta.

export const ARENA_NEWS_CRON_JOB_NAME = "arena-go-ingest-news-2h"
export const ARENA_NEWS_CRON_SCHEDULE = "0 */2 * * *"
export const ARENA_NEWS_CRON_INTERVAL_HOURS = 2

export function buildArenaNewsCronDescription(): string {
  return `Job pg_cron que dispara a edge ingest-news a cada ${ARENA_NEWS_CRON_INTERVAL_HOURS} horas (sem disparo manual). Falhas ficam registradas em news_ingestion_runs / news_sources.last_error e são re-tentadas na próxima janela.`
}
