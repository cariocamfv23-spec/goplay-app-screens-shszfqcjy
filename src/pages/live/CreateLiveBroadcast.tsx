import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mockFeedUsers } from "@/lib/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/use-auth"
import { useLanguage } from "@/context/LanguageContext"
import {
  createLiveStream,
  endLiveStream,
  getLiveStreamStatus,
  getLiveParticipants,
  inviteLiveParticipant,
  removeLiveParticipant,
  getLiveJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
  type LiveParticipantWithProfile,
  type LiveJoinRequestWithProfile,
  type LiveStreamRow,
} from "@/services/live-stream"
import { searchService } from "@/services/search"
import type { PublicProfileItem } from "@/services/profiles"
import {
  X,
  Radio,
  Eye,
  Clock,
  Camera,
  Mic,
  MicOff,
  CameraOff,
  SwitchCamera,
  MonitorUp,
  UserPlus,
  BarChart2,
  Plus,
  Copy,
  Check,
  AlertTriangle,
  RefreshCw,
  Info,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useReplayStore } from "@/stores/useReplayStore"

export default function CreateLiveBroadcast() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const { addReplay } = useReplayStore()
  const { toast } = useToast()
  const [status, setStatus] = useState<"preview" | "live" | "summary">(
    "preview",
  )
  const videoRef = useRef<HTMLVideoElement>(null)

  const [duration, setDuration] = useState(0)
  const [hasVideo, setHasVideo] = useState(true)
  const [hasAudio, setHasAudio] = useState(true)
  const streamRef = useRef<MediaStream | null>(null)

  // Advanced Broadcast Features
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const screenStreamRef = useRef<MediaStream | null>(null)

  const [coHost, setCoHost] = useState<{
    id: string
    participantId?: string
    name: string
    avatar: string
    sport?: string
    city?: string
  } | null>(null)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<PublicProfileItem[]>([])
  const [searchingUsers, setSearchingUsers] = useState(false)

  // Join Requests Queue (Viewer requests to enter live)
  const [joinRequests, setJoinRequests] =
    useState<LiveJoinRequestWithProfile[]>([])
  const [queueModalOpen, setQueueModalOpen] = useState(false)

  const [pollModalOpen, setPollModalOpen] = useState(false)
  const [pollQuestion, setPollQuestion] = useState("")
  const [pollOptions, setPollOptions] = useState(["", ""])
  const [activePoll, setActivePoll] = useState<{
    question: string
    options: {
      text: string
      votes: number
    }[]
    totalVotes: number
    isActive: boolean
  } | null>(null)

  // Floating reactions
  const [reactions, setReactions] = useState<{
    id: number
    type: string
    left: number
  }[]>([])

  // Init camera
  useEffect(() => {
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: true,
        })
        streamRef.current = stream
        if (videoRef.current && !isScreenSharing) {
          videoRef.current.srcObject = stream
        }
      } catch (err) {
        console.error("Failed to get media devices", err)
      }
    }

    if (status === "preview" || status === "live") {
      initCamera()
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [status, isScreenSharing])

  // Real live stream connection state (Cloudflare Stream)
  const [isCreatingLive, setIsCreatingLive] = useState(false)
  const [isEndingLive, setIsEndingLive] = useState(false)
  const [activeLiveStream, setActiveLiveStream] =
    useState<LiveStreamRow | null>(null)
  const [streamConnection, setStreamConnection] = useState<{
    rtmps_url: string
    stream_key: string
    playback_url: string
    cloudflare_video_id: string
  } | null>(null)
  const [configError, setConfigError] = useState<{
    code: string
    message: string
    missing_secrets?: string[]
  } | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [realStatusCheck, setRealStatusCheck] = useState<{
    checking: boolean
    status: string | null
    connected: boolean
    reason: string | null
    lastCheckedAt: string | null
    hasEverConnected: boolean
    enabled: boolean | null
  }>({
    checking: false,
    status: null,
    connected: false,
    reason: null,
    lastCheckedAt: null,
    hasEverConnected: false,
    enabled: null,
  })

  // Timer for duration during active broadcast
  useEffect(() => {
    let timerInterval: NodeJS.Timeout
    if (status === "live") {
      timerInterval = setInterval(() => {
        setDuration((prev) => prev + 1)
      }, 1000)
    }
    return () => {
      if (timerInterval) clearInterval(timerInterval)
    }
  }, [status])

  // Periodic status poll (every 5s) while live and still created/not connected
  useEffect(() => {
    if (status !== "live" || !activeLiveStream?.id) return
    let isCancelled = false

    const pollStatus = async () => {
      try {
        const res = await getLiveStreamStatus(activeLiveStream.id)
        if (isCancelled) return
        const cfStatus =
          res.cloudflare?.status || res.stream?.status || "disconnected"
        const isConnected =
          cfStatus === "connected" ||
          cfStatus === "reconnected" ||
          cfStatus === "live"
        const cfReason = res.cloudflare?.reason || null
        const isEnabled =
          res.cloudflare?.live_input?.enabled ??
          res.cloudflare?.health?.enabled ??
          null

        setRealStatusCheck((prev) => ({
          checking: false,
          status: cfStatus,
          connected: isConnected,
          reason: cfReason,
          lastCheckedAt: new Date().toLocaleTimeString("pt-BR"),
          hasEverConnected: prev.hasEverConnected || isConnected,
          enabled: isEnabled,
        }))
        if (res.stream && res.stream.status !== activeLiveStream.status) {
          setActiveLiveStream(res.stream)
        }
      } catch {
        // Non-blocking background poll
      }
    }

    // Initial check after 2 seconds
    const initialTimer = setTimeout(pollStatus, 2000)
    // Recurring interval
    const interval = setInterval(pollStatus, 5000)

    return () => {
      isCancelled = true
      clearTimeout(initialTimer)
      clearInterval(interval)
    }
  }, [status, activeLiveStream?.id, activeLiveStream?.status])

  // Periodic poll for Join Requests and Co-host participants while live
  useEffect(() => {
    if (status !== "live" || !activeLiveStream?.id) return
    let isCancelled = false

    const pollCohostAndRequests = async () => {
      try {
        const [requests, participants] = await Promise.all([
          getLiveJoinRequests(activeLiveStream.id),
          getLiveParticipants(activeLiveStream.id),
        ])

        if (isCancelled) return

        setJoinRequests(requests)

        // Find active participant
        const activeParticipant = participants.find(
          (p) => p.status === "active" || p.status === "accepted",
        )

        if (activeParticipant && activeParticipant.profile) {
          setCoHost({
            id: activeParticipant.user_id,
            participantId: activeParticipant.id,
            name: activeParticipant.profile.full_name || "Co-anfitrião",
            avatar:
              activeParticipant.profile.avatar_url ||
              "https://img.usecurling.com/ppl/medium?seed=cohost",
            sport: activeParticipant.profile.sport || undefined,
            city: activeParticipant.profile.city || undefined,
          })
        } else if (!activeParticipant && coHost?.participantId) {
          setCoHost(null)
        }
      } catch (err) {
        console.warn("Error polling co-host and requests:", err)
      }
    }

    pollCohostAndRequests()
    const reqInterval = setInterval(pollCohostAndRequests, 4000)

    return () => {
      isCancelled = true
      clearInterval(reqInterval)
    }
  }, [status, activeLiveStream?.id, coHost?.participantId])

  // Search profiles when invite modal is open or query changes
  useEffect(() => {
    if (!inviteModalOpen) return
    let isCancelled = false

    const doSearch = async () => {
      setSearchingUsers(true)
      try {
        const res = await searchService.searchProfiles({
          query: searchQuery,
          pageSize: 15,
        })
        if (!isCancelled) {
          // Filter out current user
          const filtered = res.data.filter((p) => p.id !== user?.id)
          setSearchResults(filtered)
        }
      } catch (err) {
        console.warn("Search profiles failed:", err)
      } finally {
        if (!isCancelled) setSearchingUsers(false)
      }
    }

    const timer = setTimeout(doSearch, 250)
    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [inviteModalOpen, searchQuery, user?.id])

  const toggleVideo = () => {
    if (streamRef.current) {
      const videoTrack = streamRef.current.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setHasVideo(videoTrack.enabled)
      }
    } else {
      setHasVideo(!hasVideo)
    }
  }

  const toggleAudio = () => {
    if (streamRef.current) {
      const audioTrack = streamRef.current.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setHasAudio(audioTrack.enabled)
      }
    } else {
      setHasAudio(!hasAudio)
    }
  }

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop())
        screenStreamRef.current = null
      }
      setIsScreenSharing(false)
      if (videoRef.current && streamRef.current) {
        videoRef.current.srcObject = streamRef.current
      }
    } else {
      try {
        if (!navigator?.mediaDevices?.getDisplayMedia) {
          throw new Error(
            "Failed to execute 'getDisplayMedia' on 'MediaDevices': Access to the feature 'display-capture' is disallowed by permissions policy.",
          )
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        })
        screenStreamRef.current = stream
        setIsScreenSharing(true)
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }

        stream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false)
          screenStreamRef.current = null
          if (videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current
          }
        }
      } catch (err: any) {
        console.error("Screen sharing failed", err)
        const errorMessage = err?.message || ""
        const isPermissionPolicyDenied =
          errorMessage.includes("disallowed by permissions policy") ||
          errorMessage.includes("display-capture") ||
          err?.name === "NotAllowedError" ||
          err?.name === "NotFoundError"

        toast({
          title: "Permissão negada",
          description:
            "Não foi possível iniciar o compartilhamento de tela devido a restrições de permissão do navegador.",
          variant: "destructive",
        })

        setIsScreenSharing(false)
        if (screenStreamRef.current) {
          screenStreamRef.current.getTracks().forEach((track) => track.stop())
          screenStreamRef.current = null
        }
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current
        }
      }
    }
  }

  const handleInvite = async (profileItem: PublicProfileItem) => {
    setInviteModalOpen(false)
    const displayName = profileItem.full_name || "Perfil Convidado"
    const avatar =
      profileItem.avatar_url ||
      "https://img.usecurling.com/ppl/medium?seed=" + profileItem.id

    if (activeLiveStream?.id && user?.id) {
      try {
        const res = await inviteLiveParticipant(
          activeLiveStream.id,
          profileItem.id,
          user.id,
        )
        if (res.success && res.data) {
          setCoHost({
            id: profileItem.id,
            participantId: res.data.id,
            name: displayName,
            avatar,
            sport: profileItem.sport || undefined,
            city: profileItem.city || undefined,
          })
          toast({
            title: `${displayName} conectado na cena!`,
            description: "Co-anfitrião ativo no estúdio da live.",
            className: "bg-green-600 text-white border-none",
          })
          return
        }
      } catch (err) {
        console.warn("Failed to persist cohost in db:", err)
      }
    }

    // Fallback in preview / offline studio
    setCoHost({
      id: profileItem.id,
      name: displayName,
      avatar,
      sport: profileItem.sport || undefined,
      city: profileItem.city || undefined,
    })
    toast({
      title: `${displayName} entrou na cena!`,
      className: "bg-green-600 text-white border-none",
    })
  }

  const handleRemoveCoHost = async () => {
    if (coHost?.participantId) {
      try {
        await removeLiveParticipant(coHost.participantId)
      } catch (err) {
        console.warn("Failed to remove cohost from db:", err)
      }
    }
    setCoHost(null)
    toast({
      title: "Co-host removido da cena",
    })
  }

  const handleApproveRequest = async (req: LiveJoinRequestWithProfile) => {
    if (!activeLiveStream?.id || !user?.id) return
    const displayName = req.profile?.full_name || "Espectador"
    const avatar =
      req.profile?.avatar_url ||
      "https://img.usecurling.com/ppl/medium?seed=" + req.user_id

    const res = await approveJoinRequest(
      req.id,
      activeLiveStream.id,
      req.user_id,
      user.id,
    )

    if (res.success) {
      setCoHost({
        id: req.user_id,
        name: displayName,
        avatar,
        sport: req.profile?.sport || undefined,
        city: req.profile?.city || undefined,
      })
      setJoinRequests((prev) => prev.filter((r) => r.id !== req.id))
      toast({
        title: `Pedido aceito!`,
        description: `${displayName} entrou na transmissão ao vivo com você.`,
        className: "bg-green-600 text-white border-none",
      })
      if (joinRequests.length <= 1) {
        setQueueModalOpen(false)
      }
    } else {
      toast({
        title: "Erro ao aprovar",
        description: res.error || "Não foi possível autorizar a entrada.",
        variant: "destructive",
      })
    }
  }

  const handleRejectRequest = async (req: LiveJoinRequestWithProfile) => {
    if (!user?.id) return
    const displayName = req.profile?.full_name || "Espectador"
    const res = await rejectJoinRequest(req.id, user.id)
    if (res.success) {
      setJoinRequests((prev) => prev.filter((r) => r.id !== req.id))
      toast({
        title: `Pedido de ${displayName} recusado`,
      })
      if (joinRequests.length <= 1) {
        setQueueModalOpen(false)
      }
    }
  }

  const handleCreatePoll = () => {
    const validOptions = pollOptions.filter((o) => o.trim() !== "")
    if (!pollQuestion.trim() || validOptions.length < 2) return

    setActivePoll({
      question: pollQuestion,
      options: validOptions.map((text) => ({ text, votes: 0 })),
      totalVotes: 0,
      isActive: true,
    })
    setPollModalOpen(false)
    setPollQuestion("")
    setPollOptions(["", ""])

    toast({
      title: "Enquete iniciada!",
      description: "Seus espectadores já podem votar.",
    })
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0")
    const s = (seconds % 60).toString().padStart(2, "0")
    return `${m}:${s}`
  }

  const handleStartBroadcast = async () => {
    if (!user) {
      toast({
        title: "Login necessário",
        description:
          "Você precisa estar autenticado para iniciar uma transmissão ao vivo.",
        variant: "destructive",
      })
      navigate("/login")
      return
    }

    setIsCreatingLive(true)
    setConfigError(null)

    try {
      const broadcasterName =
        profile?.full_name?.trim() ||
        user?.user_metadata?.name?.trim() ||
        user?.email?.split("@")[0] ||
        "Atleta GoPlay"
      const broadcasterSport = profile?.sport?.trim() || "Futebol"

      const res = await createLiveStream({
        title: `Live de ${broadcasterName}`,
        sport: broadcasterSport,
      })

      if (res.code === "cloudflare_not_configured") {
        setConfigError({
          code: "cloudflare_not_configured",
          message: res.error || t("liveStream.cloudflareNotConfiguredDesc"),
          missing_secrets: res.missing_secrets || [
            "CLOUDFLARE_ACCOUNT_ID",
            "CLOUDFLARE_API_TOKEN",
          ],
        })
        toast({
          title: t("liveStream.cloudflareNotConfiguredTitle"),
          description: res.error || t("liveStream.cloudflareNotConfiguredDesc"),
          variant: "destructive",
        })
        setIsCreatingLive(false)
        return
      }

      // If user already has an active live stream in progress, adopt it
      if (res.code === "active_live_already_exists" && res.stream) {
        setActiveLiveStream(res.stream)
        if (res.connection) {
          setStreamConnection(res.connection)
        } else {
          setStreamConnection({
            rtmps_url:
              res.stream.rtmps_url || "rtmps://live.cloudflare.com:443/live/",
            stream_key: "••••••••••••••••",
            playback_url: res.stream.playback_url || "",
            cloudflare_video_id: res.stream.cloudflare_video_id || "",
          })
        }
        setStatus("live")
        toast({
          title: "Transmissão recuperada",
          description:
            "Você já possui uma transmissão em andamento. Conectamos seu estúdio a ela.",
        })
        setIsCreatingLive(false)
        return
      }

      if (res.error && !res.connection) {
        toast({
          title: "Não foi possível iniciar",
          description: res.error,
          variant: "destructive",
        })
        setIsCreatingLive(false)
        return
      }

      if (res.connection && res.stream) {
        setActiveLiveStream(res.stream)
        setStreamConnection(res.connection)
        setStatus("live")
        toast({
          title: t("liveStream.connectionReadyTitle"),
          description: t("liveStream.connectionReadyDesc"),
        })
      }
    } catch (err: any) {
      toast({
        title: "Erro inesperado",
        description: err?.message || "Falha ao processar solicitação.",
        variant: "destructive",
      })
    } finally {
      setIsCreatingLive(false)
    }
  }

  const handleCheckRealStatus = async () => {
    if (!activeLiveStream?.id) return
    setRealStatusCheck((prev) => ({ ...prev, checking: true }))
    try {
      const res = await getLiveStreamStatus(activeLiveStream.id)
      const cfStatus =
        res.cloudflare?.status || res.stream?.status || "disconnected"
      const isConnected =
        cfStatus === "connected" ||
        cfStatus === "reconnected" ||
        cfStatus === "live"
      const cfReason = res.cloudflare?.reason || null
      const isEnabled =
        res.cloudflare?.live_input?.enabled ??
        res.cloudflare?.health?.enabled ??
        null

      setRealStatusCheck((prev) => ({
        checking: false,
        status: cfStatus,
        connected: isConnected,
        reason: cfReason,
        lastCheckedAt: new Date().toLocaleTimeString("pt-BR"),
        hasEverConnected: prev.hasEverConnected || isConnected,
        enabled: isEnabled,
      }))
      toast({
        title: isConnected
          ? t("liveStream.statusConnected")
          : t("liveStream.statusDisconnected"),
        description: cfReason
          ? `Status: ${cfStatus} • Motivo: ${cfReason}`
          : `Status retornado: ${cfStatus}`,
      })
    } catch (err) {
      setRealStatusCheck((prev) => ({ ...prev, checking: false }))
    }
  }

  const handleCopy = async (rawText: string, type: "key" | "url") => {
    // Ensure clean, trimmed value with zero whitespace or masking contamination
    const cleanText = (rawText || "").trim()
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanText)
      } else {
        // Fallback for environments where writeText may be restricted
        const textArea = document.createElement("textarea")
        textArea.value = cleanText
        textArea.style.position = "fixed"
        textArea.style.opacity = "0"
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand("copy")
        document.body.removeChild(textArea)
      }

      if (type === "key") {
        setCopiedKey(true)
        setTimeout(() => setCopiedKey(false), 2000)
      } else {
        setCopiedUrl(true)
        setTimeout(() => setCopiedUrl(false), 2000)
      }
      toast({
        title: t("liveStream.copied"),
        description:
          type === "key"
            ? `Chave copiada com sucesso (${cleanText.length} caracteres)!`
            : "URL do servidor copiada!",
      })
    } catch (copyErr) {
      toast({
        title: "Erro ao copiar",
        description: "Não foi possível copiar para a área de transferência.",
        variant: "destructive",
      })
    }
  }

  const handleEndBroadcast = async () => {
    setIsEndingLive(true)
    try {
      if (activeLiveStream?.id) {
        await endLiveStream(activeLiveStream.id)
      }
    } catch (err) {
      console.warn("Failed to end live via edge function:", err)
    } finally {
      setIsEndingLive(false)
      setStatus("summary")
      if (activeLiveStream) {
        addReplay({
          id: activeLiveStream.id,
          title: activeLiveStream.title || "Minha Transmissão Ao Vivo",
          championship: "Transmissão Pessoal",
          modality: activeLiveStream.sport || "outros",
          city: "Local",
          status: "ended",
          viewers: "0",
          image:
            "https://img.usecurling.com/p/800/400?q=live%20stream%20recording",
          videoUrl: activeLiveStream.playback_url || undefined,
          duration: formatTime(duration),
          date: "Hoje",
        })
      }
    }
  }

  if (status === "summary") {
    return (
      <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-white z-50">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
          <Radio className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Transmissão Encerrada</h1>
        <p className="text-zinc-400 mb-8">Aqui está o resumo da sua Live</p>

        <div className="grid grid-cols-1 gap-4 w-full max-w-sm mb-6">
          <div className="bg-zinc-900 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
            <Clock className="w-6 h-6 text-orange-400 mb-2" />
            <span className="text-3xl font-bold">{formatTime(duration)}</span>
            <span className="text-xs text-zinc-500 mt-1">Duração Total</span>
          </div>
        </div>

        <div className="bg-emerald-500/10 text-emerald-400 px-4 py-3 rounded-xl mb-8 flex items-center gap-3 border border-emerald-500/20 w-full max-w-sm">
          <Check className="w-6 h-6 shrink-0" />
          <span className="text-sm font-medium leading-snug">
            Transmissão concluída e salva no banco de dados com status
            encerrado.
          </span>
        </div>

        <Button
          onClick={() => navigate("/")}
          className="w-full max-w-sm h-14 rounded-full font-bold text-lg bg-primary hover:bg-primary/90"
        >
          Voltar para Home
        </Button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black z-50 overflow-hidden">
      {/* Main Video Background */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={cn(
          "absolute object-cover transition-all duration-500 z-0",
          !hasVideo && !isScreenSharing && "opacity-0",
          coHost
            ? "top-0 left-0 w-full h-1/2 md:w-1/2 md:h-full"
            : "inset-0 w-full h-full",
        )}
      />
      {!hasVideo && !isScreenSharing && (
        <div className="absolute inset-0 flex items-center justify-center z-0">
          <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center">
            <CameraOff className="w-10 h-10 text-zinc-500" />
          </div>
        </div>
      )}

      {/* Simulated Screen Share Background */}
      {isScreenSharing && !screenStreamRef.current && (
        <div
          className={cn(
            "absolute bg-zinc-900 flex flex-col items-center justify-center z-[1] border-2 border-primary/50",
            coHost
              ? "top-0 left-0 w-full h-1/2 md:w-1/2 md:h-full"
              : "inset-0 w-full h-full",
          )}
        >
          <MonitorUp className="w-20 h-20 text-white/30 mb-4 animate-pulse" />
          <span className="text-white/80 text-xl font-bold">
            Tela Compartilhada (Simulação)
          </span>
        </div>
      )}

      {/* Co-Host Video Panel */}
      {coHost && (
        <div className="absolute bottom-0 left-0 w-full h-1/2 md:top-0 md:left-1/2 md:w-1/2 md:h-full bg-zinc-900 border-t md:border-t-0 md:border-l border-white/20 flex flex-col z-[2] animate-in slide-in-from-bottom md:slide-in-from-right duration-500">
          <img
            src={coHost.avatar}
            className="w-full h-full object-cover opacity-90"
            alt={coHost.name}
          />
          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full text-white text-sm font-bold shadow-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            {coHost.name}
          </div>
          <div className="absolute bottom-32 right-4 md:bottom-4 pointer-events-auto">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleRemoveCoHost}
              className="rounded-full shadow-lg font-bold"
            >
              Remover Co-host
            </Button>
          </div>
        </div>
      )}

      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none z-[3]" />

      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 pt-safe flex items-start justify-between z-10">
        {status === "preview" ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20 rounded-full"
              onClick={() => navigate(-1)}
            >
              <X className="w-6 h-6" />
            </Button>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-white bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-md"
                onClick={toggleAudio}
              >
                {hasAudio ? (
                  <Mic className="w-5 h-5" />
                ) : (
                  <MicOff className="w-5 h-5 text-red-400" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-md"
                onClick={toggleVideo}
              >
                {hasVideo ? (
                  <Camera className="w-5 h-5" />
                ) : (
                  <CameraOff className="w-5 h-5 text-red-400" />
                )}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 md:gap-3 max-w-[70%]">
              <div className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 animate-pulse shadow-sm">
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
                AO VIVO
              </div>
              <div className="bg-black/40 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(duration)}
              </div>
            </div>
            <Button
              size="sm"
              variant="destructive"
              className="rounded-full font-extrabold shadow-[0_4px_18px_rgba(239,68,68,0.45)] shrink-0 px-4"
              disabled={isEndingLive}
              onClick={handleEndBroadcast}
            >
              {isEndingLive
                ? t("liveStream.ending")
                : t("liveStream.endBroadcast")}
            </Button>
          </>
        )}
      </div>

      {/* Top Bar Indicator for Screen Sharing */}
      {isScreenSharing && status === "live" && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 bg-primary/90 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg animate-in slide-in-from-top-4">
          <MonitorUp className="w-4 h-4" />
          Compartilhando Tela
        </div>
      )}

      {/* Preview Center Content */}
      {status === "preview" && (
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-24 z-10 pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-center max-w-md w-full px-4 animate-in slide-in-from-bottom-8 duration-500">
            {/* Notice about local camera being preview only */}
            <div className="bg-black/70 backdrop-blur-md border border-white/20 text-white rounded-2xl p-4 mb-4 text-xs leading-relaxed flex items-start gap-3 shadow-xl">
              <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-amber-300 uppercase tracking-wide text-[10px] mb-0.5">
                  {t("liveStream.previewBadge")}
                </span>
                {t("liveStream.previewNotice")}
              </div>
            </div>

            {/* Error banner when secrets are missing */}
            {configError && (
              <div className="bg-red-950/90 border border-red-500/50 text-red-100 rounded-2xl p-4 mb-4 text-xs leading-relaxed flex items-start gap-3 shadow-2xl animate-in fade-in">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold block text-red-300 text-sm mb-1">
                    {t("liveStream.cloudflareNotConfiguredTitle")}
                  </span>
                  <p className="mb-2">{configError.message}</p>
                  {configError.missing_secrets &&
                    configError.missing_secrets.length > 0 && (
                      <div className="bg-black/40 rounded-lg p-2 font-mono text-[11px] text-red-200">
                        {configError.missing_secrets.join(" e ")}
                      </div>
                    )}
                </div>
              </div>
            )}

            <Button
              onClick={handleStartBroadcast}
              disabled={isCreatingLive}
              className="w-full rounded-full h-16 px-10 text-lg font-extrabold flex items-center justify-center gap-3 active:scale-95 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white hover:from-red-500 hover:via-rose-500 hover:to-red-600 border border-red-400/60 shadow-[0_0_30px_rgba(220,38,38,0.65)] hover:shadow-[0_0_40px_rgba(220,38,38,0.85)]"
            >
              <Radio className="w-6 h-6 animate-pulse" />
              {isCreatingLive
                ? t("liveStream.starting")
                : t("liveStream.startBroadcast")}
            </Button>
          </div>
        </div>
      )}

      {/* Live Content */}
      {status === "live" && (
        <>
          {/* Connection Details Card for Organizer */}
          {streamConnection && (
            <div className="absolute top-20 left-4 right-4 md:left-6 md:w-96 bg-black/85 backdrop-blur-xl border border-white/20 rounded-2xl p-4 z-[10] shadow-2xl text-white max-h-[calc(100vh-6rem)] overflow-y-auto custom-scrollbar">
              {/* Header com Transmissor Real e Status em Tempo Real */}
              <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar className="w-8 h-8 border border-white/20 shrink-0">
                    <AvatarImage
                      src={profile?.avatar_url || undefined}
                      alt={profile?.full_name || "Transmissor"}
                    />
                    <AvatarFallback className="bg-zinc-800 text-[10px] text-white font-bold">
                      {(
                        profile?.full_name?.[0] ||
                        user?.email?.[0] ||
                        "U"
                      ).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-white leading-tight truncate">
                      {profile?.full_name || "Seu Perfil"}
                    </span>
                    <span className="text-[10px] text-zinc-400 truncate">
                      {activeLiveStream?.title ||
                        `Live de ${profile?.full_name || "GoPlay"}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      realStatusCheck.connected
                        ? "bg-emerald-400 animate-pulse"
                        : realStatusCheck.hasEverConnected
                          ? "bg-red-500 animate-pulse"
                          : "bg-amber-400 animate-pulse",
                    )}
                  />
                  <span className="text-[10px] font-mono text-zinc-300">
                    {realStatusCheck.status ||
                      activeLiveStream?.status ||
                      "created"}
                  </span>
                </div>
              </div>

              {/* Status e Botão de Consulta */}
              <div className="flex items-center justify-between mb-3 bg-white/5 p-2 rounded-xl border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white leading-tight">
                      {realStatusCheck.connected
                        ? "🟢 Sinal recebido pelo Cloudflare"
                        : realStatusCheck.hasEverConnected
                          ? "🔴 Cloudflare encerrou a conexão"
                          : "🟡 Aguardando conexão do OBS"}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      Status da entrada ao vivo
                      {realStatusCheck.lastCheckedAt && (
                        <span className="text-zinc-500 ml-1">
                          ({realStatusCheck.lastCheckedAt})
                        </span>
                      )}
                    </span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCheckRealStatus}
                  disabled={realStatusCheck.checking}
                  className="h-7 text-xs text-zinc-300 hover:text-white px-2 shrink-0"
                >
                  <RefreshCw
                    className={cn(
                      "w-3.5 h-3.5 mr-1",
                      realStatusCheck.checking && "animate-spin",
                    )}
                  />
                  {t("liveStream.checkStatus")}
                </Button>
              </div>

              {/* Painel de Diagnóstico Baseado no Retorno Real da API */}
              <div className="mb-3 p-2.5 rounded-xl border text-[11px] leading-relaxed transition-all duration-300 bg-zinc-900/90 border-white/10">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-zinc-300 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                    {realStatusCheck.connected ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Transmissão Estável
                      </span>
                    ) : realStatusCheck.hasEverConnected ? (
                      <span className="text-red-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-red-400" />
                        Conexão Interrompida
                      </span>
                    ) : (
                      <span className="text-amber-400 flex items-center gap-1">
                        <Radio className="w-3 h-3 text-amber-400 animate-pulse" />
                        Diagnóstico de Entrada
                      </span>
                    )}
                  </span>
                  {realStatusCheck.enabled !== null && (
                    <span
                      className={cn(
                        "text-[9px] px-1.5 py-0.5 rounded font-mono font-bold",
                        realStatusCheck.enabled
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-red-500/20 text-red-300 border border-red-500/30",
                      )}
                    >
                      {realStatusCheck.enabled
                        ? "INPUT ATIVO"
                        : "INPUT DESATIVADO"}
                    </span>
                  )}
                </div>

                {realStatusCheck.connected ? (
                  <p className="text-emerald-300/90 text-[11px]">
                    🟢 Sinal RTMPS recebido e sendo processado com sucesso pelos
                    servidores da Cloudflare.
                  </p>
                ) : realStatusCheck.hasEverConnected ? (
                  <div className="space-y-1">
                    <p className="text-red-300/95 font-medium text-[11px]">
                      🔴 Cloudflare encerrou a conexão após o início do
                      streaming.
                    </p>
                    <p className="text-zinc-300 text-[11px]">
                      {realStatusCheck.reason ? (
                        <>
                          <span className="text-amber-300 font-semibold">
                            ⚠️ Motivo técnico:
                          </span>{" "}
                          <span className="font-mono text-amber-100">
                            {realStatusCheck.reason}
                          </span>
                        </>
                      ) : (
                        "A Cloudflare informou que a conexão foi encerrada, mas não retornou um motivo detalhado pela API."
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-amber-200/90 text-[11px]">
                      🟡 Aguardando conexão do OBS em{" "}
                      <span className="font-mono text-zinc-200">
                        {streamConnection.rtmps_url ||
                          "rtmps://live.cloudflare.com:443/live/"}
                      </span>
                      .
                    </p>
                    {realStatusCheck.reason && (
                      <p className="text-zinc-300 text-[10px]">
                        <span className="text-amber-300 font-semibold">
                          ⚠️ Informação da API:
                        </span>{" "}
                        <span className="font-mono text-amber-100">
                          {realStatusCheck.reason}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <Label className="text-[11px] text-zinc-400 mb-1 block">
                    {t("liveStream.rtmpsUrlLabel")}
                  </Label>
                  <div className="flex items-center gap-2 bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5">
                    <span className="truncate font-mono text-[11px] flex-1 select-all">
                      {streamConnection.rtmps_url}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(streamConnection.rtmps_url, "url")
                      }
                      className="text-zinc-400 hover:text-white p-1"
                      title="Copiar URL"
                    >
                      {copiedUrl ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-[11px] text-zinc-400">
                      {t("liveStream.streamKeyLabel")}
                    </Label>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {streamConnection.stream_key?.length || 0} chars
                    </span>
                  </div>
                  <div className="flex items-center gap-2 bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5">
                    <span className="truncate font-mono text-[11px] flex-1 text-zinc-400">
                      ••••••••••••••••••••••••••••••••
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(streamConnection.stream_key, "key")
                      }
                      className="text-zinc-400 hover:text-white p-1"
                      title="Copiar Chave Exata"
                    >
                      {copiedKey ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <span className="text-[10px] text-amber-400/90 mt-1 block leading-tight">
                    Cole no OBS como <strong>Chave de Transmissão</strong>{" "}
                    (Stream Key). O valor copiado é o exato retornado pela
                    Cloudflare (sem espaços ou alterações).
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-zinc-300 space-y-1">
                  <div className="font-semibold text-white text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                    ⚙️ Configuração Recomendada OBS:
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[10px] text-zinc-300">
                    <li>
                      <strong>Serviço:</strong> Personalizado (Custom)
                    </li>
                    <li>
                      <strong>Servidor:</strong>{" "}
                      <span className="font-mono text-zinc-200">
                        {streamConnection.rtmps_url}
                      </span>
                    </li>
                    <li>
                      <strong>Vídeo:</strong> 1280×720, 30 FPS, CBR 3000 Kbps
                    </li>
                    <li>
                      <strong>Codificador:</strong> x264 (H.264) • Áudio: AAC
                    </li>
                    <li>
                      <strong>Intervalo de Keyframe (GOP):</strong> 4 segundos
                      (fixo)
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Action buttons bottom right */}
          <div className="absolute bottom-6 right-4 flex flex-col gap-4 z-[5]">
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full h-12 w-12 border shadow-lg transition-colors",
                isScreenSharing
                  ? "bg-primary border-primary hover:bg-primary/90 text-primary-foreground"
                  : "bg-black/40 backdrop-blur-md text-white border-white/10 hover:bg-black/60",
              )}
              onClick={toggleScreenShare}
            >
              <MonitorUp className="w-5 h-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "relative bg-black/40 backdrop-blur-md text-white rounded-full h-12 w-12 border shadow-lg transition-colors",
                joinRequests.length > 0
                  ? "border-amber-400 text-amber-300 animate-pulse"
                  : coHost
                    ? "border-primary text-primary hover:bg-black/60"
                    : "border-white/10 hover:bg-black/60",
              )}
              onClick={() => {
                if (joinRequests.length > 0) {
                  setQueueModalOpen(true)
                } else {
                  setInviteModalOpen(true)
                }
              }}
              title={
                joinRequests.length > 0
                  ? `${joinRequests.length} pedido(s) para entrar`
                  : "Convidar Co-host"
              }
            >
              <UserPlus className="w-5 h-5" />
              {joinRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white font-bold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-black animate-bounce shadow-md">
                  {joinRequests.length}
                </span>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full h-12 w-12 border shadow-lg transition-colors",
                activePoll
                  ? "bg-primary border-primary hover:bg-primary/90 text-primary-foreground"
                  : "bg-black/40 backdrop-blur-md text-white border-white/10 hover:bg-black/60",
              )}
              onClick={() => setPollModalOpen(true)}
              disabled={!!activePoll?.isActive}
            >
              <BarChart2 className="w-5 h-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="bg-black/40 backdrop-blur-md text-white rounded-full h-12 w-12 border border-white/10 hover:bg-black/60 shadow-lg"
              onClick={toggleAudio}
            >
              {hasAudio ? (
                <Mic className="w-5 h-5" />
              ) : (
                <MicOff className="w-5 h-5 text-red-400" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="bg-black/40 backdrop-blur-md text-white rounded-full h-12 w-12 border border-white/10 hover:bg-black/60 shadow-lg"
              onClick={toggleVideo}
            >
              <SwitchCamera className="w-5 h-5" />
            </Button>
          </div>
        </>
      )}

      {/* Poll Overlay Display */}
      {activePoll && (
        <div className="absolute top-24 left-4 right-4 md:left-auto md:right-24 md:w-80 bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-5 z-[5] pointer-events-auto shadow-2xl animate-in slide-in-from-top-4">
          <div className="flex justify-between items-start mb-4">
            <h4 className="text-white font-bold text-sm bg-primary/20 text-primary px-2.5 py-1 rounded-md flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4" />
              {activePoll.isActive ? "Enquete Ao Vivo" : "Enquete Encerrada"}
            </h4>
            {!activePoll.isActive && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-white/50 hover:text-white"
                onClick={() => setActivePoll(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
          <p className="text-white font-medium mb-5 text-sm leading-snug">
            {activePoll.question}
          </p>
          <div className="space-y-2.5">
            {activePoll.options.map((opt, i) => {
              const percent =
                activePoll.totalVotes > 0
                  ? Math.round((opt.votes / activePoll.totalVotes) * 100)
                  : 0
              return (
                <div
                  key={i}
                  className="relative bg-white/5 rounded-xl overflow-hidden p-3 flex justify-between items-center"
                >
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-primary/40 transition-all duration-500 ease-out"
                    style={{ width: `${percent}%` }}
                  />
                  <span className="relative z-10 text-white text-sm font-medium">
                    {opt.text}
                  </span>
                  <span className="relative z-10 text-white/90 text-xs font-bold pl-2 shrink-0">
                    {percent}%
                  </span>
                </div>
              )
            })}
          </div>
          <div className="mt-5 flex justify-between items-center text-xs font-medium text-white/50">
            <span>{activePoll.totalVotes} votos</span>
            {activePoll.isActive && (
              <Button
                variant="destructive"
                size="sm"
                className="h-8 px-4 text-xs rounded-full font-bold"
                onClick={() =>
                  setActivePoll((prev) =>
                    prev ? { ...prev, isActive: false } : null,
                  )
                }
              >
                Encerrar
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Queue Modal (Fila de Pedidos de Entrada de Espectadores estilo Instagram) */}
      {queueModalOpen && (
        <div className="absolute inset-0 bg-black/85 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 w-full max-w-md rounded-2xl p-6 border border-white/10 shadow-2xl text-white">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <h3 className="text-base font-bold">
                  Pedidos para Entrar na Live ({joinRequests.length})
                </h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQueueModalOpen(false)}
                className="text-white hover:bg-white/10 rounded-full h-8 w-8"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Espectadores aguardando sua autorização para dividir a transmissão
              com você:
            </p>

            {joinRequests.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs">
                Nenhum pedido pendente no momento.
              </div>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1 custom-scrollbar">
                {joinRequests.map((req) => {
                  const reqName = req.profile?.full_name || "Espectador GoPlay"
                  const reqAvatar = req.profile?.avatar_url || undefined
                  const reqSport = req.profile?.sport || "Atleta"

                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between bg-black/50 p-3 rounded-xl border border-white/10 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 border border-white/20 shrink-0">
                          <AvatarImage src={reqAvatar} alt={reqName} />
                          <AvatarFallback className="bg-zinc-800 text-xs font-bold">
                            {reqName[0]?.toUpperCase() || "E"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-white truncate">
                            {reqName}
                          </span>
                          <span className="text-[11px] text-zinc-400 truncate">
                            {reqSport}
                            {req.profile?.city ? ` • ${req.profile.city}` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRejectRequest(req)}
                          className="h-8 px-3 text-xs font-bold rounded-full shadow-sm"
                        >
                          Recusar
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleApproveRequest(req)}
                          className="h-8 px-3.5 text-xs font-bold rounded-full shadow-sm bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white hover:from-emerald-500 hover:via-emerald-600 hover:to-teal-700 border border-emerald-400/40 shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_22px_rgba(16,185,129,0.45)]"
                        >
                          Autorizar
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-5 pt-3 border-t border-white/10 flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQueueModalOpen(false)
                  setInviteModalOpen(true)
                }}
                className="text-xs font-medium rounded-full"
              >
                Convidar outro perfil
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Co-host Modal (Busca Real de Perfis GoPlay) */}
      {inviteModalOpen && (
        <div className="absolute inset-0 bg-black/85 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 w-full max-w-md rounded-2xl p-6 border border-white/10 shadow-2xl text-white">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold">Convidar Co-anfitrião</h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInviteModalOpen(false)}
                className="text-white hover:bg-white/10 rounded-full h-8 w-8"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <p className="text-xs text-zinc-400 mb-3">
              Busque qualquer perfil cadastrado no GoPlay para dividir a cena ao
              vivo:
            </p>

            <div className="mb-4">
              <Input
                placeholder="Buscar por nome, esporte, clube..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-black/50 border-white/10 text-white placeholder:text-zinc-500 rounded-xl text-xs h-10"
              />
            </div>

            <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1 custom-scrollbar">
              {searchingUsers ? (
                <div className="text-center py-8 text-zinc-400 text-xs">
                  Buscando perfis...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-center py-4 text-zinc-500 text-xs">
                    Nenhum perfil específico encontrado. Sugestões de atletas da
                    plataforma:
                  </p>
                  {mockFeedUsers.map((mockUser) => (
                    <div
                      key={mockUser.id}
                      className="flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="w-9 h-9 border border-white/10 shrink-0">
                          <AvatarImage src={mockUser.avatar} />
                          <AvatarFallback>{mockUser.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-white text-xs font-medium truncate">
                          {mockUser.name}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        className="rounded-full font-bold px-3 text-xs h-7"
                        onClick={() =>
                          handleInvite({
                            id: mockUser.id,
                            full_name: mockUser.name,
                            avatar_url: mockUser.avatar,
                            account_type: "athlete",
                            sport: "Futebol",
                            position: null,
                            city: null,
                            state: null,
                            created_at: new Date().toISOString(),
                          })
                        }
                      >
                        Convidar
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                searchResults.map((prof) => {
                  const profName = prof.full_name || "Perfil GoPlay"
                  const profAvatar = prof.avatar_url || undefined

                  return (
                    <div
                      key={prof.id}
                      className="flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/5 gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="w-9 h-9 border border-white/10 shrink-0">
                          <AvatarImage src={profAvatar} alt={profName} />
                          <AvatarFallback className="bg-zinc-800 text-xs font-bold">
                            {profName[0]?.toUpperCase() || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <span className="text-white text-xs font-semibold truncate">
                            {profName}
                          </span>
                          <span className="text-[10px] text-zinc-400 truncate">
                            {prof.sport || "Atleta"}
                            {prof.city ? ` • ${prof.city}` : ""}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="rounded-full font-bold px-3 text-xs h-7 shrink-0"
                        onClick={() => handleInvite(prof)}
                      >
                        Convidar
                      </Button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Poll Modal */}
      {pollModalOpen && (
        <div className="absolute inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 w-full max-w-sm rounded-2xl p-6 border border-white/10 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">Criar Enquete</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPollModalOpen(false)}
                className="text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <Label className="text-white/80 mb-2 block">Pergunta</Label>
                <Input
                  className="bg-black/50 border-white/10 text-white placeholder:text-white/30 rounded-xl"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Ex: Quem vai ganhar hoje?"
                />
              </div>
              <div className="space-y-3">
                <Label className="text-white/80 block">Opções</Label>
                {pollOptions.map((opt, i) => (
                  <Input
                    key={i}
                    className="bg-black/50 border-white/10 text-white placeholder:text-white/30 rounded-xl"
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...pollOptions]
                      newOpts[i] = e.target.value
                      setPollOptions(newOpts)
                    }}
                    placeholder={`Opção ${i + 1}`}
                  />
                ))}
                {pollOptions.length < 4 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary w-full mt-2 hover:bg-primary/20 hover:text-primary rounded-xl"
                    onClick={() => setPollOptions([...pollOptions, ""])}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Adicionar Opção
                  </Button>
                )}
              </div>
              <Button
                className="w-full rounded-xl font-bold h-12 mt-6"
                disabled={
                  !pollQuestion.trim() ||
                  pollOptions.filter((o) => o.trim()).length < 2
                }
                onClick={handleCreatePoll}
              >
                Iniciar Enquete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
