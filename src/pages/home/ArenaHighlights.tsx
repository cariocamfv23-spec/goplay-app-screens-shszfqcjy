// Destaques da Arena Go na HOME — dados reais do Supabase (news_articles).
// Sem mock: mostra os destaques editoriais publicados (World + Amateur +
// "A classificar"), com badge de área honesto e CTA para a /arena.
import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ErrorState"
import { Newspaper, CalendarDays, ArrowRight, Star, MapPin } from "lucide-react"
import { ArenaSportIcon } from "@/components/arena/ArenaSportIcons"
import { WorldIcon, AmateurIcon } from "@/components/arena/ArenaCategoryIcons"
import { UNCLASSIFIED } from "@/types/arena-taxonomy"
import type { NewsArticle } from "@/types/arena"
import { NewsArticleImage } from "@/components/arena/NewsArticleImage"
import { cn } from "@/lib/utils"

export interface ArenaHighlightsProps {
  /** Quantos artigos exibir (default 4, um destaque + 3 secundários) */
  limit?: number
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

function AreaLabel({ area }: { area?: string | null }) {
  const known = area === "World" || area === "Amateur"
  return (
    <Badge
      className={cn(
        "gap-1 border-none text-[10px] font-bold uppercase tracking-wider shadow-sm",
        area === "World"
          ? "bg-gradient-to-r from-violet-600 to-purple-700 text-white"
          : area === "Amateur"
            ? "bg-gradient-to-r from-sky-500 to-emerald-500 text-white"
            : "bg-secondary text-secondary-foreground",
      )}
    >
      {area === "World" ? (
        <WorldIcon className="w-3 h-3" aria-hidden="true" />
      ) : area === "Amateur" ? (
        <AmateurIcon className="w-3 h-3" aria-hidden="true" />
      ) : (
        <Newspaper className="w-3 h-3" aria-hidden="true" />
      )}
      {known ? area : "Arena"}
    </Badge>
  )
}

export function ArenaHighlights({ limit = 4 }: ArenaHighlightsProps) {
  const navigate = useNavigate()
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from("news_articles")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(limit)
    if (err) {
      setError(err.message)
      setArticles([])
    } else {
      setArticles((data || []) as unknown as NewsArticle[])
    }
    setLoading(false)
  }, [limit])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return (
      <div className="mb-6 space-y-3">
        <Skeleton className="h-6 w-48 rounded" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    )
  }

  // Sem artigos ou sem conexão: o bloco não quebra a home — recolhe.
  if (error || !articles.length) {
    if (error) {
      return (
        <div className="mb-6">
          <ErrorState
            title="Não foi possível carregar os destaques da Arena"
            message={error}
            onRetry={load}
          />
        </div>
      )
    }
    return null
  }

  const [lead, ...rest] = articles

  return (
    <section className="mb-6" aria-label="Destaques da Arena Go">
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400/25 to-purple-500/15 border border-amber-400/30">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          </span>
          Destaques da Arena Go
        </h2>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs gap-1 text-muted-foreground hover:text-foreground"
          onClick={() => navigate("/arena")}
          aria-label="Abrir a Arena Go"
        >
          ver tudo
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => navigate(`/arena?article=${lead.id}`)}
          aria-label={`Ler notícia: ${lead.title}`}
          className={cn(
            "group text-left rounded-2xl border border-white/10 bg-gradient-to-b from-zinc-900/95 to-zinc-950 overflow-hidden shadow-lg transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 sm:row-span-2",
          )}
        >
          <div className="relative w-full aspect-[16/9] overflow-hidden">
            <NewsArticleImage
              imageUrl={lead.image_url}
              alt={lead.title}
              caption={lead.sport}
              icon="trophy"
              sport={lead.sport}
              width={640}
              height={360}
              loading="lazy"
              className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
              fallback={
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-950 via-zinc-900 to-zinc-950">
                  <ArenaSportIcon
                    sport={lead.sport}
                    className="w-12 h-12 text-purple-300/70"
                  />
                </div>
              }
            />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-zinc-950/90 to-transparent pointer-events-none" />
            <div className="absolute top-2 left-2">
              <AreaLabel area={lead.area} />
            </div>
          </div>
          <div className="p-3 space-y-1.5">
            <h3 className="text-sm font-bold leading-snug text-zinc-50 line-clamp-2">
              {lead.title}
            </h3>
            <p className="flex items-center gap-2 text-[11px] text-zinc-500">
              <CalendarDays className="w-3 h-3" aria-hidden="true" />
              {formatDay(lead.published_at)}
              <span className="truncate">· {lead.source_name}</span>
            </p>
          </div>
        </button>

        <div className="grid gap-3 content-start">
          {rest.slice(0, 3).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => navigate(`/arena?article=${a.id}`)}
              aria-label={`Ler notícia: ${a.title}`}
              className="group text-left rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <div className="flex gap-3 p-2.5 items-start">
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  <NewsArticleImage
                    imageUrl={a.image_url}
                    alt={a.title}
                    sport={a.sport}
                    width={80}
                    height={64}
                    loading="lazy"
                    fallback={
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-950/70 to-zinc-900">
                        <ArenaSportIcon
                          sport={a.sport}
                          className="w-6 h-6 text-purple-300/70"
                        />
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <AreaLabel area={a.area} />
                  <h3 className="text-xs font-semibold leading-snug text-foreground line-clamp-2">
                    {a.title}
                  </h3>
                  <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <CalendarDays className="w-3 h-3" aria-hidden="true" />
                    {formatDay(a.published_at)}
                    {a.city && (
                      <span className="inline-flex items-center gap-0.5 truncate">
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        {a.city}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
