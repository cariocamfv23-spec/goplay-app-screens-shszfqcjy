// GOPLAY FOOD SPORT — F4: painel "Salvos" (posts favoritados pelo usuário).
// Lista REAL de food_post_favorites (RLS restringe ao próprio usuário);
// estado vazio elegante quando não há nenhum favorito.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useState } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Bookmark, Loader2, RefreshCw, Image as ImageIcon } from "lucide-react"
import {
  fetchFoodSaved,
  type FoodPostViewLite,
} from "@/services/food-interactions"

export interface FoodSavedSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Notifica o feed que o conjunto de favoritos mudou (recarregar flags). */
  onChanged?: () => void
}

export function FoodSavedSheet({
  open,
  onOpenChange,
  onChanged,
}: FoodSavedSheetProps) {
  const [posts, setPosts] = useState<FoodPostViewLite[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await fetchFoodSaved()
    setLoading(false)
    if (!result.ok) {
      setError(result.error || "Falha ao carregar os salvos.")
      setPosts([])
      return
    }
    setPosts(result.posts)
  }, [])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[80dvh] max-w-2xl mx-auto rounded-t-2xl flex flex-col p-0"
      >
        <SheetHeader className="p-4 pb-2 border-b border-border/40 shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Bookmark className="h-4 w-4 text-orange-500" />
              Salvos
            </SheetTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => void load()}
              disabled={loading}
              aria-label="Recarregar salvos"
            >
              <RefreshCw
                className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"}
              />
            </Button>
          </div>
          <SheetDescription className="sr-only">
            Publicações que você favoritou no Food Sport.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {loading && (
            <div
              className="py-10 flex justify-center"
              aria-live="polite"
              aria-busy="true"
            >
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && error && (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => void load()}
              >
                Tentar novamente
              </Button>
            </div>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="py-14 text-center text-sm text-muted-foreground flex flex-col items-center">
              <Bookmark className="h-10 w-10 opacity-20 mb-3" />
              <p className="font-medium text-foreground">
                Nenhum post salvo ainda.
              </p>
              <p className="text-xs mt-1">
                Toque no ícone de salvar em uma publicação para guardá-la aqui.
              </p>
            </div>
          )}

          {!loading && !error && posts.length > 0 && (
            <div className="space-y-3">
              {posts.map((post) => (
                <Card
                  key={post.id}
                  className="border border-border/40 shadow-sm rounded-xl bg-card"
                >
                  <CardContent className="p-3 flex gap-3">
                    <Avatar className="h-9 w-9 border border-border shrink-0">
                      <AvatarImage
                        src={post.author.avatar || undefined}
                        alt={`Avatar de ${post.author.name}`}
                      />
                      <AvatarFallback>
                        {post.author.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold">
                          {post.author.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="h-3.5 px-1 text-[8px] rounded-sm font-normal bg-secondary/50 text-muted-foreground uppercase"
                        >
                          {post.author.typeLabel}
                        </Badge>
                      </div>
                      <p className="text-sm mt-1 line-clamp-3 whitespace-pre-wrap break-words">
                        {post.content}
                      </p>
                      {post.mediaUrl && (
                        <div className="mt-2 rounded-lg overflow-hidden bg-secondary/20 aspect-video flex items-center justify-center">
                          {post.mediaKind === "image" ? (
                            <img
                              src={post.mediaUrl}
                              alt="Mídia da publicação salva"
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {onChanged && (
                <p className="text-[10px] text-center text-muted-foreground pb-2">
                  Toque no marcador de salvos de um post no feed para adicionar
                  ou remover.
                </p>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
