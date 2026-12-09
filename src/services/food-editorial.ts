// GOPLAY FOOD SPORT — F3: serviço da área editorial real.
// Lê notícias de nutrição do hub editorial food_sport (tabela news_articles,
// colunas aditivas food_*) via RPC food_editorial_feed — que SÓ retorna
// status 'published' + food_relevance 'principal': nenhum artigo da Arena Go
// entra aqui (filtro editorial_hub = 'food_sport') e nada em análise/aprovado
// não publicado aparece.
// Sem dados fictícios: se o RPC devolve vazio, a tela mostra estado vazio.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { supabase } from "@/lib/supabase/client"

// As 16 categorias editoriais autorizadas pela usuária (F3, verbatim).
export const FOOD_EDITORIAL_CATEGORIES: string[] = [
  "Nutrição Esportiva",
  "Alimentação Pré-Treino",
  "Alimentação Pós-Treino",
  "Hidratação",
  "Recuperação Muscular",
  "Proteínas",
  "Carboidratos e Energia",
  "Vitaminas e Minerais",
  "Alimentação Saudável",
  "Receitas",
  "Alimentação Vegetariana e Vegana",
  "Hipertrofia e Desempenho",
  "Nutrição para Atletas Veteranos",
  "Nutrição na Infância e Adolescência no Esporte",
  "Ciência e Pesquisas",
  "Saúde e Bem-Estar",
]

// Tipos editoriais autorizados (F3, verbatim).
export const FOOD_EDITORIAL_TYPES: string[] = [
  "Notícia",
  "Artigo científico",
  "Pesquisa",
  "Informação institucional",
  "Receita",
  "Conteúdo educativo",
  "Opinião profissional",
  "Experiência pessoal",
]

// Estados do fluxo editorial (exibidos na moderação admin).
export const FOOD_EDITORIAL_STATUSES: string[] = [
  "Recebido",
  "Em análise",
  "Aprovado",
  "Publicado",
  "Rejeitado",
  "Arquivado",
]

export interface FoodEditorialItem {
  id: string
  title: string
  summary: string | null
  image_url: string | null
  source_name: string | null
  source_url: string | null
  author: string | null
  published_at: string | null
  food_categories: string[] | null
  food_editorial_type: string | null
  food_sports: string[] | null
  sport: string | null
}

export interface FoodEditorialPage {
  items: FoodEditorialItem[]
  hasMore: boolean
}

export const FOOD_EDITORIAL_PAGE_SIZE = 12

interface RawRpcRow {
  id?: unknown
  title?: unknown
  summary?: unknown
  image_url?: unknown
  source_name?: unknown
  source_url?: unknown
  author?: unknown
  published_at?: unknown
  food_categories?: unknown
  food_editorial_type?: unknown
  food_sports?: unknown
  sport?: unknown
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null
}

function asStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const out = value.filter((v): v is string => typeof v === "string")
  return out.length > 0 ? out : null
}

function asDate(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

function mapRow(row: RawRpcRow): FoodEditorialItem {
  return {
    id: typeof row.id === "string" ? row.id : "",
    title: asString(row.title) ?? "Sem título",
    summary: asString(row.summary),
    image_url: asString(row.image_url),
    source_name: asString(row.source_name),
    source_url: asString(row.source_url),
    author: asString(row.author),
    published_at: asDate(row.published_at),
    food_categories: asStringArray(row.food_categories),
    food_editorial_type: asString(row.food_editorial_type),
    food_sports: asStringArray(row.food_sports),
    sport: asString(row.sport),
  }
}

export interface FoodEditorialQuery {
  categories?: string[] | null
  sport?: string | null
  search?: string | null
  offset?: number
}

/** Busca uma página do feed editorial público (só 'published' + 'principal'). */
export async function fetchFoodEditorial(
  query: FoodEditorialQuery,
): Promise<FoodEditorialPage> {
  const limit = FOOD_EDITORIAL_PAGE_SIZE
  const offset = Math.max(query.offset ?? 0, 0)

  const { data, error } = await supabase.rpc("food_editorial_feed", {
    p_categories:
      query.categories && query.categories.length > 0 ? query.categories : null,
    p_sport: query.sport || null,
    p_search:
      query.search && query.search.trim() !== "" ? query.search.trim() : null,
    p_offset: offset,
    p_limit: limit + 1, // +1 para detectar hasMore sem contar o total
  })

  if (error) throw new Error(error.message)

  const rows = Array.isArray(data) ? data as RawRpcRow[] : []
  const items = rows.slice(0, limit).map(mapRow)
  return { items, hasMore: rows.length > limit }
}
