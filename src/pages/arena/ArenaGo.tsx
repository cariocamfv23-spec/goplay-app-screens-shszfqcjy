// Arena Go — portal editorial (rota /arena). Etapa 3.7-B: abas World / Amateur
// / "A classificar" refletindo a taxonomia REAL do banco (454 publicadas =
// 298 World + 9 Amateur + 147 sem área), janela por fonte correta e detalhe
// do artigo (inclusive via deep-link ?article=, usado pelos destaques da home).
import { useState, useMemo, useEffect, useCallback } from "react"
import { useSearchParams } from "react-router-dom"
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
import ArenaCompetitionsSection from "@/pages/arena/ArenaCompetitionsSection"
import { OrganizerEntryCard } from "@/pages/arena/OrganizerEntryCard"
import { OpportunityEntryCard } from "@/pages/arena/OpportunityEntryCard"
import { cn } from "@/lib/utils"
import { UNCLASSIFIED } from "@/types/arena-taxonomy"

const ALL = "all"

export type ArenaArea = "World" | "Amateur" | "Unclassified"

export default function ArenaGo() {
  const [area, setArea] = useState<ArenaArea>("World")
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<ClassifiedFiltersState>(
    EMPTY_CLASSIFIED_FILTERS,
  )
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null,
  )

  // Estado real do Supabase
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [areaCounts, setAreaCounts] = useState<Record<ArenaArea, number>>({
    World: 0,
    Amateur: 0,
    Unclassified: 0,
  })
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
    // 3.7-B — cada área busca seus artigos com consulta PRÓPRIA (limit por
    // área), e o indicador da aba usa getAreaCounts: MESMA consulta/critério
    // dos resultados exibidos (status published), nunca um número decorativo.
    // "A classificar" também tem consulta própria (artigos published sem
    // area = World/Amateur) — antes os 147 artigos sem classificação ficavam
    // invisíveis nas duas abas.
    const [worldRes, amateurRes, unclassRes, countsRes, sportsRes, facetsRes] =
      await Promise.all([
        arenaTaxonomyService.getClassifiedArticles({
          area: "World",
          limit: 120,
        }),
        arenaTaxonomyService.getClassifiedArticles({
          area: "Amateur",
          limit: 120,
        }),
        arenaTaxonomyService.getUnclassifiedArticles({ limit: 120 }),
        arenaTaxonomyService.getAreaCounts(),
        arenaService.getSports(),
        arenaTaxonomyService.getFacetOptions(),
      ])
    const merged = [...worldRes.data, ...amateurRes.data, ...unclassRes.data]
    const firstError =
      worldRes.error || amateurRes.error || unclassRes.error || countsRes.error
    if (firstError) setError(firstError)
    else {
      setArticles(merged)
      setLastRefreshedAt(new Date())
    }
    // Indicador da aba = resultado da MESMA consulta de listagem (published);
    // se a contagem falhou, cai no total mesclado em vez de exibir 0 falso.
    setAreaCounts(
      countsRes.data ?? {
        World: worldRes.data.length,
        Amateur: amateurRes.data.length,
        Unclassified: unclassRes.data.length,
      },
    )
    if (countsRes.error) console.warn("[arena] areaCounts:", countsRes.error)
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

  // Deep-link dos destaques da home: ?article=<id> abre o detalhe; ao voltar,
  // o parâmetro é limpo para que um segundo clique no mesmo destaque funcione.
  useEffect(() => {
    const articleId = searchParams.get("article")
    if (articleId) {
      setSelectedArticleId(articleId)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const classifiedArticles = useMemo(() => {
    // Filtro de área estrito por aba; "A classificar" = tudo fora de World/Amateur.
    return articles.filter((a) => {
      const x = a as unknown as { area?: string | null }
      if (area === "Unclassified") {
        return x.area !== "World" && x.area !== "Amateur"
      }
      return x.area === area
    })
  }, [articles, area])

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
        region?: string | null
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
      // 3.7.3: região geográfica — mesmo critério exato do painel (valor
      // literal da coluna region; "Todas as regiões" = ALL, não filtra).
      const matchesRegion =
        filters.region === ALL || x.region === filters.region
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
        matchesRegion &&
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

  const changeArea = useCallback((next: ArenaArea) => {
    setArea(next)
    setFilters(EMPTY_CLASSIFIED_FILTERS)
    setSelectedArticleId(null)
  }, [])

  const closeArticle = useCallback(() => {
    setSelectedArticleId(null)
    setSearchParams({}, { replace: true })
  }, [setSearchParams])

  if (selectedArticle) {
    return <ArticleDetail article={selectedArticle} onBack={closeArticle} />
  }

  const tone: "world" | "amateur" = area === "Amateur" ? "amateur" : "world"
  const theme =
    area === "World"
      ? "min-h-dvh pb-24 bg-gradient-to-b from-zinc-950 via-zinc-950 to-purple-950/60 text-zinc-100"
      : area === "Amateur"
        ? "min-h-dvh pb-24 bg-gradient-to-b from-sky-50 via-white to-emerald-50 text-emerald-950"
        : "min-h-dvh pb-24 bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-100"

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
          unclassifiedCount={areaCounts.Unclassified}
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

        {area === "Amateur" && <ArenaCompetitionsSection />}

        <OrganizerEntryCard area={area} />

        {/* Central de Oportunidades — visível apenas para organizador apto
            (porta canSubmit do serviço; usuários comuns/visitantes não veem). */}
        <OpportunityEntryCard />

        <ArenaBroadcastsSection
          broadcasts={broadcasts}
          loading={broadcastsLoading}
          error={broadcastsError}
        />
      </div>
    </div>
  )
}
