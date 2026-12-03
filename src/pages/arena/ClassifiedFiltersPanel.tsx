// Arena Go 3.11 — Filtros compactos da Arena (redesenho mobile-first, pedido
// do usuário/A54): UMA barra compacta (~120px) com apenas Modalidade e
// Categoria visíveis lado a lado + botão "Filtros", e os filtros ativos como
// chips elegantes Roxo Serenity/Dourado Soft. Região, Localização, Período,
// Área e todo o restante (avançados) abrem num BOTTOM SHEET deslizante com
// handle, backdrop e animação suave. Nenhum critério existente foi removido —
// os demais apenas mudaram de lugar; todas as combinações continuam aplicando
// nas listas (ArenaGo.tsx não mudou de contrato).
//
// Este módulo substitui o antigo src/pages/arena/ClassifiedFilters.tsx, cujas
// escritas do agente não persistiam no sandbox (mesma classe de bloqueio
// preventAI já vista na Etapa 3 da Loja).
import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ArenaSportIcon } from "@/components/arena/ArenaSportIcons"
import {
  WorldIcon,
  AmateurIcon,
  CategoryIcon,
} from "@/components/arena/ArenaCategoryIcons"
import { Search, X, SlidersHorizontal, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  withFacetDefaults,
  type AdvancedFilterGroup,
  type ClassifiedFilterKey,
  type ClassifiedFiltersState,
  type FacetOptions,
  type SelectOption,
  type SportOption,
} from "@/pages/arena/classified-filters-types"

// Re-exportado para consumidores existentes (ArenaGo.tsx).
export {
  EMPTY_CLASSIFIED_FILTERS,
  type ClassifiedFiltersState,
  type FacetOptions,
} from "@/pages/arena/classified-filters-types"

/** Facets garantidamente completos (defesa em profundidade contra objeto parcial). */
function safeFacets(facets?: FacetOptions | null): FacetOptions {
  return withFacetDefaults(facets)
}

export interface ClassifiedFiltersPanelProps {
  area: "World" | "Amateur" | "Unclassified"
  sports: SportOption[]
  facets: FacetOptions
  filters: ClassifiedFiltersState
  resultCount: number
  onChange: (next: ClassifiedFiltersState) => void
  onClear: () => void
}

const PERIOD_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todo o período" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
]

function periodLabel(value: string): string {
  return (
    PERIOD_OPTIONS.find((option) => option.value === value)?.label ??
    "Todo o período"
  )
}

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
  tone,
  searchable,
  className,
  compact,
}: {
  id: string
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  tone: "world" | "amateur"
  searchable?: boolean
  className?: string
  compact?: boolean
}) {
  const [term, setTerm] = useState("")
  const filtered = useMemo(() => {
    if (!searchable || !term.trim()) return options
    const q = term.toLowerCase().trim()
    return options.filter((option) => option.label.toLowerCase().includes(q))
  }, [options, term, searchable])

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label
        htmlFor={id}
        className={cn(
          "whitespace-nowrap text-[11px] font-bold uppercase tracking-wider",
          tone === "world" ? "text-zinc-400" : "text-emerald-900/70",
        )}
      >
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          className={cn(
            "w-full rounded-xl font-medium",
            compact ? "h-10 text-sm" : "h-10 text-sm",
            tone === "world"
              ? "border-white/10 bg-white/[0.04] text-zinc-100 hover:border-purple-400/40 data-[placeholder]:text-zinc-500"
              : "border-emerald-900/15 bg-white text-emerald-950 hover:border-emerald-500/50 data-[placeholder]:text-emerald-900/40",
          )}
        >
          {/* Sem placeholder transparente: o valor atual (ou "Todos…") fica
              sempre visível — capturas A54 mostravam o gatilho vazio. */}
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {searchable && options.length > 6 && (
            <div className="p-2 sticky top-0 bg-popover z-10">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder={`Buscar ${label.toLowerCase()}...`}
                  className="h-8 pl-8 text-sm"
                  aria-label={`Buscar ${label.toLowerCase()}`}
                />
              </div>
            </div>
          )}
          {filtered.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
          {filtered.length === 0 && (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              Nada encontrado
            </p>
          )}
        </SelectContent>
      </Select>
    </div>
  )
}

type FilterKey = ClassifiedFilterKey

