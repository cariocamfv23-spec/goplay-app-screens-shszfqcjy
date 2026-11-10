import { useState, useEffect, useCallback, useRef } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  Heart,
  X,
  Send,
  ChevronLeft,
  ChevronRight,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { GoplayIcon } from "@/components/GoplayIcon"
import { getSportAuraIcon } from "@/components/profile/motion-gallery-types"

export interface StoryItem {
  id: string
  user: {
    id: string
    name: string
    avatar: string
    sport: string
  }
  image: string
  viewed: boolean
  caption?: string
  timeAgo?: string
  /** Fase 1 Stories Reais: mídia em vídeo usa <video> no lugar do <img> */
  mediaType?: "image" | "video"
}

interface StoryViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stories: StoryItem[]
  initialIndex?: number
  onStoryViewed?: (storyId: string) => void
  /** Fase 1 Stories Reais: exclusão pelo autor (opcional; sem ela nada muda) */
  currentUserId?: string
  onDelete?: (storyId: string) => Promise<boolean>
}

/**
 * StoryViewerModal - Visualizador oficial de Stories GoPlay.
 * Atende aos requisitos de interação:
 * - Avanço automático (5s por slide) e manual (toque lateral ou setas)
 * - Retorno para stories anteriores
 * - Curtidas com animação vibrante
 * - Respostas/comentários com feedback instantâneo (toast)
 * - Compartilhamento nativo (Web Share API) ou cópia do link
 * - Persistência do estado visualizado via onStoryViewed
 */
