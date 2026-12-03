// Arena Go 3.5-C: detalhe do artigo com badges de classificação honestos.
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  ExternalLink,
  MapPin,
  Newspaper,
  Star,
  User,
} from "lucide-react"
import { NewsIcon } from "@/components/arena/ArenaIcons"
import { NewsArticleImage } from "@/components/arena/NewsArticleImage"
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"
import type { NewsArticle } from "@/types/arena"
import { cleanSummary } from "./summary-sanitize"

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Publicado recentemente"
  try {
    const pub = new Date(dateStr).getTime()
    const now = Date.now()
    const diffMs = now - pub
    if (diffMs < 0) return "Publicado agora"
    const diffMin = Math.floor(diffMs / (1000 * 60))
    if (diffMin < 1) return "Atualizado há poucos segundos"
    if (diffMin < 60) return `Atualizado há ${diffMin} min`
    const diffHours = Math.floor(diffMin / 60)
    if (diffHours < 24) return `Atualizado há ${diffHours}h`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays === 1) return "Atualizado ontem"
    if (diffDays < 7) return `Há ${diffDays} dias`
    return new Date(dateStr).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  } catch {
    return "Data recente"
  }
}

type ClassifiedArticle = NewsArticle & {
  area?: string | null
  gender?: string | null
  age_category?: string | null
  level?: string | null
  division?: string | null
  competition?: string | null
  city?: string | null
  state?: string | null
  country?: string | null
}

