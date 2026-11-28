// Arena Go 3.5-C: tipos das áreas editoriais (World/Amateur) e da taxonomia de categorias.
// Os valores são dados do banco (arena_categories); aqui ficam apenas os tipos estruturais.

export type ArenaArea = "World" | "Amateur" | "A classificar"

export const ARENA_AREA_LABELS: Record<ArenaArea, string> = {
  World: "Arena Go World",
  Amateur: "Arena Go Amateur",
  "A classificar": "A classificar",
}

export const UNCLASSIFIED = "A classificar" as const
export const GENDER_NOT_INFORMED = "Não informado" as const

export interface ArenaCategory {
  id: string
  dimension: string
  value: string
  label: string
  description: string | null
  sport_slug: string | null
  applies_to_area: string | null
  classification_source: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export type ArenaCategoryDimension = "gender" | "level" | "age" | "division" | "weight_graduation" | "other"

export const ARENA_CATEGORY_DIMENSIONS: {
  value: ArenaCategoryDimension
  label: string
}[] = [
  { value: "gender", label: "Gênero" },
  { value: "level", label: "Nível" },
  { value: "age", label: "Faixa etária" },
  { value: "division", label: "Divisão / Série" },
  { value: "weight_graduation", label: "Peso / Graduação / Classe" },
  { value: "other", label: "Outras" },
]

/** Colunas de classificação editorial adicionadas em news_articles (3.5-C) */
export interface NewsArticleClassification {
  area: string
  age_category: string
  gender: string
  level: string
  division: string | null
  country: string | null
  state: string | null
  city: string | null
  region: string | null
  competition: string | null
  team_name: string | null
  content_type: string | null
}
