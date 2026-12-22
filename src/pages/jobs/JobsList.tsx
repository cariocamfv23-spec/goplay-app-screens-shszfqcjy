import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Search,
  MapPin,
  CalendarClock,
  Briefcase,
  SearchX,
  RotateCcw,
  AlertTriangle,
  LayoutDashboard,
} from "lucide-react"
import { SPORT_POSITIONS_CATALOG } from "@/services/sport-positions-catalog"
import {
  OPPORTUNITY_LEVEL_LABELS,
  OPPORTUNITY_LEVELS,
} from "@/services/opportunities"

const PAGE_SIZE = 10

interface JobRow {
  id: string
  title: string | null
  description: string | null
  sport: string | null
  category: string | null
  gender: string | null
  level: string | null
  city: string | null
  state: string | null
  organization_name: string | null
  expires_at: string | null
  application_deadline: string | null
  created_at: string | null
}

interface JobFilters {
  q: string
  sport: string
  level: string
  state: string
  city: string
  category: string
}

const EMPTY_FILTERS: JobFilters = {
  q: "",
  sport: "",
  level: "",
  state: "",
  city: "",
  category: "",
}

const CATEGORY_OPTIONS = [
  { value: "sub_13", label: "Sub-13" },
  { value: "sub_15", label: "Sub-15" },
  { value: "sub_17", label: "Sub-17" },
  { value: "sub_20", label: "Sub-20" },
  { value: "adulto", label: "Adulto" },
  { value: "master", label: "Master (30+)" },
]

function levelLabel(value: string | null): string {
  if (!value) return ""
  return (
    OPPORTUNITY_LEVEL_LABELS[
      (value as keyof typeof OPPORTUNITY_LEVEL_LABELS)
    ] ?? value
  )
}

