import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ChevronDown, MapPin, CalendarClock, ShieldCheck } from "lucide-react"
import {
  OpportunitiesFilterPanel,
  EmptySearchState,
  OpportunitiesSkeleton,
  OpportunityBadges,
  type OpportunityFilters,
  EMPTY_OPPORTUNITY_FILTERS,
} from "./opportunities-shared"

export default function OpportunitiesListPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [filters, setFilters] = useState<OpportunityFilters>(
    EMPTY_OPPORTUNITY_FILTERS,
  )
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Somente verificadas + publicadas + dentro do prazo (fonte única: sport_opportunities)
  useEffect(() => {
    let active = true
    setLoading(true)
    supabase
      .from("sport_opportunities")
      .select("*")
      .eq("status", "publicada")
      .eq("verification_state", "verificada")
      .or(
        "expires_at.is.null,expires_at.gte." +
          new Date().toISOString().slice(0, 10),
      )
      .order("published_at", { ascending: false, nullsFirst: false })
      .then(({ data, error: err }) => {
        if (!active) return
        if (err) {
          setError("Não foi possível carregar as oportunidades agora.")
          setItems([])
        } else {
          setItems(data as Record<string, unknown>[] ?? [])
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return items.filter((row) => {
      if (q) {
        const haystack = [
          row.title,
          row.description,
          row.organization_name,
          row.requirements,
          row.instructions,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (filters.modality && row.sport !== filters.modality) return false
      if (filters.type && row.type !== filters.type) return false
      if (filters.level && row.level !== filters.level) return false
      if (
        filters.state &&
        String(row.state ?? "").toUpperCase() !== filters.state
      )
        return false
      if (filters.city && row.city !== filters.city) return false
      if (filters.category && row.category !== filters.category) return false
      if (filters.gender && row.gender !== filters.gender) return false
      if (filters.position) {
        const positions = Array.isArray(row.positions)
          ? row.positions as string[]
          : row.position
            ? [String(row.position)]
            : []
        if (!positions.includes(filters.position)) return false
      }
      return true
    })
  }, [items, filters])

  const hasFilters = useMemo(
    () => Object.values(filters).some((value) => value !== ""),
    [filters],
  )

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <Link
          to="/oportunidades"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Central de Oportunidades
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          Oportunidades esportivas
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Peneiras, bolsas, recrutamento e vagas no esporte — verificadas,
          publicadas e dentro do prazo.
        </p>

        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 w-full sm:w-auto"
            >
              Filtros
              <ChevronDown
                className={
                  "ml-2 h-4 w-4 transition-transform " +
                  (filtersOpen ? "rotate-180" : "")
                }
                aria-hidden
              />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3">
              <OpportunitiesFilterPanel
                filters={filters}
                onChange={setFilters}
                onClear={() => setFilters(EMPTY_OPPORTUNITY_FILTERS)}
              />
            </div>
          </CollapsibleContent>
        </Collapsible>

        <div className="mt-5 space-y-3">
          {loading && <OpportunitiesSkeleton />}
          {!loading && error && (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center text-sm">
              {error}
            </div>
          )}
          {!loading && !error && filtered.length === 0 && (
            <EmptySearchState
              hasFilters={hasFilters}
              onClear={() => setFilters(EMPTY_OPPORTUNITY_FILTERS)}
            />
          )}
          {!loading &&
            !error &&
            filtered.map((row) => {
              const id = String(row.id)
              return (
                <Card
                  key={id}
                  className="overflow-hidden border-border/60 transition-shadow hover:shadow-md"
                >
                  <CardContent className="p-4">
                    <OpportunityBadges
                      opportunity={
                        row as {
                          type: string
                          modality?: string | null
                          level?: string | null
                        }
                      }
                    />
                    <button
                      type="button"
                      className="mt-2 block text-left text-lg font-semibold leading-snug hover:underline"
                      onClick={() => navigate(`/oportunidades/v/${id}`)}
                    >
                      {String(row.title ?? "Oportunidade")}
                    </button>
                    {row.organization_name ? (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {String(row.organization_name)}
                      </p>
                    ) : null}
                    {row.description ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {String(row.description)}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {(row.city || row.state) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden />
                          {[row.city, row.state].filter(Boolean).join(" - ")}
                        </span>
                      )}
                      {row.expires_at ? (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                          até{" "}
                          {new Date(String(row.expires_at)).toLocaleDateString(
                            "pt-BR",
                          )}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                        Verificada
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
        </div>
      </div>
    </div>
  )
}
