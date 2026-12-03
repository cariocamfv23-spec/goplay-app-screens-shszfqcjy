// Arena Go 3.6 — Lista de notícias com personalidade visual por área.
// World: tons escuros sofisticados + Roxo Serenity/Dourado Soft. Amateur:
// comunitária e vibrante. Destaque editorial: usa is_featured real; quando
// nenhum é destaque, os mais recentes de cada área sobem (sem inventar dados).
import { useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ErrorState"
import {
  Newspaper,
  Star,
  CalendarDays,
  MapPin,
  ExternalLink,
} from "lucide-react"
import { ArenaSportIcon } from "@/components/arena/ArenaSportIcons"
import { NewsArticleImage } from "@/components/arena/NewsArticleImage"
import {
  WorldIcon,
  AmateurIcon,
  CategoryIcon,
} from "@/components/arena/ArenaCategoryIcons"
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"
import type { NewsArticle } from "@/types/arena"
import { cn } from "@/lib/utils"
import type { ClassifiedNewsArticle } from "./classification-utils"
import { cleanSummary } from "./summary-sanitize"

export interface ClassifiedNewsProps {
  area: "World" | "Amateur" | "Unclassified"
  articles: NewsArticle[]
  loading: boolean
  error: string | null
  onOpenArticle: (article: NewsArticle) => void
  onRetry: () => void
}

const WORLD_GLYPH = WorldIcon
const AMATEUR_GLYPH = AmateurIcon

type NewsArea = "World" | "Amateur" | "Unclassified"

function areaAreaGlyph(area: NewsArea) {
  if (area === "World") return WORLD_GLYPH
  if (area === "Amateur") return AMATEUR_GLYPH
  return Newspaper
}

function AreaBadge({ area }: { area: NewsArea }) {
  const Glyph = areaAreaGlyph(area)
  return (
    <Badge
      className={cn(
        "gap-1 border-none text-[11px] font-bold uppercase tracking-wider shadow-sm",
        area === "World"
          ? "bg-gradient-to-r from-violet-600 to-purple-700 text-white"
          : area === "Amateur"
            ? "bg-gradient-to-r from-sky-500 to-emerald-500 text-white"
            : "bg-slate-600 text-white",
      )}
    >
      <Glyph className="w-3 h-3" aria-hidden="true" />
      {area === "Unclassified" ? "A classificar" : area}
    </Badge>
  )
}

function UnclassifiedBadge() {
  return (
    <Badge
      variant="outline"
      className="border-dashed border-muted-foreground/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider"
    >
      A classificar
    </Badge>
  )
}

function formatDay(dateStr?: string | null): string {
  if (!dateStr) return "—"
  try {
    return new Date(dateStr).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    })
  } catch {
    return "—"
  }
}

function SourceLine({ article }: { article: ClassifiedNewsArticle }) {
  return (
    <span className="inline-flex items-center gap-1 min-w-0">
      <Newspaper className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
      <span className="truncate">
        {article.source_name || "Fonte Arena Go"}
      </span>
    </span>
  )
}

function ClassificationChips({
  article,
  tone,
}: {
  article: ClassifiedNewsArticle
  tone: "world" | "amateur"
}) {
  const chipClass =
    tone === "world"
      ? "border-white/15 bg-white/[0.04] text-zinc-200"
      : "border-emerald-900/15 bg-white/60 text-emerald-950/80"
  const chips: string[] = []
  if (article.gender && article.gender !== GENDER_NOT_INFORMED) {
    chips.push(article.gender)
  }
  if (article.age_category && article.age_category !== UNCLASSIFIED) {
    chips.push(article.age_category)
  }
  if (article.level && article.level !== UNCLASSIFIED) {
    chips.push(article.level)
  }
  if (article.competition) chips.push(article.competition)
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <Badge
          key={chip}
          variant="outline"
          className={cn("gap-1 text-[11px] font-medium", chipClass)}
        >
          <CategoryIcon
            text={chip}
            className="w-3 h-3 opacity-70"
            aria-hidden="true"
          />
          {chip}
        </Badge>
      ))}
    </div>
  )
}

function LocationLine({ article }: { article: ClassifiedNewsArticle }) {
  const places = [article.city, article.state, article.country].filter(
    (place): place is string => Boolean(place),
  )
  if (!places.length) return null
  return (
    <span className="inline-flex items-center gap-1 min-w-0">
      <MapPin className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
      <span className="truncate">{places.join(" · ")}</span>
    </span>
  )
}

