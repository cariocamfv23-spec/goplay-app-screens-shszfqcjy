import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Search,
  ArrowLeft,
  Trophy,
  PlayCircle,
  Radio,
  X,
  Loader2,
} from "lucide-react"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import {
  getPublicLiveStreams,
  type LiveStreamWithOrganizer,
} from "@/services/live-stream"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useLanguage } from "@/context/LanguageContext"

const modalities = [
  { id: "all", label: "Todos" },
  { id: "Futebol", label: "Futebol" },
  { id: "Basquete", label: "Basquete" },
  { id: "Vôlei", label: "Vôlei" },
  { id: "MMA", label: "MMA" },
  { id: "Tênis", label: "Tênis" },
]

export default function LiveEvents() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedModality, setSelectedModality] = useState<string>("all")
  const [liveStreams, setLiveStreams] = useState<LiveStreamWithOrganizer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    const loadStreams = async () => {
      setLoading(true)
      const data = await getPublicLiveStreams()
      if (isMounted) {
        setLiveStreams(data)
        setLoading(false)
      }
    }
    loadStreams()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredEvents = liveStreams.filter((stream) => {
    const matchesSearch =
      stream.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (stream.organizer?.full_name || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      (stream.description || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    const matchesModality =
      selectedModality === "all" ||
      (stream.sport &&
        stream.sport.toLowerCase() === selectedModality.toLowerCase())

    return matchesSearch && matchesModality
  })

  const hasActiveFilters = searchTerm !== "" || selectedModality !== "all"

  const handleClearFilters = () => {
    setSearchTerm("")
    setSelectedModality("all")
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in-up">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 hover:bg-secondary/50 rounded-full"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Radio className="h-5 w-5 text-red-500 animate-pulse" />
              <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full animate-ping opacity-75"></span>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-orange-500">
              Eventos ao Vivo
            </h1>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="px-4 pb-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar jogos, campeonatos..."
              className="pl-9 bg-secondary border-none rounded-xl"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex gap-2 items-center pt-1">
            <ScrollArea className="flex-1 whitespace-nowrap">
              <div className="flex gap-2">
                {modalities.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedModality(m.id)}
                    className={`
                        px-3 py-1.5 rounded-full text-xs font-medium transition-all
                        ${
                          selectedModality === m.id
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        }
                      `}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <ScrollBar orientation="horizontal" className="invisible" />
            </ScrollArea>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="text-xs h-8 px-2 shrink-0 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3 mr-1" />
                Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-center py-16 opacity-70 flex flex-col items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
            <p className="text-sm text-muted-foreground">
              Carregando transmissões ao vivo...
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-3xl border border-dashed border-border/60 bg-card/40 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4">
              <Radio className="h-7 w-7 opacity-80" />
            </div>
            <h3 className="text-base font-bold mb-1">
              {t("liveStream.noStreamsFound")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed mb-5">
              {t("liveStream.noStreamsDescription")}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/live/broadcast")}
              className="rounded-full text-xs font-bold gap-1.5"
            >
              <Radio className="w-3.5 h-3.5 text-red-500" />
              {t("liveStream.startBroadcast")}
            </Button>
          </div>
        ) : (
          filteredEvents.map((stream) => (
            <Card
              key={stream.id}
              className="group overflow-hidden border border-border/40 shadow-sm bg-card hover:bg-secondary/20 transition-all cursor-pointer relative rounded-2xl"
              onClick={() => navigate(`/explore/live/${stream.id}`)}
            >
              {/* Image Section */}
              <div className="relative h-48 w-full bg-zinc-900">
                <img
                  src="https://img.usecurling.com/p/800/400?q=live%20soccer%20match"
                  alt={stream.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />

                {/* Broadcaster Profile Header (top left) + Status Badge (top right) */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                  <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 max-w-[70%]">
                    <Avatar className="w-5 h-5 border border-white/20 shrink-0">
                      <AvatarImage
                        src={stream.organizer?.avatar_url || undefined}
                        alt={stream.organizer?.full_name || "Transmissor"}
                      />
                      <AvatarFallback className="bg-zinc-800 text-[9px] text-white font-bold">
                        {stream.organizer?.full_name?.[0]?.toUpperCase() || "L"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-white text-[11px] font-semibold truncate">
                      {stream.organizer?.full_name || "Atleta GoPlay"}
                    </span>
                  </div>

                  <div>
                    {stream.status === "live" ? (
                      <Badge
                        variant="destructive"
                        className="animate-pulse shadow-lg font-bold uppercase tracking-wider text-[10px]"
                      >
                        AO VIVO
                      </Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="bg-black/60 text-gray-300 backdrop-blur-md uppercase text-[10px]"
                      >
                        ENCERRADO
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="h-14 w-14 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                    <PlayCircle className="h-10 w-10 text-white drop-shadow-md" />
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <div className="flex items-center gap-2 mb-1 text-white/80 text-xs font-medium uppercase tracking-wider">
                    <span>{stream.sport || "Esporte"}</span>
                    {stream.organizer?.city && (
                      <>
                        <span>•</span>
                        <span>
                          {stream.organizer.city}
                          {stream.organizer.state
                            ? `, ${stream.organizer.state}`
                            : ""}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-xl font-bold leading-tight mb-1">
                    {stream.title}
                  </h3>
                  {stream.description && (
                    <p className="text-xs text-white/70 line-clamp-1">
                      {stream.description}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
