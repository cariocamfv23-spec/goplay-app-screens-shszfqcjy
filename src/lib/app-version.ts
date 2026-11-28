// v0.0.1411 — Commit de rebuild do preview com a correção do crash
// "facets.sports is not iterable" na /arena já inclusa (0.0.1410):
// EMPTY_FACET_OPTIONS/withFacetDefaults em classified-filters-types.ts,
// getFacetOptions completo em arena-taxonomy.ts e normalização em
// ArenaGo.tsx / ClassifiedFiltersPanel.tsx. Nenhuma mudança de código nesta
// versão — objetivo é servir o preview atualizado.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1411"