export function StoryViewerModal({
  open,
  onOpenChange,
  stories,
  initialIndex = 0,
  onStoryViewed,
  currentUserId,
  onDelete,
}: StoryViewerModalProps) {
  const { toast } = useToast()
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const [reply, setReply] = useState("")
  const [likesMap, setLikesMap] = useState<Record<string, boolean>>({})
  const [isPaused, setIsPaused] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const handleDelete = async () => {
    if (!currentStory || deleting) return
    setDeleting(true)
    const success = (await onDelete?.(currentStory.id)) ?? false
    setDeleting(false)
    if (success) {
      if (stories.length <= 1) {
        onOpenChange(false)
      } else {
        handleNext()
      }
    }
  }

  // Ref para armazenar o callback onStoryViewed sem disparar re-execução do useEffect
  const onStoryViewedRef = useRef(onStoryViewed)
  useEffect(() => {
    onStoryViewedRef.current = onStoryViewed
  }, [onStoryViewed])

  // Ref para rastrear quais story IDs já foram notificados nesta sessão/abertura,
  // evitando re-notificar se o array de stories mudar por atualização externa.
  const viewedStoryIdsRef = useRef<Set<string>>(new Set())

  // Sincroniza o índice inicial ao abrir (apenas na transição para open === true ou se initialIndex mudar)
  const prevOpenRef = useRef(false)
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setCurrentIndex(
        initialIndex >= 0 && initialIndex < stories.length ? initialIndex : 0,
      )
    }
    prevOpenRef.current = open
  }, [open, initialIndex, stories.length])

  // Se o modal fechar, limpa o cache de visualizações da sessão atual
  useEffect(() => {
    if (!open) {
      viewedStoryIdsRef.current.clear()
    }
  }, [open])

  const currentStory = stories[currentIndex] || null
  const currentStoryId = currentStory?.id

  // Marca como visualizado quando o story atual muda (apenas uma vez por storyId)
  useEffect(() => {
    if (open && currentStoryId) {
      if (!viewedStoryIdsRef.current.has(currentStoryId)) {
        viewedStoryIdsRef.current.add(currentStoryId)
        onStoryViewedRef.current?.(currentStoryId)
      }
    }
  }, [open, currentStoryId])

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev < stories.length - 1) {
        return prev + 1
      }
      onOpenChange(false)
      return prev
    })
  }, [stories.length, onOpenChange])

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : 0))
  }, [])

  // Timer de avanço automático (5 segundos) por slide
  useEffect(() => {
    if (!open || isPaused || !currentStoryId) return

    timerRef.current = setTimeout(() => {
      handleNext()
    }, 5000)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [open, isPaused, currentStoryId, currentIndex, handleNext])

  if (!currentStory) return null

  const isLiked = !!likesMap[currentStory.id]

  const toggleLike = () => {
    setLikesMap((prev) => {
      const next = !prev[currentStory.id]
      if (next) {
        toast({
          title: "Curtida enviada! ❤️",
          description: `Você curtiu o story de ${currentStory.user.name}.`,
        })
      }
      return { ...prev, [currentStory.id]: next }
    })
  }

  const handleSendReply = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!reply.trim()) return

    toast({
      title: "Resposta enviada! 💬",
      description: `Sua mensagem foi enviada para ${currentStory.user.name}.`,
    })
    setReply("")
  }

  const handleShare = async () => {
    const shareData = {
      title: `Story de ${currentStory.user.name} no GoPlay`,
      text: `Confira o Story esportivo de ${currentStory.user.name} na modalidade ${currentStory.user.sport}!`,
      url: window.location.href,
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch {
        // usuário cancelou ou fallback
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href)
      toast({
        title: "Link copiado! 🔗",
        description: "Compartilhe este story com seus amigos e parceiros.",
      })
    } catch {
      toast({
        title: "Compartilhamento",
        description: "Compartilhe pelo Goplay Chat ou copie a URL da página.",
      })
    }
  }

  const sportEmoji = getSportAuraIcon(currentStory.user.sport)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-none w-screen h-[100dvh] p-0 border-none rounded-none bg-black overflow-hidden sm:max-w-[420px] sm:h-[820px] sm:rounded-[36px] sm:m-auto [&>button]:hidden shadow-2xl">
        <div
          className="relative w-full h-full flex flex-col justify-between select-none"
          onMouseDown={() => setIsPaused(true)}
          onMouseUp={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          {/* Fundo com mídia do Story em tela cheia */}
          <div className="absolute inset-0 w-full h-full bg-zinc-950 flex items-center justify-center overflow-hidden">
            {currentStory.mediaType === "video" ? (
              <video
                src={currentStory.image}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={currentStory.image}
                alt={`Story de ${currentStory.user.name}`}
                className="w-full h-full object-cover"
              />
            )}
            {/* Vinheta cinematográfica GoPlay Serenity */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/90 pointer-events-none" />
            <div className="absolute inset-0 bg-radial-gradient pointer-events-none opacity-40 mix-blend-overlay" />
          </div>

          {/* Barras de progresso no topo */}
          <div className="relative z-30 flex items-center gap-1.5 p-3 pt-6 sm:pt-4">
            {stories.map((story, idx) => (
              <div
                key={story.id}
                className="h-1 flex-1 rounded-full overflow-hidden bg-white/25 backdrop-blur-sm"
              >
                <div
                  className={cn(
                    "h-full bg-gradient-to-r from-purple-400 to-amber-300 transition-all duration-200",
                    idx < currentIndex
                      ? "w-full"
                      : idx === currentIndex
                        ? "w-full animate-[progress_5s_linear]"
                        : "w-0",
                  )}
                  style={{
                    animationPlayState: isPaused ? "paused" : "running",
                  }}
                  onAnimationEnd={() => {
                    if (idx === currentIndex) handleNext()
                  }}
                />
              </div>
            ))}
          </div>

          {/* Cabeçalho do Atleta */}
          <div className="relative z-30 flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Avatar className="w-10 h-10 border-2 border-amber-400/80 shadow-[0_0_12px_rgba(245,158,11,0.5)]">
                  <AvatarImage
                    src={currentStory.user.avatar}
                    alt={currentStory.user.name}
                  />
                  <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
                    {currentStory.user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-purple-900 border border-purple-300 flex items-center justify-center text-[9px] shadow">
                  {sportEmoji}
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-white font-bold text-sm leading-tight drop-shadow-md">
                    {currentStory.user.name}
                  </span>
                  <div className="flex items-center gap-1 bg-black/50 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-purple-400/40">
                    <GoplayIcon className="w-2.5 h-2.5 text-amber-300" />
                    <span className="text-[9px] font-bold text-amber-200 uppercase tracking-wider">
                      {currentStory.user.sport}
                    </span>
                  </div>
                </div>
                <span className="text-white/70 text-[11px] leading-tight drop-shadow-md mt-0.5">
                  {currentStory.timeAgo || "Hoje • Portal Esportivo"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {currentUserId &&
                currentStory.user.id === currentUserId &&
                onDelete && (
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={deleting}
                    className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-red-500/60 backdrop-blur-md border border-white/10"
                    onClick={handleDelete}
                    title="Excluir story"
                  >
                    <Trash2
                      className={cn("w-4 h-4", deleting && "animate-pulse")}
                    />
                  </Button>
                )}
              <Button
                size="icon"
                variant="ghost"
                className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md border border-white/10"
                onClick={handleShare}
                title="Compartilhar story"
              >
                <Share2 className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md border border-white/10"
                onClick={() => onOpenChange(false)}
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Áreas de toque lateral para navegação rápida (1/3 esquerdo e 1/3 direito) */}
          <div
            className="absolute inset-y-20 left-0 w-1/3 z-20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              handlePrev()
            }}
          />
          <div
            className="absolute inset-y-20 right-0 w-1/3 z-20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
          />

          {/* Setas de navegação desktop visíveis no hover */}
          <div className="hidden sm:flex absolute inset-y-0 left-2 items-center z-30 pointer-events-none">
            {currentIndex > 0 && (
              <Button
                size="icon"
                variant="ghost"
                className="pointer-events-auto rounded-full w-9 h-9 bg-black/40 text-white hover:bg-black/70 backdrop-blur-md border border-white/10"
                onClick={handlePrev}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            )}
          </div>
          <div className="hidden sm:flex absolute inset-y-0 right-2 items-center z-30 pointer-events-none">
            {currentIndex < stories.length - 1 && (
              <Button
                size="icon"
                variant="ghost"
                className="pointer-events-auto rounded-full w-9 h-9 bg-black/40 text-white hover:bg-black/70 backdrop-blur-md border border-white/10"
                onClick={handleNext}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            )}
          </div>

          {/* Rodapé com Resposta e Ações */}
          <div className="relative z-30 flex flex-col justify-end p-4 pb-8 sm:pb-5">
            {/* Legenda/Badge se houver */}
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-purple-500/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-xs text-white/90 font-medium">
                  {currentStory.caption ||
                    `Destaque de ${currentStory.user.sport}`}
                </span>
              </div>
              <span className="text-[10px] text-white/60 font-semibold bg-black/40 px-2 py-0.5 rounded-full border border-white/10">
                {currentIndex + 1} de {stories.length}
              </span>
            </div>

            <form
              onSubmit={handleSendReply}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Input
                  placeholder={`Responder a ${currentStory.user.name}...`}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="bg-black/50 backdrop-blur-md border-white/20 text-white placeholder:text-white/50 rounded-full h-10 text-xs focus-visible:ring-purple-400/50 pr-9"
                />
                {reply.trim().length > 0 && (
                  <button
                    type="submit"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>

              <Button
                size="icon"
                type="button"
                variant="ghost"
                onClick={toggleLike}
                className={cn(
                  "rounded-full h-10 w-10 shrink-0 backdrop-blur-md border border-white/15 transition-all duration-200",
                  isLiked
                    ? "bg-red-500/20 text-red-500 border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.5)] scale-105"
                    : "bg-black/40 text-white hover:bg-black/60",
                )}
                title={isLiked ? "Descurtir" : "Curtir story"}
              >
                <Heart
                  className={cn(
                    "w-5 h-5 transition-transform",
                    isLiked && "fill-red-500 scale-110",
                  )}
                />
              </Button>
            </form>
          </div>
        </div>

        <style>{`
          @keyframes progress {
            from { width: 0%; }
            to { width: 100%; }
          }
        `}</style>
      </DialogContent>
    </Dialog>
  )
}