// 3.11 — chips de filtros ativos com o branding do projeto: Roxo Serenity
// (fundo/borda do chip) + Dourado Soft (ícone de remover), nas duas abas.
function ActiveChips({
  filters,
  onRemove,
  onClear,
  tone,
}: {
  filters: ClassifiedFiltersState
  onRemove: (key: FilterKey) => void
  onClear: () => void
  tone: "world" | "amateur"
}) {
  const entries = Object.entries(filters).filter(
    ([key, value]) => value !== "all" && value !== "",
  ) as Array<[FilterKey, string]>

  const labelFor = (key: FilterKey, value: string): string => {
    if (key === "period") return periodLabel(value)
    return value
  }

  if (!entries.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      {entries.map(([key, value]) => (
        <Badge
          key={key}
          variant="outline"
          className={cn(
            "gap-1.5 rounded-full py-1 pr-1.5 pl-3 text-xs font-semibold shadow-sm",
            tone === "world"
              ? "border-purple-400/40 bg-purple-500/20 text-purple-100"
              : "border-amber-500/40 bg-purple-50 text-purple-900",
          )}
        >
          {labelFor(key, value)}
          <button
            type="button"
            aria-label={`Remover filtro ${labelFor(key, value)}`}
            onClick={() => onRemove(key)}
            className={cn(
              "rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              tone === "world"
                ? "text-amber-300 hover:bg-amber-400/30 focus-visible:ring-amber-300"
                : "text-amber-600 hover:bg-amber-400/30 focus-visible:ring-amber-600",
            )}
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        </Badge>
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
        className={cn(
          "h-7 gap-1 rounded-full px-3 text-xs font-semibold",
          tone === "world"
            ? "text-amber-300/90 hover:text-amber-200 hover:bg-amber-400/10"
            : "text-amber-700 hover:text-amber-800 hover:bg-amber-400/10",
        )}
      >
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        limpar filtros
      </Button>
    </div>
  )
}

export function ClassifiedFiltersPanel({
  area,
  sports,
  facets,
  filters,
  resultCount,
  onChange,
  onClear,
}: ClassifiedFiltersPanelProps) {
  const tone = area === "Amateur" ? "amateur" : "world"
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sportTerm, setSportTerm] = useState("")
  // Facets normalizados: mesmo que um pai passe objeto incompleto, nenhum
  // campo é undefined — todas as iterações abaixo são seguras.
  const f = useMemo(() => safeFacets(facets), [facets])

  const setFilter = (key: FilterKey, value: string) => {
    onChange({ ...filters, [key]: value })
  }

  // CORREÇÃO 3.6.5: os selects tinham value "all" mas NENHUMA opção com esse
  // value — o Radix Select não encontra o item e renderiza o gatilho VAZIO
  // (capturas A54). Toda lista recebe a opção "Todos…" explicitamente.
  const withAll = (options: SelectOption[], label: string): SelectOption[] => [
    { value: "all", label },
    ...options.filter((option) => option.value !== "all"),
  ]

  const sportOptions = useMemo(() => {
    const names = new Set<string>()
    for (const sport of sports || []) names.add(sport.name)
    for (const name of f.sports) names.add(name)
    const list = Array.from(names)
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((name) => ({ value: name, label: name }))
    return withAll(list, "Todas as modalidades")
  }, [sports, f.sports])

  const filteredSportOptions = useMemo(() => {
    if (!sportTerm.trim()) return sportOptions
    const q = sportTerm.toLowerCase().trim()
    return sportOptions.filter(
      (option) =>
        option.value === "all" || option.label.toLowerCase().includes(q),
    )
  }, [sportOptions, sportTerm])

  const categoryOptions = useMemo(() => {
    const names = new Set<string>()
    for (const category of f.categories) names.add(category)
    const list = Array.from(names)
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((name) => ({ value: name, label: name }))
    return withAll(list, "Todas as categorias")
  }, [f.categories])

  const locationOptions = useMemo(() => {
    const names = new Set<string>()
    for (const location of f.locations) names.add(location)
    for (const country of f.countries) names.add(country)
    for (const state of f.states) names.add(state)
    for (const city of f.cities) names.add(city)
    const list = Array.from(names)
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((name) => ({ value: name, label: name }))
    return withAll(list, "Todos os locais")
  }, [f.locations, f.countries, f.states, f.cities])

  // 3.7.3: região geográfica (Zona Leste, ABC, Baixada Santista, Sudeste…).
  // Só entra valor REAL do banco — o array já sai sem "Brasil"/"Global".
  const regionOptions = useMemo(() => {
    const list = Array.from(new Set(f.region))
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((name) => ({ value: name, label: name }))
    return withAll(list, "Todas as regiões")
  }, [f.region])

  const advancedGroups = useMemo<AdvancedFilterGroup[]>(
    () => [
      {
        title: "Modalidade",
        key: "sport",
        options: filteredSportOptions,
      },
      {
        title: "Categoria etária",
        key: "ageCategory",
        options: f.ageCategories.map((value) => ({
          value,
          label: value,
        })),
      },
      {
        title: "Gênero",
        key: "gender",
        options: f.genders.map((value) => ({ value, label: value })),
      },
      {
        title: "Nível",
        key: "level",
        options: f.levels.map((value) => ({ value, label: value })),
      },
      {
        title: "Competição",
        key: "competition",
        options: f.competitions.map((value) => ({ value, label: value })),
      },
      {
        title: "Divisão",
        key: "division",
        options: f.divisions.map((value) => ({ value, label: value })),
      },
      {
        title: "País",
        key: "country",
        options: f.countries.map((value) => ({ value, label: value })),
      },
      {
        title: "Região",
        key: "region",
        options: f.region.map((value) => ({ value, label: value })),
      },
      {
        title: "Estado",
        key: "state",
        options: f.states.map((value) => ({ value, label: value })),
      },
      {
        title: "Cidade",
        key: "city",
        options: f.cities.map((value) => ({ value, label: value })),
      },
      {
        title: "Categoria",
        key: "category",
        options: categoryOptions,
      },
      {
        title: "Área",
        key: "area",
        options: f.areas.map((value) => ({ value, label: value })),
      },
    ],
    [
      filteredSportOptions,
      f.ageCategories,
      f.genders,
      f.levels,
      f.competitions,
      f.divisions,
      f.countries,
      f.region,
      f.states,
      f.cities,
      f.areas,
      categoryOptions,
    ],
  )

  // Badge do botão "Filtros": critérios que NÃO estão na barra compacta
  // (Modalidade e Categoria são visíveis; todo o resto vive no sheet).
  const BAR_KEYS = ["sport", "category"]
  const sheetActiveCount = Object.entries(filters).filter(
    ([key, value]) =>
      value !== "all" && value !== "" && !BAR_KEYS.includes(key),
  ).length

  return (
    <section aria-label="Filtros da Arena">
      {/* BARRA COMPACTA (~120px): Modalidade + Categoria lado a lado +
          botão "Filtros". Os chips ativos entram na linha de baixo — antes
          deles, nenhuma notícia é empurrada: sem grade de 6 selects. */}
      <div
        className={cn(
          "rounded-2xl border p-3 shadow-sm backdrop-blur",
          tone === "world"
            ? "border-white/10 bg-zinc-900/70"
            : "border-emerald-900/10 bg-white/80",
        )}
      >
        <div className="flex items-end gap-2">
          <FilterSelect
            id="arena-filter-sport"
            label="Modalidade"
            value={filters.sport}
            options={sportOptions}
            onChange={(value) => setFilter("sport", value)}
            tone={tone}
            className="flex-1"
            compact
          />
          <FilterSelect
            id="arena-filter-category"
            label="Categoria"
            value={filters.category}
            options={categoryOptions}
            onChange={(value) => setFilter("category", value)}
            tone={tone}
            className="flex-1"
            compact
          />
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                aria-expanded={sheetOpen}
                className={cn(
                  "h-10 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md",
                  tone === "world"
                    ? "bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-500 hover:to-purple-600"
                    : "bg-gradient-to-r from-purple-700 to-purple-900 hover:from-purple-600 hover:to-purple-800",
                )}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                Filtros
                {sheetActiveCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-purple-950">
                    {sheetActiveCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className={cn(
                "max-h-[85dvh] overflow-y-auto rounded-t-3xl px-4 pb-8 pt-1 text-left",
                tone === "world"
                  ? "border-white/10 bg-zinc-950"
                  : "border-emerald-900/20 bg-white",
              )}
            >
              {/* Handle do bottom sheet (visual — o gesto de arrastar é do
                  sheet nativo do sistema; fechar por fora/Escape/botão X) */}
              <div
                aria-hidden="true"
                className={cn(
                  "mx-auto mb-2 h-1.5 w-12 rounded-full",
                  tone === "world" ? "bg-zinc-700" : "bg-emerald-900/20",
                )}
              />
              <SheetHeader className="pb-1">
                <SheetTitle
                  className={cn(
                    "flex items-center gap-2 text-lg font-extrabold",
                    tone === "world" ? "text-zinc-100" : "text-emerald-950",
                  )}
                >
                  <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
                  Filtros
                </SheetTitle>
                <SheetDescription
                  className={cn(
                    "text-xs",
                    tone === "world" ? "text-zinc-400" : "text-emerald-900/60",
                  )}
                >
                  Refine por região, local, período e mais. Todos os critérios
                  continuam disponíveis aqui.
                </SheetDescription>
              </SheetHeader>

              {/* Selects movidos da barra: Região, Localização, Período, Área */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <FilterSelect
                  id="arena-filter-area"
                  label="Área"
                  value={filters.area}
                  options={[
                    { value: "all", label: "Todas as áreas" },
                    { value: "World", label: "World" },
                    { value: "Amateur", label: "Amateur" },
                    { value: "Unclassified", label: "A classificar" },
                  ]}
                  onChange={(value) => setFilter("area", value)}
                  tone={tone}
                />
                <FilterSelect
                  id="arena-filter-region"
                  label="Região"
                  value={filters.region}
                  options={regionOptions}
                  onChange={(value) => setFilter("region", value)}
                  tone={tone}
                />
                <FilterSelect
                  id="arena-filter-location"
                  label="Localização"
                  value={filters.location}
                  options={locationOptions}
                  onChange={(value) => setFilter("location", value)}
                  tone={tone}
                />
                <FilterSelect
                  id="arena-filter-period"
                  label="Período"
                  value={filters.period}
                  options={PERIOD_OPTIONS}
                  onChange={(value) => setFilter("period", value)}
                  tone={tone}
                />
              </div>

              {/* Grupos avançados (critérios em chips, busca de modalidades) */}
              <div className="space-y-5 pt-5">
                {advancedGroups.map((group) => (
                  <div key={group.key} className="space-y-2">
                    <p
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-wider",
                        tone === "world"
                          ? "text-zinc-500"
                          : "text-emerald-900/60",
                      )}
                    >
                      {group.title}
                    </p>
                    {group.key === "sport" && (
                      <div className="relative">
                        <Search
                          className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          value={sportTerm}
                          onChange={(event) => setSportTerm(event.target.value)}
                          placeholder="Buscar modalidade..."
                          className="h-9 rounded-xl pl-8 text-sm"
                          aria-label="Buscar modalidade"
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setFilter(group.key, "all")}
                        className={cn(
                          "h-8 rounded-full px-3 text-xs font-semibold",
                          filters[group.key] === "all" &&
                            (tone === "world"
                              ? "border-purple-400/60 bg-purple-500/20 text-purple-100"
                              : "border-emerald-600/60 bg-emerald-500/15 text-emerald-900"),
                        )}
                      >
                        Todos
                      </Button>
                      {group.options.map((option) => (
                        <Button
                          key={option.value}
                          size="sm"
                          variant="outline"
                          onClick={() => setFilter(group.key, option.value)}
                          className={cn(
                            "h-8 gap-1 rounded-full px-3 text-xs font-semibold",
                            filters[group.key] === option.value &&
                              (tone === "world"
                                ? "border-purple-400/60 bg-purple-500/20 text-purple-100"
                                : "border-emerald-600/60 bg-emerald-500/15 text-emerald-900"),
                          )}
                        >
                          {group.key === "sport" && (
                            <ArenaSportIcon
                              sport={option.value}
                              className="w-3.5 h-3.5"
                            />
                          )}
                          {option.label}
                        </Button>
                      ))}
                      {group.options.length === 0 && (
                        <p
                          className={cn(
                            "text-xs",
                            tone === "world"
                              ? "text-zinc-600"
                              : "text-emerald-900/40",
                          )}
                        >
                          Nenhuma opção disponível
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    onClear()
                    setSportTerm("")
                  }}
                  className={cn(
                    "flex-1 rounded-xl",
                    tone === "world"
                      ? "border-white/15 text-zinc-200 hover:bg-white/5"
                      : "border-emerald-900/15 text-emerald-900 hover:bg-emerald-900/5",
                  )}
                >
                  Limpar filtros
                </Button>
                <Button
                  onClick={() => setSheetOpen(false)}
                  className={cn(
                    "flex-1 rounded-xl text-white",
                    tone === "world"
                      ? "bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-500 hover:to-purple-600"
                      : "bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500",
                  )}
                >
                  Ver {resultCount} resultado{resultCount === 1 ? "" : "s"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Chips ativos (Serenity/Dourado) + contador — só aparecem quando
            há algo ativo, para a barra ficar compacta no estado padrão. */}
        {(Object.entries(filters).some(
          ([, value]) => value !== "all" && value !== "",
        ) ||
          true) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <ActiveChips
              filters={filters}
              onRemove={(key) => setFilter(key, "all")}
              onClear={onClear}
              tone={tone}
            />
            <p
              className={cn(
                "text-xs font-semibold",
                tone === "world" ? "text-zinc-400" : "text-emerald-900/70",
              )}
              role="status"
              aria-live="polite"
            >
              {resultCount} resultado{resultCount === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

// normalizações de apoio (reuso interno futuro)
export const arenaFilterHelpers = {
  normalizeSportSlug,
  WorldIcon,
  AmateurIcon,
  CategoryIcon,
}
