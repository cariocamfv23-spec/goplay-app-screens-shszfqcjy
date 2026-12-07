import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { SearchX, RotateCcw } from "lucide-react"
import { SPORT_POSITIONS_CATALOG } from "@/services/sport-positions-catalog"
import {
  OPPORTUNITY_TYPE_OPTIONS,
  OPPORTUNITY_LEVEL_OPTIONS,
} from "@/services/opportunities"

export interface OpportunityFilters {
  q: string
  modality: string
  type: string
  position: string
  city: string
  state: string
  category: string
  level: string
  gender: string
}

export const EMPTY_OPPORTUNITY_FILTERS: OpportunityFilters = {
  q: "",
  modality: "",
  type: "",
  position: "",
  city: "",
  state: "",
  category: "",
  level: "",
  gender: "",
}

export function OpportunitiesFilterPanel({
  filters,
  onChange,
  onClear,
}: {
  filters: OpportunityFilters
  onChange: (next: OpportunityFilters) => void
  onClear: () => void
}) {
  const [cities, setCities] = useState<string[]>([])

  useEffect(() => {
    let active = true
    // Cidades reais disponíveis nas oportunidades publicadas (sem inventar lista)
    supabase
      .from("sport_opportunities")
      .select("city")
      .eq("status", "publicada")
      .not("city", "is", null)
      .then(({ data }) => {
        if (!active || !data) return
        const unique = Array.from(
          new Set(data.map((row) => String(row.city)).filter(Boolean)),
        ).sort()
        setCities(unique)
      })
    return () => {
      active = false
    }
  }, [])

  const set = (patch: Partial<OpportunityFilters>) =>
    onChange({ ...filters, ...patch })

  const hasFilters = Object.values(filters).some((value) => value !== "")

  return (
    <div
      className="rounded-2xl border border-border/60 bg-card/80 p-4 space-y-3"
      aria-label="Filtros de oportunidades"
    >
      <div>
        <label htmlFor="opp-filter-q" className="text-sm font-medium">
          Buscar
        </label>
        <Input
          id="opp-filter-q"
          type="search"
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Palavra-chave, organização, requisito..."
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="opp-filter-modality" className="text-sm font-medium">
            Modalidade
          </label>
          <select
            id="opp-filter-modality"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.modality}
            onChange={(e) => set({ modality: e.target.value, position: "" })}
          >
            <option value="">Todas</option>
            {SPORT_POSITIONS_CATALOG.map((entry) => (
              <option key={entry.sport} value={entry.sport}>
                {entry.sportLabel}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-position" className="text-sm font-medium">
            Posição / Função
          </label>
          <select
            id="opp-filter-position"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.position}
            onChange={(e) => set({ position: e.target.value })}
            disabled={!filters.modality}
          >
            <option value="">
              {filters.modality ? "Todas as posições" : "Escolha a modalidade"}
            </option>
            {filters.modality &&
              SPORT_POSITIONS_CATALOG.find(
                (e) => e.sport === filters.modality,
              )?.positions.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-type" className="text-sm font-medium">
            Tipo
          </label>
          <select
            id="opp-filter-type"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.type}
            onChange={(e) => set({ type: e.target.value })}
          >
            <option value="">Todos</option>
            {OPPORTUNITY_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-level" className="text-sm font-medium">
            Nível
          </label>
          <select
            id="opp-filter-level"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.level}
            onChange={(e) => set({ level: e.target.value })}
          >
            <option value="">Todos</option>
            {OPPORTUNITY_LEVEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-state" className="text-sm font-medium">
            Estado (UF)
          </label>
          <Input
            id="opp-filter-state"
            value={filters.state}
            onChange={(e) => set({ state: e.target.value.toUpperCase() })}
            placeholder="SP, RJ, MG..."
            maxLength={2}
          />
        </div>
        <div>
          <label htmlFor="opp-filter-city" className="text-sm font-medium">
            Cidade
          </label>
          <select
            id="opp-filter-city"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.city}
            onChange={(e) => set({ city: e.target.value })}
          >
            <option value="">Todas</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-category" className="text-sm font-medium">
            Categoria
          </label>
          <select
            id="opp-filter-category"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.category}
            onChange={(e) => set({ category: e.target.value })}
          >
            <option value="">Todas</option>
            <option value="sub_13">Sub-13</option>
            <option value="sub_15">Sub-15</option>
            <option value="sub_17">Sub-17</option>
            <option value="sub_20">Sub-20</option>
            <option value="adulto">Adulto</option>
            <option value="master">Master (30+)</option>
          </select>
        </div>
        <div>
          <label htmlFor="opp-filter-gender" className="text-sm font-medium">
            Gênero
          </label>
          <select
            id="opp-filter-gender"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={filters.gender}
            onChange={(e) => set({ gender: e.target.value })}
          >
            <option value="">Todos</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
            <option value="misto">Misto</option>
          </select>
        </div>
      </div>

      {hasFilters && (
        <Button variant="outline" size="sm" onClick={onClear}>
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          Limpar filtros
        </Button>
      )}
    </div>
  )
}

export function EmptySearchState({
  hasFilters,
  onClear,
}: {
  hasFilters: boolean
  onClear: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/50 p-10 text-center">
      <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden />
      <p className="font-medium">Nenhuma oportunidade encontrada</p>
      <p className="max-w-md text-sm text-muted-foreground">
        {hasFilters
          ? "Tente ajustar os filtros — ou volte mais tarde: novas oportunidades aparecem aqui assim que forem publicadas e verificadas."
          : "Ainda não há oportunidades verificadas e publicadas dentro do prazo. Assim que a equipe de curadoria publicar, elas aparecem aqui automaticamente."}
      </p>
      {hasFilters && (
        <Button variant="outline" size="sm" onClick={onClear}>
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          Limpar filtros
        </Button>
      )}
    </div>
  )
}

export function OpportunitiesSkeleton() {
  return (
    <div
      className="space-y-3"
      aria-busy="true"
      aria-label="Carregando oportunidades"
    >
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-28 w-full rounded-2xl" />
      ))}
    </div>
  )
}

export function opportunityTypeLabel(value: string): string {
  return (
    OPPORTUNITY_TYPE_OPTIONS.find((option) => option.value === value)?.label ??
    value
  )
}

export function OpportunityBadges({
  opportunity,
}: {
  opportunity: {
    type: string
    modality?: string | null
    level?: string | null
  }
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge className="bg-purple-600/90 hover:bg-purple-600 text-white">
        {opportunityTypeLabel(opportunity.type)}
      </Badge>
      {opportunity.modality && (
        <Badge variant="secondary">{opportunity.modality}</Badge>
      )}
      {opportunity.level && (
        <Badge variant="outline">
          {OPPORTUNITY_LEVEL_OPTIONS.find((o) => o.value === opportunity.level)
            ?.label ?? opportunity.level}
        </Badge>
      )}
    </div>
  )
}
