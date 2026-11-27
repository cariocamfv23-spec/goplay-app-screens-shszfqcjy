import { useState, useMemo, useEffect, useCallback } from "react"
import {
  Calendar,
  Tv,
  Search,
  ExternalLink,
  Activity,
  ArrowLeft,
  User,
  CalendarDays,
  Star,
  Newspaper,
  RefreshCw,
  Clock,
  MapPin,
  Trophy,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { arenaService } from "@/services/arena"
import type { NewsArticle, ArenaBroadcast, ArenaSport } from "@/types/arena"

const categories = [
  "Todos",
  "Futebol",
  "Basquete",
  "Vôlei",
  "Tênis",
  "Natação",
  "Atletismo",
  "Judô",
  "MMA/Lutas",
  "Automobilismo",
  "Ciclismo",
  "Skate",
  "Surfe",
  "Paralímpicos",
  "Esportes Amadores",
  "Outras",
]

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Publicado recentemente"
  try {
    const pub = new Date(dateStr).getTime()
    const now = Date.now()
    const diffMs = now - pub
    if (diffMs < 0) return "Publicado agora"
    const diffMin = Math.floor(diffMs / (1000 * 60))
    if (diffMin < 1) return "Atualizado há poucos segundos"
    if (diffMin < 60) return `Atualizado há ${diffMin} min`
    const diffHours = Math.floor(diffMin / 60)
    if (diffHours < 24) return `Atualizado há ${diffHours}h`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays === 1) return "Atualizado ontem"
    if (diffDays < 7) return `Há ${diffDays} dias`
    return new Date(dateStr).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  } catch {
    return "Data recente"
  }
}

