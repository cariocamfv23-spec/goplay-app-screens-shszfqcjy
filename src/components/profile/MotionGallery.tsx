// GoPlay Motion Gallery - Immersive Sports Visualizer
import { useState, useMemo, useRef, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { AppIcon } from "@/components/AppIcon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react"
import type { PostItem } from "@/services/feed"
import {
  type MotionGalleryAthlete,
  type MotionGalleryProps,
  type MotionGalleryPost,
  formatPostForViewer,
  getSportAuraIcon,
  distributeMotionGalleryPosts,
} from "./motion-gallery-types"
import { MotionGalleryCore } from "./MotionGalleryCore"

export function MotionGallery({
  athlete,
  posts,
  onSelectPost,
  className,
  isMe = false,
}: MotionGalleryProps) {
  // Filtra publicações que contenham mídia visual (imagem ou vídeo)
  const visualPosts = useMemo(() => {
    const withMedia = posts.filter(
      (p) =>
        (p.media && p.media.length > 0) ||
        p.videoUrl ||
        p.type === "image" ||
        p.type === "video",
    )
    if (withMedia.length > 0) return withMedia
    return posts
  }, [posts])

  const [activeIndex, setActiveIndex] = useState(0)
  const stripRef = useRef<HTMLDivElement>(null)
  const hasAutoScrolledOnce = useRef(false)

  // Garante que o activeIndex é válido ao trocar a lista de posts
  useEffect(() => {
    if (activeIndex >= visualPosts.length && visualPosts.length > 0) {
      setActiveIndex(0)
    }
  }, [visualPosts.length, activeIndex])

  // Scroll automático suave na tira inferior quando activeIndex mudar.
  // IMPORTANTE: usar scrollTo no próprio contêiner da tira (NUNCA scrollIntoView,
  // que rola todos os ancestrais roláveis e arrastava a página inteira até a galeria).
  // A primeira execução (montagem) é pulada: abrir o perfil deve mostrar o topo.
  useEffect(() => {
    if (!stripRef.current) return
    if (!hasAutoScrolledOnce.current) {
      hasAutoScrolledOnce.current = true
      return
    }
    const activeEl = stripRef.current.querySelector<HTMLElement>(
      `[data-gallery-idx="${activeIndex}"]`,
    )
    if (!activeEl) return
    const strip = stripRef.current
    const targetLeft =
      activeEl.offsetLeft - (strip.clientWidth - activeEl.clientWidth) / 2
    const maxLeft = strip.scrollWidth - strip.clientWidth
    strip.scrollTo({
      left: Math.max(0, Math.min(targetLeft, maxLeft)),
      behavior: "smooth",
    })
  }, [activeIndex])

  const handlePrev = useCallback(() => {
    if (visualPosts.length === 0) return
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : visualPosts.length - 1))
  }, [visualPosts.length])

  const handleNext = useCallback(() => {
    if (visualPosts.length === 0) return
    setActiveIndex((prev) => (prev < visualPosts.length - 1 ? prev + 1 : 0))
  }, [visualPosts.length])

  const handleCardClick = (post: PostItem, index: number) => {
    setActiveIndex(index)
    onSelectPost(formatPostForViewer(post))
  }

  // Distribuição equilibrada para as colunas laterais no layout desktop
  const { leftPosts, rightPosts } = useMemo(() => {
    type SideItem = {
      post: PostItem
      idx: number
    }

    if (visualPosts.length <= 1) {
      return {
        leftPosts: [] as SideItem[],
        rightPosts: [] as SideItem[],
      }
    }

    const available = visualPosts.map((post, idx) => ({ post, idx }))
    const left: SideItem[] = []
    const right: SideItem[] = []

    available.forEach((item, i) => {
      if (i % 2 === 0) {
        if (left.length < 3) left.push(item)
      } else {
        if (right.length < 3) right.push(item)
      }
    })

    return { leftPosts: left, rightPosts: right }
  }, [visualPosts])

  const activePost = visualPosts[activeIndex] || null
  const sportEmoji = getSportAuraIcon(athlete.sport)

  // Estado vazio: quando não há posts
  if (visualPosts.length === 0) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-b from-[#0a0518] via-[#0d0822] to-[#05020c] p-8 text-center text-foreground shadow-2xl",
          className,
        )}
      >
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center max-w-md mx-auto space-y-4">
          <div className="relative w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-purple-500 via-amber-400 to-purple-600 shadow-xl shadow-purple-900/30">
            <div className="w-full h-full rounded-full overflow-hidden bg-black/60 flex items-center justify-center">
              {athlete.avatar ? (
                <img
                  src={athlete.avatar}
                  alt={athlete.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-black text-amber-300">
                  {athlete.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-base shadow-md">
              {sportEmoji}
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white tracking-wide">
              Motion Gallery • {athlete.name}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isMe
                ? "Compartilhe fotos e vídeos reais no perfil para acender sua galeria orbital cósmica!"
                : "Este atleta ainda não possui publicações visuais ativas no perfil."}
            </p>
          </div>

          <Badge
            variant="outline"
            className="border-purple-500/40 text-purple-300 bg-purple-950/40 text-[11px] gap-1.5 py-1 px-3"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Galeria Esportiva GoPlay
          </Badge>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-3xl border border-purple-500/25 bg-gradient-to-b from-[#0a0518] via-[#0d0822] to-[#04010a] text-white shadow-2xl transition-all duration-300 select-none",
        className,
      )}
      style={{
        boxShadow:
          "0 20px 60px -15px rgba(126, 34, 206, 0.25), 0 0 80px -20px rgba(245, 158, 11, 0.15)",
      }}
    >
      {/* Luzes cósmicas de fundo estilo Serenity + Dourado Soft */}
      <div className="absolute -top-32 left-1/4 w-[420px] h-[420px] bg-purple-600/15 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-32 right-1/4 w-[420px] h-[420px] bg-amber-500/12 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-purple-900/10 rounded-full blur-[130px] pointer-events-none" />

      {/* Top Header da Galeria */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-4 pb-2 border-b border-purple-500/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-600 to-amber-400 p-[1.5px] shadow-sm">
            <div className="w-full h-full rounded-full bg-black/80 flex items-center justify-center">
              <AppIcon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-300 via-amber-200 to-purple-200 bg-clip-text text-transparent">
                Motion Gallery
              </span>
              <span className="text-[10px] text-purple-300/60 font-medium hidden sm:inline">
                • {visualPosts.length}{" "}
                {visualPosts.length === 1 ? "publicação" : "publicações"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-amber-400/30 text-amber-300 bg-amber-950/30 text-[10px] font-semibold gap-1 py-0.5 px-2"
          >
            <span className="text-xs">{sportEmoji}</span>
            <span className="capitalize truncate max-w-[100px]">
              {athlete.sport || "Atleta"}
            </span>
          </Badge>
        </div>
      </div>

      {/* ÁREA PRINCIPAL NÚCLEO E COLUNAS */}
      <MotionGalleryCore
        athlete={athlete}
        activePost={activePost}
        sportEmoji={sportEmoji}
        onSelectPost={(post) => onSelectPost(formatPostForViewer(post))}
        leftPosts={leftPosts}
        rightPosts={rightPosts}
        activeIndex={activeIndex}
        onCardClick={handleCardClick}
      />

      {/* TIRA INFERIOR HORIZONTAL: MINIATURAS QUADRADAS ARREDONDADAS COM NAVEGAÇÃO '<' E '>' */}
      <div className="relative z-20 px-3 sm:px-6 pb-4 pt-1">
        <div className="flex items-center gap-2">
          {/* Botão Anterior */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handlePrev}
            aria-label="Publicação anterior"
            className="w-8 h-8 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-200 hover:text-amber-300 hover:bg-purple-900/80 flex-shrink-0 transition-transform active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          {/* Lista com scroll horizontal das miniaturas */}
          <div
            ref={stripRef}
            className="relative flex-1 flex items-center gap-2 sm:gap-3 overflow-x-auto py-2 px-1 scrollbar-hide scroll-smooth"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {visualPosts.map((post, index) => {
              const isSelected = index === activeIndex
              const thumbUrl = post.media?.[0]
              const isVideo = post.type === "video"

              return (
                <button
                  key={post.id}
                  type="button"
                  data-gallery-idx={index}
                  onClick={() => handleCardClick(post, index)}
                  className={cn(
                    "relative flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 group outline-none",
                    isSelected
                      ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-black scale-105 shadow-[0_0_20px_rgba(245,158,11,0.55)] border-transparent"
                      : "border border-purple-500/30 opacity-70 hover:opacity-100 hover:scale-100 hover:border-purple-400",
                  )}
                  aria-label={`Ver publicação ${index + 1}`}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`Miniatura ${index + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-purple-950 to-indigo-900 flex items-center justify-center p-1 text-[9px] text-center text-purple-200 font-medium">
                      <ImageIcon className="w-4 h-4 text-purple-300" />
                    </div>
                  )}

                  {/* Badge de vídeo sobreposto */}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <div className="w-5 h-5 rounded-full bg-amber-400/90 flex items-center justify-center shadow-md">
                        <Play className="w-2.5 h-2.5 text-black fill-black ml-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Indicador de ativo com reflexo dourado suave */}
                  {isSelected && (
                    <div className="absolute inset-0 bg-gradient-to-t from-amber-500/30 via-transparent to-transparent pointer-events-none" />
                  )}
                </button>
              )
            })}
          </div>

          {/* Botão Próximo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNext}
            aria-label="Próxima publicação"
            className="w-8 h-8 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-200 hover:text-amber-300 hover:bg-purple-900/80 flex-shrink-0 transition-transform active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Barra de status e contador na base */}
        <div className="mt-2 flex items-center justify-between text-[11px] text-purple-300/60 px-1">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-purple-200 font-medium">
              Toque para expandir e interagir
            </span>
          </div>
          <span className="font-mono text-amber-200/80">
            {activeIndex + 1} / {visualPosts.length}
          </span>
        </div>
      </div>
    </div>
  )
}
export { formatPostForViewer, getSportAuraIcon, distributeMotionGalleryPosts }
export type { MotionGalleryAthlete, MotionGalleryProps, MotionGalleryPost }
