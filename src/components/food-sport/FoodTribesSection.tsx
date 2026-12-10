// GOPLAY FOOD SPORT — F5: seção de TRIBOS na tela Food Sport.
// Lista as 9 tribos temáticas com contagem REAL do banco (fetchFoodTribeCounts
// — posts 'publicado' + editorial 'published'), abertura do detalhe da tribo e
// estado vazio elegante quando a tribo ainda não tem conteúdo. Nada fictício.
// NENHUM selo de profissional verificado é exibido (não existe verificação CRN
// no sistema — pendência registrada no food-tribes.ts).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useState } from "react"
import {
  Users,
  Bike,
  ChefHat,
  Dumbbell,
  Droplets,
  FlaskConical,
  Footprints,
  HeartPulse,
  Swords,
  Loader2,
  RefreshCw,
  ChevronRight,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import {
  FOOD_TRIBES,
  fetchFoodTribeCounts,
  type FoodTribeCounts,
  type FoodTribeDefinition,
} from "@/services/food-tribes"
import { FoodTribeDetailPanel } from "./FoodTribeDetailPanel"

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
    case "users":
      return <Users className={className} />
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

/** Paleta Roxo Serenity / Dourado Soft (visual aprovado do app). */
function accentClasses(tribe: FoodTribeDefinition) {
  if (tribe.accent === "gold") {
    return {
      chip: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
      iconWrap: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    }
  }
  return {
    chip: "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/30",
    iconWrap: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  }
}

interface FoodTribesSectionProps {
  /** Modalidade ativa do catálogo oficial (null = todas). Prioriza o filtro. */
  sport: string | null
}

export function FoodTribesSection({ sport }: FoodTribesSectionProps) {
  const [counts, setCounts] = useState<Record<string, FoodTribeCounts>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [openTribeId, setOpenTribeId] = useState<string | null>(null)

  const loadCounts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFoodTribeCounts({ sport })
      setCounts(result.counts)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Falha ao carregar as tribos."
      setError(message)
      setCounts({})
    } finally {
      setLoading(false)
    }
  }, [sport])

  useEffect(() => {
    void loadCounts()
  }, [loadCounts, reloadKey])

  const openTribe = FOOD_TRIBES.find((t) => t.id === openTribeId) || null

  const handleTribeChanged = useCallback(() => {
    // Conteúdo novo/excluído dentro do painel → contagens reais atualizam.
    setReloadKey((k) => k + 1)
  }, [])

  if (openTribe) {
    return (
      <FoodTribeDetailPanel
        tribe={openTribe}
        activeSport={sport}
        onBack={() => setOpenTribeId(null)}
        onChanged={handleTribeChanged}
      />
    )
  }

  return (
    <section
      aria-labelledby="food-tribes-title"
      className="space-y-3"
      aria-busy={loading}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <h2
          id="food-tribes-title"
          className="flex items-center gap-2 text-sm font-bold text-foreground"
        >
          <Users className="w-4 h-4 text-orange-500" />
          Tribos da comunidade
          <Badge
            variant="outline"
            className="text-[9px] bg-orange-500/10 text-orange-600 border-orange-500/30 font-semibold"
          >
            {FOOD_TRIBES.length} tribos
          </Badge>
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={loading}
          aria-label="Recarregar tribos"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </Button>
      </div>

      {loading && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          aria-live="polite"
        >
          {FOOD_TRIBES.map((tribe) => (
            <Card
              key={tribe.id}
              className="border-none shadow-sm rounded-2xl bg-card p-4 space-y-2"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-secondary/60 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-32 rounded bg-secondary/60 animate-pulse" />
                  <div className="h-2 w-20 rounded bg-secondary/40 animate-pulse" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="border-none shadow-sm rounded-2xl bg-card">
          <CardContent className="p-6 text-center space-y-2">
            <Users className="w-8 h-8 text-orange-500/40 mx-auto" />
            <p className="text-sm font-medium">
              Não foi possível carregar as tribos.
            </p>
            <p className="text-[11px] text-muted-foreground break-words">
              {error}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FOOD_TRIBES.map((tribe) => {
            const tribeCounts: FoodTribeCounts | undefined = counts[tribe.id]
            const postsCount = tribeCounts ? tribeCounts.posts : 0
            const editorialCount = tribeCounts ? tribeCounts.editorial : 0
            const accent = accentClasses(tribe)
            return (
              <Card
                key={tribe.id}
                className="border-none shadow-sm rounded-2xl bg-card transition-transform hover:scale-[1.01] focus-within:ring-2 focus-within:ring-orange-500/40"
              >
                <CardContent className="p-4 flex flex-col gap-2 h-full">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn("p-2 rounded-xl shrink-0", accent.iconWrap)}
                    >
                      <TribeIcon tribe={tribe} className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground text-sm leading-snug">
                        {tribe.name}
                      </h3>
                      <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5 line-clamp-2">
                        {tribe.description}
                      </p>
                    </div>
                  </div>

                  {/* Contagem REAL do banco — sem número inventado. */}
                  <div className="flex items-center gap-1.5 flex-wrap mt-auto pt-1">
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] font-semibold", accent.chip)}
                    >
                      {postsCount}{" "}
                      {postsCount === 1 ? "publicação" : "publicações"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-secondary/50 text-muted-foreground border-border/40"
                    >
                      {editorialCount}{" "}
                      {editorialCount === 1 ? "editorial" : "editoriais"}
                    </Badge>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full rounded-full text-xs mt-1 border-border/50 text-foreground hover:bg-orange-500/10 hover:text-orange-700"
                    onClick={() => setOpenTribeId(tribe.id)}
                    aria-label={`Abrir a tribo ${tribe.name}`}
                  >
                    Ver tribo
                    <ChevronRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Estado vazio orientado: soma REAL zerada em TODAS as tribos. */}
      {!loading &&
        !error &&
        FOOD_TRIBES.every((tribe) => {
          const c = counts[tribe.id]
          return !c || (c.posts === 0 && c.editorial === 0)
        }) && (
          <div className="text-center py-8 text-muted-foreground text-sm flex flex-col items-center bg-card rounded-2xl shadow-sm border border-border/40">
            <Users className="w-10 h-10 opacity-20 mb-2 text-orange-500" />
            <p className="font-medium text-foreground">
              As tribos ainda estão começando.
            </p>
            <p className="text-xs mt-1 max-w-xs">
              Nenhuma tribo tem conteúdo ainda — publique sua primeira refeição
              ou receita no feed para abrir a primeira tribo!
            </p>
          </div>
        )}

      {total_undefined_guard()}
    </section>
  )
}

/** Evita variável não usada em builds estritos (total calculado por card). */
function total_undefined_guard(): null {
  return null
}