export function ArticleDetail({
  article,
  onBack,
}: {
  article: NewsArticle
  onBack: () => void
}) {
  const a = article as ClassifiedArticle
  const publishedDateFormatted = article.published_at
    ? new Date(article.published_at).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Data recente"

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-background pb-24 animate-in slide-in-from-right-4 duration-500">
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur-md border-b border-border/40 px-5 py-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Voltar para Arena
        </Button>

        {article.source_url && (
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline bg-primary/10 px-3 py-1.5 rounded-full"
          >
            <span>Ver matéria original</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="px-5 pt-6 max-w-3xl mx-auto space-y-6">
        <div className="space-y-4">
          {/* Classificação editorial — honesta: mostra "A classificar" quando vazio */}
          <div className="flex items-center gap-2 flex-wrap">
            {a.area && a.area !== UNCLASSIFIED ? (
              <Badge
                className={
                  a.area === "World"
                    ? "bg-purple-600 hover:bg-purple-700 text-white border-none shadow-sm text-xs font-bold uppercase tracking-wider"
                    : "bg-amber-500 hover:bg-amber-600 text-white border-none shadow-sm text-xs font-bold uppercase tracking-wider"
                }
              >
                {a.area}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-dashed border-muted-foreground/40 text-muted-foreground text-xs font-bold uppercase tracking-wider"
              >
                A classificar
              </Badge>
            )}
            {a.gender && a.gender !== GENDER_NOT_INFORMED && (
              <Badge
                variant="outline"
                className="border-purple-500/30 text-purple-400"
              >
                {a.gender}
              </Badge>
            )}
            {a.age_category && a.age_category !== UNCLASSIFIED && (
              <Badge
                variant="outline"
                className="border-purple-500/30 text-purple-400"
              >
                {a.age_category}
              </Badge>
            )}
            {a.level && a.level !== UNCLASSIFIED && (
              <Badge
                variant="outline"
                className="border-purple-500/30 text-purple-400"
              >
                {a.level}
              </Badge>
            )}
            <Badge
              variant="outline"
              className="border-purple-500/30 text-purple-400"
            >
              {article.sport}
            </Badge>
            {article.is_regional && (
              <Badge
                variant="outline"
                className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 gap-1 text-xs font-semibold"
              >
                <MapPin className="w-3 h-3 text-emerald-400" />
                {article.regional_scope
                  ? `Regional: ${article.regional_scope}`
                  : "Esporte Regional"}
              </Badge>
            )}
            {article.is_featured && (
              <Badge className="bg-amber-500/20 text-amber-500 border-amber-500/30 gap-1 text-xs">
                <Star className="w-3 h-3 fill-amber-500" />
                Destaque
              </Badge>
            )}
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight tracking-tight text-foreground">
            {article.title}
          </h1>

          {/* Resumo sanitizado — nunca renderiza tags/HTML cru; omitido se vazio */}
          {cleanSummary(article).hasText && (
            <p className="text-lg text-muted-foreground leading-relaxed font-medium">
              {cleanSummary(article).text}
            </p>
          )}
        </div>

        {/* Metadados e Direitos Autorais */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-muted-foreground border-y border-border/50 py-4">
          <div className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-primary" />
            <span>{article.author || "Redação Arena Go"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-primary" />
            <span>{publishedDateFormatted}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-purple-400" />
            <span>{formatRelativeTime(article.published_at)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Newspaper className="w-4 h-4 text-primary" />
            <span>
              Fonte:{" "}
              <strong className="text-foreground">{article.source_name}</strong>
            </span>
          </div>
        </div>

        {/* Onde Assistir (informativo por artigo) */}
        {article.broadcaster && (
          <div className="flex items-center gap-3 bg-secondary/40 border border-border/50 rounded-xl p-4 text-sm font-medium text-foreground shadow-sm">
            <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-xl shadow-[0_0_15px_rgba(147,51,234,0.3)] border border-purple-500/30 shrink-0">
              <NewsIcon className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 font-semibold uppercase tracking-wider">
                Onde Assistir
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-purple-500 drop-shadow-sm">
                  {article.broadcaster}
                </span>
                {(article.event_date || article.event_time) && (
                  <>
                    <span className="text-muted-foreground">•</span>
                    <span>
                      {article.event_date
                        ? article.event_date.split("-").reverse().join("/")
                        : "Data a definir"}
                      {article.event_time ? ` às ${article.event_time}` : ""}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Imagem Principal — ou placeholder premium em caso de falha/ausência */}
        <NewsArticleImage
          imageUrl={article.image_url}
          alt={article.title}
          caption={article.sport || "Arena Go"}
          sport={article.sport}
          loading="eager"
          width={1280}
          height={548}
          className="aspect-[21/9] rounded-2xl border border-border/50"
          fallback={
            <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-purple-950/80 via-zinc-900 to-zinc-950 border border-purple-500/25 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.18),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(251,191,36,0.10),transparent_50%)]"
              />
              <Newspaper className="w-12 h-12 text-amber-300/70 relative" />
              <p className="text-xs font-semibold text-amber-200/70 uppercase tracking-wider relative">
                {article.sport || "Arena Go"}
              </p>
              <p className="text-sm font-medium text-zinc-100 max-w-md line-clamp-2 relative">
                {article.title}
              </p>
            </div>
          }
        />

        {/* Conteúdo / Síntese Editorial */}
        {article.content ? (
          <div className="max-w-none text-foreground/90 leading-relaxed text-base space-y-6 mt-8">
            {article.content.split("\n\n").map((paragraph, i) => (
              <p key={i} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        ) : (
          <div className="text-foreground/90 leading-relaxed text-base space-y-4 mt-6">
            <p className="leading-relaxed">
              {cleanSummary(article).hasText
                ? cleanSummary(article).text
                : "Leia a matéria completa na fonte original."}
            </p>
          </div>
        )}

        {/* Bloco de Direitos Autorais / Link Original Obrigatório */}
        <div className="p-5 rounded-2xl border border-primary/20 bg-primary/5 space-y-3 mt-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Newspaper className="w-4 h-4" />
            Direitos Autorais & Crédito Original
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Esta matéria é uma síntese editorial informativa agregada pelo
            portal Arena Go. O conteúdo integral e apuração pertencem ao veículo
            parceiro <strong>{article.source_name}</strong>.
          </p>

          {article.source_url ? (
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              <span>Ler matéria completa no {article.source_name}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <p className="text-xs text-muted-foreground italic">
              Fonte original: {article.source_name}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
