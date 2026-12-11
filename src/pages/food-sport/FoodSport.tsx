// GOPLAY FOOD SPORT — F4: feed real + interações reais entre usuários.
// F2: feed real conectado ao Supabase (tabela food_posts) substituiu o
// mockData.ts (preservado só como referência de desenvolvimento).
// F4: contadores REAIS via RPC food_post_stats (reativo/comentários/favorito),
// salvos, compartilhamento com deep-link /food-sport?post=<id>.
// Nenhum contador fictício. Identidade visual aprovada preservada.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).
// F3: área editorial real (notícias de nutrição) em components/food-sport/.

import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useAuth } from "@/hooks/use-auth"
import { toast } from "sonner"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Utensils,
  Image as ImageIcon,
  Send,
  X,
  Sparkles,
  Loader2,
  RefreshCw,
  Bookmark,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { FoodHighlights } from "@/components/food-sport/FoodHighlights"
import { FoodPostCard } from "@/components/food-sport/FoodPostCard"
import { CreateFoodPostFab } from "@/components/food-sport/CreateFoodPostFab"
import { FoodEditorialSection } from "@/components/food-sport/FoodEditorialSection"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SPORT_CATALOG_ORDER } from "@/services/sport-positions-catalog"
import {
  FOOD_CATEGORIES,
  FOOD_PAGE_SIZE,
  fetchFoodPosts,
  createFoodPost,
  uploadFoodMedia,
  validateFoodMedia,
  type FoodPostView,
} from "@/services/food-posts"
import {
  fetchFoodPostStats,
  type FoodPostStatsEntry,
} from "@/services/food-interactions"
import { FoodSavedSheet } from "@/components/food-sport/FoodSavedSheet"
import { FoodTribesSection } from "@/components/food-sport/FoodTribesSection"

/** "Receita" é a única categoria da interface que casa com um valor real do
 * enum food_content_type (texto,imagem,video,receita,noticia,estudo,
 * experiencia); as demais entram no campo livre `category` como "texto". */
function contentTypeForCategory(category: string): string {
  return category === "Receita" ? "receita" : "texto"
}

