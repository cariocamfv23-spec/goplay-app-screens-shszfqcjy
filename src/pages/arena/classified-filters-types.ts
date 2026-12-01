// Arena Go 3.6 — tipos compartilhados do painel de filtros (formatador-proof:
// sem tipos inline, que o formatador da plataforma achata e quebra o tsc).
// 3.7.2: dimensão "region" (região geográfica da notícia) adicionada aos
// filtros — pedido do usuário: "não só filtro por estado de são paulo, região".
export interface ClassifiedFiltersState {
  sport: string
  area: string
  category: string
  location: string
  period: string
  gender: string
  ageCategory: string
  level: string
  division: string
  competition: string
  country: string
  region: string
  state: string
  city: string
}

export const EMPTY_CLASSIFIED_FILTERS: ClassifiedFiltersState = {
  sport: "all",
  area: "all",
  category: "all",
  location: "all",
  period: "all",
  gender: "all",
  ageCategory: "all",
  level: "all",
  division: "all",
  competition: "all",
  country: "all",
  region: "all",
  state: "all",
  city: "all",
}

export interface FacetOptions {
  sports: string[]
  areas: string[]
  categories: string[]
  locations: string[]
  genders: string[]
  ageCategories: string[]
  levels: string[]
  divisions: string[]
  competitions: string[]
  countries: string[]
  region: string[]
  states: string[]
  cities: string[]
}

export interface SportOption {
  name: string
  slug: string
}

export interface SelectOption {
  value: string
  label: string
}

export type ClassifiedFilterKey = keyof ClassifiedFiltersState

export const EMPTY_FACET_OPTIONS: FacetOptions = {
  sports: [],
  areas: [],
  categories: [],
  locations: [],
  genders: [],
  ageCategories: [],
  levels: [],
  divisions: [],
  competitions: [],
  countries: [],
  region: [],
  states: [],
  cities: [],
}

/**
 * Normaliza qualquer objeto de facets (parcial, undefined ou corrompido) em um
 * FacetOptions completo — todo campo vira array. Correção do crash
 * "facets.sports is not iterable" (a 0.0.1409 substituía o estado completo por
 * um objeto com apenas 7 campos, sem sports/areas/categories/locations/divisions).
 */
export function withFacetDefaults(
  facets?: Partial<FacetOptions> | null,
): FacetOptions {
  return {
    sports: facets?.sports ?? [],
    areas: facets?.areas ?? [],
    categories: facets?.categories ?? [],
    locations: facets?.locations ?? [],
    genders: facets?.genders ?? [],
    ageCategories: facets?.ageCategories ?? [],
    levels: facets?.levels ?? [],
    divisions: facets?.divisions ?? [],
    competitions: facets?.competitions ?? [],
    countries: facets?.countries ?? [],
    region: facets?.region ?? [],
    states: facets?.states ?? [],
    cities: facets?.cities ?? [],
  }
}

export interface AdvancedFilterGroup {
  title: string
  key: ClassifiedFilterKey
  options: SelectOption[]
}
