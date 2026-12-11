// GOPLAY FOOD SPORT — F5: painel de DETALHE de uma tribo temática.
// Mostra só conteúdo REAL: posts da comunidade (F2, fetchFoodTribeContent) +
// editorial publicado (F3), com contagens reais via RPC food_post_stats
// (fetchFoodPostStats). Reusa os cards aprovados FoodPostCard e
// FoodEditorialCard. Filtro por modalidade do catálogo oficial
// (FOOD_TRIBE_SPORT_OPTIONS) — a modalidade ativa tem prioridade sobre a
// categoria da tribo. Compartilhamento no padrão F4 (Web Share API + fallback
// copiar link). Sem membros fictícios, sem selo verificado.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useState } from "react"
import {
  ArrowLeft,
  Users,
  Share2,
  Loader2,
  RefreshCw,
  Check,
  Bike,
  ChefHat,
  Dumbbell,
  Droplets,
  FlaskConical,
  Footprints,
  HeartPulse,
  Swords,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  FOOD_TRIBE_SPORT_OPTIONS,
  fetchFoodTribeContent,
  type FoodTribeContent,
  type FoodTribeDefinition,
} from "@/services/food-tribes"
import {
  fetchFoodPostStats,
  type FoodPostStatsEntry,
} from "@/services/food-interactions"
import { FoodPostCard } from "./FoodPostCard"
import { FoodEditorialCard } from "./FoodEditorialCard"

interface TribeIconProps {
  tribe: FoodTribeDefinition
  className?: string
}

function tribeIcon(tribe: FoodTribeDefinition, className: string) {
  switch (tribe.icon) {
    case "dumbbell":
      return <Dumbbell className={className} />
    case "footprints":
      return <Footprints className={className} />
    case "bike":
      return <Bike className={className} />
    case "heart-pulse":
      return <HeartPulse className={className} />
    case "swords":
      return <Swords className={className} />
    case "droplets":
      return <Droplets className={className} />
    case "chef-hat":
      return <ChefHat className={className} />
    case "flask-conical":
      return <FlaskConical className={className} />
    default:
      return <Users className={className} />
  }
}

function TribeIcon({ tribe, className }: TribeIconProps) {
  return <>{tribeIcon(tribe, className)}</>
}

interface FoodTribeDetailPanelProps {
  tribe: FoodTribeDefinition
  /** Modalidade ativa do catálogo oficial (null = todas). Tem prioridade. */
  activeSport: string | null
  onBack: () => void
  /** Conteúdo novo/excluído dentro da tribo → contagens da lista atualizam. */
  onChanged?: () => void
}

