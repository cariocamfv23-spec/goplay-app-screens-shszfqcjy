// Arena Go 3.5-C: serviço da taxonomia de categorias e da leitura classificada de notícias.
// Tudo vem do banco (arena_categories + colunas de classificação em news_articles).
import { supabase } from "@/lib/supabase/client"
import { errMessage } from "@/services/arena-utils"
import type {
  ArenaCategory,
  ArenaCategoryDimension,
  NewsArticleClassification,
} from "@/types/arena-taxonomy"
import {
  EMPTY_FACET_OPTIONS,
  withFacetDefaults,
  type FacetOptions,
} from "@/pages/arena/classified-filters-types"
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"
import type { NewsArticle } from "@/types/arena"

export const arenaTaxonomyService = {
  async listCategories(opts?: {
    dimension?: ArenaCategoryDimension
    sportSlug?: string
    includeInactive?: boolean
  }): Promise<{
    data: ArenaCategory[]
    error: string | null
  }> {
    try {
      let query = supabase.from("arena_categories").select("*")
      if (!opts?.includeInactive) query = query.eq("is_active", true)
      if (opts?.dimension) query = query.eq("dimension", opts.dimension)
      if (opts?.sportSlug) query = query.eq("sport_slug", opts.sportSlug)
      const { data, error } = await query.order("dimension").order("sort_order")
      if (error) return { data: [], error: errMessage(error) }
      return { data: (data || []) as unknown as ArenaCategory[], error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async createCategory(input: {
    dimension: string
    value: string
    label: string
    description?: string | null
    sport_slug?: string | null
    applies_to_area?: string | null
    classification_source?: string
    sort_order?: number
  }): Promise<{
    data: ArenaCategory | null
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("arena_categories")
        .insert(input as never)
        .select()
        .single()
      if (error) return { data: null, error: errMessage(error) }
      return { data: data as unknown as ArenaCategory, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async updateCategory(
    id: string,
    input: Partial<{
      dimension: string
      value: string
      label: string
      description: string | null
      sport_slug: string | null
      applies_to_area: string | null
      classification_source: string
      is_active: boolean
      sort_order: number
    }>,
  ): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("arena_categories")
        .update(input as never)
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  async deleteCategory(id: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("arena_categories")
        .delete()
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  /**
   * Notícias publicadas com os filtros combináveis da 3.5-C.
   * Filtros só são aplicados quando o valor foi de fato informado pela fonte
   * ("A classificar" / "Não informado" nunca entram em nenhuma faceta).
   */
  /**
   * Contagem real por área editorial (World/Amateur) — MESMA consulta e
   * MESMOS critérios de getClassifiedArticles (status published), para o
   * indicador da aba nunca divergir dos resultados exibidos.
   */
  async getAreaCounts(): Promise<{
    data: Record<"World" | "Amateur" | "Unclassified", number>
    error: string | null
  }> {
    try {
      // 3.7-B: contagem inclui a área "Unclassified" (artigos published sem
      // área), espelhando as TRÊS abas do portal — mesma consulta/critério.
      const { data, error } = await supabase
        .from("news_articles")
        .select("area")
        .eq("status", "published")
      if (error)
        return {
          data: { World: 0, Amateur: 0, Unclassified: 0 },
          error: errMessage(error),
        }
      const counts: Record<"World" | "Amateur" | "Unclassified", number> = {
        World: 0,
        Amateur: 0,
        Unclassified: 0,
      }
      for (const raw of data || []) {
        const area = (raw as { area?: string | null }).area
        if (area === "World") counts.World++
        else if (area === "Amateur") counts.Amateur++
        else counts.Unclassified++
      }
      return { data: counts, error: null }
    } catch (err) {
      return {
        data: { World: 0, Amateur: 0, Unclassified: 0 },
        error: errMessage(err),
      }
    }
  },

  /**
   * 3.7-B: artigos publicados SEM classificação de área (nem World nem
   * Amateur) — a terceira aba "A classificar" do portal. Mesmos critérios
   * de getClassifiedArticles (status published, ordenação por published_at).
   */
  async getUnclassifiedArticles(filters?: { limit?: number }): Promise<{
    data: NewsArticle[]
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_articles")
        .select("*")
        .eq("status", "published")
        .not("area", "in", '("World","Amateur")')
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(filters?.limit ?? 120)
      if (error) return { data: [], error: errMessage(error) }
      return { data: (data || []) as unknown as NewsArticle[], error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async getClassifiedArticles(filters?: {
    area?: string
    sport?: string
    gender?: string
    ageCategory?: string
    level?: string
    country?: string
    state?: string
    city?: string
    competition?: string
    period?: "7d" | "30d" | "all"
    search?: string
    limit?: number
  }): Promise<{
    data: NewsArticle[]
    error: string | null
  }> {
    try {
      let query = supabase
        .from("news_articles")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })

      if (filters?.area && filters.area !== "all") {
        query = query.eq("area", filters.area)
      }
      if (filters?.sport && filters.sport !== "all") {
        query = query.eq("sport", filters.sport)
      }
      if (filters?.gender && filters.gender !== "all") {
        query = query.eq("gender", filters.gender)
      }
      if (filters?.ageCategory && filters.ageCategory !== "all") {
        query = query.eq("age_category", filters.ageCategory)
      }
      if (filters?.level && filters.level !== "all") {
        query = query.eq("level", filters.level)
      }
      if (filters?.country && filters.country !== "all") {
        query = query.eq("country", filters.country)
      }
      if (filters?.state && filters.state !== "all") {
        query = query.eq("state", filters.state)
      }
      if (filters?.city && filters.city !== "all") {
        query = query.eq("city", filters.city)
      }
      if (filters?.competition && filters.competition !== "all") {
        query = query.eq("competition", filters.competition)
      }
      if (filters?.period && filters.period !== "all") {
        const days = filters.period === "7d" ? 7 : 30
        const since = new Date(
          Date.now() - days * 24 * 60 * 60 * 1000,
        ).toISOString()
        query = query.gte("published_at", since)
      }

      if (filters?.search && filters.search.trim()) {
        // Busca no servidor (ilike) — o limit não corta resultados válidos
        const term = `%${filters.search.trim()}%`
        query = query.or(
          `title.ilike.${term},summary.ilike.${term},source_name.ilike.${term}`,
        )
      }

      // 3.7 — causa raiz da aba Amateur vazia: um limit GLOBAL de 60 por
      // recência deixava os artigos Amateur (mais antigos) fora do payload
      // antes de qualquer filtro de área. O limit agora é POR ÁREA: quando a
      // chamada especifica area, ele se aplica dentro dela (World 120 /
      // Amateur 120 no portal); sem area, usa o valor pedido.
      const perAreaLimit =
        filters?.area && filters.area !== "all"
          ? (filters?.limit ?? 120)
          : (filters?.limit ?? 60)
      const { data, error } = await query.limit(perAreaLimit)
      if (error) return { data: [], error: errMessage(error) }
      return { data: (data || []) as unknown as NewsArticle[], error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  /** Indicadores reais para o painel (World vs Amateur, gênero, modalidade, faixa etária) */
  async getAdminIndicators(): Promise<{
    data: {
      total: number
      byArea: Record<string, number>
      byGender: Record<string, number>
      bySport: Record<string, number>
      byAgeCategory: Record<string, number>
      byLevel: Record<string, number>
      pendingApproval: number
      sourcesWithErrors: number
      activeSources: number
      lastRunAt: string | null
      lastRunStatus: string | null
    } | null
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_articles")
        .select(
          "id, area, gender, sport, age_category, level, status, source_id, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(1000)
      if (error) return { data: null, error: errMessage(error) }

      const byArea: Record<string, number> = {}
      const byGender: Record<string, number> = {}
      const bySport: Record<string, number> = {}
      const byAge: Record<string, number> = {}
      const byLevel: Record<string, number> = {}
      let pendingApproval = 0
      for (const raw of data || []) {
        const a = raw as unknown as NewsArticle & NewsArticleClassification
        byArea[a.area] = (byArea[a.area] || 0) + 1
        byGender[a.gender] = (byGender[a.gender] || 0) + 1
        bySport[a.sport] = (bySport[a.sport] || 0) + 1
        byAge[a.age_category] = (byAge[a.age_category] || 0) + 1
        byLevel[a.level] = (byLevel[a.level] || 0) + 1
        if (a.status === "draft") pendingApproval++
      }

      const { count: sourcesWithErrors } = await supabase
        .from("news_sources")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true)
        .not("last_error", "is", null)
      const { count: activeSources } = await supabase
        .from("news_sources")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true)

      const { data: lastRun } = await supabase
        .from("news_source_runs")
        .select("fetched_at, status")
        .order("fetched_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      return {
        data: {
          total: (data || []).length,
          byArea,
          byGender,
          bySport,
          byAgeCategory: byAge,
          byLevel,
          pendingApproval,
          sourcesWithErrors: sourcesWithErrors || 0,
          activeSources: activeSources || 0,
          lastRunAt: lastRun?.fetched_at ?? null,
          lastRunStatus: lastRun?.status ?? null,
        },
        error: null,
      }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  /**
   * Facetas reais disponíveis (distinct dos artigos publicados) — alimenta os
   * filtros combináveis da página /arena. "A classificar" / "Não informado"
   * NUNCA entram como opção de faceta (honestidade editorial).
   *
   * Contrato (correção do crash "facets.sports is not iterable"): o objeto
   * retornado contém SEMPRE todos os 12 arrays de FacetOptions, inclusive
   * quando a query falha — nenhum campo fica undefined.
   */
  async getFacetOptions(): Promise<{
    data: FacetOptions
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_articles")
        .select(
          "sport, area, gender, age_category, level, division, country, state, city, region, competition",
        )
        .eq("status", "published")
        .limit(2000)
      if (error) return { data: EMPTY_FACET_OPTIONS, error: errMessage(error) }

      const sports = new Set<string>()
      const areas = new Set<string>()
      const genders = new Set<string>()
      const ageCategories = new Set<string>()
      const levels = new Set<string>()
      const divisions = new Set<string>()
      const countries = new Set<string>()
      const states = new Set<string>()
      const cities = new Set<string>()
      const regions = new Set<string>()
      const competitions = new Set<string>()
      for (const raw of data || []) {
        const a = raw as unknown as NewsArticleClassification & {
          sport?: string | null
          area?: string | null
          division?: string | null
        }
        if (a.sport) sports.add(a.sport)
        // Área só entra como faceta quando classificada ("A classificar" nunca).
        if (a.area && a.area !== UNCLASSIFIED) areas.add(a.area)
        if (a.gender && a.gender !== GENDER_NOT_INFORMED) genders.add(a.gender)
        if (a.age_category && a.age_category !== UNCLASSIFIED)
          ageCategories.add(a.age_category)
        if (a.level && a.level !== UNCLASSIFIED) levels.add(a.level)
        if (a.division) divisions.add(a.division)
        if (a.country) countries.add(a.country)
        if (a.state) states.add(a.state)
        if (a.city) cities.add(a.city)
        // 3.7.3: região geográfica (Sudeste, Baixada Santista, Grande ABC…).
        // NUNCA valores editoriais genéricos ("Brasil"/"Global" — não são
        // regiões filtráveis; "A classificar" nem chega aqui).
        if (
          a.region &&
          a.region !== UNCLASSIFIED &&
          a.region !== "Brasil" &&
          a.region !== "Global"
        )
          regions.add(a.region)
        if (a.competition) competitions.add(a.competition)
      }
      const sorted = (set: Set<string>): string[] =>
        Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"))
      return {
        data: withFacetDefaults({
          sports: sorted(sports),
          areas: sorted(areas),
          genders: sorted(genders),
          ageCategories: sorted(ageCategories),
          levels: sorted(levels),
          divisions: sorted(divisions),
          countries: sorted(countries),
          states: sorted(states),
          cities: sorted(cities),
          region: sorted(regions),
          competitions: sorted(competitions),
        }),
        error: null,
      }
    } catch (err) {
      return { data: EMPTY_FACET_OPTIONS, error: errMessage(err) }
    }
  },
}

// Reexportar conveniências de classificação (usadas pelo painel e pela página)
export { UNCLASSIFIED, GENDER_NOT_INFORMED }
