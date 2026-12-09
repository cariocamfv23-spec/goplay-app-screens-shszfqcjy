// GOPLAY FOOD SPORT — F3: seção da área editorial na tela Food Sport.
// CLARAMENTE IDENTIFICADA e separada do feed de posts da comunidade (F2):
// bloco próprio após os destaques, com filtros (categoria, modalidade),
// pesquisa, paginação e estado vazio elegante (sem conteúdo fictício).
// Só exibe conteúdo 'published' + relevância 'principal' (RPC food_editorial_feed).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Newspaper,
  Search,
  Loader2,
  RefreshCw,
  ChevronDown,
  Info,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { SPORT_CATALOG_ORDER } from "@/services/sport-positions-catalog"
import {
  FOOD_EDITORIAL_CATEGORIES,
  FOOD_EDITORIAL_PAGE_SIZE,
  fetchFoodEditorial,
  type FoodEditorialItem,
} from "@/services/food-editorial"
import { FoodEditorialCard } from "./FoodEditorialCard"

const AVISO_RESPONSABILIDADE =
  "Conteúdo informativo e educativo. Não substitui avaliação e acompanhamento individual por nutricionista."

export function FoodEditorialSection() {
  const [items, setItems] = useState<FoodEditorialItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [activeCategory, setActiveCategory] = useState<string>("Todas")
  const [activeSport, setActiveSport] = useState<string>("none")
  const [searchText, setSearchText] = useState<string>("")
  const [searchApplied, setSearchApplied] = useState<string>("")
  const [avisoOpen, setAvisoOpen] = useState(true)

  const categoriasSelecionadas = useMemo(() => {
    if (activeCategory === "Todas") return null
    return [activeCategory]
  }, [activeCategory])

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError(null)
      }
      try {
        const page = await fetchFoodEditorial({
          categories: categoriasSelecionadas,
          sport: activeSport === "none" ? null : activeSport,
          search: searchApplied,
          offset,
        })
        setItems((prev) => (append ? [...prev, ...page.items] : page.items))
        setHasMore(page.hasMore)
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Falha ao carregar a área editorial."
        setError(message)
        if (!append) setItems([])
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [categoriasSelecionadas, activeSport, searchApplied],
  )

  useEffect(() => {
    void loadPage(0, false)
  }, [loadPage, reloadKey])

  const handleRetry = () => setReloadKey((k) => k + 1)
  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return
    void loadPage(items.length, true)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchApplied(searchText.trim())
  }

  const temFiltros =
    activeCategory !== "Todas" || activeSport !== "none" || searchApplied !== ""

  return (
    <section aria-labelledby="food-editorial-title" className="space-y-3">
      <Collapsible open={avisoOpen} onOpenChange={setAvisoOpen}>
        <div className="flex items-center justify-between gap-2 px-1">
          <h2
            id="food-editorial-title"
            className="flex items-center gap-2 text-sm font-bold text-foreground"
          >
            <Newspaper className="w-4 h-4 text-orange-500" />
            Editorial Food Sport
            <Badge
              variant="outline"
              className="text-[9px] bg-orange-500/10 text-orange-600 border-orange-500/30 font-semibold"
            >
              Notícias de nutrição
            </Badge>
          </h2>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              aria-label={
                avisoOpen
                  ? "Recolher seção editorial"
                  : "Expandir seção editorial"
              }
            >
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  !avisoOpen && "-rotate-90",
                )}
              />
            </Button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent className="space-y-3 pt-1">
          {/* Aviso de responsabilidade nutricional (obrigatório — F3 item 6) */}
          <div
            role="note"
            className="flex items-start gap-2 rounded-xl border border-orange-500/20 bg-orange-500/5 px-3 py-2.5 text-[11px] leading-relaxed text-orange-800 dark:text-orange-300"
          >
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{AVISO_RESPONSABILIDADE}</span>
          </div>

          {/* Filtros: categoria (16), modalidade, pesquisa */}
          <div className="flex gap-2 items-center">
            <Select value={activeCategory} onValueChange={setActiveCategory}>
              <SelectTrigger
                className="h-8 text-xs rounded-full bg-secondary/40 border-border/40 w-[180px]"
                aria-label="Filtrar por categoria editorial"
              >
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent className="max-h-[240px]">
                <SelectItem value="Todas" className="text-xs">
                  Todas as categorias
                </SelectItem>
                {FOOD_EDITORIAL_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={activeSport} onValueChange={setActiveSport}>
              <SelectTrigger
                className="h-8 text-xs rounded-full bg-secondary/40 border-border/40 w-[150px]"
                aria-label="Filtrar por modalidade esportiva"
              >
                <SelectValue placeholder="Modalidade" />
              </SelectTrigger>
              <SelectContent className="max-h-[240px]">
                <SelectItem value="none" className="text-xs">
                  Todas as modalidades
                </SelectItem>
                {SPORT_CATALOG_ORDER.map((sport) => (
                  <SelectItem key={sport} value={sport} className="text-xs">
                    {sport}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex gap-2"
            role="search"
          >
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Pesquisar no editorial..."
                className="h-8 text-xs pl-8 rounded-full bg-secondary/40 border-border/40"
                aria-label="Pesquisar no editorial"
                type="search"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              className="h-8 rounded-full text-xs bg-orange-600 hover:bg-orange-700 text-white"
            >
              Buscar
            </Button>
          </form>

          {temFiltros && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-[11px] text-muted-foreground rounded-full"
              onClick={() => {
                setActiveCategory("Todas")
                setActiveSport("none")
                setSearchText("")
                setSearchApplied("")
              }}
            >
              Limpar filtros
            </Button>
          )}

          {/* Conteúdo */}
          {loading && (
            <div className="space-y-3" aria-live="polite" aria-busy="true">
              {[0, 1].map((i) => (
                <Card
                  key={i}
                  className="border-none shadow-sm rounded-2xl bg-card p-4 space-y-2"
                >
                  <div className="h-3 w-40 rounded bg-secondary/60 animate-pulse" />
                  <div className="h-3 w-full rounded bg-secondary/40 animate-pulse" />
                  <div className="h-3 w-2/3 rounded bg-secondary/40 animate-pulse" />
                </Card>
              ))}
            </div>
          )}

          {!loading && error && (
            <Card className="border-none shadow-sm rounded-2xl bg-card">
              <CardContent className="p-6 text-center space-y-2">
                <Newspaper className="w-8 h-8 text-orange-500/40 mx-auto" />
                <p className="text-sm font-medium">
                  Não foi possível carregar o editorial.
                </p>
                <p className="text-[11px] text-muted-foreground break-words">
                  {error}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={handleRetry}
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          )}

          {!loading && !error && items.length === 0 && (
            <div className="text-center py-10 text-muted-foreground text-sm flex flex-col items-center bg-card rounded-2xl shadow-sm border border-border/40">
              <Newspaper className="w-10 h-10 opacity-20 mb-2 text-orange-500" />
              <p className="font-medium text-foreground">
                {temFiltros
                  ? "Nenhum conteúdo editorial para estes filtros."
                  : "O editorial ainda não tem conteúdo publicado."}
              </p>
              <p className="text-xs mt-1 max-w-xs">
                Conteúdos de nutrição aparecem aqui somente após verificação
                editorial e aprovação.
              </p>
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="space-y-4">
              {items.map((item) => (
                <FoodEditorialCard key={item.id} item={item} />
              ))}
              {hasMore && (
                <div className="text-center pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full text-xs"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Carregando...
                      </>
                    ) : (
                      "Carregar mais conteúdos"
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}