export function FoodTribeDetailPanel({
  tribe,
  activeSport,
  onBack,
  onChanged,
}: FoodTribeDetailPanelProps) {
  // Modalidade ativa do app tem prioridade sobre a categoria da tribo.
  const [sportFilter, setSportFilter] = useState<string>(activeSport || "none")
  const [content, setContent] = useState<FoodTribeContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [stats, setStats] = useState<Record<string, FoodPostStatsEntry>>({})
  const [shared, setShared] = useState(false)

  const loadContent = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFoodTribeContent(tribe.id, {
        sport: sportFilter === "none" ? null : sportFilter,
      })
      setContent(result)
      // Contadores reais dos posts desta página (RPC food_post_stats).
      const ids = result.posts.map((p) => p.id)
      if (ids.length > 0) {
        const statsResult = await fetchFoodPostStats(ids)
        if (statsResult.ok && statsResult.stats) {
          const next: Record<string, FoodPostStatsEntry> = {}
          for (const entry of statsResult.stats) {
            next[entry.post_id] = entry
          }
          setStats(next)
        }
      } else {
        setStats({})
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Falha ao carregar o conteúdo da tribo."
      setError(message)
      setContent(null)
    } finally {
      setLoading(false)
    }
  }, [tribe.id, sportFilter])

  useEffect(() => {
    void loadContent()
  }, [loadContent, reloadKey])

  const handleRetry = () => setReloadKey((k) => k + 1)

  const handleStatsChange = useCallback(
    (postId: string, entry: FoodPostStatsEntry) => {
      setStats((prev) => ({ ...prev, [postId]: entry }))
    },
    [],
  )

  const handlePostDeleted = useCallback(() => {
    handleRetry()
    if (onChanged) onChanged()
  }, [onChanged])

  const shareTribe = async () => {
    const url = `${window.location.origin}/food-sport`
    const text = `Conheça a tribo ${tribe.name} no Food Sport do Goplay!`
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: tribe.name, text, url })
        return
      }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setShared(true)
      toast.success("Link da tribo copiado!")
      setTimeout(() => setShared(false), 2000)
    } catch {
      // Cancelamento do share nativo não é erro.
    }
  }

  const posts = content ? content.posts : []
  const editorial = content ? content.editorial : []
  const isEmpty =
    !loading && !error && posts.length === 0 && editorial.length === 0

  return (
    <section
      aria-labelledby="food-tribe-detail-title"
      className="space-y-4"
      aria-busy={loading}
    >
      {/* Cabeçalho da tribo */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={onBack}
          aria-label="Voltar para a lista de tribos"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2
          id="food-tribe-detail-title"
          className="text-base font-bold text-foreground flex items-center gap-2 min-w-0"
        >
          <TribeIcon
            tribe={tribe}
            className="w-4 h-4 shrink-0 text-orange-500"
          />
          <span className="truncate">{tribe.name}</span>
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 ml-auto text-muted-foreground hover:text-orange-500"
          onClick={() => void shareTribe()}
          aria-label={`Compartilhar a tribo ${tribe.name}`}
        >
          {shared ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed px-1">
        {tribe.description}
      </p>

      {/* Filtro por modalidade — catálogo oficial; a modalidade ativa do app
          (activeSport) define o valor inicial e tem prioridade. */}
      <div className="flex items-center gap-2 flex-wrap">
        <Select value={sportFilter} onValueChange={setSportFilter}>
          <SelectTrigger
            className="h-8 text-xs rounded-full bg-secondary/40 border-border/40 w-[190px]"
            aria-label="Filtrar conteúdo da tribo por modalidade esportiva"
          >
            <SelectValue placeholder="Modalidade" />
          </SelectTrigger>
          <SelectContent className="max-h-[240px]">
            <SelectItem value="none" className="text-xs">
              Todas as modalidades
            </SelectItem>
            {FOOD_TRIBE_SPORT_OPTIONS.map((sport) => (
              <SelectItem key={sport} value={sport} className="text-xs">
                {sport}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground"
          onClick={handleRetry}
          disabled={loading}
          aria-label="Recarregar conteúdo da tribo"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      </div>

      {/* Carregando — skeletons no padrão do feed */}
      {loading && (
        <div className="space-y-4" aria-live="polite">
          {[0, 1].map((i) => (
            <Card
              key={i}
              className="border-none shadow-sm rounded-2xl bg-card p-4 space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-secondary/60 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-32 rounded bg-secondary/60 animate-pulse" />
                  <div className="h-2 w-20 rounded bg-secondary/40 animate-pulse" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-secondary/40 animate-pulse" />
              <div className="h-3 w-2/3 rounded bg-secondary/40 animate-pulse" />
            </Card>
          ))}
        </div>
      )}

      {/* Erro */}
      {!loading && error && (
        <Card className="border-none shadow-sm rounded-2xl bg-card">
          <CardContent className="p-6 text-center space-y-2">
            <Users className="w-8 h-8 text-orange-500/40 mx-auto" />
            <p className="text-sm font-medium">
              Não foi possível carregar esta tribo.
            </p>
            <p className="text-[11px] text-muted-foreground break-words">
              {error}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={handleRetry}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Estado vazio orientado */}
      {isEmpty && (
        <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center bg-card rounded-2xl shadow-sm border border-border/40">
          <TribeIcon
            tribe={tribe}
            className="w-10 h-10 opacity-20 mb-2 text-orange-500"
          />
          <p className="font-medium text-foreground">
            {sportFilter === "none"
              ? `Nenhuma publicação nesta tribo ainda.`
              : `Nenhuma publicação de ${sportFilter} nesta tribo ainda.`}
          </p>
          <p className="text-xs mt-1 max-w-xs">
            Publique a primeira no feed do Food Sport — ela entra aqui quando
            combinar com esta tribo.
          </p>
        </div>
      )}

      {/* Conteúdo real: posts da comunidade (F2) + editorial (F3) */}
      {!loading && !error && (
        <div className="space-y-6">
          {posts.length > 0 && (
            <div className="space-y-4">
              {posts.map((post) => (
                <FoodPostCard
                  key={post.id}
                  post={post}
                  onDeleted={handlePostDeleted}
                  stats={stats[post.id]}
                  onStatsChange={handleStatsChange}
                />
              ))}
              {content && content.hasMore && (
                <p className="text-center text-[11px] text-muted-foreground">
                  Mais publicações desta tribo aparecem no feed principal.
                </p>
              )}
            </div>
          )}

          {editorial.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Badge
                  variant="outline"
                  className="text-[9px] bg-orange-500/10 text-orange-600 border-orange-500/30 font-semibold"
                >
                  Editorial Food Sport
                </Badge>
              </div>
              {editorial.map((item) => (
                <FoodEditorialCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
