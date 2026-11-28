// Arena Go — portal editorial (rota /arena). Etapa 3.5-C "Arena Go Global".
// Orquestrador enxuto: abas World/Amateur com classificação editorial real
// (arena-taxonomy), Onde Assistir (arena_broadcasts) e detalhe do artigo.
import { useState, useMemo, useEffect, useCallback } from "react"
import { arenaService } from "@/services/arena"
import { arenaTaxonomyService } from "@/services/arena-taxonomy"
import type { NewsArticle, ArenaSport, ArenaBroadcast } from "@/types/arena"
import { ArenaHero } from "@/pages/arena/ArenaHero"
import {
  ClassifiedFiltersPanel,
  EMPTY_CLASSIFIED_FILTERS,
  type ClassifiedFiltersState,
} from "@/pages/arena/ClassifiedFiltersPanel"
import {
  EMPTY_FACET_OPTIONS,
  withFacetDefaults,
  type FacetOptions,
} from "@/pages/arena/classified-filters-types"
import { ClassifiedNews } from "@/pages/arena/ClassifiedNews"
import { ArticleDetail } from "@/pages/arena/ArticleDetail"
import { ArenaBroadcastsSection } from "@/pages/arena/ArenaBroadcastsSection"
import { cn } from "@/lib/utils"
import { UNCLASSIFIED } from "@/types/arena-taxonomy"

const ALL = "all"

