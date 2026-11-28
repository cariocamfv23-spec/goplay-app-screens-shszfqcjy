// Arena Go 3.6 — tipos compartilhados do painel de filtros (formatador-proof:
// sem tipos inline, que o formatador da plataforma achata e quebra o tsc).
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

export interface AdvancedFilterGroup {
  title: string
  key: ClassifiedFilterKey
  options: SelectOption[]
}
