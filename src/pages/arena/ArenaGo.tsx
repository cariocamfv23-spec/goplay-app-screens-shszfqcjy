// Arena Go — portal editorial (rota /arena). Etapa 3.5-C "Arena Go Global".
// Orquestrador enxuto: abas World/Amateur com classificação editorial real
// (arena-taxonomy), Onde Assistir (arena_broadcasts) e detalhe do artigo.
import { useState, useMemo, useEffect, useCallback } from "react"
import { arenaService } from "@/services/arena"
import { arenaTaxonomyService } from "@/services/arena-taxonomy"
import type { NewsArticle, ArenaSport, ArenaBroadcast } from "@/types/arena"
import { ArenaHeader, type ArenaTabArea } from "@/pages/arena/ArenaHeader"
import { ClassifiedNews } from "@/pages/arena/ClassifiedNews"
import { ArticleDetail } from "@/pages/arena/ArticleDetail"
import { ArenaBroadcastsSection } from "@/pages/arena/ArenaBroadcastsSection"

const ALL = "all"

export default function ArenaGo() {
  const [area, setArea] = useState<ArenaTabArea>("World")
  const [search, setSearch] = useState("")
  const [activeSport, setActiveSport] = useState(ALL)
  const [gender, setGender] = useState(ALL)
  const [ageCategory, setAgeCategory] = useState(ALL)
  const [level, setLevel] = useState(ALL)
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null,
  )

  // Estado real do Supabase
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [sports, setSports] = useState<ArenaSport[]>([])
  const [broadcasts, setBroadcasts] = useState<ArenaBroadcast[]>([])
  const [broadcastsLoading, setBroadcastsLoading] = useState(true)
  const [broadcastsError, setBroadcastsError] = useState<string | null>(null)
  const [facets, setFacets] = useState<{
    genders: string[]
    ageCategories: string[]
    levels: string[]
  }>({ genders: [], ageCategories: [], levels: [] })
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
    if (!facetsRes.error) setFacets(facetsRes.data)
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

  const areaArticles = useMemo(() => {
    const q = search.toLowerCase().trim()
    const filtered = classifiedArticles.filter((article) => {
      const x = article as unknown as {
        gender?: string | null
        age_category?: string | null
        level?: string | null
      }
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.source_name.toLowerCase().includes(q) ||
        article.sport.toLowerCase().includes(q) ||
        (article.regional_scope &&
          article.regional_scope.toLowerCase().includes(q))
      const matchesSport =
        activeSport === ALL ||
        (article.sport &&
          article.sport.toLowerCase().includes(activeSport.toLowerCase()))
      const matchesGender = gender === ALL || x.gender === gender
      const matchesAge = ageCategory === ALL || x.age_category === ageCategory
      const matchesLevel = level === ALL || x.level === level
      return (
        matchesSearch &&
        matchesSport &&
        matchesGender &&
        matchesAge &&
        matchesLevel
      )
    })

    return filtered.sort((a, b) => {
      if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
        return a.is_featured ? -1 : 1
      }
      const timeA = a.published_at ? new Date(a.published_at).getTime() : 0
      return (b.published_at ? new Date(b.published_at).getTime() : 0) - timeA
    })
  }, [classifiedArticles, search, activeSport, gender, ageCategory, level])

  const selectedArticle = articles.find((a) => a.id === selectedArticleId)

  const resetFilters = useCallback(() => {
    setActiveSport(ALL)
    setGender(ALL)
    setAgeCategory(ALL)
    setLevel(ALL)
  }, [])

  const changeArea = useCallback(
    (next: ArenaTabArea) => {
      setArea(next)
      resetFilters()
      setSelectedArticleId(null)
    },
    [resetFilters],
  )

  if (selectedArticle) {
    return (
      <ArticleDetail
        article={selectedArticle}
        onBack={() => setSelectedArticleId(null)}
      />
    )
  }

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-background pb-24 animate-in fade-in duration-500">
      <ArenaHeader
        activeArea={area}
        onAreaChange={changeArea}
        search={search}
        onSearchChange={setSearch}
        sports={sports}
        activeSport={activeSport}
        onSportChange={setActiveSport}
        lastRefreshedAt={lastRefreshedAt}
        loading={loading}
        onRefresh={loadPortal}
      />

      <div className="px-5 pt-6 space-y-6">
        <ClassifiedNews
          area={area}
          articles={areaArticles}
          sports={sports}
          facets={facets}
          loading={loading}
          error={error}
          activeSport={activeSport}
          onSportChange={setActiveSport}
          gender={gender}
          onGenderChange={setGender}
          ageCategory={ageCategory}
          onAgeCategoryChange={setAgeCategory}
          level={level}
          onLevelChange={setLevel}
          onOpenArticle={(a) => setSelectedArticleId(a.id)}
          onClearFilters={resetFilters}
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
