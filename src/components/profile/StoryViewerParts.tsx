import React from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Sparkles, Trash2, Share2, X } from "lucide-react"
import { GoplayIcon } from "@/components/GoplayIcon"
import type { StoryItem } from "@/components/StoryViewerModal"

interface StoryViewerHeaderProps {
  currentStory: StoryItem
  sportEmoji: string
  currentUserId?: string
  deleting: boolean
  onDelete?: () => void
  onShare: () => void
  onClose: () => void
}

export const StoryViewerHeader: React.FC<StoryViewerHeaderProps> = ({
  currentStory,
  sportEmoji,
  currentUserId,
  deleting,
  onDelete,
  onShare,
  onClose,
}) => {
  const isAuthor =
    Boolean(currentUserId) && currentStory.user.id === currentUserId

  return (
    <div
      data-testid="story-viewer-top-bar"
      className="relative z-30 flex items-center justify-between gap-3 px-3.5 pt-2 pb-1.5 pointer-events-auto"
    >
      {/* 1. CABEÇALHO SUPERIOR ESQUERDO: Avatar + Nome + Modalidade + Tempo */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="relative shrink-0">
          <Avatar className="w-9 h-9 sm:w-10 sm:h-10 border border-amber-400/90 ring-1 ring-purple-500/40 shadow-[0_0_10px_rgba(245,158,11,0.45)]">
            <AvatarImage
              src={currentStory.user.avatar}
              alt={currentStory.user.name}
              className="object-cover"
            />
            <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
              {currentStory.user.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-purple-950 border border-purple-400/80 flex items-center justify-center text-[9px] shadow-sm">
            {sportEmoji}
          </div>
        </div>

        <div className="flex flex-col min-w-0 justify-center">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-white font-bold text-[13px] sm:text-sm leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] truncate">
              {currentStory.user.name}
            </span>
            <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-purple-400/40 shrink-0">
              <GoplayIcon className="w-2.5 h-2.5 text-amber-300 shrink-0" />
              <span className="text-[8.5px] font-bold text-amber-200 uppercase tracking-wider leading-none">
                {currentStory.user.sport}
              </span>
            </div>
          </div>
          <span className="text-white/75 text-[10.5px] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] mt-0.5 truncate">
            {currentStory.timeAgo || "Hoje • Portal Esportivo"}
          </span>
        </div>
      </div>

      {/* 2. CONTROLES SUPERIORES DIREITOS: Lixeira (autor) + Compartilhar + Fechar */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isAuthor && onDelete && (
          <Button
            size="icon"
            variant="ghost"
            disabled={deleting}
            aria-label="Excluir story"
            className="w-8 h-8 rounded-full bg-black/45 text-white hover:bg-red-500/80 hover:text-white backdrop-blur-md border border-white/15 shadow-sm active:scale-95 transition-all"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            title="Excluir story"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          aria-label="Compartilhar story"
          className="w-8 h-8 rounded-full bg-black/45 text-white hover:bg-black/70 hover:text-amber-200 backdrop-blur-md border border-white/15 shadow-sm active:scale-95 transition-all"
          onClick={(e) => {
            e.stopPropagation()
            onShare()
          }}
          title="Compartilhar story"
        >
          <Share2 className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Fechar"
          className="w-8 h-8 rounded-full bg-black/45 text-white hover:bg-black/70 hover:text-white backdrop-blur-md border border-white/15 shadow-sm active:scale-95 transition-all"
          onClick={(e) => {
            e.stopPropagation()
            onClose()
          }}
          title="Fechar"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

interface StoryViewerFooterProps {
  currentStory: StoryItem
  currentIndex: number
  totalStories: number
  reply: string
  setReply: (text: string) => void
  onSendReply: (e?: React.FormEvent) => void
  isLiked: boolean
  onToggleLike: () => void
}

export const StoryViewerFooter: React.FC<StoryViewerFooterProps> = ({
  currentStory,
  currentIndex,
  totalStories,
  reply,
  setReply,
  onSendReply,
  isLiked,
  onToggleLike,
}) => {
  return (
    <div className="relative z-30 flex flex-col justify-end p-4 pb-safe pb-6 sm:pb-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-purple-500/30 max-w-[80%]">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs text-white/90 font-medium truncate">
            {currentStory.caption || `Destaque de ${currentStory.user.sport}`}
          </span>
        </div>
        <span className="text-[10px] text-white/60 font-semibold bg-black/40 px-2 py-0.5 rounded-full border border-white/10 shrink-0">
          {currentIndex + 1} de {totalStories}
        </span>
      </div>

      <form onSubmit={onSendReply} className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder={`Responder a ${currentStory.user.name}...`}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="w-full bg-black/50 backdrop-blur-md border border-white/20 text-white placeholder:text-white/50 rounded-full h-10 text-xs px-3 focus:outline-none focus:ring-1 focus:ring-purple-400/50 pr-9"
          />
          {reply.trim().length > 0 && (
            <button
              type="submit"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-300 hover:text-amber-200 transition-colors"
            >
              <span className="text-xs font-bold">Enviar</span>
            </button>
          )}
        </div>

        <Button
          size="icon"
          type="button"
          variant="ghost"
          onClick={onToggleLike}
          className="rounded-full h-10 w-10 shrink-0 backdrop-blur-md border border-white/15 bg-black/40 text-white hover:bg-black/60"
          title={isLiked ? "Descurtir" : "Curtir story"}
        >
          <span
            className={isLiked ? "text-red-500 text-lg" : "text-white text-lg"}
          >
            {isLiked ? "❤️" : "🤍"}
          </span>
        </Button>
      </form>
    </div>
  )
}