export default function FoodSport() {
  const { user, profile } = useAuth()
  const [activeCategory, setActiveCategory] = useState("Todos")

  const [posts, setPosts] = useState<FoodPostView[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [stats, setStats] = useState<Record<string, FoodPostStatsEntry>>({})
  const [savedOpen, setSavedOpen] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const deepLinkPostId = searchParams.get("post")

  // ---- publicação (inline) ----
  const [newPostContent, setNewPostContent] = useState("")
  const [newPostCategory, setNewPostCategory] = useState("Alimentação saudável")
  const [newPostSport, setNewPostSport] = useState<string>("none")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)

  const loadFeed = useCallback(
    async (category: string, offset: number, append: boolean) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError(null)
      }
      try {
        const page = await fetchFoodPosts({
          offset,
          category: category === "Todos" ? null : category,
        })
        setPosts((prev) => (append ? [...prev, ...page.posts] : page.posts))
        setHasMore(page.hasMore)
        if (!append && page.posts.length === 0) setPosts([])
        // F4: contadores reais da página carregada (RPC food_post_stats).
        const ids = page.posts.map((p) => p.id)
        if (ids.length > 0) {
          const statsResult = await fetchFoodPostStats(ids)
          if (statsResult.ok && statsResult.stats) {
            setStats((prev) => {
              const next = { ...prev }
              for (const entry of statsResult.stats || []) {
                next[entry.post_id] = entry
              }
              return next
            })
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Falha ao carregar o feed."
        setError(message)
        if (!append) setPosts([])
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [],
  )

  useEffect(() => {
    void loadFeed(activeCategory, 0, false)
  }, [loadFeed, activeCategory, reloadKey])

  // F4: deep-link /food-sport?post=<id> — aberto via compartilhamento.
  // Quando o post do link aparece no feed (só publicado é carregado), abre
  // o painel de comentários nele e limpa o parâmetro da URL.
  const [openedDeepLink, setOpenedDeepLink] = useState<string | null>(null)
  useEffect(() => {
    if (!deepLinkPostId) return
    const target = posts.find((p) => p.id === deepLinkPostId)
    if (target && openedDeepLink !== deepLinkPostId) {
      setOpenedDeepLink(deepLinkPostId)
      setSearchParams({}, { replace: true })
      toast.success("Publicação encontrada no feed.")
    }
  }, [deepLinkPostId, posts, openedDeepLink, setSearchParams])

  const handleRetry = () => setReloadKey((k) => k + 1)

  const handleStatsChange = useCallback(
    (postId: string, entry: FoodPostStatsEntry) => {
      setStats((prev) => ({ ...prev, [postId]: entry }))
    },
    [],
  )

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return
    void loadFeed(activeCategory, posts.length, true)
  }

  // ---- seleção de mídia: pré-visualização local revogável ----
  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    const check = validateFoodMedia(file)
    if (!check.ok) {
      toast.error(check.error || "Arquivo inválido.")
      e.target.value = ""
      return
    }
    revokePreview()
    const url = URL.createObjectURL(file)
    previewUrlRef.current = url
    setSelectedFile(file)
    setPreviewUrl(url)
    e.target.value = ""
  }

  const clearSelectedMedia = () => {
    revokePreview()
    setSelectedFile(null)
    setPreviewUrl(null)
  }

  useEffect(() => {
    return () => revokePreview()
  }, [])

  const resetComposer = () => {
    setNewPostContent("")
    setNewPostCategory("Alimentação saudável")
    setNewPostSport("none")
    clearSelectedMedia()
  }

  const publishPost = async () => {
    if (publishing) return // trava de duplo envio
    const text = newPostContent.trim()
    if (!text && !selectedFile) {
      toast.error("Adicione texto ou uma foto para publicar.")
      return
    }
    if (!user) {
      toast.error("Faça login para publicar.")
      return
    }

    setPublishing(true)
    try {
      const mediaUrls: string[] = []
      if (selectedFile) {
        const upload = await uploadFoodMedia(selectedFile, user.id)
        if (!upload.ok || !upload.url) {
          toast.error(upload.error || "Falha no envio do arquivo.")
          return
        }
        mediaUrls.push(upload.url)
      }

      const category = newPostCategory
      const result = await createFoodPost({
        content: text,
        contentType: contentTypeForCategory(category),
        category,
        sport: newPostSport === "none" ? null : newPostSport,
        mediaUrls,
      })

      if (!result.ok) {
        toast.error(result.error || "Não foi possível publicar agora.")
        return
      }

      toast.success("Refeição compartilhada com sucesso!")
      resetComposer()
      setReloadKey((k) => k + 1) // recarrega o feed real do banco
    } finally {
      setPublishing(false)
    }
  }

  const canPublish = !!user && !publishing

  return (
    <div className="min-h-dvh bg-background relative pb-24">
      {/* Sticky Header */}
      <div className="sticky top-16 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/40">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-500/10 rounded-xl">
              <Utensils className="w-5 h-5 text-orange-500" />
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Food <span className="text-orange-500">Sport</span>
              </h1>
              <Badge
                variant="outline"
                className="text-[10px] bg-orange-500/10 text-orange-600 border-orange-500/30 flex items-center gap-1 font-semibold"
              >
                <Sparkles className="w-3 h-3" />
                Comunidade
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-orange-500"
              onClick={() => setSavedOpen(true)}
              aria-label="Publicações salvas"
            >
              <Bookmark className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-orange-500"
              onClick={handleRetry}
              disabled={loading}
              aria-label="Recarregar feed"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Categories Scroll — mesmas categorias aprovadas da interface */}
        <ScrollArea className="w-full whitespace-nowrap pb-3">
          <div className="flex w-max space-x-2 px-4">
            {FOOD_CATEGORIES.map((cat) => (
              <Button
                key={cat}
                variant={activeCategory === cat ? "default" : "secondary"}
                size="sm"
                className={cn(
                  "rounded-full text-xs font-semibold h-8 border shadow-sm transition-all",
                  activeCategory === cat
                    ? "bg-orange-600 hover:bg-orange-700 text-white border-transparent"
                    : "bg-secondary/50 border-border/50 text-muted-foreground hover:text-foreground",
                )}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="invisible" />
        </ScrollArea>
      </div>

      {/* Main Content Area */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="px-4 mt-2 max-w-2xl mx-auto space-y-6">
          {/* Highlights: espaço preservado — sem dados com origem comprovada,
              nada é apresentado (o componente retorna null). */}
          {activeCategory === "Todos" && <FoodHighlights items={[]} />}

          {/* F3: área editorial real — só conteúdo publicado pelo hub food_sport.
              Separada do feed da comunidade, sempre visível em "Todos". */}
          {activeCategory === "Todos" && <FoodEditorialSection />}

          {/* F5: tribos da comunidade — 9 tribos temáticas com contagens reais
              do banco; bloco adicional, feed e editorial preservados. A
              modalidade ativa do catálogo tem prioridade sobre a categoria. */}
          {activeCategory === "Todos" && (
            <FoodTribesSection
              sport={newPostSport === "none" ? null : newPostSport}
            />
          )}

          {/* Create Post Inline */}
          <Card className="border-none shadow-sm rounded-2xl bg-card overflow-hidden">
            <CardContent className="p-4">
              <div className="flex gap-3">
                <Avatar className="h-10 w-10 border border-border">
                  <AvatarImage
                    src={profile?.avatar_url || undefined}
                    alt="Seu avatar"
                  />
                  <AvatarFallback>
                    {(profile?.full_name || user?.email || "VC")
                      .substring(0, 2)
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Select
                      value={newPostCategory}
                      onValueChange={setNewPostCategory}
                      disabled={!canPublish}
                    >
                      <SelectTrigger className="w-fit h-7 text-xs border-none bg-secondary/30 rounded-full px-3 gap-2">
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[200px]">
                        {FOOD_CATEGORIES.filter((c) => c !== "Todos").map(
                          (cat) => (
                            <SelectItem
                              key={cat}
                              value={cat}
                              className="text-xs"
                            >
                              {cat}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>

                    <Select
                      value={newPostSport}
                      onValueChange={setNewPostSport}
                      disabled={!canPublish}
                    >
                      <SelectTrigger className="w-fit h-7 text-xs border-none bg-secondary/30 rounded-full px-3 gap-2">
                        <SelectValue placeholder="Modalidade" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[200px]">
                        <SelectItem value="none" className="text-xs">
                          Sem modalidade
                        </SelectItem>
                        {SPORT_CATALOG_ORDER.map((sport) => (
                          <SelectItem
                            key={sport}
                            value={sport}
                            className="text-xs"
                          >
                            {sport}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Textarea
                    placeholder={
                      user
                        ? "Compartilhe sua refeição..."
                        : "Faça login para compartilhar sua refeição..."
                    }
                    className="min-h-[80px] resize-none border-none bg-secondary/30 focus-visible:ring-1 focus-visible:ring-orange-500 rounded-xl"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    disabled={!canPublish}
                  />

                  {previewUrl && (
                    <div className="relative rounded-xl overflow-hidden bg-black/5 aspect-video">
                      <img
                        src={previewUrl}
                        alt="Pré-visualização da mídia selecionada"
                        className="w-full h-full object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8 rounded-full shadow-md hover:scale-105 transition-transform"
                        onClick={clearSelectedMedia}
                        aria-label="Remover mídia selecionada"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-border/50">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-orange-500 hover:bg-orange-500/10 rounded-full"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!canPublish}
                    >
                      <ImageIcon className="w-4 h-4 mr-2 text-orange-500" />
                      Foto / Vídeo
                    </Button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/jpeg,image/png,image/webp,video/mp4"
                      onChange={handleImageSelect}
                      aria-label="Selecionar foto ou vídeo"
                    />
                    <Button
                      onClick={() => void publishPost()}
                      size="sm"
                      className="rounded-full bg-orange-600 hover:bg-orange-700 text-white px-5 shadow-md"
                      disabled={
                        !canPublish || (!newPostContent.trim() && !selectedFile)
                      }
                    >
                      {publishing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Publicando...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Publicar
                        </>
                      )}
                    </Button>
                  </div>
                  {!user && (
                    <p className="text-[11px] text-muted-foreground">
                      Entre na sua conta para publicar no Food Sport.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Estados */}
          {loading && (
            <div className="space-y-4" aria-live="polite" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <Card
                  key={i}
                  className="border-none shadow-sm rounded-2xl bg-card p-4 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-secondary/60 animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3 w-32 rounded bg-secondary/60 animate-pulse" />
                      <div className="h-2 w-20 rounded bg-secondary/40 animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3 w-full rounded bg-secondary/40 animate-pulse" />
                  <div className="h-3 w-2/3 rounded bg-secondary/40 animate-pulse" />
                  <div className="h-40 w-full rounded-xl bg-secondary/30 animate-pulse" />
                </Card>
              ))}
            </div>
          )}

          {!loading && error && (
            <Card className="border-none shadow-sm rounded-2xl bg-card">
              <CardContent className="p-8 text-center flex flex-col items-center gap-3">
                <Utensils className="w-10 h-10 text-orange-500/40" />
                <p className="font-medium text-foreground">
                  Não foi possível carregar o feed.
                </p>
                <p className="text-xs text-muted-foreground break-words">
                  {error}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full mt-1"
                  onClick={handleRetry}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center bg-card rounded-2xl shadow-sm border border-border/40">
              <Utensils className="w-12 h-12 opacity-20 mb-3 text-orange-500" />
              {activeCategory === "Todos" ? (
                <>
                  <p className="font-medium text-foreground">
                    O feed ainda está vazio.
                  </p>
                  <p className="text-xs mt-1">
                    Seja o primeiro a publicar uma receita ou refeição real!
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium text-foreground">
                    Nenhuma publicação em “{activeCategory}”.
                  </p>
                  <p className="text-xs mt-1">
                    Publique algo nesta categoria para abrir o caminho.
                  </p>
                </>
              )}
            </div>
          )}

          {posts.map((post) => (
            <FoodPostCard
              key={post.id}
              post={post}
              onDeleted={handleRetry}
              stats={stats[post.id]}
              onStatsChange={handleStatsChange}
            />
          ))}

          {!loading && !error && hasMore && (
            <div className="text-center pb-4">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Carregando...
                  </>
                ) : (
                  "Carregar mais publicações"
                )}
              </Button>
            </div>
          )}

          {!loading && !error && posts.length > 0 && !hasMore && (
            <div className="text-center py-8 text-muted-foreground text-sm flex flex-col items-center">
              <Utensils className="w-8 h-8 opacity-20 mb-2" />
              <p>Você chegou ao fim do feed.</p>
              <p className="text-xs">
                Compartilhe sua refeição com a comunidade!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Floating Action Button */}
      <CreateFoodPostFab onPosted={handleRetry} canPublish={canPublish} />

      {/* F4: Salvos — posts favoritados pelo usuário */}
      <FoodSavedSheet
        open={savedOpen}
        onOpenChange={setSavedOpen}
        onChanged={handleRetry}
      />
    </div>
  )
}