export default function JobsList() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<JobRow[]>([])
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS)
  const [visible, setVisible] = useState(PAGE_SIZE)

  // Fonte única: sport_opportunities com opportunity_type='vaga_profissional',
  // publicadas e dentro do prazo (mesma regra de exposição pública da Central).
  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    const today = new Date().toISOString().slice(0, 10)
    supabase
      .from("sport_opportunities")
      .select(
        "id,title,description,sport,category,gender,level,city,state,organization_name,expires_at,application_deadline,created_at",
      )
      .eq("opportunity_type", "vaga_profissional")
      .eq("status", "publicada")
      .or(`expires_at.is.null,expires_at.gte.${today}`)
      .order("created_at", { ascending: false })
      .then(({ data, error: err }) => {
        if (!active) return
        if (err) {
          setError(
            "Não foi possível carregar as vagas agora. Verifique sua conexão e tente novamente.",
          )
          setItems([])
        } else {
          setItems(data as JobRow[] | null ?? [])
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
        const haystack = [row.title, row.organization_name, row.description]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (filters.sport && row.sport !== filters.sport) return false
      if (filters.level && row.level !== filters.level) return false
      if (
        filters.state &&
        String(row.state ?? "").toUpperCase() !== filters.state
      )
        return false
      if (filters.city && row.city !== filters.city) return false
      if (filters.category && row.category !== filters.category) return false
      return true
    })
  }, [items, filters])

  const cities = useMemo(
    () =>
      Array.from(
        new Set(items.map((row) => row.city).filter(Boolean) as string[]),
      ).sort(),
    [items],
  )

  const hasFilters = useMemo(
    () => Object.values(filters).some((value) => value !== ""),
    [filters],
  )

  const visibleRows = filtered.slice(0, visible)

  const set = (patch: Partial<JobFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
    setVisible(PAGE_SIZE)
  }

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"

  return (
    <div className="min-h-dvh bg-background pb-24 animate-fade-in">
      <div className="sticky top-0 z-20 border-b border-border/50 bg-background p-4">
        <div className="mx-auto max-w-3xl">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold">Vagas no Esporte</h1>
            <Link
              to="/jobs/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 px-3 py-1.5 text-xs font-semibold text-muted-foreground no-underline transition-colors hover:bg-secondary hover:text-foreground"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden />
              Painel do Recrutador
            </Link>
          </div>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <label htmlFor="jobs-search" className="sr-only">
              Buscar vagas por título, organização ou descrição
            </label>
            <Input
              id="jobs-search"
              type="search"
              value={filters.q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Buscar por título, organização ou descrição..."
              className="rounded-xl bg-secondary pl-9"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div>
              <label htmlFor="jobs-filter-sport" className="sr-only">
                Modalidade
              </label>
              <select
                id="jobs-filter-sport"
                className={selectClass}
                value={filters.sport}
                onChange={(e) => set({ sport: e.target.value })}
              >
                <option value="">Todas as modalidades</option>
                {SPORT_POSITIONS_CATALOG.map((entry) => (
                  <option key={entry.sport} value={entry.sport}>
                    {entry.sportLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="jobs-filter-level" className="sr-only">
                Nível
              </label>
              <select
                id="jobs-filter-level"
                className={selectClass}
                value={filters.level}
                onChange={(e) => set({ level: e.target.value })}
              >
                <option value="">Todos os níveis</option>
                {OPPORTUNITY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {OPPORTUNITY_LEVEL_LABELS[level]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="jobs-filter-state" className="sr-only">
                Estado (UF)
              </label>
              <Input
                id="jobs-filter-state"
                value={filters.state}
                onChange={(e) => set({ state: e.target.value.toUpperCase() })}
                placeholder="UF (SP, RJ...)"
                maxLength={2}
                className="bg-secondary"
              />
            </div>
            <div>
              <label htmlFor="jobs-filter-city" className="sr-only">
                Cidade
              </label>
              <select
                id="jobs-filter-city"
                className={selectClass}
                value={filters.city}
                onChange={(e) => set({ city: e.target.value })}
              >
                <option value="">Todas as cidades</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="jobs-filter-category" className="sr-only">
                Categoria
              </label>
              <select
                id="jobs-filter-category"
                className={selectClass}
                value={filters.category}
                onChange={(e) => set({ category: e.target.value })}
              >
                <option value="">Todas as categorias</option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => set(EMPTY_FILTERS)}
                className="h-10"
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-4 p-4">
        {loading && (
          <div
            aria-busy="true"
            aria-label="Carregando vagas"
            className="space-y-4"
          >
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center"
          >
            <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
            <p className="text-sm font-medium">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
              Tentar novamente
            </Button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/50 p-10 text-center">
            <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="font-medium">
              {hasFilters
                ? "Nenhuma vaga encontrada"
                : "Ainda não há vagas abertas"}
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              {hasFilters
                ? "Tente ajustar a busca ou os filtros — novas vagas aparecem aqui assim que forem publicadas e verificadas."
                : "Quando organizações publicarem vagas profissionais verificadas, elas aparecem aqui automaticamente."}
            </p>
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => set(EMPTY_FILTERS)}
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                Limpar filtros
              </Button>
            )}
          </div>
        )}

        {!loading &&
          !error &&
          visibleRows.map((job) => {
            const encerrada =
              job.expires_at != null &&
              job.expires_at < new Date().toISOString().slice(0, 10)
            return (
              <Card
                key={job.id}
                className="cursor-pointer border-border/40 shadow-md transition-shadow hover:shadow-lg"
              >
                <button
                  type="button"
                  className="block w-full text-left"
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  aria-label={`Ver detalhes da vaga ${job.title ?? ""}`}
                >
                  <CardContent className="p-4">
                    <div className="mb-3 flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-800 to-amber-500 text-white">
                        <Briefcase className="h-5 w-5" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold">
                          {job.title ?? "Vaga"}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {job.organization_name ?? "Organização"}
                        </p>
                      </div>
                    </div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      {job.sport && (
                        <Badge variant="secondary">{job.sport}</Badge>
                      )}
                      {job.level && (
                        <Badge variant="outline">{levelLabel(job.level)}</Badge>
                      )}
                      {(job.city || job.state) && (
                        <Badge variant="outline" className="gap-1">
                          <MapPin className="h-3 w-3" aria-hidden />
                          {[job.city, job.state].filter(Boolean).join(" - ")}
                        </Badge>
                      )}
                      {encerrada && (
                        <Badge variant="destructive">Encerrada</Badge>
                      )}
                    </div>
                    {job.description ? (
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {job.description}
                      </p>
                    ) : null}
                    <p className="mt-2 text-right text-xs text-muted-foreground">
                      {job.created_at
                        ? `Publicada em ${new Date(job.created_at).toLocaleDateString("pt-BR")}`
                        : null}
                      {job.application_deadline
                        ? ` · até ${new Date(job.application_deadline).toLocaleDateString("pt-BR")}`
                        : null}
                    </p>
                  </CardContent>
                </button>
              </Card>
            )
          })}

        {!loading && !error && filtered.length > visible && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
          >
            <CalendarClock className="mr-2 h-4 w-4" aria-hidden />
            Carregar mais vagas ({filtered.length - visible} restantes)
          </Button>
        )}
      </div>
    </div>
  )
}
