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
  return (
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
              onClick={onDelete}
              title="Excluir story"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        <Button
          size="icon"
          variant="ghost"
          className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md border border-white/10"
          onClick={onShare}
          title="Compartilhar story"
        >
          <Share2 className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md border border-white/10"
          onClick={onClose}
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
    <div className="relative z-30 flex flex-col justify-end p-4 pb-8 sm:pb-5">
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
