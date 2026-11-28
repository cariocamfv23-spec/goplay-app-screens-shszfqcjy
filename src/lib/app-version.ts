// v0.0.1412 — Fechamento da rodada de correções da Arena Go (3 problemas do A54):
// (1) barra compacta de filtros em grid de 2 colunas em ~360px
//     (ClassifiedFiltersPanel.tsx);
// (2) cards de notícia sem a string literal "null" no resumo
//     (ClassifiedNews.tsx / ArticleDetail.tsx omitindo a linha + parser do
//     ingest-news tratando "null"/"undefined" como ausente);
// (3) backfill de imagens real (?mode=backfill-images em ingest-news):
//     110 artigos sem imagem → 5 (imagens só do feed/página da fonte).
// Deploy do ingest-news destravado: tipos inline de 1 linha de
// editorial-classify.ts / ingest-news / import-lote2-assets convertidos para
// interfaces nomeadas multilinha (bug TS1005 do formatador da plataforma).
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1412"
