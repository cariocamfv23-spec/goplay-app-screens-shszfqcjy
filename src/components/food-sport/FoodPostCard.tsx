// GOPLAY FOOD SPORT — F4: card do post com interações REAIS.
// Reações temáticas (🥩 🥦 🍓 🥑) com contagem real do Supabase e marcação
// da reação do próprio usuário; comentários em sheet (autor real, editar/
// excluir o próprio); favorito com persistência por usuário; compartilhamento
// via Web Share API com fallback de copiar link /food-sport?post=<id>.
// Otimista + rollback em todas as escritas. Zero contador fictício.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  MessageCircle,
  Share2,
  Bookmark,
  UtensilsCrossed,
  MoreHorizontal,
  Trash2,
  Loader2,
} from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  deleteFoodPost,
  foodTimeLabel,
  type FoodPostView,
} from "@/services/food-posts"
import { FoodReportSheet } from "./FoodReportSheet"
import {
  FOOD_REACTIONS,
  foodReactionEmoji,
  isFoodReactionType,
  reactToFoodPost,
  toggleFoodFavorite,
  unreactFoodPost,
  type FoodPostStatsEntry,
} from "@/services/food-interactions"
import { FoodCommentsSheet } from "./FoodCommentsSheet"
import { useAuth } from "@/hooks/use-auth"

interface FoodPostProps {
  post: FoodPostView
  onDeleted?: (id: string) => void
  /** Estatísticas reais (contadores/flags) vindas do feed — controladas pelo pai. */
  stats?: FoodPostStatsEntry
  /** Propaga mudança de estatísticas ao pai (feed mantém a fonte da verdade). */
  onStatsChange?: (postId: string, stats: FoodPostStatsEntry) => void
}

interface StatsPatch {
  reactions?: Record<string, number>
  commentsCount?: number
  favorited?: boolean
  myReaction?: string | null
}

