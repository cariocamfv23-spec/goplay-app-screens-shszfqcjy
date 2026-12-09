import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  MessageCircle,
  Share2,
  Bookmark,
  Star,
  Play,
  UtensilsCrossed,
  MoreHorizontal,
  Trash2,
  Loader2,
} from "lucide-react"
import { useState } from "react"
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
import { useAuth } from "@/hooks/use-auth"

interface FoodPostProps {
  post: FoodPostView
  onDeleted?: (id: string) => void
}

export function FoodPostCard({ post, onDeleted }: FoodPostProps) {
  const { user } = useAuth()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // F2: reações/comentários/favoritos AINDA NÃO estão conectados (F4).
  // Nada é simulado: os controles ficam desabilitados com aviso claro.
  const handleNotAvailable = (what: string) => {
    toast("Em preparação", {
      description: `${what} chegam em breve ao Food Sport.`,
    })
  }

  const isOwnPost = !!user && user.id === post.author.id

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

  const handleShare = async () => {
    const url = `${window.location.origin}/food-sport`
    try {
      if (navigator.share) {
        await navigator.share({ title: "Food Sport — Goplay", url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.success("Link copiado para a área de transferência!")
    } catch {
      // usuário cancelou o share nativo — nada a fazer
    }
  }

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
              <DropdownMenuContent align="end" className="w-40 rounded-xl">
                <DropdownMenuItem
                  onSelect={() => {
                    void handleShare()
                  }}
                >
                  Copiar Link
                </DropdownMenuItem>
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
              {/* F2: reação temática preservada visualmente, SEM ação real. */}
              <div className="flex items-center bg-secondary/20 rounded-full p-0.5 border border-border/30 shadow-sm opacity-60">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full cursor-not-allowed"
                  disabled
                  aria-label="Reações em preparação"
                >
                  <span className="text-[18px] leading-none opacity-50 grayscale">
                    🥩
                  </span>
                </Button>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-blue-400 ml-1"
                onClick={() => handleNotAvailable("Comentários")}
                aria-label="Comentários em preparação"
              >
                <MessageCircle className="h-5 w-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-green-400"
                onClick={handleShare}
                aria-label="Compartilhar publicação"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-yellow-400"
                onClick={() => handleNotAvailable("Favoritos")}
                aria-label="Favoritos em preparação"
              >
                <Star className="h-5 w-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-primary"
                onClick={() => handleNotAvailable("Publicações salvas")}
                aria-label="Salvar publicação em preparação"
              >
                <Bookmark className="h-5 w-5" />
              </Button>
            </div>
          </div>

          <div className="px-1 mt-2">
            <span className="text-xs font-medium text-muted-foreground">
              Reações e comentários chegam em breve.
            </span>
          </div>
        </div>
      </CardContent>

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
