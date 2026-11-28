// v0.0.1410 — Correção do crash "facets.sports is not iterable" na /arena:
// getFacetOptions agora retorna SEMPRE os 12 arrays de FacetOptions (com
// sports/areas/divisions reais dos artigos publicados); ArenaGo normaliza com
// withFacetDefaults e ClassifiedFiltersPanel itera apenas facets garantidos.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1410"