export function FoodPostCard({
  post,
  onDeleted,
  stats,
  onStatsChange,
}: FoodPostProps) {
  const { user } = useAuth()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [pendingReaction, setPendingReaction] = useState(false)
  const [pendingFavorite, setPendingFavorite] = useState(false)
  const [sharing, setSharing] = useState(false)

  const [reactions, setReactions] = useState<Record<string, number>>({})
  const [commentsCount, setCommentsCount] = useState(0)
  const [favorited, setFavorited] = useState(false)
  const [myReaction, setMyReaction] = useState<string | null>(null)

  // Fonte da verdade: o pai (feed) busca via RPC food_post_stats. Enquanto não
  // chega, contadores ficam em 0/ocultos (nunca fictícios).
  useEffect(() => {
    setReactions(stats ? { ...stats.reactions } : {})
    setCommentsCount(stats ? stats.comments_count : 0)
    setFavorited(stats ? stats.favorited : false)
    setMyReaction(stats ? stats.my_reaction : null)
  }, [stats])

  const patchStats = useCallback(
    (patch: StatsPatch) => {
      if (!onStatsChange) return
      const next: FoodPostStatsEntry = {
        post_id: post.id,
        reactions:
          patch.reactions !== undefined
            ? { ...patch.reactions }
            : { ...reactions },
        comments_count:
          patch.commentsCount !== undefined
            ? patch.commentsCount
            : commentsCount,
        favorited: patch.favorited !== undefined ? patch.favorited : favorited,
        my_reaction:
          patch.myReaction !== undefined ? patch.myReaction : myReaction,
      }
      onStatsChange(post.id, next)
    },
    [onStatsChange, post.id, reactions, commentsCount, favorited, myReaction],
  )

  const isOwnPost = !!user && user.id === post.author.id
  const isLoggedIn = !!user
  const totalReactions = Object.values(reactions).reduce((sum, n) => sum + n, 0)

  const handleConfirmDelete = async () => {
    if (deleting) return
    setDeleting(true)
    try {
      const result = await deleteFoodPost(post.id)
      if (!result.ok) {
        toast.error(result.error || "Não foi possível excluir agora.")
        return
      }
      toast.success("Publicação excluída", {
        description: "A publicação foi removida do Food Sport.",
      })
      setShowDeleteDialog(false)
      if (onDeleted) onDeleted(post.id)
    } finally {
      setDeleting(false)
    }
  }

  const publicUrl = `${window.location.origin}/food-sport?post=${post.id}`

  const handleShare = async () => {
    if (sharing) return
    setSharing(true)
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Food Sport — Goplay",
          text: "Veja esta publicação no Food Sport:",
          url: publicUrl,
        })
        return
      }
      await navigator.clipboard.writeText(publicUrl)
      toast.success("Link copiado para a área de transferência!")
    } catch {
      // usuário cancelou o share nativo — nada a fazer
    } finally {
      setSharing(false)
    }
  }

  /** Reação REAL com otimista + rollback. Um tipo por usuário por post:
   * clicar no próprio tipo remove; clicar em outro troca (o servidor
   * faz upsert — a contagem nunca duplica). */
  const handleReact = async (type: string) => {
    if (!isLoggedIn) {
      toast.error("Faça login para reagir.")
      return
    }
    if (pendingReaction) return
    if (!isFoodReactionType(type)) return

    const prevReactions = { ...reactions }
    const prevMy = myReaction
    const same = prevMy === type

    // otimista
    const next = { ...prevReactions }
    if (prevMy && prevReactions[prevMy]) {
      next[prevMy] = Math.max(0, prevReactions[prevMy] - 1)
      if (next[prevMy] === 0) delete next[prevMy]
    }
    if (!same) next[type] = (next[type] || 0) + 1
    setReactions(next)
    setMyReaction(same ? null : type)
    setPendingReaction(true)

    try {
      const result = same
        ? await unreactFoodPost(post.id)
        : await reactToFoodPost(post.id, type)
      if (!result.ok) {
        // rollback
        setReactions(prevReactions)
        setMyReaction(prevMy)
        toast.error(result.error || "Não foi possível reagir agora.")
        return
      }
      patchStats({
        reactions: next,
        myReaction: same ? null : type,
      })
    } finally {
      setPendingReaction(false)
    }
  }

  /** Favorito REAL com otimista + rollback (toggle no servidor). */
  const handleToggleFavorite = async () => {
    if (!isLoggedIn) {
      toast.error("Faça login para salvar publicações.")
      return
    }
    if (pendingFavorite) return
    const prev = favorited
    setFavorited(!prev)
    setPendingFavorite(true)
    try {
      const result = await toggleFoodFavorite(post.id)
      if (!result.ok) {
        setFavorited(prev) // rollback
        toast.error(result.error || "Não foi possível salvar agora.")
        return
      }
      const effective =
        typeof result.favorited === "boolean" ? result.favorited : !prev
      setFavorited(effective)
      patchStats({ favorited: effective })
    } finally {
      setPendingFavorite(false)
    }
  }

  const handleCountChange = useCallback(
    (_postId: string, count: number) => {
      setCommentsCount(count)
      patchStats({ commentsCount: count })
    },
    [patchStats],
  )

  return (
    <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-card mb-4 animate-fade-in hover:shadow-md transition-shadow duration-300">
      <CardHeader className="flex flex-row items-center justify-between p-4 pb-3 space-y-0">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${post.author.id}`}>
            <Avatar className="h-10 w-10 border border-border cursor-pointer hover:border-primary transition-colors">
              <AvatarImage
                src={post.author.avatar || undefined}
                alt={`Avatar de ${post.author.name}`}
              />
              <AvatarFallback>
                {post.author.name.substring(0, 2)}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex flex-col">
            <Link to={`/profile/${post.author.id}`}>
              <h3 className="text-sm font-semibold hover:text-primary transition-colors leading-none">
                {post.author.name}
              </h3>
            </Link>
            <div className="flex items-center gap-1 mt-1">
              <Badge
                variant="secondary"
                className="h-4 px-1 text-[9px] rounded-sm font-normal bg-secondary/50 text-muted-foreground uppercase"
              >
                {post.author.typeLabel}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                • {foodTimeLabel(post.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isOwnPost ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  aria-label="Mais opções da publicação"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 rounded-xl">
                <DropdownMenuItem
                  onSelect={() => {
                    void handleShare()
                  }}
                >
                  Compartilhar / Copiar link
                </DropdownMenuItem>
                {!isOwnPost && (
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => setReportOpen(true)}
                  >
                    Denunciar
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-full"
              onClick={() => setShowDeleteDialog(true)}
              aria-label="Excluir publicação"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {post.category && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            <Badge className="bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 border-none rounded-md px-2 py-0.5 text-xs font-bold flex w-fit items-center gap-1.5 shadow-sm">
              <UtensilsCrossed className="w-3 h-3" />
              {post.category}
            </Badge>
            {post.sport && (
              <Badge
                variant="secondary"
                className="rounded-md px-2 py-0.5 text-xs font-bold"
              >
                {post.sport}
              </Badge>
            )}
          </div>
        )}

        <div className="px-4 pb-3">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {post.content}
          </p>
        </div>

        {post.mediaUrl && post.mediaKind === "video" && (
          <div className="aspect-square w-full bg-zinc-900">
            <video
              src={post.mediaUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {post.mediaUrl && post.mediaKind === "image" && (
          <div className="relative aspect-square w-full bg-zinc-900 overflow-hidden">
            <img
              src={post.mediaUrl}
              alt="Foto da publicação de Food Sport"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-4 bg-secondary/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {/* Reações temáticas reais: contagem do Supabase + marcação do próprio. */}
              <div className="flex items-center bg-secondary/20 rounded-full p-0.5 border border-border/30 shadow-sm">
                {FOOD_REACTIONS.map((type) => {
                  const count = reactions[type] || 0
                  const mine = myReaction === type
                  const emoji = foodReactionEmoji(type)
                  const label = mine
                    ? `Remover sua reação ${emoji} (${count})`
                    : `Reagir com ${emoji} (${count})`
                  return (
                    <Button
                      key={type}
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "h-8 rounded-full px-1.5 gap-0.5 transition-transform",
                        mine
                          ? "bg-orange-500/15 ring-1 ring-orange-500/40 scale-105"
                          : "hover:bg-secondary/40",
                      )}
                      onClick={() => void handleReact(type)}
                      disabled={!isLoggedIn || pendingReaction}
                      aria-label={label}
                      aria-pressed={mine}
                    >
                      <span
                        className={cn(
                          "text-[16px] leading-none",
                          !mine && count === 0 && !isLoggedIn && "opacity-60",
                        )}
                      >
                        {emoji}
                      </span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "text-[11px] font-bold leading-none",
                            mine ? "text-orange-600" : "text-muted-foreground",
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </Button>
                  )
                })}
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-blue-400 ml-1"
                onClick={() => setCommentsOpen(true)}
                aria-label={`Comentários (${commentsCount})`}
              >
                <MessageCircle className="h-5 w-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-green-400"
                onClick={() => void handleShare()}
                disabled={sharing}
                aria-label="Compartilhar publicação"
              >
                {sharing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Share2 className="h-5 w-5" />
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 rounded-full transition-colors",
                  favorited
                    ? "text-yellow-500 hover:text-yellow-600"
                    : "text-muted-foreground hover:text-yellow-400",
                )}
                onClick={() => void handleToggleFavorite()}
                disabled={!isLoggedIn || pendingFavorite}
                aria-label={
                  favorited ? "Remover dos salvos" : "Salvar publicação"
                }
                aria-pressed={favorited}
              >
                {pendingFavorite ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Bookmark
                    className={cn("h-5 w-5", favorited && "fill-current")}
                  />
                )}
              </Button>
            </div>
          </div>

          {(totalReactions > 0 || commentsCount > 0) && (
            <div className="px-1 mt-2 flex items-center gap-3 flex-wrap">
              {totalReactions > 0 && (
                <span className="text-xs font-medium text-muted-foreground">
                  {totalReactions} {totalReactions === 1 ? "reação" : "reações"}
                </span>
              )}
              {commentsCount > 0 && (
                <button
                  type="button"
                  className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setCommentsOpen(true)}
                >
                  {commentsCount}{" "}
                  {commentsCount === 1 ? "comentário" : "comentários"}
                </button>
              )}
            </div>
          )}
          {totalReactions === 0 && commentsCount === 0 && (
            <div className="px-1 mt-2">
              <span className="text-xs text-muted-foreground">
                Seja o primeiro a reagir!
              </span>
            </div>
          )}
        </div>
      </CardContent>

      <FoodCommentsSheet
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        postId={post.id}
        onCountChange={handleCountChange}
      />

      <FoodReportSheet
        open={reportOpen}
        onOpenChange={setReportOpen}
        contentId={post.id}
        contentType="post"
      />

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="rounded-2xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir publicação?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta publicação? Essa ação não pode
              ser desfeita e a publicação será removida permanentemente do feed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" disabled={deleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-full"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmDelete()
              }}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
