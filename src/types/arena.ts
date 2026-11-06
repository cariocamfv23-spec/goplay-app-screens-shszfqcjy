export type NewsCategory = "Futebol" | "Basquete" | "MMA" | "Tênis" | "Surfe" | "eSports" | "Corrida" | "Geral"

export type NewsSport = "Futebol" | "Basquete" | "MMA" | "Tênis" | "Surfe" | "eSports" | "Corrida" | "Vôlei" | "Automobilismo" | "Natação" | "Outros"

export type NewsArticleStatus = "draft" | "published" | "archived"

export type NewsSourceType = "rss" | "api" | "manual"

export interface NewsArticle {
  id: string
  title: string
  summary: string
  content: string
  image_url: string | null
  category: NewsCategory
  sport: NewsSport
  source_name: string
  source_url: string | null
  author: string
  broadcaster?: string | null
  event_date?: string | null
  event_time?: string | null
  status: NewsArticleStatus
  is_featured: boolean
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface NewsSource {
  id: string
  name: string
  source_type: NewsSourceType
  feed_url: string | null
  sport_categories: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface NewsArticleInput {
  title: string
  summary: string
  content?: string
  image_url?: string | null
  category: NewsCategory
  sport: NewsSport
  source_name: string
  source_url?: string | null
  author?: string
  broadcaster?: string | null
  event_date?: string | null
  event_time?: string | null
  status?: NewsArticleStatus
  is_featured?: boolean
  published_at?: string | null
}

export interface NewsSourceInput {
  name: string
  source_type: NewsSourceType
  feed_url?: string | null
  sport_categories?: string[]
  is_active?: boolean
}

export const ARENA_CATEGORIES: NewsCategory[] = [
  "Futebol",
  "Basquete",
  "MMA",
  "Tênis",
  "Surfe",
  "eSports",
  "Corrida",
  "Geral",
]

export const ARENA_SPORTS: NewsSport[] = [
  "Futebol",
  "Basquete",
  "MMA",
  "Tênis",
  "Surfe",
  "eSports",
  "Corrida",
  "Vôlei",
  "Automobilismo",
  "Natação",
  "Outros",
]

export const ARENA_STATUSES: {
  value: NewsArticleStatus
  label: string
}[] = [
  { value: "draft", label: "Rascunho" },
  { value: "published", label: "Publicado" },
  { value: "archived", label: "Arquivado" },
]

export const ARENA_SOURCE_TYPES: {
  value: NewsSourceType
  label: string
}[] = [
  { value: "manual", label: "Manual (Redação)" },
  { value: "rss", label: "Feed RSS" },
  { value: "api", label: "API Esportiva" },
]
