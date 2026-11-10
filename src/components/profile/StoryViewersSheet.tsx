import React from "react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Eye, Heart, TrendingUp, Sparkles, Loader2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import type { StoryViewerUser, StoryMetrics } from "@/services/stories"

interface StoryViewersSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  viewers: StoryViewerUser[]
  metrics: StoryMetrics | null
  loading: boolean
  onSelectUser?: (userId: string) => void
}

function formatRelativeTime(isoString: string): string {
  try {
    const diffMs = Date.now() - new Date(isoString).getTime()
    if (diffMs < 0) return "Agora"
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return "Agora"
    if (mins < 60) return `há ${mins}m`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `há ${hours}h`
    const days = Math.floor(hours / 24)
    return `há ${days}d`
  } catch {
    return "Hoje"
  }
}

export const StoryViewersSheet: React.FC<StoryViewersSheetProps> = ({
  open,
  onOpenChange,
  viewers,
  metrics,
  loading,
  onSelectUser,
}) => {
  const navigate = useNavigate()

  const handleUserClick = (userId: string) => {
    onOpenChange(false)
    if (onSelectUser) {
      onSelectUser(userId)
    } else {
      navigate(`/profile/${userId}`)
    }
  }

  const totalViews = metrics?.totalViews ?? viewers.length
  const totalLikes = metrics?.totalLikes ?? 0
  const rate =
    metrics?.engagementRatePercent ??
    (totalViews > 0 ? Math.round((totalLikes / totalViews) * 100) : 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-w-none w-screen sm:max-w-[420px] sm:mx-auto rounded-t-[28px] bg-gradient-to-b from-purple-950/95 via-black/95 to-black text-white border-t border-purple-500/30 p-0 overflow-hidden shadow-2xl backdrop-blur-xl z-50"
      >
        <div className="flex flex-col max-h-[82dvh]">
          {/* Alça visual de arrasto */}
          <div className="w-12 h-1.5 bg-white/25 rounded-full mx-auto mt-3 mb-2 shrink-0" />

          {/* Cabeçalho */}
          <SheetHeader className="px-5 pt-1 pb-3 text-left border-b border-white/10 shrink-0">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-base font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-purple-300" />
                Visualizações e Métricas
              </SheetTitle>
              <div className="flex items-center gap-1 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/30">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span className="text-[10px] font-bold text-amber-200 uppercase tracking-wider">
                  Autor
                </span>
              </div>
            </div>
            <SheetDescription className="text-xs text-white/70">
              Desempenho real do seu Story e lista de atletas que assistiram.
            </SheetDescription>
          </SheetHeader>

          {/* Cartões de Métricas 100% Reais */}
          <div className="grid grid-cols-3 gap-2 p-4 bg-white/[0.02] border-b border-white/10 shrink-0">
            {/* Visualizações */}
            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-purple-900/20 border border-purple-500/30">
              <div className="flex items-center gap-1 text-purple-300 text-xs font-semibold mb-0.5">
                <Eye className="w-3.5 h-3.5" />
                <span>Views</span>
              </div>
              <span className="text-lg font-black text-white">
                {totalViews}
              </span>
            </div>

            {/* Curtidas */}
            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-red-950/20 border border-red-500/30">
              <div className="flex items-center gap-1 text-red-300 text-xs font-semibold mb-0.5">
                <Heart className="w-3.5 h-3.5 fill-red-400 text-red-400" />
                <span>Curtidas</span>
              </div>
              <span className="text-lg font-black text-amber-200">
                {totalLikes}
              </span>
            </div>

            {/* Conversão / Taxa */}
            <div className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30">
              <div className="flex items-center gap-1 text-amber-300 text-xs font-semibold mb-0.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Taxa</span>
              </div>
              <span className="text-lg font-black text-amber-300">{rate}%</span>
            </div>
          </div>

          {/* Lista de Atletas que Visualizaram */}
          <div className="flex-1 overflow-hidden flex flex-col p-4 pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white/80 uppercase tracking-wider">
                Quem visualizou ({viewers.length})
              </span>
              <span className="text-[11px] text-white/50">
                Mais recentes primeiro
              </span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2 text-white/60">
                <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                <span className="text-xs">Carregando visualizadores...</span>
              </div>
            ) : viewers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                <div className="w-12 h-12 rounded-full bg-purple-950/60 border border-purple-500/30 flex items-center justify-center mb-2">
                  <Eye className="w-6 h-6 text-purple-300/60" />
                </div>
                <p className="text-sm font-semibold text-white/90">
                  Nenhuma visualização ainda
                </p>
                <p className="text-xs text-white/50 mt-1 max-w-[240px]">
                  Assim que outros atletas assistirem ao seu Story, eles
                  aparecerão aqui em tempo real.
                </p>
              </div>
            ) : (
              <ScrollArea className="flex-1 pr-1 -mr-1">
                <div className="space-y-1.5 pb-safe pb-4">
                  {viewers.map((viewer) => (
                    <button
                      key={viewer.id}
                      type="button"
                      onClick={() => handleUserClick(viewer.id)}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.99] transition-all text-left border border-white/5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Avatar className="w-9 h-9 border border-purple-400/40 ring-1 ring-amber-400/30 shrink-0">
                          <AvatarImage
                            src={viewer.avatarUrl || undefined}
                            alt={viewer.fullName}
                            className="object-cover"
                          />
                          <AvatarFallback className="bg-purple-950 text-amber-200 text-xs font-bold">
                            {viewer.fullName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-white truncate">
                            {viewer.fullName}
                          </span>
                          {viewer.sport && (
                            <span className="text-[10px] text-amber-200/80 font-medium truncate">
                              {viewer.sport}
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="text-[10px] text-white/50 shrink-0">
                        {formatRelativeTime(viewer.viewedAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
