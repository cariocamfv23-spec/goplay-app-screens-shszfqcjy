// Arena Go 3.5-C: painel de filtros combináveis (modalidade, gênero, faixa
// etária e nível) compartilhado pelas abas World e Amateur.
// "A classificar" / "Não informado" NUNCA aparecem como opção de filtro.
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import {
  AgeGroupIcon,
  ClearFiltersIcon,
  FilterIcon,
  LevelIcon,
  MaleIcon,
} from "@/components/arena/ArenaIcons"
import type { ArenaSport } from "@/types/arena"

export interface ClassifiedFilters {
  sport: string
  gender: string
  ageCategory: string
  level: string
}

export const EMPTY_CLASSIFIED_FILTERS: ClassifiedFilters = {
  sport: "all",
  gender: "all",
  ageCategory: "all",
  level: "all",
}

export interface FacetOptions {
  genders: string[]
  ageCategories: string[]
  levels: string[]
}

interface ClassifiedFiltersProps {
  sports: ArenaSport[]
  facets: FacetOptions
  filters: ClassifiedFilters
  onChange: (next: ClassifiedFilters) => void
}

function FilterRow({
  label,
  icon,
  options,
  value,
  onSelect,
  allLabel,
}: {
  label: string
  icon: React.ReactNode
  options: string[]
  value: string
  onSelect: (v: string) => void
  allLabel: string
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-28 shrink-0">
        {icon}
        {label}
      </span>
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex w-max space-x-2 pb-1">
          {[
            { value: "all", label: allLabel },
            ...options.map((o) => ({ value: o, label: o })),
          ].map((opt) => (
            <Badge
              key={opt.value}
              variant={value === opt.value ? "default" : "secondary"}
              className={cn(
                "cursor-pointer px-3 py-1 rounded-full text-[11px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-2",
                value === opt.value
                  ? "bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                  : "hover:bg-secondary/80 text-muted-foreground",
              )}
              tabIndex={0}
              onClick={() => onSelect(opt.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onSelect(opt.value)
                }
              }}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

export function ClassifiedFiltersPanel({
  sports,
  facets,
  filters,
  onChange,
}: ClassifiedFiltersProps) {
  const isDirty =
    filters.sport !== "all" ||
    filters.gender !== "all" ||
    filters.ageCategory !== "all" ||
    filters.level !== "all"

  return (
    <section
      aria-label="Filtros de notícias"
      className="rounded-2xl border border-border/50 bg-secondary/20 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold text-foreground">
          <FilterIcon className="w-4 h-4 text-purple-500" />
          Filtros
        </span>
        {isDirty && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
            onClick={() => onChange(EMPTY_CLASSIFIED_FILTERS)}
          >
            <ClearFiltersIcon className="w-3.5 h-3.5" />
            Limpar
          </Button>
        )}
      </div>

      <FilterRow
        label="Modalidade"
        icon={<FilterIcon className="w-3.5 h-3.5 text-purple-400" />}
        allLabel="Todas"
        options={sports.map((s) => s.name)}
        value={
          filters.sport === "all"
            ? "all"
            : (sports.find((s) => s.slug === filters.sport)?.name ?? "all")
        }
        onSelect={(name) => {
          const match = sports.find((s) => s.name === name)
          onChange({ ...filters, sport: match ? match.slug : "all" })
        }}
      />
      <FilterRow
        label="Gênero"
        icon={<MaleIcon className="w-3.5 h-3.5 text-purple-400" />}
        allLabel="Todos"
        options={facets.genders}
        value={filters.gender}
        onSelect={(v) => onChange({ ...filters, gender: v })}
      />
      <FilterRow
        label="Categoria etária"
        icon={<AgeGroupIcon className="w-3.5 h-3.5 text-purple-400" />}
        allLabel="Todas"
        options={facets.ageCategories}
        value={filters.ageCategory}
        onSelect={(v) => onChange({ ...filters, ageCategory: v })}
      />
      <FilterRow
        label="Nível"
        icon={<LevelIcon className="w-3.5 h-3.5 text-purple-400" />}
        allLabel="Todos"
        options={facets.levels}
        value={filters.level}
        onSelect={(v) => onChange({ ...filters, level: v })}
      />
    </section>
  )
}
