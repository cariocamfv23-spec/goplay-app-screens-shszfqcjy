import { useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import {
  NewsIcon,
  FilterIcon,
  ClearFiltersIcon,
  LocationIcon,
} from "@/components/arena/ArenaIcons"
import { cn } from "@/lib/utils"
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"
import type { ArenaSport, NewsArticle } from "@/types/arena"

interface Facets {
  genders: string[]
  ageCategories: string[]
  levels: string[]
}

interface ClassifiedNewsProps {
  area: "World" | "Amateur"
  articles: NewsArticle[]
  sports: ArenaSport[]
  facets: Facets
  loading: boolean
  error: string | null
  activeSport: string
  onSportChange: (slug: string) => void
  gender: string
  onGenderChange: (v: string) => void
  ageCategory: string
  onAgeCategoryChange: (v: string) => void
  level: string
  onLevelChange: (v: string) => void
  onOpenArticle: (a: NewsArticle) => void
  onClearFilters: () => void
  onRetry: () => void
}

const ALL = "all"

/** Artigo sem classificação completa — exibido com badge honesto "A classificar". */
export function isUnclassifiedArticle(a: NewsArticle): boolean {
  const x = a as unknown as {
    area?: string | null
    gender?: string | null
    age_category?: string | null
    level?: string | null
  }
  return (
    !x.area ||
    x.area === UNCLASSIFIED ||
    !x.gender ||
    x.gender === GENDER_NOT_INFORMED ||
    !x.age_category ||
    x.age_category === UNCLASSIFIED ||
    !x.level ||
    x.level === UNCLASSIFIED
  )
}

/** Badges de classificação — nunca inventa categoria: mostra "A classificar". */
function ClassificationBadges({ article }: { article: NewsArticle }) {
  const a = article as unknown as {
    area?: string | null
    gender?: string | null
    age_category?: string | null
    level?: string | null
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {a.area && a.area !== UNCLASSIFIED ? (
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] font-bold uppercase tracking-wider",
            a.area === "World"
              ? "border-purple-500/40 text-purple-500 bg-purple-500/10"
              : "border-amber-500/40 text-amber-600 bg-amber-500/10",
          )}
        >
          {a.area}
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="text-[10px] font-bold uppercase tracking-wider border-dashed border-muted-foreground/40 text-muted-foreground bg-muted/40"
        >
          A classificar
        </Badge>
      )}
      {a.gender && a.gender !== GENDER_NOT_INFORMED && (
        <Badge variant="secondary" className="text-[10px] font-semibold">
          {a.gender}
        </Badge>
      )}
      {a.age_category && a.age_category !== UNCLASSIFIED && (
        <Badge variant="secondary" className="text-[10px] font-semibold">
          {a.age_category}
        </Badge>
      )}
      {a.level && a.level !== UNCLASSIFIED && (
        <Badge variant="secondary" className="text-[10px] font-semibold">
          {a.level}
        </Badge>
      )}
    </div>
  )
}

function FacetSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          aria-label={label}
          className="h-9 bg-secondary/50 border-none rounded-xl text-xs focus-visible:ring-purple-600/50"
        >
          <SelectValue placeholder={`Todo ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function EmptyState({
  title,
  description,
  showClear,
  onClearFilters,
}: {
  title: string
  description: string
  showClear?: boolean
  onClearFilters?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 animate-in zoom-in duration-300">
      <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center shadow-inner">
        <NewsIcon className="w-10 h-10 text-muted-foreground/50" />
      </div>
      <div className="space-y-1">
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      </div>
      {showClear && onClearFilters && (
        <Button
          variant="outline"
          className="mt-2 rounded-xl text-purple-600 border-purple-600/30 hover:bg-purple-600/10 gap-2"
          onClick={onClearFilters}
        >
          <ClearFiltersIcon className="w-4 h-4" />
          Limpar Filtros
        </Button>
      )}
    </div>
  )
}

export function ClassifiedNews({
  area,
  articles,
  sports,
  facets,
  loading,
  error,
  activeSport,
  onSportChange,
  gender,
  onGenderChange,
  ageCategory,
  onAgeCategoryChange,
  level,
  onLevelChange,
  onOpenArticle,
  onClearFilters,
  onRetry,
}: ClassifiedNewsProps) {
  const activeFilters =
    (activeSport !== ALL ? 1 : 0) +
    (gender !== ALL ? 1 : 0) +
    (ageCategory !== ALL ? 1 : 0) +
    (level !== ALL ? 1 : 0)

  const unclassifiedCount = useMemo(
    () => articles.filter(isUnclassifiedArticle).length,
    [articles],
  )

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-purple-600 border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-muted-foreground">
          Carregando notícias {area === "World" ? "World" : "Amateur"}...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (articles.length === 0) {
    return (
      <EmptyState
        title={
          activeFilters > 0
            ? "Nenhuma notícia com esses filtros"
            : area === "World"
              ? "Arena Go World em preparação"
              : "Arena Go Amateur em preparação"
        }
        description={
          activeFilters > 0
            ? "Não encontramos matérias para a combinação de filtros aplicada. Tente ampliar a busca."
            : area === "World"
              ? "Ainda não há matérias classificadas na área World (esporte profissional e mundial). Em breve a redação publica aqui."
              : "Ainda não há matérias classificadas na área Amateur (várzea, amador e comunidade). Em breve a redação publica aqui."
        }
        showClear={activeFilters > 0}
        onClearFilters={onClearFilters}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Filtros combináveis da área — facetas reais, sem "A classificar" */}
      <div className="rounded-2xl border border-border/50 bg-secondary/20 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground/90">
            <FilterIcon className="w-4 h-4 text-purple-500" />
            Filtros
            {activeFilters > 0 && (
              <Badge className="bg-purple-600 text-white text-[10px] font-bold">
                {activeFilters} ativo{activeFilters > 1 ? "s" : ""}
              </Badge>
            )}
          </span>
          {activeFilters > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <ClearFiltersIcon className="w-3.5 h-3.5" />
              Limpar
            </Button>
          )}
        </div>

        {/* Modalidade — chips (arena_sports) */}
        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Modalidade
          </span>
          <div className="flex flex-wrap gap-2 pt-2">
            {[{ name: "Todas", slug: ALL }, ...sports].map((sport) => (
              <Badge
                key={sport.slug}
                role="button"
                tabIndex={0}
                variant={activeSport === sport.slug ? "default" : "secondary"}
                className={cn(
                  "cursor-pointer px-3 py-1 rounded-full text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-2",
                  activeSport === sport.slug
                    ? "bg-purple-600 hover:bg-purple-700 text-white shadow-md"
                    : "hover:bg-secondary/80 text-muted-foreground",
                )}
                onClick={() => onSportChange(sport.slug)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onSportChange(sport.slug)
                  }
                }}
              >
                {sport.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Facetas combináveis — gênero, categoria etária e nível */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FacetSelect
            label="Gênero"
            value={gender}
            onChange={onGenderChange}
            options={facets.genders}
          />
          <FacetSelect
            label="Categoria etária"
            value={ageCategory}
            onChange={onAgeCategoryChange}
            options={facets.ageCategories}
          />
          <FacetSelect
            label="Nível"
            value={level}
            onChange={onLevelChange}
            options={facets.levels}
          />
        </div>

        {unclassifiedCount > 0 && (
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Badge
              variant="outline"
              className="text-[9px] border-dashed border-muted-foreground/40 text-muted-foreground"
            >
              A classificar
            </Badge>
            {unclassifiedCount} de {articles.length} matérias nesta área ainda
            aguardam classificação editorial completa.
          </p>
        )}
      </div>

      {articles.length === 0 ? null : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((article) => (
            <Card
              key={article.id}
              className="overflow-hidden border-border/50 shadow-sm bg-card hover:shadow-md transition-shadow group flex flex-col"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-muted shrink-0">
                {article.image_url ? (
                  <img
                    src={article.image_url}
                    alt={article.title}
                    width={640}
                    height={360}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-900/40 via-muted to-secondary flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
                    <NewsIcon className="w-10 h-10 mb-2 text-purple-400/60" />
                    <span className="text-xs font-semibold text-purple-300">
                      {article.sport}
                    </span>
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <ClassificationBadges article={article} />
                </div>
              </div>

              <CardContent className="p-5 flex flex-col flex-1">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-2 rounded-md"
                >
                  <h3 className="text-lg font-bold leading-tight line-clamp-2 mb-2 group-hover:text-purple-600 transition-colors">
                    {article.title}
                  </h3>
                </button>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed flex-1">
                  {article.summary}
                </p>

                <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground mb-3 flex-wrap">
                  <span className="flex items-center gap-1">
                    <NewsIcon className="w-3 h-3 text-purple-400" /> Fonte:{" "}
                    <strong className="text-foreground">
                      {article.source_name}
                    </strong>
                  </span>
                  {(article as unknown as { city?: string | null }).city && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-400 font-medium">
                        <LocationIcon className="w-3 h-3" />
                        {(article as unknown as { city: string }).city}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-auto">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl text-purple-600 border-purple-600/30 hover:bg-purple-600/10 h-10 font-semibold group-hover:border-purple-600 transition-colors"
                    onClick={() => onOpenArticle(article)}
                  >
                    Ler síntese completa
                  </Button>
                  {article.source_url && (
                    <a
                      href={article.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Abrir matéria original no ${article.source_name}`}
                      className="inline-flex items-center justify-center h-10 px-3 rounded-xl border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60 text-xs font-medium"
                    >
                      Ler original
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
