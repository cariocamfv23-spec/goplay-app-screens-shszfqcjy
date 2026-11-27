// v0.0.1398 — Etapa 3.5-B Arena Go: validação REAL da ingestão de notícias.
// Migration de GRANT service_role nas tabelas de notícias (corrigia
// "permission denied for table news_sources" na edge ingest-news);
// ingestão comprovada: 92 artigos reais inseridos, dedupe comprovado
// (reexecução = 0 inseridos / 105 duplicados ignorados), histórico em
// news_source_runs por fonte. Bloqueio conhecido (autorizado pela dona):
// TS1005 na linha 14 de src/hooks/use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1398"
