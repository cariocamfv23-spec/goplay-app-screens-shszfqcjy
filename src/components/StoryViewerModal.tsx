import { useState, useEffect, useCallback, useRef } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { getSportAuraIcon } from "@/components/profile/motion-gallery-types"
import { calculateStoryPhotoDurationMs } from "@/lib/story-timing"
import { StoryPortalOpening } from "@/components/profile/StoryPortalOpening"
import {
  StoryViewerHeader,
  StoryViewerFooter,
} from "@/components/profile/StoryViewerParts"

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
  mediaType?: "image" | "video"
}

interface StoryViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stories: StoryItem[]
  initialIndex?: number
  onStoryViewed?: (storyId: string) => void
  currentUserId?: string
  onDelete?: (storyId: string) => Promise<boolean>
}

/**
 * StoryViewerModal - Visualizador oficial de Stories GoPlay (Smart Story + Portal Opening).
 * - FOTOGRAFIAS: 10s padrão; até 15s com legenda longa; nunca encerra antes do tempo definido.
 * - VÍDEOS: reproduzir até término REAL (ended); não avançar enquanto carregando ou pausado.
 * - PORTAL OPENING: pulso Serenity/Dourado, anéis orbitais e partículas discretas (~1s).
 * - Sincronização: tempo só inicia após portal terminar e mídia pronta.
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

  const [mediaReady, setMediaReady] = useState(false)
  const [portalActive, setPortalActive] = useState(false)
  const [progressPercent, setProgressPercent] = useState(0)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const elapsedBeforePauseRef = useRef<number>(0)
  const currentDurationMsRef = useRef<number>(10000)
  const animFrameRef = useRef<number | null>(null)

  const onStoryViewedRef = useRef(onStoryViewed)
  useEffect(() => {
    onStoryViewedRef.current = onStoryViewed
  }, [onStoryViewed])

  const viewedStoryIdsRef = useRef<Set<string>>(new Set())
  const prevOpenRef = useRef(false)

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      const idx =
        initialIndex >= 0 && initialIndex < stories.length ? initialIndex : 0
      setCurrentIndex(idx)
      setPortalActive(true)
      setMediaReady(false)
      setProgressPercent(0)
    }
    prevOpenRef.current = open
  }, [open, initialIndex, stories.length])

  useEffect(() => {
    if (!open) {
      viewedStoryIdsRef.current.clear()
      setPortalActive(false)
      setMediaReady(false)
      setProgressPercent(0)
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }
  }, [open])

  const currentStory = stories[currentIndex] || null
  const currentStoryId = currentStory?.id
  const isVideo = currentStory?.mediaType === "video"

  useEffect(() => {
    if (open && currentStoryId && !portalActive) {
      if (!viewedStoryIdsRef.current.has(currentStoryId)) {
        viewedStoryIdsRef.current.add(currentStoryId)
        onStoryViewedRef.current?.(currentStoryId)
      }
    }
  }, [open, currentStoryId, portalActive])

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

  useEffect(() => {
    setMediaReady(false)
    setProgressPercent(0)
    startTimeRef.current = null
    elapsedBeforePauseRef.current = 0

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }

    if (!currentStory) return

    if (!isVideo) {
      currentDurationMsRef.current = calculateStoryPhotoDurationMs(
        currentStory.caption,
      )
    } else {
      currentDurationMsRef.current = 15000
    }
  }, [currentIndex, currentStoryId, isVideo, currentStory])

  const handlePortalComplete = useCallback(() => {
    setPortalActive(false)
    if (isVideo && videoRef.current) {
      videoRef.current.currentTime = 0
    }
  }, [isVideo])

  const handleImageLoaded = useCallback(() => {
    setMediaReady(true)
  }, [])

  const handleVideoLoadedMetadata = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const video = e.currentTarget
      if (video.duration && isFinite(video.duration) && video.duration > 0) {
        currentDurationMsRef.current = Math.round(video.duration * 1000)
      }
      setMediaReady(true)
    },
    [],
  )

  const handleVideoEnded = useCallback(() => {
    setProgressPercent(100)
    handleNext()
  }, [handleNext])

  useEffect(() => {
    if (!open || !currentStory || portalActive || !mediaReady) {
      return
    }

    if (isVideo) {
      let isSubscribed = true

      const syncVideoProgress = () => {
        if (!isSubscribed) return
        const video = videoRef.current
        if (
          video &&
          video.duration &&
          isFinite(video.duration) &&
          video.duration > 0
        ) {
          const pct = Math.min(
            100,
            Math.max(0, (video.currentTime / video.duration) * 100),
          )
          setProgressPercent(pct)
        }
        if (!isPaused && video && !video.paused && !video.ended) {
          animFrameRef.current = requestAnimationFrame(syncVideoProgress)
        }
      }

      if (!isPaused && videoRef.current) {
        videoRef.current.play().catch(() => {})
        animFrameRef.current = requestAnimationFrame(syncVideoProgress)
      } else if (isPaused && videoRef.current) {
        videoRef.current.pause()
      }

      return () => {
        isSubscribed = false
        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current)
          animFrameRef.current = null
        }
      }
    }

    const totalDuration = currentDurationMsRef.current
    let animId: number

    const tick = (now: number) => {
      if (isPaused) return

      if (startTimeRef.current === null) {
        startTimeRef.current = now - elapsedBeforePauseRef.current
      }

      const elapsed = now - startTimeRef.current
      elapsedBeforePauseRef.current = elapsed

      const pct = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100))
      setProgressPercent(pct)

      if (elapsed >= totalDuration) {
        handleNext()
      } else {
        animId = requestAnimationFrame(tick)
      }
    }

    if (!isPaused) {
      animId = requestAnimationFrame(tick)
    } else {
      startTimeRef.current = null
    }

    return () => {
      cancelAnimationFrame(animId)
    }
  }, [
    open,
    currentStory,
    portalActive,
    mediaReady,
    isVideo,
    isPaused,
    handleNext,
  ])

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
        // fallback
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
          {/* Efeito Cinematográfico Portal Opening GoPlay */}
          <StoryPortalOpening
            active={portalActive}
            sport={currentStory.user.sport}
            thumbUrl={currentStory.image}
            authorName={currentStory.user.name}
            onComplete={handlePortalComplete}
          />

          {/* Fundo com mídia do Story: centro 100% livre, proporção e enquadramento preservados */}
          <div className="absolute inset-0 w-full h-full bg-black flex items-center justify-center overflow-hidden">
            {isVideo ? (
              <video
                ref={videoRef}
                src={currentStory.image}
                autoPlay={!portalActive}
                playsInline
                muted
                onLoadedMetadata={handleVideoLoadedMetadata}
                onCanPlay={() => setMediaReady(true)}
                onEnded={handleVideoEnded}
                className="w-full h-full object-contain sm:object-cover"
              />
            ) : (
              <img
                src={currentStory.image}
                alt={`Story de ${currentStory.user.name}`}
                onLoad={handleImageLoaded}
                className="w-full h-full object-contain sm:object-cover"
              />
            )}
            {/* Gradientes periféricos suaves: topo para legibilidade dos controles, base para legenda. O CENTRO permanece 100% livre */}
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none" />
          </div>

          {/* ÁREA SUPERIOR: Barras de progresso e Cabeçalho Superior Alinhado (safe-area top) */}
          <div className="relative z-30 flex flex-col w-full pt-safe">
            {/* Barras de progresso no topo */}
            <div className="flex items-center gap-1.5 px-3 pt-3 pb-1 sm:pt-3">
              {stories.map((story, idx) => (
                <div
                  key={story.id}
                  className="h-1 flex-1 rounded-full overflow-hidden bg-white/25 backdrop-blur-sm"
                >
                  <div
                    className="h-full bg-gradient-to-r from-purple-400 to-amber-300"
                    style={{
                      width:
                        idx < currentIndex
                          ? "100%"
                          : idx === currentIndex
                            ? `${progressPercent}%`
                            : "0%",
                      transition: isPaused ? "none" : "width 60ms linear",
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Cabeçalho do Atleta (esquerda) + Controles (direita) na mesma linha horizontal */}
            <StoryViewerHeader
              currentStory={currentStory}
              sportEmoji={sportEmoji}
              currentUserId={currentUserId}
              deleting={deleting}
              onDelete={handleDelete}
              onShare={handleShare}
              onClose={() => onOpenChange(false)}
            />
          </div>

          {/* Navegação por toque lateral */}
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

          {/* Setas de navegação desktop */}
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
          <StoryViewerFooter
            currentStory={currentStory}
            currentIndex={currentIndex}
            totalStories={stories.length}
            reply={reply}
            setReply={setReply}
            onSendReply={handleSendReply}
            isLiked={isLiked}
            onToggleLike={toggleLike}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
