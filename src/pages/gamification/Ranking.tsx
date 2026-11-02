import { useState, useEffect, useMemo, useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Crown,
  Medal,
  Trophy,
  Filter,
  RefreshCw,
  MapPin,
  Calendar,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
} from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/hooks/use-auth"
import {
  rankingService,
  RealRankingAthlete,
  RANKING_SPORT_RULES,
  MIN_MATCHES_DEFAULT,
  isSportSupportedInRankingV1,
} from "@/services/ranking"
import { RankingHowWeCalculateDialog } from "@/components/RankingHowWeCalculateDialog"
import { RankingScoreDetailDialog } from "@/components/RankingScoreDetailDialog"
import ChallengesList from "./ChallengesList"
import ChallengeRanking from "./ChallengeRanking"
import EmotionalRanking from "./EmotionalRanking"
import { mockChallenges } from "@/lib/data"

type ViewMode = "global" | "challenges" | "emotional"

const POPULAR_SPORTS = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei",
  "Natação",
  "Judô",
]

export default function Ranking() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()

  // Parâmetros de URL
  const initialSport = searchParams.get("sport") || "Futebol"
  const initialSeason = searchParams.get("season") || "all"
  const initialCity = searchParams.get("city") || "all"
  const initialState = searchParams.get("state") || "all"
  const initialMode =
    searchParams.get("mode") as ViewMode ||
    (searchParams.get("challengeId") ? "challenges" : "global")

  const [viewMode, setViewMode] = useState<ViewMode>(initialMode)
  const [selectedSport, setSelectedSport] = useState<string>(initialSport)
  const [selectedSeason, setSelectedSeason] = useState<string>(initialSeason)
  const [selectedCity, setSelectedCity] = useState<string>(initialCity)
  const [selectedState, setSelectedState] = useState<string>(initialState)
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(
    searchParams.get("challengeId") || null,
  )

  // Estado para o Dialog de detalhe do cálculo real da pontuação
  const [scoreDetailAthlete, setScoreDetailAthlete] =
    useState<RealRankingAthlete | null>(null)
  const [isScoreDetailOpen, setIsScoreDetailOpen] = useState(false)

  const handleOpenScoreDetail = (
    athlete: RealRankingAthlete,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation()
    setScoreDetailAthlete(athlete)
    setIsScoreDetailOpen(true)
  }

  // Dados do ranking
  const [rankings, setRankings] = useState<RealRankingAthlete[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [isSupported, setIsSupported] = useState<boolean>(true)

  // Filtros dinâmicos disponíveis
  const [availableSeasons, setAvailableSeasons] = useState<string[]>([])
  const [availableLocations, setAvailableLocations] = useState<Array<{
    city: string | null
    state: string | null
  }>>([])

  // Busca dados dinâmicos de filtro
  useEffect(() => {
    let isCancelled = false
    rankingService
      .getRankingFilters(selectedSport)
      .then((res) => {
        if (!isCancelled) {
          setAvailableSeasons(res.seasons)
          setAvailableLocations(res.locations)
        }
      })
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [selectedSport])

  // Lista única de estados e cidades
  const distinctStates = useMemo(() => {
    const set = new Set<string>()
    availableLocations.forEach((l) => {
      if (l.state?.trim()) set.add(l.state.trim().toUpperCase())
    })
    return Array.from(set).sort()
  }, [availableLocations])

  const distinctCities = useMemo(() => {
    const set = new Set<string>()
    availableLocations.forEach((l) => {
      if (
        l.city?.trim() &&
        (selectedState === "all" ||
          l.state?.trim().toUpperCase() === selectedState.toUpperCase())
      ) {
        set.add(l.city.trim())
      }
    })
    return Array.from(set).sort()
  }, [availableLocations, selectedState])

  // Carrega ranking real da RPC
  const fetchRankings = useCallback(
    async (forceRefresh = false) => {
      setLoading(true)
      setError(null)

      const supported = isSportSupportedInRankingV1(selectedSport)
      setIsSupported(supported)

      if (!supported) {
        setRankings([])
        setLoading(false)
        return
      }

      const res = await rankingService.getRanking({
        sport: selectedSport,
        season: selectedSeason !== "all" ? selectedSeason : null,
        city: selectedCity !== "all" ? selectedCity : null,
        state: selectedState !== "all" ? selectedState : null,
        minMatches: MIN_MATCHES_DEFAULT,
        limit: 100,
        forceRefresh,
      })

      if (res.error) {
        setError(res.error.message)
        setRankings([])
      } else {
        setRankings(res.data)
        setIsSupported(res.isSupported)
      }
      setLoading(false)
    },
    [selectedSport, selectedSeason, selectedCity, selectedState],
  )

  useEffect(() => {
    if (viewMode === "global") {
      fetchRankings(false)
    }
  }, [fetchRankings, viewMode])

  // Atualiza URL preservando parâmetros
  const updateUrlParams = (
    updates: Partial<{
      sport: string
      season: string
      city: string
      state: string
      mode: string
    }>,
  ) => {
    const nextParams = new URLSearchParams(searchParams)
    if (updates.sport !== undefined) nextParams.set("sport", updates.sport)
    if (updates.season !== undefined) nextParams.set("season", updates.season)
    if (updates.city !== undefined) nextParams.set("city", updates.city)
    if (updates.state !== undefined) nextParams.set("state", updates.state)
    if (updates.mode !== undefined) nextParams.set("mode", updates.mode)
    setSearchParams(nextParams)
  }

  // Atleta autenticado na lista
  const myRank = useMemo(() => {
    if (!user?.id) return null
    return rankings.find((r) => r.userId === user.id) || null
  }, [rankings, user?.id])

  const handleSportChange = (sport: string) => {
    setSelectedSport(sport)
    setSelectedCity("all")
    setSelectedState("all")
    updateUrlParams({ sport, city: "all", state: "all" })
  }

  const handleModeChange = (mode: string) => {
    setViewMode(mode as ViewMode)
    if (mode === "global" || mode === "emotional") {
      setSelectedChallengeId(null)
      updateUrlParams({ mode })
    } else {
      updateUrlParams({ mode: "challenges" })
    }
  }

  const handleChallengeSelect = (id: string) => {
    setSelectedChallengeId(id)
    setSearchParams({ mode: "challenges", challengeId: id })
  }

  const handleBackToChallenges = () => {
    setSelectedChallengeId(null)
    setSearchParams({ mode: "challenges" })
  }

  const selectedChallenge = mockChallenges.find(
    (c) => c.id === selectedChallengeId,
  )

  const activeSportRule = RANKING_SPORT_RULES[selectedSport]

  return (
    <div className="min-h-screen bg-background pb-24 animate-fade-in flex flex-col">
      {/* Header Section */}
      <div className="bg-gradient-to-b from-primary/10 via-primary/5 to-transparent pb-6 pt-6 px-4 relative z-10 border-b border-border/30">
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="hover:bg-primary/10 -ml-2 rounded-full"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="text-center">
            <h1 className="text-xl font-black tracking-tight flex items-center justify-center gap-1.5">
              <span>Ranking Real GoPlay</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/30">
                V1
              </span>
            </h1>
            <p className="text-xs text-muted-foreground font-medium">
              Estatísticas reais • Auditoria transparente
            </p>
          </div>
          <div className="w-10 flex justify-end">
            <RankingHowWeCalculateDialog currentSport={selectedSport} />
          </div>
        </div>

        {/* View Mode Toggle (Global, Desafios, Emocional) */}
        <div className="bg-background/70 p-1 rounded-2xl backdrop-blur-md shadow-sm border border-border/50 mb-4">
          <Tabs
            value={viewMode}
            onValueChange={handleModeChange}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-3 h-10 bg-transparent p-0 gap-1">
              <TabsTrigger
                value="global"
                className="text-xs font-bold h-full rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all"
              >
                Global
              </TabsTrigger>
              <TabsTrigger
                value="challenges"
                className="text-xs font-bold h-full rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all"
              >
                Desafios
              </TabsTrigger>
              <TabsTrigger
                value="emotional"
                className="text-xs font-bold h-full rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all"
              >
                Emocional
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {viewMode === "global" && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
            {/* Modalidade Selector Pill Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {POPULAR_SPORTS.map((sport) => {
                const isSelected = selectedSport === sport
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => handleSportChange(sport)}
                    className={cn(
                      "text-xs font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap active:scale-95 shrink-0",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-background/80 text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {sport}
                  </button>
                )
              })}
            </div>

            {/* Filtros em Grid: Temporada + Cidade + Estado + Ações */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {/* Temporada */}
              <div className="bg-background/70 rounded-xl p-2 border border-border/50">
                <label className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3 text-primary" />
                  <span>Temporada</span>
                </label>
                <Select
                  value={selectedSeason}
                  onValueChange={(val) => {
                    setSelectedSeason(val)
                    updateUrlParams({ season: val })
                  }}
                >
                  <SelectTrigger className="h-7 text-xs bg-transparent border-0 p-0 focus:ring-0">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {availableSeasons.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Estado */}
              <div className="bg-background/70 rounded-xl p-2 border border-border/50">
                <label className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3 text-gold" />
                  <span>Estado</span>
                </label>
                <Select
                  value={selectedState}
                  onValueChange={(val) => {
                    setSelectedState(val)
                    setSelectedCity("all")
                    updateUrlParams({ state: val, city: "all" })
                  }}
                >
                  <SelectTrigger className="h-7 text-xs bg-transparent border-0 p-0 focus:ring-0">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {distinctStates.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Cidade */}
              <div className="bg-background/70 rounded-xl p-2 border border-border/50">
                <label className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 mb-1">
                  <Filter className="w-3 h-3 text-primary" />
                  <span>Cidade</span>
                </label>
                <Select
                  value={selectedCity}
                  onValueChange={(val) => {
                    setSelectedCity(val)
                    updateUrlParams({ city: val })
                  }}
                >
                  <SelectTrigger className="h-7 text-xs bg-transparent border-0 p-0 focus:ring-0">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {distinctCities.map((ct) => (
                      <SelectItem key={ct} value={ct}>
                        {ct}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Resumo da Posição do Usuário e Atualizar */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-secondary/60 border-border/60 text-[10px] font-bold px-2 py-1 gap-1"
                >
                  <Info className="w-3 h-3 text-primary" />
                  <span>Mínimo {MIN_MATCHES_DEFAULT} partidas</span>
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchRankings(true)}
                  disabled={loading}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground rounded-lg"
                  title="Atualizar ranking"
                >
                  <RefreshCw
                    className={cn(
                      "w-3.5 h-3.5 mr-1",
                      loading && "animate-spin",
                    )}
                  />
                  <span>Atualizar</span>
                </Button>

                {myRank ? (
                  <div
                    onClick={() =>
                      navigate(`/profile/${myRank.userId}`, {
                        state: {
                          initialProfile: {
                            id: myRank.userId,
                            name: myRank.fullName,
                            avatar: myRank.avatarUrl || undefined,
                            sport: myRank.sport || selectedSport,
                            location:
                              [myRank.city, myRank.state]
                                .filter(Boolean)
                                .join(", ") || undefined,
                            type: "athlete",
                          },
                        },
                      })
                    }
                    className="bg-gradient-to-r from-primary to-purple-600 text-white rounded-xl px-3 py-1 flex items-center gap-1.5 shadow-sm cursor-pointer hover:opacity-95 active:scale-95 transition-all"
                  >
                    <span className="text-[10px] uppercase font-bold opacity-80">
                      Você
                    </span>
                    <span className="text-sm font-black">
                      #{myRank.position}
                    </span>
                  </div>
                ) : user ? (
                  <div
                    onClick={() => navigate("/profile/me")}
                    className="bg-secondary/60 hover:bg-secondary cursor-pointer text-muted-foreground rounded-xl px-2.5 py-1 text-[10px] font-semibold border border-border/50 transition-colors"
                  >
                    Você: sem jogos mín.
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-background px-4 pt-4 pb-6 min-h-[420px]">
        {viewMode === "challenges" ? (
          selectedChallenge ? (
            <ChallengeRanking
              challenge={selectedChallenge}
              onBack={handleBackToChallenges}
            />
          ) : (
            <ChallengesList onSelectChallenge={handleChallengeSelect} />
          )
        ) : viewMode === "emotional" ? (
          <EmotionalRanking />
        ) : (
          /* Global Real Ranking View */
          <div className="space-y-3">
            {/* Modalidade não suportada V1 ("Em breve") */}
            {!isSupported && (
              <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-border/60 bg-secondary/20 space-y-3 animate-in fade-in">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-gold" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <h3 className="text-base font-bold text-foreground">
                    Ranking de {selectedSport}: Em breve
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {activeSportRule?.unavailableReason ||
                      "Modalidades individuais não utilizam métricas fictícias. Estão em fase de estruturação de cronometragem e súmula oficial."}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSportChange("Futebol")}
                  className="rounded-full text-xs font-bold"
                >
                  Ver Ranking de Futebol
                </Button>
              </div>
            )}

            {/* Loading Skeleton */}
            {isSupported && loading && (
              <div className="space-y-2 py-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-2xl bg-secondary/40 border border-border/40 animate-pulse flex items-center gap-3 px-4"
                  >
                    <div className="w-6 h-6 rounded-full bg-secondary" />
                    <div className="w-10 h-10 rounded-full bg-secondary" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-28 bg-secondary rounded" />
                      <div className="h-2.5 w-16 bg-secondary rounded" />
                    </div>
                    <div className="h-4 w-12 bg-secondary rounded" />
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {isSupported && !loading && error && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-2 text-center">
                <AlertCircle className="w-5 h-5 mx-auto" />
                <p className="font-semibold">Erro ao carregar ranking real.</p>
                <p className="text-[11px] opacity-80">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchRankings(true)}
                  className="h-7 text-xs rounded-full border-rose-500/30"
                >
                  Tentar novamente
                </Button>
              </div>
            )}

            {/* Empty State */}
            {isSupported && !loading && !error && rankings.length === 0 && (
              <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-border/60 bg-secondary/10 space-y-3">
                <Trophy className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">
                    Nenhum atleta elegível no momento
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                    Nenhum atleta atingiu o critério mínimo de{" "}
                    <strong>{MIN_MATCHES_DEFAULT} partidas</strong> registradas
                    em {selectedSport} para o filtro selecionado.
                  </p>
                </div>
                {user && (
                  <Button
                    onClick={() => navigate("/profile/stats")}
                    size="sm"
                    className="rounded-full text-xs font-bold"
                  >
                    Registrar minhas estatísticas
                  </Button>
                )}
              </div>
            )}

            {/* Ranking Items */}
            {isSupported &&
              !loading &&
              rankings.map((rank) => {
                const isMe = user?.id === rank.userId
                const isTop3 = rank.position <= 3

                return (
                  <div
                    key={rank.userId}
                    onClick={() =>
                      navigate(`/profile/${rank.userId}`, {
                        state: {
                          initialProfile: {
                            id: rank.userId,
                            name: rank.fullName,
                            avatar: rank.avatarUrl || undefined,
                            sport: rank.sport || selectedSport,
                            location:
                              [rank.city, rank.state]
                                .filter(Boolean)
                                .join(", ") || undefined,
                            type: "athlete",
                          },
                        },
                      })
                    }
                    className={cn(
                      "relative flex items-center gap-3.5 p-3 pr-4 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.99] group",
                      isTop3
                        ? "bg-gradient-to-r from-card to-background border-border/80 shadow-sm"
                        : "bg-card/70 border-border/40 hover:border-border/80",
                      isMe &&
                        "bg-primary/5 border-primary/50 ring-1 ring-primary/30 shadow-[0_0_15px_rgba(var(--primary),0.08)]",
                    )}
                  >
                    {/* Posição / Medalha */}
                    <div className="flex flex-col items-center justify-center w-7 shrink-0 text-center">
                      {rank.position === 1 ? (
                        <Crown className="h-6 w-6 text-yellow-500 fill-yellow-500 drop-shadow-sm" />
                      ) : rank.position === 2 ? (
                        <div className="relative">
                          <Medal className="h-5 w-5 text-slate-400 fill-slate-300" />
                          <span className="absolute -top-1 -right-1 text-[9px] font-black bg-slate-500 text-white w-3.5 h-3.5 flex items-center justify-center rounded-full">
                            2
                          </span>
                        </div>
                      ) : rank.position === 3 ? (
                        <div className="relative">
                          <Medal className="h-5 w-5 text-amber-700 fill-amber-600" />
                          <span className="absolute -top-1 -right-1 text-[9px] font-black bg-amber-800 text-white w-3.5 h-3.5 flex items-center justify-center rounded-full">
                            3
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm font-bold text-muted-foreground/70">
                          #{rank.position}
                        </span>
                      )}
                    </div>

                    {/* Avatar do Atleta */}
                    <div className="relative shrink-0">
                      <Avatar
                        className={cn(
                          "h-11 w-11 border-2 transition-transform group-hover:scale-105",
                          rank.position === 1
                            ? "border-yellow-500 ring-2 ring-yellow-500/20"
                            : rank.position === 2
                              ? "border-slate-400"
                              : rank.position === 3
                                ? "border-amber-700"
                                : "border-border/60",
                          isMe && "border-primary ring-2 ring-primary/30",
                        )}
                      >
                        <AvatarImage
                          src={rank.avatarUrl || undefined}
                          className="object-cover"
                        />
                        <AvatarFallback className="font-bold text-xs">
                          {rank.fullName
                            ? rank.fullName.substring(0, 2).toUpperCase()
                            : "GP"}
                        </AvatarFallback>
                      </Avatar>
                      {isMe && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-primary border-2 border-background rounded-full" />
                      )}
                    </div>

                    {/* Informações do Atleta */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p
                          className={cn(
                            "font-bold text-xs sm:text-sm truncate leading-tight group-hover:text-primary transition-colors",
                            isMe && "text-primary",
                          )}
                        >
                          {isMe ? `${rank.fullName} (Você)` : rank.fullName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 mt-1 flex-wrap text-[10px] text-muted-foreground">
                        {rank.city && rank.state && (
                          <span className="flex items-center gap-0.5 truncate">
                            <MapPin className="w-2.5 h-2.5 text-muted-foreground" />
                            <span>
                              {rank.city}, {rank.state}
                            </span>
                          </span>
                        )}

                        {/* Selo Informado pelo atleta */}
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-secondary/80 text-muted-foreground border border-border/50 text-[9px] font-semibold">
                          <CheckCircle2 className="w-2.5 h-2.5 text-amber-500" />
                          <span>
                            {rank.infoStatus === "confirmed"
                              ? "Confirmado"
                              : "Informado"}
                          </span>
                        </span>
                      </div>

                      {/* Métricas detalhadas */}
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground font-medium">
                        <span>{rank.matches}J</span>
                        <span>•</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {rank.wins}V
                        </span>
                        {activeSportRule?.hasDraws && (
                          <>
                            <span>•</span>
                            <span>{rank.draws}E</span>
                          </>
                        )}
                        <span>•</span>
                        <span>{rank.losses}D</span>
                        {rank.mvp > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-gold font-bold">
                              {rank.mvp} MVP
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Pontuação Final Calculada — Chip interativo com e.stopPropagation() para abrir cálculo */}
                    <div className="text-right flex flex-col items-end shrink-0 pl-1">
                      <button
                        type="button"
                        onClick={(e) => handleOpenScoreDetail(rank, e)}
                        title="Ver detalhe do cálculo da pontuação"
                        className={cn(
                          "group/score relative px-2.5 py-1 rounded-xl border transition-all duration-200 select-none",
                          "bg-gradient-to-br from-amber-500/10 via-secondary/80 to-purple-500/10",
                          "hover:from-amber-500/20 hover:to-purple-500/20 hover:border-gold/60",
                          "border-border/60 hover:shadow-sm active:scale-95 cursor-pointer",
                          isMe && "border-primary/40 bg-primary/10",
                        )}
                      >
                        <span
                          className={cn(
                            "font-black text-sm sm:text-base leading-none tabular-nums flex items-center gap-1",
                            isMe ? "text-primary" : "text-foreground",
                          )}
                        >
                          <span>{rank.totalPoints}</span>
                          <span className="text-[10px] font-bold text-gold">
                            pts
                          </span>
                        </span>
                        <span className="text-[8px] font-bold uppercase tracking-wider text-muted-foreground/80 block mt-0.5 group-hover/score:text-gold transition-colors">
                          Cálculo
                        </span>
                      </button>
                      <span className="text-[9px] text-muted-foreground flex items-center gap-0.5 mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <span>Ver Perfil</span>
                        <ChevronRight className="w-2.5 h-2.5" />
                      </span>
                    </div>
                  </div>
                )
              })}
          </div>
        )}
      </div>

      {/* Modal de Detalhe do Cálculo Real da Pontuação */}
      <RankingScoreDetailDialog
        open={isScoreDetailOpen}
        onOpenChange={setIsScoreDetailOpen}
        athlete={scoreDetailAthlete}
        currentSport={selectedSport}
      />
    </div>
  )
}