export default function ArenaGo() {
  const [area, setArea] = useState<"World" | "Amateur">("World")
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<ClassifiedFiltersState>(
    EMPTY_CLASSIFIED_FILTERS,
  )
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null,
  )

  // Estado real do Supabase
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [sports, setSports] = useState<ArenaSport[]>([])
  const [broadcasts, setBroadcasts] = useState<ArenaBroadcast[]>([])
  const [broadcastsLoading, setBroadcastsLoading] = useState(true)
  const [broadcastsError, setBroadcastsError] = useState<string | null>(null)
  const [facets, setFacets] = useState<FacetOptions>(EMPTY_FACET_OPTIONS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date())

  const loadPortal = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [articlesRes, sportsRes, facetsRes] = await Promise.all([
      arenaTaxonomyService.getClassifiedArticles(),
      arenaService.getSports(),
      arenaTaxonomyService.getFacetOptions(),
    ])
    if (articlesRes.error) setError(articlesRes.error)
    else {
      setArticles(articlesRes.data)
      setLastRefreshedAt(new Date())
    }
    if (sportsRes.data.length > 0) setSports(sportsRes.data)
    // Sempre normaliza: garante que nenhum campo do FacetOptions fique undefined
    // (correção do crash "facets.sports is not iterable").
    setFacets(withFacetDefaults(facetsRes.data))
    setLoading(false)
  }, [])

  const loadBroadcasts = useCallback(async () => {
    setBroadcastsLoading(true)
    setBroadcastsError(null)
    const { data, error: err } = await arenaService.getBroadcasts()
    if (err) {
      setBroadcastsError(err)
    } else {
      setBroadcasts(data)
    }
    setBroadcastsLoading(false)
  }, [])

  useEffect(() => {
    void loadPortal()
    void loadBroadcasts()
  }, [loadPortal, loadBroadcasts])

  const classifiedArticles = useMemo(() => {
    // Area strict: article.area must match the tab exactly.
    return articles.filter((a) => {
      const x = a as unknown as { area?: string | null }
      return x.area === area
    })
  }, [articles, area])

  // Contagem real por área (dados do banco) para os cartões de acesso rápido.
  const areaCounts = useMemo(() => {
    const counts: Record<"World" | "Amateur", number> = {
      World: 0,
      Amateur: 0,
    }
    for (const a of articles) {
      const x = a as unknown as { area?: string | null }
      if (x.area === "World") counts.World++
      else if (x.area === "Amateur") counts.Amateur++
    }
    return counts
  }, [articles])

  const areaArticles = useMemo(() => {
    const q = search.toLowerCase().trim()
    const filtered = classifiedArticles.filter((article) => {
      const x = article as unknown as {
        gender?: string | null
        age_category?: string | null
        level?: string | null
        division?: string | null
        competition?: string | null
        country?: string | null
        state?: string | null
        city?: string | null
      }
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.source_name.toLowerCase().includes(q) ||
        article.sport.toLowerCase().includes(q) ||
        (article.regional_scope &&
          article.regional_scope.toLowerCase().includes(q))
      // Modalidade: valor do filtro é slug OU nome; compara pelo nome normalizado
      const matchesSport =
        filters.sport === ALL ||
        (article.sport &&
          (article.sport === filters.sport ||
            article.sport.toLowerCase().includes(filters.sport.toLowerCase())))
      const matchesGender =
        filters.gender === ALL ||
        (Boolean(x.gender) &&
          x.gender !== UNCLASSIFIED &&
          x.gender === filters.gender)
      const matchesAge =
        filters.ageCategory === ALL ||
        (Boolean(x.age_category) &&
          x.age_category !== UNCLASSIFIED &&
          x.age_category === filters.ageCategory)
      const matchesLevel =
        filters.level === ALL ||
        (Boolean(x.level) &&
          x.level !== UNCLASSIFIED &&
          x.level === filters.level)
      const matchesDivision =
        filters.division === ALL || x.division === filters.division
      const matchesCompetition =
        filters.competition === ALL || x.competition === filters.competition
      const matchesCountry =
        filters.country === ALL || x.country === filters.country
      const matchesState = filters.state === ALL || x.state === filters.state
      const matchesCity = filters.city === ALL || x.city === filters.city
      return (
        matchesSearch &&
        matchesSport &&
        matchesGender &&
        matchesAge &&
        matchesLevel &&
        matchesDivision &&
        matchesCompetition &&
        matchesCountry &&
        matchesState &&
        matchesCity
      )
    })

    return filtered.sort((a, b) => {
      if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
        return a.is_featured ? -1 : 1
      }
      const timeA = a.published_at ? new Date(a.published_at).getTime() : 0
      return (b.published_at ? new Date(b.published_at).getTime() : 0) - timeA
    })
  }, [classifiedArticles, search, filters])

  const selectedArticle = articles.find((a) => a.id === selectedArticleId)

  const resetFilters = useCallback(() => {
    setFilters(EMPTY_CLASSIFIED_FILTERS)
  }, [])

  const changeArea = useCallback((next: "World" | "Amateur") => {
    setArea(next)
    setFilters(EMPTY_CLASSIFIED_FILTERS)
    setSelectedArticleId(null)
  }, [])

  if (selectedArticle) {
    return (
      <ArticleDetail
        article={selectedArticle}
        onBack={() => setSelectedArticleId(null)}
      />
    )
  }

  const tone = area === "World" ? "world" : "amateur"
  const theme =
    tone === "world"
      ? "min-h-dvh pb-24 bg-gradient-to-b from-zinc-950 via-zinc-950 to-purple-950/60 text-zinc-100"
      : "min-h-dvh pb-24 bg-gradient-to-b from-sky-50 via-white to-emerald-50 text-emerald-950"

  return (
    <div className={cn("animate-in fade-in duration-500", theme)}>
      <div className="px-5 pt-6 max-w-6xl mx-auto">
        <ArenaHero
          activeArea={area}
          onAreaChange={changeArea}
          search={search}
          onSearchChange={setSearch}
          lastRefreshedAt={lastRefreshedAt}
          loading={loading}
          onRefresh={loadPortal}
          worldCount={areaCounts.World}
          amateurCount={areaCounts.Amateur}
        />
      </div>

      <div className="px-5 pt-6 max-w-6xl mx-auto space-y-6">
        <ClassifiedFiltersPanel
          area={area}
          sports={sports}
          facets={facets}
          filters={filters}
          resultCount={areaArticles.length}
          onChange={setFilters}
          onClear={resetFilters}
        />

        <ClassifiedNews
          area={area}
          articles={areaArticles}
          loading={loading}
          error={error}
          onOpenArticle={(a) => setSelectedArticleId(a.id)}
          onRetry={loadPortal}
        />

        <ArenaBroadcastsSection
          broadcasts={broadcasts}
          loading={broadcastsLoading}
          error={broadcastsError}
        />
      </div>
    </div>
  )
}