function FeaturedFlag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-950 shadow-sm">
      <Star className="w-3 h-3 fill-amber-950/80" aria-hidden="true" />
      Destaque
    </span>
  )
}

function ArticleCard({
  article,
  area,
  featured,
  onOpen,
}: {
  article: ClassifiedNewsArticle
  area: NewsArea
  featured: boolean
  onOpen: () => void
}) {
  const tone = area === "Amateur" ? "amateur" : "world"

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border text-left transition-all duration-300 motion-safe:group-hover:-translate-y-0.5",
        tone === "world"
          ? "border-white/10 bg-gradient-to-b from-zinc-900/95 to-zinc-950 shadow-[0_10px_35px_-15px_rgba(124,58,237,0.45)] hover:border-purple-400/30 hover:shadow-[0_18px_45px_-18px_rgba(124,58,237,0.6)]"
          : "border-emerald-900/10 bg-white/85 shadow-[0_10px_30px_-18px_rgba(16,185,129,0.5)] hover:border-emerald-500/40 hover:shadow-[0_18px_40px_-18px_rgba(16,185,129,0.55)]",
        featured && "ring-1 ring-amber-400/40",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ler notícia: ${article.title}`}
        className="flex h-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/70 rounded-2xl"
      >
        <div
          className={cn(
            "relative w-full overflow-hidden",
            featured ? "aspect-[16/9]" : "aspect-[16/8]",
          )}
        >
          <NewsArticleImage
            imageUrl={article.image_url}
            alt={article.title}
            caption={article.sport}
            icon="trophy"
            sport={article.sport}
            width={800}
            height={featured ? 450 : 400}
            loading="lazy"
            className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
            fallback={
              <div
                className={cn(
                  "absolute inset-0 flex flex-col items-center justify-center gap-2",
                  tone === "world"
                    ? "bg-gradient-to-br from-purple-950/80 via-zinc-900 to-zinc-950"
                    : "bg-gradient-to-br from-sky-100 via-emerald-50 to-amber-50",
                )}
              >
                {/* Brilho radial decorativo (roxo/dourado no World) */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0",
                    tone === "world"
                      ? "bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.22),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(251,191,36,0.12),transparent_50%)]"
                      : "bg-[radial-gradient(circle_at_30%_20%,rgba(16,185,129,0.12),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(251,191,36,0.10),transparent_50%)]",
                  )}
                />
                <ArenaSportIcon
                  sport={article.sport}
                  className={cn(
                    "relative w-14 h-14",
                    tone === "world"
                      ? "text-purple-300/80 drop-shadow-[0_0_18px_rgba(168,85,247,0.45)]"
                      : "text-emerald-600/70",
                  )}
                />
                {/* Selo da modalidade: fallback fica informativo, não vazio */}
                {article.sport && (
                  <span
                    className={cn(
                      "relative text-[10px] font-bold uppercase tracking-[0.2em]",
                      tone === "world"
                        ? "text-amber-200/60"
                        : "text-emerald-800/50",
                    )}
                  >
                    {article.sport}
                  </span>
                )}
              </div>
            }
          />
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t pointer-events-none",
              tone === "world"
                ? "from-zinc-950/90 to-transparent"
                : "from-white/80 to-transparent",
            )}
          />
          {featured && (
            <div className="absolute top-3 left-3">
              <FeaturedFlag />
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <AreaBadge area={area} />
            {article.sport && (
              <Badge
                variant="outline"
                className={cn(
                  "gap-1 text-[11px] font-semibold",
                  tone === "world"
                    ? "border-purple-400/25 bg-purple-500/10 text-purple-200"
                    : "border-sky-600/20 bg-sky-500/10 text-sky-800",
                )}
              >
                <ArenaSportIcon sport={article.sport} className="w-3 h-3" />
                {article.sport}
              </Badge>
            )}
            {!article.area || article.area === UNCLASSIFIED ? (
              <UnclassifiedBadge />
            ) : null}
          </div>

          <h3
            className={cn(
              "font-bold leading-snug tracking-tight",
              featured ? "text-lg md:text-xl" : "text-base",
              tone === "world" ? "text-zinc-50" : "text-emerald-950",
            )}
          >
            {article.title}
          </h3>

          {/* Resumo sanitizado: nunca renderiza tags/HTML cru (ex.: LINFA).
              Quando nada legível sobra, a linha simplesmente não renderiza. */}
          {(() => {
            const summary = cleanSummary(article)
            if (!summary.hasText) return null
            return (
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  tone === "world" ? "text-zinc-400" : "text-emerald-950/70",
                  featured ? "line-clamp-3" : "line-clamp-2",
                )}
              >
                {summary.text}
              </p>
            )
          })()}

          <div className="mt-auto space-y-2.5 pt-1">
            <ClassificationChips article={article} tone={tone} />
            <div
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium",
                tone === "world" ? "text-zinc-500" : "text-emerald-900/60",
              )}
            >
              <span className="inline-flex items-center gap-1">
                <CalendarDays
                  className="w-3 h-3 opacity-70"
                  aria-hidden="true"
                />
                {formatDay(article.published_at)}
              </span>
              <LocationLine article={article} />
              <SourceLine article={article} />
              {article.source_url && (
                <span className="inline-flex items-center gap-1 opacity-80">
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  original
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    </article>
  )
}

function NewsSkeleton({ tone }: { tone: "world" | "amateur" }) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 space-y-3",
        tone === "world"
          ? "border-white/10 bg-zinc-900/60"
          : "border-emerald-900/10 bg-white/70",
      )}
    >
      <Skeleton className="aspect-[16/8] w-full rounded-xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  )
}

function EmptyState({ tone }: { tone: "world" | "amateur" }) {
  const Glyph = tone === "world" ? WORLD_GLYPH : AMATEUR_GLYPH
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed p-10 text-center space-y-3",
        tone === "world"
          ? "border-white/15 bg-white/[0.02]"
          : "border-emerald-900/15 bg-white/50",
      )}
    >
      <Glyph
        className={cn(
          "w-10 h-10 mx-auto opacity-60",
          tone === "world" ? "text-purple-300" : "text-emerald-600",
        )}
        aria-hidden="true"
      />
      <p
        className={cn(
          "text-sm font-semibold",
          tone === "world" ? "text-zinc-300" : "text-emerald-950",
        )}
      >
        Nenhuma notícia por aqui ainda
      </p>
      <p
        className={cn(
          "text-xs",
          tone === "world" ? "text-zinc-500" : "text-emerald-900/60",
        )}
      >
        Ajuste os filtros ou limpe a busca para ver outras matérias da{" "}
        {tone === "world" ? "arena internacional" : "comunidade"}.
      </p>
    </div>
  )
}

export function ClassifiedNews({
  area,
  articles,
  loading,
  error,
  onOpenArticle,
  onRetry,
}: ClassifiedNewsProps) {
  const tone = area === "Amateur" ? "amateur" : "world"

  const { featured, rest } = useMemo(() => {
    const withTime = articles.map((article) => {
      const a = article as ClassifiedNewsArticle
      return {
        article: a,
        featured: Boolean(a.is_featured),
        time: a.published_at ? new Date(a.published_at).getTime() : 0,
      }
    })
    const flagged = withTime.filter((item) => item.featured)
    let chosen = flagged
    if (!chosen.length) {
      // Campo is_featured vazio no banco: destaca as mais recentes por área —
      // sem inventar destaque editorial que não existe.
      chosen = withTime.slice(0, 1)
    }
    const chosenIds = new Set(chosen.map((item) => item.article.id))
    return {
      featured: chosen,
      rest: withTime.filter((item) => !chosenIds.has(item.article.id)),
    }
  }, [articles])

  if (error) {
    return (
      <ErrorState
        title="Não foi possível carregar as notícias"
        message={error}
        onRetry={onRetry}
      />
    )
  }

  if (loading) {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-2 lg:col-span-2">
          <NewsSkeleton tone={tone} />
        </div>
        <NewsSkeleton tone={tone} />
        <NewsSkeleton tone={tone} />
        <NewsSkeleton tone={tone} />
      </div>
    )
  }

  if (!articles.length) {
    return <EmptyState tone={tone} />
  }

  const [lead, ...moreFeatured] = featured

  return (
    <div className="space-y-6">
      {/* Destaque editorial principal (desktop maior) */}
      {lead && (
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ArticleCard
              article={lead.article}
              area={area}
              featured
              onOpen={() => onOpenArticle(lead.article)}
            />
          </div>
          <div className="lg:col-span-2 grid gap-5 content-start">
            {moreFeatured.slice(0, 2).map((item) => (
              <ArticleCard
                key={item.article.id}
                article={item.article}
                area={area}
                onOpen={() => onOpenArticle(item.article)}
              />
            ))}
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((item) => (
            <ArticleCard
              key={item.article.id}
              article={item.article}
              area={area}
              onOpen={() => onOpenArticle(item.article)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
