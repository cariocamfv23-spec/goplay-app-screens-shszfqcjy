// GOPLAY FOOD SPORT — F3: componente de card da área editorial.
// Exibe conteúdo REAL aprovado (nunca fictício): título, resumo, fonte,
// autor original, data original e link original. Responsabilidade nutricional
// obrigatória em todo card (aviso de rodapé na seção).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useState } from "react"
import { ExternalLink, Newspaper, CalendarDays, User, Flag } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { NewsArticleImage } from "@/components/arena/NewsArticleImage"
import type { FoodEditorialItem } from "@/services/food-editorial"
import { useAuth } from "@/hooks/use-auth"
import { FoodReportSheet } from "./FoodReportSheet"

interface FoodEditorialCardProps {
  item: FoodEditorialItem
}

function formatarData(iso: string | null): string | null {
  if (!iso) return null
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso))
  } catch {
    return null
  }
}

export function FoodEditorialCard({ item }: FoodEditorialCardProps) {
  const { user } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const data = formatarData(item.published_at)
  const categorias = item.food_categories ?? []
  const resumo = item.summary ?? ""

  return (
    <Card className="border-none shadow-sm rounded-2xl bg-card overflow-hidden">
      <CardContent className="p-0">
        {item.image_url && (
          <div className="aspect-[16/8] w-full bg-secondary/30">
            <NewsArticleImage
              imageUrl={item.image_url}
              alt={item.title}
              className="w-full h-full"
              width={800}
              height={400}
              icon="newspaper"
            />
          </div>
        )}

        <div className="p-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="text-[10px] bg-orange-500/10 text-orange-600 border-orange-500/30 font-semibold"
            >
              <Newspaper className="w-3 h-3 mr-1" />
              Editorial Food Sport
            </Badge>
            {item.food_editorial_type && (
              <Badge
                variant="outline"
                className="text-[10px] bg-secondary/50 text-muted-foreground border-border/40"
              >
                {item.food_editorial_type}
              </Badge>
            )}
            {categorias.slice(0, 2).map((cat) => (
              <Badge
                key={cat}
                variant="outline"
                className="text-[10px] bg-orange-500/5 text-orange-700/80 border-orange-500/20"
              >
                {cat}
              </Badge>
            ))}
          </div>

          <h3 className="font-bold text-foreground leading-snug text-[15px]">
            {item.title}
          </h3>

          {resumo && (
            <p
              className={
                expanded
                  ? "text-xs text-muted-foreground leading-relaxed"
                  : "text-xs text-muted-foreground leading-relaxed line-clamp-3"
              }
            >
              {resumo}
            </p>
          )}

          {resumo.length > 180 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-orange-600 hover:text-orange-700 hover:bg-orange-500/10 rounded-full"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded ? "Mostrar menos" : "Ler resumo completo"}
            </Button>
          )}

          {(item.food_sports ?? []).length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Modalidades: {(item.food_sports ?? []).join(", ")}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
            {item.source_name && (
              <span className="inline-flex items-center gap-1">
                <Newspaper className="w-3 h-3" />
                {item.source_name}
              </span>
            )}
            {item.author && (
              <span className="inline-flex items-center gap-1">
                <User className="w-3 h-3" />
                {item.author}
              </span>
            )}
            {data && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                {data}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {item.source_url && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full text-xs border-orange-500/30 text-orange-600 hover:bg-orange-500/10 hover:text-orange-700"
              >
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  Ver fonte original
                </a>
              </Button>
            )}

            {user && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={() => setReportOpen(true)}
                aria-label="Denunciar conteúdo editorial"
              >
                <Flag className="w-3.5 h-3.5 mr-1.5" />
                Denunciar
              </Button>
            )}
          </div>
        </div>
      </CardContent>

      <FoodReportSheet
        open={reportOpen}
        onOpenChange={setReportOpen}
        contentId={item.id}
        contentType="editorial"
      />
    </Card>
  )
}
