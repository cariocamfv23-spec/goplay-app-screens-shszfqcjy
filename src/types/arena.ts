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
  category: NewsCategory | string
  sport: NewsSport | string
  source_name: string
  source_url: string | null
  canonical_url?: string | null
  dedupe_hash?: string | null
  raw_guid?: string | null
  source_id?: string | null
  author: string
  broadcaster?: string | null
  event_date?: string | null
  event_time?: string | null
  status: NewsArticleStatus
  is_featured: boolean
  is_regional?: boolean
  regional_scope?: string | null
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
  auto_publish: boolean
  last_fetched_at?: string | null
  last_status?: string | null
  last_error?: string | null
  consecutive_errors?: number
  created_at: string
  updated_at: string
}

export interface IngestionRunReport {
  runId: string
  startedAt: string
  completedAt?: string
  durationMs?: number
  status: string
  totalSources: number
  successfulSources: number
  failedSources: number
  itemsCollected: number
  itemsPublished: number
  itemsDrafted: number
  itemsDuplicated: number
  errorsSummary?: Array<{
    source: string
    error: string
    time: string
  }>
}

export interface NewsIngestionRun {
  id: string
  triggered_by: string
  status: "running" | "completed" | "partial" | "failed"
  started_at: string
  completed_at: string | null
  duration_ms: number | null
  total_sources: number
  successful_sources: number
  failed_sources: number
  items_collected: number
  items_published: number
  items_drafted: number
  items_duplicated: number
  errors_summary: Array<{
    source: string
    error: string
    time: string
  }>
  created_at: string
}

export interface IngestionStatusSummary {
  last_run_id: string | null
  last_run_status: string | null
  last_run_started_at: string | null
  last_run_completed_at: string | null
  last_run_collected: number | null
  last_run_published: number | null
  last_run_errors: unknown
  active_sources_count: number
  auto_publish_sources_count: number
  total_published_articles: number
  total_draft_articles: number
  ingestion_frequency_hours: number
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
  auto_publish?: boolean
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
