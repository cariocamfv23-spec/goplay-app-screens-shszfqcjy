import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Send,
  Heart,
  Share2,
  Radio,
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { HlsPlayer } from "@/components/live/HlsPlayer"
import {
  getLiveStreamById,
  getLiveStreamStatus,
  getLiveParticipants,
  getViewerJoinStatus,
  requestToJoinLive,
  type LiveParticipantWithProfile,
  type LiveStreamWithOrganizer,
} from "@/services/live-stream"
import { useAuth } from "@/hooks/use-auth"
import { UserPlus, Check, Users } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import { useToast } from "@/hooks/use-toast"

export default function LiveStream() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { toast } = useToast()
  const { user } = useAuth()

  const [stream, setStream] = useState<LiveStreamWithOrganizer | null>(null)
  const [participants, setParticipants] =
    useState<LiveParticipantWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [commentInput, setCommentInput] = useState("")

  // Viewer join request state (Instagram style request to participate)
  const [hasRequestedJoin, setHasRequestedJoin] = useState(false)
  const [isParticipant, setIsParticipant] = useState(false)
  const [submittingJoinRequest, setSubmittingJoinRequest] = useState(false)

  useEffect(() => {
    let isMounted = true
    const fetchStream = async () => {
      if (!id) return
      setLoading(true)

      // Sync status with Cloudflare in case OBS just connected
      try {
        await getLiveStreamStatus(id)
      } catch {
        // non-blocking
      }

      const [data, partList] = await Promise.all([
        getLiveStreamById(id),
        getLiveParticipants(id),
      ])

      if (isMounted) {
        setStream(data)
        setParticipants(
          partList.filter(
            (p) => p.status === "active" || p.status === "accepted",
          ),
        )
        setLoading(false)
      }

      if (user?.id) {
        const viewerStatus = await getViewerJoinStatus(id, user.id)
        if (isMounted) {
          setHasRequestedJoin(viewerStatus.hasRequested)
          setIsParticipant(viewerStatus.isParticipant)
        }
      }
    }
    fetchStream()

    // Poll stream periodically
    const interval = setInterval(async () => {
      if (!id) return
      try {
        await getLiveStreamStatus(id)
      } catch {
        // non-blocking
      }
      const [data, partList] = await Promise.all([
        getLiveStreamById(id),
        getLiveParticipants(id),
      ])
      if (isMounted && data) {
        setStream(data)
        setParticipants(
          partList.filter(
            (p) => p.status === "active" || p.status === "accepted",
          ),
        )
      }

      if (user?.id && isMounted) {
        const viewerStatus = await getViewerJoinStatus(id, user.id)
        setHasRequestedJoin(viewerStatus.hasRequested)
        setIsParticipant(viewerStatus.isParticipant)
      }
    }, 12000)

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [id, user?.id])

  const handleRequestToJoin = async () => {
    if (!id) return
    if (!user) {
      toast({
        title: "Login necessário",
        description: "Você precisa entrar para solicitar participação na live.",
        variant: "destructive",
      })
      navigate("/login")
      return
    }

    if (user.id === stream?.organizer_id) {
      toast({
        title: "Você é o organizador",
        description:
          "Acesse o estúdio em /live/broadcast para gerenciar sua transmissão.",
      })
      return
    }

    setSubmittingJoinRequest(true)
    try {
      const res = await requestToJoinLive(id, user.id)
      if (res.success) {
        setHasRequestedJoin(true)
        toast({
          title: "Pedido enviado com sucesso!",
          description:
            "Aguarde o organizador autorizar sua entrada na transmissão ao vivo.",
          className: "bg-emerald-600 text-white border-none",
        })
      } else {
        toast({
          title: "Não foi possível enviar o pedido",
          description: res.error || "Tente novamente mais tarde.",
          variant: "destructive",
        })
      }
    } catch (err: any) {
      toast({
        title: "Erro inesperado",
        description: err?.message || "Falha ao solicitar entrada.",
        variant: "destructive",
      })
    } finally {
      setSubmittingJoinRequest(false)
    }
  }

  const handleDisabledAction = () => {
    toast({
      title: "Recurso em breve",
      description: t("liveStream.chatDisabledNotice"),
    })
  }

  return (
    <div className="flex flex-col h-screen bg-black text-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/80 to-transparent">
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <div className="flex items-center gap-2">
          {stream?.status === "live" ? (
            <Badge
              variant="destructive"
              className="animate-pulse font-bold px-2"
            >
              AO VIVO
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              className="bg-zinc-800 text-zinc-300 font-bold px-2"
            >
              {stream?.status === "ended" ? "ENCERRADO" : "AGENDADO"}
            </Badge>
          )}
        </div>
        <div className="w-8" />
      </div>

      {/* Video Area: Real Cloudflare HLS Player */}
      <div className="relative w-full bg-zinc-950 aspect-video flex items-center justify-center overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 text-white/70">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-xs">Carregando transmissão...</span>
          </div>
        ) : !stream ? (
          <div className="flex flex-col items-center justify-center gap-2 text-white/70 p-6 text-center">
            <AlertCircle className="w-10 h-10 text-amber-500 mb-1" />
            <p className="text-sm font-semibold">
              {t("liveStream.noStreamsFound")}
            </p>
          </div>
        ) : stream.status === "ended" ? (
          <div className="flex flex-col items-center justify-center gap-2 text-white/80 p-6 text-center bg-zinc-900/90 w-full h-full">
            <Clock className="w-10 h-10 text-zinc-400 mb-2" />
            <h3 className="text-base font-bold">
              {t("liveStream.streamEnded")}
            </h3>
            <p className="text-xs text-zinc-400 max-w-xs">
              A transmissão foi finalizada pelo organizador.
            </p>
          </div>
        ) : stream.playback_url ? (
          <HlsPlayer
            src={stream.playback_url}
            title={stream.title}
            autoPlay={true}
            isLive={stream.status === "live" || stream.status === "created"}
            className="w-full h-full"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-white/80 p-6 text-center">
            <Radio className="w-10 h-10 text-red-500 animate-pulse mb-2" />
            <h3 className="text-base font-bold">
              {t("liveStream.waitingStream")}
            </h3>
            <p className="text-xs text-zinc-400 max-w-xs">
              Aguardando o organizador conectar o sinal ao vivo via OBS Studio
              ou Larix Broadcaster.
            </p>
          </div>
        )}

        {/* Stream title & broadcaster overlay (including co-hosts) */}
        {stream && (
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black via-black/60 to-transparent pointer-events-none">
            <div className="flex items-center justify-between gap-2 mb-1.5 pointer-events-auto">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar className="w-8 h-8 border border-white/20 shrink-0">
                  <AvatarImage
                    src={stream.organizer?.avatar_url || undefined}
                    alt={stream.organizer?.full_name || "Transmissor"}
                  />
                  <AvatarFallback className="bg-zinc-800 text-[10px] text-white font-bold">
                    {stream.organizer?.full_name?.[0]?.toUpperCase() || "L"}
                  </AvatarFallback>
                </Avatar>

                {participants.length > 0 && participants[0].profile && (
                  <Avatar className="w-8 h-8 border-2 border-primary -ml-3 shrink-0 shadow-md">
                    <AvatarImage
                      src={participants[0].profile.avatar_url || undefined}
                      alt={participants[0].profile.full_name || "Co-host"}
                    />
                    <AvatarFallback className="bg-primary/80 text-[10px] text-white font-bold">
                      {participants[0].profile.full_name?.[0]?.toUpperCase() ||
                        "C"}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white leading-tight truncate">
                      {stream.organizer?.full_name || "Atleta GoPlay"}
                    </span>
                    {participants.length > 0 && participants[0].profile && (
                      <span className="text-[10px] text-zinc-300 font-medium truncate">
                        e {participants[0].profile.full_name}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-primary font-bold">
                    {stream.sport || "Esporte"}
                    {stream.organizer?.city
                      ? ` • ${stream.organizer.city}`
                      : ""}
                  </span>
                </div>
              </div>

              {/* Instagram-style Request to Join Button for viewers (visible in 'live' and 'created' states) */}
              {(stream.status === "live" || stream.status === "created") && (
                <div className="shrink-0 pointer-events-auto">
                  {user?.id === stream.organizer_id ? (
                    <Button
                      size="sm"
                      onClick={() => navigate("/live/broadcast")}
                      className="rounded-full font-bold text-xs h-8 px-3.5 bg-zinc-800 hover:bg-zinc-700 text-white border border-white/20 shadow-xl transition-all"
                    >
                      Ir para o estúdio
                    </Button>
                  ) : isParticipant ? (
                    <Badge className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg">
                      <Users className="w-3 h-3 mr-1" /> Você está na live
                    </Badge>
                  ) : hasRequestedJoin ? (
                    <Badge
                      variant="outline"
                      className="border-amber-400 text-amber-300 bg-black/60 text-[10px] font-semibold px-2 py-1 rounded-full"
                    >
                      <Check className="w-3 h-3 mr-1 text-amber-400" /> Pedido
                      enviado
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={handleRequestToJoin}
                      disabled={submittingJoinRequest}
                      className="rounded-full font-bold text-xs h-8 px-3.5 bg-gradient-to-r from-pink-600 via-purple-600 to-primary hover:opacity-90 text-white shadow-xl transition-all"
                    >
                      <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                      Pedir para entrar
                    </Button>
                  )}
                </div>
              )}
            </div>

            <h1 className="text-base font-bold leading-tight text-white drop-shadow-md">
              {stream.title}
            </h1>
            {stream.description && (
              <p className="text-xs text-gray-300 line-clamp-1 mt-0.5">
                {stream.description}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Live Chat & Interaction Area (real state: phase limited, chat notice) */}
      <div className="flex-1 flex flex-col bg-background relative rounded-t-3xl -mt-4 z-10 overflow-hidden border-t border-border/40">
        <div className="flex items-center justify-between p-4 border-b border-border/30">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="w-7 h-7 border border-border shrink-0">
              <AvatarImage
                src={stream?.organizer?.avatar_url || undefined}
                alt={stream?.organizer?.full_name || "Transmissor"}
              />
              <AvatarFallback className="bg-secondary text-[10px] font-bold">
                {stream?.organizer?.full_name?.[0]?.toUpperCase() || "L"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <h2 className="font-bold text-xs text-foreground truncate">
                {stream?.organizer?.full_name || "Transmissão Real"}
                {participants.length > 0 ? " • Co-transmissão" : ""}
              </h2>
              <span className="text-[10px] text-muted-foreground truncate">
                {stream?.title || "Ao Vivo"}
              </span>
            </div>
            <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold shrink-0 ml-1">
              Cloudflare Stream
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => {
                if (navigator.share) {
                  navigator
                    .share({
                      title: stream?.title || "Live GoPlay",
                      url: window.location.href,
                    })
                    .catch(() => {})
                } else {
                  navigator.clipboard.writeText(window.location.href)
                  toast({ title: t("liveStream.copied") })
                }
              }}
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-muted-foreground hover:text-red-500"
              onClick={handleDisabledAction}
            >
              <Heart className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="flex flex-col items-center justify-center text-center py-8 px-4 opacity-80">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-3">
              <Radio className="w-6 h-6 text-red-500 animate-pulse" />
            </div>
            <h4 className="text-sm font-semibold mb-1">
              {stream?.organizer?.full_name
                ? `Transmissão de ${stream.organizer.full_name}`
                : "Transmissão Oficial"}
            </h4>
            <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
              {t("liveStream.chatDisabledNotice")}
            </p>
            {stream?.organizer?.full_name && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4 rounded-full text-xs font-semibold"
                onClick={() => navigate(`/profile/${stream.organizer_id}`)}
              >
                Ver Perfil de {stream.organizer.full_name}
              </Button>
            )}
          </div>
        </ScrollArea>

        {/* Message Input (disabled with notice) */}
        <div className="p-4 bg-secondary/30 border-t border-border/30">
          <div className="relative flex items-center gap-2">
            <Input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Chat em tempo real em breve..."
              disabled
              className="bg-secondary/60 border-border/40 text-muted-foreground placeholder:text-muted-foreground/60 rounded-full pr-10 text-xs"
            />
            <Button
              size="icon"
              disabled
              className="absolute right-1 rounded-full w-8 h-8 bg-muted text-muted-foreground cursor-not-allowed"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
