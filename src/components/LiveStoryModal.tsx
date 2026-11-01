import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Heart, X, Send, Radio, ExternalLink, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  getPublicLiveStreams,
  type LiveStreamWithOrganizer,
} from "@/services/live-stream"
import { HlsPlayer } from "@/components/live/HlsPlayer"
import { useLanguage } from "@/context/LanguageContext"
import { useToast } from "@/hooks/use-toast"

export function LiveStoryModal({
  open,
  onOpenChange,
  initialStream,
  isOfficialChannel,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialStream?: LiveStreamWithOrganizer | null
  isOfficialChannel?: boolean
}) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { toast } = useToast()
  const [comment, setComment] = useState("")
  const [hasLiked, setHasLiked] = useState(false)
  const [liveStream, setLiveStream] = useState<LiveStreamWithOrganizer | null>(
    initialStream ?? null,
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!open) return

    // When opened specifically as Goplay TV (Official Channel)
    if (isOfficialChannel) {
      setLiveStream(null)
      setLoading(false)
      return
    }

    // When opened for a specific user stream
    if (initialStream) {
      setLiveStream(initialStream)
      setLoading(false)
      return
    }

    // Fallback: load streams
    let isMounted = true
    const loadStreams = async () => {
      setLoading(true)
      const streams = await getPublicLiveStreams()
      if (isMounted) {
        const active = streams.find((s) => s.status === "live") || null
        setLiveStream(active)
        setLoading(false)
      }
    }
    loadStreams()
    return () => {
      isMounted = false
    }
  }, [open, initialStream, isOfficialChannel])

  const handleOpenFull = () => {
    onOpenChange(false)
    if (liveStream?.id) {
      navigate(`/explore/live/${liveStream.id}`)
    } else {
      navigate("/explore/live")
    }
  }

  const handleCommentDisabled = () => {
    toast({
      title: "Recurso em breve",
      description: t("liveStream.chatDisabledNotice"),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-none w-screen h-[100dvh] p-0 border-none rounded-none bg-black overflow-hidden sm:max-w-[400px] sm:h-[800px] sm:rounded-[40px] sm:m-auto [&>button]:hidden">
        <div className="relative w-full h-full flex flex-col justify-between">
          {/* Real Cloudflare stream player or fallback */}
          <div className="absolute inset-0 w-full h-full bg-zinc-950 flex items-center justify-center">
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-2 text-white/70 z-10">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="text-xs">Carregando Goplay TV...</span>
              </div>
            ) : liveStream?.playback_url && liveStream.status === "live" ? (
              <HlsPlayer
                src={liveStream.playback_url}
                title={liveStream.title}
                autoPlay={true}
                className="w-full h-full"
              />
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-6 text-white">
                <img
                  src="https://img.usecurling.com/p/800/1600?q=soccer%20match%20live&color=black&dpr=2"
                  alt="Live Stream"
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
                <div className="relative z-10 flex flex-col items-center max-w-xs">
                  <Radio className="w-12 h-12 text-zinc-500 mb-3" />
                  <h3 className="text-base font-bold mb-1">
                    {isOfficialChannel
                      ? "Goplay TV • Canal Oficial"
                      : liveStream
                        ? liveStream.title
                        : t("liveStream.noStreamsFound")}
                  </h3>
                  <p className="text-xs text-white/60 mb-4">
                    {isOfficialChannel
                      ? "Transmissão institucional offline no momento. Partidas e eventos oficiais serão exibidos aqui."
                      : liveStream
                        ? t("liveStream.streamEnded")
                        : t("liveStream.noStreamsDescription")}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false)
                      navigate("/explore/live")
                    }}
                    className="rounded-full text-xs font-semibold"
                  >
                    Explorar transmissões
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/90 pointer-events-none" />

          {/* Header */}
          <div className="relative z-20 flex items-start justify-between p-4 pt-8">
            <div className="flex items-center gap-2">
              <Avatar className="w-10 h-10 border border-white/20">
                <AvatarImage
                  src={
                    isOfficialChannel
                      ? "/icon-192-v3.png"
                      : liveStream?.organizer?.avatar_url ||
                        (liveStream ? undefined : "/icon-192-v3.png")
                  }
                  alt={
                    isOfficialChannel
                      ? "Goplay TV"
                      : liveStream?.organizer?.full_name || "Transmissor"
                  }
                />
                <AvatarFallback className="bg-zinc-800 text-white font-bold text-xs">
                  {isOfficialChannel
                    ? "TV"
                    : liveStream?.organizer?.full_name?.[0]?.toUpperCase() ||
                      "L"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-white font-bold text-sm leading-tight drop-shadow-md">
                  {isOfficialChannel
                    ? "Goplay TV"
                    : liveStream?.organizer?.full_name || "Transmissão Ao Vivo"}
                </span>
                <span className="text-white/80 text-xs leading-tight drop-shadow-md">
                  {isOfficialChannel
                    ? "Canal Institucional Oficial"
                    : liveStream?.title || "Transmissão Pessoal"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {liveStream?.status === "live" ? (
                <div className="bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1.5 animate-pulse shadow-md">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                  AO VIVO
                </div>
              ) : (
                <div className="bg-zinc-800 text-zinc-300 text-[10px] font-semibold px-2 py-1 rounded-full shadow-md">
                  {liveStream ? "ENCERRADO" : "OFFLINE"}
                </div>
              )}
              {liveStream && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md"
                  onClick={handleOpenFull}
                  title="Abrir em tela cheia"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-md"
                onClick={() => onOpenChange(false)}
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Footer area */}
          <div className="relative z-20 flex flex-col justify-end p-4 pb-8">
            <div className="mt-4 flex items-center gap-2">
              <div className="relative flex-1">
                <Input
                  placeholder="Chat em tempo real em breve..."
                  value={comment}
                  disabled
                  onChange={(e) => setComment(e.target.value)}
                  className="bg-black/50 backdrop-blur-md border-white/20 text-white placeholder:text-white/50 rounded-full h-10 text-xs focus-visible:ring-white/30 cursor-not-allowed"
                />
              </div>
              <Button
                size="icon"
                type="button"
                onClick={handleCommentDisabled}
                className="rounded-full h-10 w-10 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-white/50 border-none shadow-lg cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                type="button"
                variant="ghost"
                onClick={() => setHasLiked(!hasLiked)}
                className={`rounded-full h-10 w-10 shrink-0 bg-black/40 backdrop-blur-md border border-white/10 ${
                  hasLiked
                    ? "text-red-500 fill-red-500"
                    : "text-white hover:bg-black/60"
                }`}
              >
                <Heart
                  className={`w-5 h-5 ${hasLiked ? "fill-red-500" : ""}`}
                />
              </Button>
            </div>
            <p className="text-[10px] text-white/50 text-center mt-2">
              {isOfficialChannel
                ? "Canal Institucional Goplay TV • Transmissões Oficiais GoPlay"
                : liveStream?.organizer?.full_name
                  ? `Transmissão ao vivo de ${liveStream.organizer.full_name} • Cloudflare Stream`
                  : "GoPlay Live • Cloudflare Stream"}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
