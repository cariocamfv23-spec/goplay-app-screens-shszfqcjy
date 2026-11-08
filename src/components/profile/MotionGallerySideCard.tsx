import { Play, Heart, MessageSquare } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PostItem } from "@/services/feed"

export function SideCard({
  post,
  isActive,
  onClick,
}: {
  post: PostItem
  isActive: boolean
  onClick: () => void
}) {
  const thumbUrl = post.media?.[0]
  const isVideo = post.type === "video"

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative h-28 sm:h-32 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group border",
        isActive
          ? "border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.45)] scale-[1.02]"
          : "border-purple-500/25 hover:border-purple-400/60 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)] opacity-85 hover:opacity-100",
      )}
    >
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt="Post thumbnail"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-tr from-purple-950 via-[#13092b] to-black flex items-center justify-center p-3 text-center">
          <p className="text-[10px] text-purple-200 line-clamp-3 font-medium">
            {post.content || "Publicação Goplay"}
          </p>
        </div>
      )}

      {/* Degradê atmosférico */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

      {/* Ícone de vídeo se aplicável */}
      {isVideo && (
        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white">
          <Play className="w-3 h-3 fill-white ml-0.5" />
        </div>
      )}

      {/* Métricas no rodapé do sidecard */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-white/90 drop-shadow font-medium">
        <span className="flex items-center gap-1">
          <Heart className="w-2.5 h-2.5 text-rose-400 fill-rose-400" />
          {post.likesCount}
        </span>
        <span className="flex items-center gap-1 text-amber-200">
          <MessageSquare className="w-2.5 h-2.5 text-amber-300" />
          {post.commentsCount}
        </span>
      </div>
    </div>
  )
}
