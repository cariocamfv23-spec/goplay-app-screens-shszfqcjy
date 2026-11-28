// v0.0.1416 — Rodada 3.6.4 da Arena Go (execução dos blocos pendentes da 0.0.1414):
// (1) repair-encoding rodado — 0 artigos com U+FFFD no banco (comprovado via SQL);
// (2) migration GRANT SELECT public.arena_broadcasts para anon+authenticated
//     (suprimia o painel "Onde Assistir" com permission denied) + UI sem erro cru;
// (3) reclassify com escopo alargado — NASCAR em World/Profissional e nenhum
//     clube profissional (Náutico) na Amateur (comprovado via SQL);
// (4) backfill-images — artigos sem imagem reduzidos de 58 para 14
//     (imagens só do feed/og:image da fonte; nunca inventadas).
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1416"