function ArticleDetail({
  article,
  onBack,
}: {
  article: NewsArticle
  onBack: () => void
}) {
  const publishedDateFormatted = article.published_at
    ? new Date(article.published_at).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Data recente"

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-background pb-24 animate-in slide-in-from-right-4 duration-500">
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur-md border-b border-border/40 px-5 py-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Voltar para Arena
        </Button>

        {article.source_url && (
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline bg-primary/10 px-3 py-1.5 rounded-full"
          >
            <span>Ver matéria original</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="px-5 pt-6 max-w-3xl mx-auto space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-purple-600 hover:bg-purple-700 text-white border-none shadow-sm text-xs font-bold uppercase tracking-wider">
              {article.category}
            </Badge>
            <Badge
              variant="outline"
              className="border-purple-500/30 text-purple-400"
            >
              {article.sport}
            </Badge>
            {article.is_regional && (
              <Badge
                variant="outline"
                className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 gap-1 text-xs font-semibold"
              >
                <MapPin className="w-3 h-3 text-emerald-400" />
                {article.regional_scope
                  ? `Regional: ${article.regional_scope}`
                  : "Esporte Regional"}
              </Badge>
            )}
            {article.is_featured && (
              <Badge className="bg-amber-500/20 text-amber-500 border-amber-500/30 gap-1 text-xs">
                <Star className="w-3 h-3 fill-amber-500" />
                Destaque
              </Badge>
            )}
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight tracking-tight text-foreground">
            {article.title}
          </h1>

          <p className="text-lg text-muted-foreground leading-relaxed font-medium">
            {article.summary}
          </p>
        </div>

        {/* Metadados e Direitos Autorais */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-muted-foreground border-y border-border/50 py-4">
          <div className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-primary" />
            <span>{article.author || "Redação Arena Go"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-primary" />
            <span>{publishedDateFormatted}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-purple-400" />
            <span>{formatRelativeTime(article.published_at)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Newspaper className="w-4 h-4 text-primary" />
            <span>
              Fonte:{" "}
              <strong className="text-foreground">{article.source_name}</strong>
            </span>
          </div>
        </div>

        {/* Onde Assistir (informativo por artigo) */}
        {article.broadcaster && (
          <div className="flex items-center gap-3 bg-secondary/40 border border-border/50 rounded-xl p-4 text-sm font-medium text-foreground shadow-sm">
            <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-xl shadow-[0_0_15px_rgba(147,51,234,0.3)] border border-purple-500/30 shrink-0">
              <span className="text-xl" aria-hidden="true">
                📺
              </span>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 font-semibold uppercase tracking-wider">
                Onde Assistir
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-purple-500 drop-shadow-sm">
                  {article.broadcaster}
                </span>
                {(article.event_date || article.event_time) && (
                  <>
                    <span className="text-muted-foreground">•</span>
                    <span>
                      {article.event_date
                        ? article.event_date.split("-").reverse().join("/")
                        : "Data a definir"}
                      {article.event_time ? ` às ${article.event_time}` : ""}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Imagem Principal ou Placeholder Visual */}
        {article.image_url ? (
          <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl bg-muted shadow-md border border-border/50">
            <img
              src={article.image_url}
              alt={article.title}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/30 via-background to-secondary/40 border border-purple-500/20 flex flex-col items-center justify-center text-center p-6 space-y-2">
            <Newspaper className="w-12 h-12 text-purple-400/60" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {article.category} • {article.sport}
            </p>
            <p className="text-sm font-medium text-foreground max-w-md line-clamp-2">
              {article.title}
            </p>
          </div>
        )}

        {/* Conteúdo / Síntese Editorial */}
        {article.content ? (
          <div className="max-w-none text-foreground/90 leading-relaxed text-base space-y-6 mt-8">
            {article.content.split("\n\n").map((paragraph, i) => (
              <p key={i} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        ) : (
          <div className="text-foreground/90 leading-relaxed text-base space-y-4 mt-6">
            <p className="leading-relaxed">{article.summary}</p>
          </div>
        )}

        {/* Bloco de Direitos Autorais / Link Original Obrigatório */}
        <div className="p-5 rounded-2xl border border-primary/20 bg-primary/5 space-y-3 mt-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Newspaper className="w-4 h-4" />
            Direitos Autorais & Crédito Original
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Esta matéria é uma síntese editorial informativa agregada pelo
            portal Arena Go. O conteúdo integral e apuração pertencem ao veículo
            parceiro <strong>{article.source_name}</strong>.
          </p>

          {article.source_url ? (
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              <span>Ler matéria completa no {article.source_name}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <p className="text-xs text-muted-foreground italic">
              Fonte original: {article.source_name}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ArenaGo() {
  const [search, setSearch] = useState("")
  const [activeSport, setActiveSport] = useState("all")
  const [dateFilter, setDateFilter] = useState("")
  const [broadcasterFilter, setBroadcasterFilter] = useState("all")
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null,
  )

  // Estado real do Supabase
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [sports, setSports] = useState<ArenaSport[]>([])
  const [broadcasts, setBroadcasts] = useState<ArenaBroadcast[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [broadcastsLoading, setBroadcastsLoading] = useState(true)
  const [broadcastsError, setBroadcastsError] = useState<string | null>(null)
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date())

  const loadPublishedArticles = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [articlesRes, sportsRes] = await Promise.all([
      arenaService.getPublishedArticles(),
      arenaService.getSports(),
    ])

    if (articlesRes.error) {
      setError(articlesRes.error)
    } else {
      setArticles(articlesRes.data)
      setLastRefreshedAt(new Date())
    }
    setSports(sportsRes.data)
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
    void loadPublishedArticles()
    void loadBroadcasts()
  }, [loadPublishedArticles, loadBroadcasts])

  useEffect(() => {
    void loadPublishedArticles()
  }, [loadPublishedArticles])

  const availableBroadcasters = useMemo(() => {
    const broadcasters = new Set(
      articles.map((a) => a.broadcaster).filter(Boolean),
    )
    return Array.from(broadcasters) as string[]
  }, [articles])

  const sportLabelBySlug = useMemo(() => {
    const map = new Map<string, string>()
    sports.forEach((s) => map.set(s.slug, s.name))
    return map
  }, [sports])

  // Ordenação por atualidade: destaques primeiro, depois data mais recente
  const sortedAndFilteredArticles = useMemo(() => {
    const filtered = articles.filter((article) => {
      const q = search.toLowerCase().trim()
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.source_name.toLowerCase().includes(q) ||
        article.sport.toLowerCase().includes(q) ||
        (article.regional_scope &&
          article.regional_scope.toLowerCase().includes(q))

      // Filtro por modalidade (arena_sports): compara o slug da modalidade
      // com o esporte atribuído na notícia (case-insensitive)
      const matchesSport =
        activeSport === "all" ||
        !activeSport ||
        (article.sport &&
          sportLabelBySlug.get(activeSport)?.toLowerCase() ===
            article.sport.toLowerCase())

      const matchesDate = !dateFilter || article.event_date === dateFilter

      const matchesBroadcaster =
        broadcasterFilter === "all" || article.broadcaster === broadcasterFilter

      return matchesSearch && matchesSport && matchesDate && matchesBroadcaster
    })

    return filtered.sort((a, b) => {
      if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
        return a.is_featured ? -1 : 1
      }
      const timeA = a.published_at ? new Date(a.published_at).getTime() : 0
      const timeB = b.published_at ? new Date(b.published_at).getTime() : 0
      return timeB - timeA
    })
  }, [
    articles,
    search,
    activeSport,
    sportLabelBySlug,
    dateFilter,
    broadcasterFilter,
  ])

  const selectedArticle = articles.find((a) => a.id === selectedArticleId)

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
      <div className="px-5 pt-6 pb-2 sticky top-16 z-30 bg-background/90 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-600">
              <Newspaper className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-indigo-600">
                  Arena Go
                </h1>
                <Badge
                  variant="outline"
                  className="border-purple-500/30 text-purple-400 text-[10px] uppercase font-bold"
                >
                  Oficial
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-medium">
                Portal esportivo editorial e transmissões oficiais
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="hidden md:inline-flex items-center gap-1 text-[11px] text-muted-foreground font-mono"
              title="Última verificação da redação"
            >
              <Clock className="w-3 h-3 text-purple-400" />
              {lastRefreshedAt.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadPublishedArticles}
              disabled={loading}
              className="text-xs gap-1.5 h-8 text-muted-foreground hover:text-foreground"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar notícias, modalidades, fontes, regiões..."
            className="pl-9 bg-secondary/50 border-none rounded-xl h-11 focus-visible:ring-purple-600/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Broadcast & Date Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="flex h-11 w-full items-center justify-between rounded-xl border-none bg-secondary/50 px-3 py-2 pl-9 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-purple-600/50 disabled:cursor-not-allowed disabled:opacity-50 text-foreground"
              placeholder="Filtrar por Data"
            />
          </div>
          <div className="relative flex-1">
            <Tv className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <select
              value={broadcasterFilter}
              onChange={(e) => setBroadcasterFilter(e.target.value)}
              className="flex h-11 w-full items-center justify-between rounded-xl border-none bg-secondary/50 px-3 py-2 pl-9 pr-8 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-purple-600/50 disabled:cursor-not-allowed disabled:opacity-50 appearance-none text-foreground"
            >
              <option value="all">Todas as Emissoras</option>
              {availableBroadcasters.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                width="15"
                height="15"
                viewBox="0 0 15 15"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="text-muted-foreground"
              >
                <path
                  d="M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z"
                  fill="currentColor"
                  fillRule="evenodd"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="mb-1 text-sm font-semibold text-foreground/90">
          Modalidades
        </div>
        <ScrollArea className="w-full whitespace-nowrap -mx-5 px-5">
          <div className="flex w-max space-x-2 pb-3 pt-2">
            {(sports.length > 0
              ? [{ name: "Todas as Modalidades", slug: "all" }, ...sports]
              : [{ name: "Todas as Modalidades", slug: "all" }]
            ).map((sport) => (
              <Badge
                key={sport.slug}
                variant={activeSport === sport.slug ? "default" : "secondary"}
                className={cn(
                  "cursor-pointer px-4 py-1.5 rounded-full text-xs transition-all",
                  activeSport === sport.slug
                    ? "bg-purple-600 hover:bg-purple-700 text-white shadow-md"
                    : "hover:bg-secondary/80 text-muted-foreground",
                )}
                onClick={() => setActiveSport(sport.slug)}
              >
                {sport.name}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      <div className="px-5 pt-6 space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-purple-600 animate-spin" />
            <p className="text-sm font-medium text-muted-foreground">
              Carregando portal de notícias...
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={loadPublishedArticles}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </Button>
          </div>
        ) : articles.length === 0 ? (
          /* Estado Vazio Elegante (sem notícias publicadas) */
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-purple-600/10 rounded-full flex items-center justify-center shadow-inner text-purple-600">
              <Newspaper className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold">
                Portal Editorial em Preparação
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                Nossa redação está organizando as primeiras matérias e
                coberturas esportivas oficiais. Em breve você encontrará as
                principais notícias aqui.
              </p>
            </div>
          </div>
        ) : sortedAndFilteredArticles.length === 0 ? (
          /* Estado Vazio por filtro */
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center shadow-inner">
              <Activity className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-xl font-bold">Nenhum evento encontrado</h3>
            <p className="text-sm text-muted-foreground max-w-[280px] leading-relaxed">
              Não encontramos matérias para sua busca. Tente alterar os termos
              ou filtros aplicados.
            </p>
            <Button
              variant="outline"
              className="mt-2 rounded-xl text-purple-600 border-purple-600/30 hover:bg-purple-600/10"
              onClick={() => {
                setSearch("")
                setActiveSport("all")
                setDateFilter("")
                setBroadcasterFilter("all")
              }}
            >
              Limpar Filtros
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sortedAndFilteredArticles.map((article) => (
              <Card
                key={article.id}
                className="overflow-hidden border-border/50 shadow-sm bg-card hover:shadow-md transition-shadow group cursor-pointer flex flex-col"
                onClick={() => setSelectedArticleId(article.id)}
              >
                {/* Imagem ou placeholder visual identificado */}
                <div className="relative aspect-video w-full overflow-hidden bg-muted shrink-0">
                  {article.image_url ? (
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-900/40 via-muted to-secondary flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
                      <Newspaper className="w-10 h-10 mb-2 text-purple-400/60" />
                      <span className="text-xs font-semibold text-purple-300">
                        {article.sport}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
                    <Badge className="bg-purple-600 hover:bg-purple-700 text-white border-none shadow-sm text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                      {article.category}
                    </Badge>
                    {article.is_regional && (
                      <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white border-none shadow-sm text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />
                        Regional
                      </Badge>
                    )}
                    {article.is_featured && (
                      <Badge className="bg-amber-500 text-white border-none shadow-sm text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm gap-1">
                        <Star className="w-2.5 h-2.5 fill-white" />
                        Destaque
                      </Badge>
                    )}
                  </div>
                </div>

                <CardContent className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground mb-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Newspaper className="w-3 h-3 text-purple-400" /> Fonte:{" "}
                      <strong className="text-foreground">
                        {article.source_name}
                      </strong>
                    </span>
                    <span>•</span>
                    <span
                      className="flex items-center gap-1 text-purple-500 font-semibold"
                      title={
                        article.published_at
                          ? new Date(article.published_at).toLocaleString(
                              "pt-BR",
                            )
                          : "Recente"
                      }
                    >
                      <Clock className="w-3 h-3" />{" "}
                      {formatRelativeTime(article.published_at)}
                    </span>
                    {article.regional_scope && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                          <MapPin className="w-3 h-3" />
                          {article.regional_scope}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-lg font-bold leading-tight line-clamp-2 mb-2 group-hover:text-purple-600 transition-colors">
                    {article.title}
                  </h3>

                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed flex-1">
                    {article.summary}
                  </p>

                  {article.broadcaster && (
                    <div className="mb-4 bg-secondary/40 rounded-xl p-3 flex items-center justify-between border border-border/50 shadow-sm transition-all group-hover:border-purple-500/30 group-hover:bg-purple-500/5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500/10 to-indigo-500/10 shadow-[0_0_8px_rgba(147,51,234,0.2)]">
                          <span className="text-base" aria-hidden="true">
                            📺
                          </span>
                        </div>
                        <span className="text-xs font-extrabold text-foreground tracking-wide group-hover:text-purple-500 transition-colors">
                          {article.broadcaster}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-muted-foreground">
                        {article.event_date
                          ? article.event_date.split("-").reverse().join("/")
                          : ""}
                        {article.event_time ? ` às ${article.event_time}` : ""}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-auto">
                    <Button
                      variant="outline"
                      className="flex-1 rounded-xl text-purple-600 border-purple-600/30 hover:bg-purple-600/10 h-10 font-semibold group-hover:border-purple-600 transition-colors"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedArticleId(article.id)
                      }}
                    >
                      Ler síntese completa
                    </Button>

                    {article.source_url && (
                      <a
                        href={article.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center justify-center h-10 px-3 rounded-xl border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60 text-xs font-medium"
                        title={`Abrir matéria original no ${article.source_name}`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* -------- SEÇÃO: ONDE ASSISTIR (arena_broadcasts) -------- */}
        <section aria-labelledby="onde-assistir-heading" className="pt-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-purple-600/10 text-purple-600">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="onde-assistir-heading"
                className="text-xl font-bold tracking-tight"
              >
                Onde Assistir
              </h2>
              <p className="text-xs text-muted-foreground">
                Transmissões oficiais cadastradas pela redação
              </p>
            </div>
          </div>

          {broadcastsLoading ? (
            <div className="flex items-center justify-center py-10">
              <RefreshCw className="w-6 h-6 text-purple-600 animate-spin" />
            </div>
          ) : broadcastsError ? (
            <div className="text-sm text-destructive py-4">
              {broadcastsError}
            </div>
          ) : broadcasts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center space-y-3 rounded-2xl border border-dashed border-border/60 bg-secondary/20">
              <Tv className="w-10 h-10 text-muted-foreground/50" />
              <h3 className="font-semibold">Nenhuma transmissão cadastrada</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Quando a redação cadastrar jogos e eventos com emissora, data e
                link oficial, eles aparecem aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {broadcasts.map((b) => (
                <Card
                  key={b.id}
                  className="border-border/50 shadow-sm bg-card hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        {b.sport && (
                          <Badge
                            variant="outline"
                            className="border-purple-500/30 text-purple-400 text-[10px] font-bold uppercase tracking-wider"
                          >
                            {b.sport}
                          </Badge>
                        )}
                        <h3 className="font-bold leading-tight line-clamp-2">
                          {b.event_name || b.championship || "Evento esportivo"}
                        </h3>
                      </div>
                      {b.access_type && (
                        <Badge
                          variant="secondary"
                          className="shrink-0 text-[10px] font-bold uppercase"
                        >
                          {b.access_type}
                        </Badge>
                      )}
                    </div>

                    {b.championship && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-purple-400" />
                        {b.championship}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {(b.event_date || b.event_time) && (
                        <span className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-purple-400" />
                          {b.event_date
                            ? b.event_date.split("-").reverse().join("/")
                            : "Data a definir"}
                          {b.event_time ? ` às ${b.event_time}` : ""}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 font-semibold text-foreground">
                        <Tv className="w-3.5 h-3.5 text-purple-400" />
                        {b.broadcaster || b.platform || "A definir"}
                      </span>
                      {b.channel && <span>Canal: {b.channel}</span>}
                    </div>

                    {b.stream_url ? (
                      <a
                        href={b.stream_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-500 hover:underline"
                      >
                        Link oficial da transmissão
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Link oficial não informado
                      </p>
                    )}

                    {b.source_note && (
                      <p className="text-[11px] text-muted-foreground border-t border-border/40 pt-2">
                        Origem: {b.source_note}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
