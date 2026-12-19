import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Search,
  Calendar,
  MapPin,
  X,
  PlusCircle,
  Loader2,
  Trophy,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"
import { eventsService, type EventItem } from "@/services/events"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"

export default function EventsList() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useT()
  const [search, setSearch] = useState("")
  const [selectedType, setSelectedType] = useState<"all" | "tryout" | "event">(
    "all",
  )
  const [realEvents, setRealEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    eventsService
      .getEvents({
        type: selectedType,
        currentUserId: user?.id,
      })
      .then(({ data }) => {
        setRealEvents(data || [])
        setLoading(false)
      })
  }, [selectedType, user?.id])

  const mappedRealEvents = realEvents.map((e) => ({
    id: e.id,
    title: e.title,
    date: `${new Date(e.eventDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}, ${e.eventTime}`,
    location: `${e.locationName} - ${e.city}, ${e.state}`,
    attendees: e.registrationsCount || 0,
    price: e.price === 0 ? "Gratuito" : `R$ ${e.price.toFixed(2)}`,
    image:
      e.bannerUrl || "https://img.usecurling.com/p/800/400?q=sports%20stadium",
    sport: e.sport,
    rawType: e.type,
    type: e.type === "tryout" ? "Peneira Oficial" : "Torneio Oficial",
    isRegistered: e.isRegistered,
    isReal: true,
  }))

  // Fase 1: somente eventos reais do Supabase — nenhum dado fictício na listagem
  const filtered = mappedRealEvents.filter((e: any) => {
    const matchesSearch =
      (e.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.sport || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.location || "").toLowerCase().includes(search.toLowerCase())

    const isTryout =
      e.rawType === "tryout" ||
      (typeof e.type === "string" &&
        (e.type.toLowerCase().includes("peneira") ||
          e.type.toLowerCase().includes("seletiva") ||
          e.type.toLowerCase().includes("tryout")))

    const matchesType =
      selectedType === "all"
        ? true
        : selectedType === "tryout"
          ? isTryout
          : !isTryout

    return matchesSearch && matchesType
  })

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="p-4 bg-background/80 backdrop-blur-md sticky top-0 z-10 border-b border-border/40">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {t("events.title")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {t("events.subtitle")}
            </p>
          </div>
          <Button
            size="sm"
            className="rounded-full gap-1.5 text-xs bg-primary text-white shadow-sm"
            onClick={() => navigate("/organizer/create")}
          >
            <PlusCircle className="w-4 h-4" />
            {t("events.createEvent")}
          </Button>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-2 mb-3">
          <Button
            size="sm"
            variant={selectedType === "all" ? "default" : "outline"}
            className="h-7 text-xs rounded-full"
            onClick={() => setSelectedType("all")}
          >
            {t("events.all")}
          </Button>
          <Button
            size="sm"
            variant={selectedType === "tryout" ? "default" : "outline"}
            className="h-7 text-xs rounded-full border-amber-500/50 text-amber-500 hover:bg-amber-500/10"
            onClick={() => setSelectedType("tryout")}
          >
            {t("events.officialTryouts")}
          </Button>
          <Button
            size="sm"
            variant={selectedType === "event" ? "default" : "outline"}
            className="h-7 text-xs rounded-full"
            onClick={() => setSelectedType("event")}
          >
            {t("events.tournaments")}
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={t("events.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-secondary/50 rounded-xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 border border-border/40"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-xs text-muted-foreground">
              {t("events.loadingEvents")}
            </span>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((event: any) => (
            <Card
              key={event.id}
              className="overflow-hidden border-none shadow-md cursor-pointer hover:scale-[1.01] transition-transform active:scale-[0.99]"
              onClick={() => navigate(`/events/${event.id}`)}
            >
              <div className="h-32 relative">
                <img
                  src={
                    event.image ||
                    "https://img.usecurling.com/p/800/400?q=sports%20event"
                  }
                  alt={event.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 right-2 flex gap-1">
                  {event.sport && (
                    <Badge
                      variant="secondary"
                      className="backdrop-blur-md bg-background/80"
                    >
                      {event.sport}
                    </Badge>
                  )}
                  {event.type && (
                    <Badge
                      variant="outline"
                      className={
                        event.type.includes("Peneira") ||
                        event.rawType === "tryout"
                          ? "backdrop-blur-md bg-amber-500/25 border-amber-500 text-amber-500 font-bold shadow-xs"
                          : "backdrop-blur-md bg-background/80"
                      }
                    >
                      {event.type}
                    </Badge>
                  )}
                  {event.isReal && (
                    <Badge className="bg-primary/90 text-white font-semibold text-[10px]">
                      {t("events.officialBadge")}
                    </Badge>
                  )}
                  {event.isRegistered && (
                    <Badge className="bg-emerald-600 text-white font-bold">
                      {t("events.registeredBadge")}
                    </Badge>
                  )}
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-lg line-clamp-1 mb-2">
                  {event.title}
                </h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>{event.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="line-clamp-1">{event.location}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between pt-3 border-t border-border/40">
                  <span className="text-xs text-muted-foreground">
                    {t("events.attendees", { count: event.attendees || 0 })}
                  </span>
                  <span className="font-semibold text-primary">
                    {event.price || t("events.free")}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-12 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2">
            <Trophy className="h-8 w-8 mx-auto text-muted-foreground/60" />
            <p className="font-medium text-foreground">
              {t("events.noEventsFound")}
            </p>
            <p className="text-xs text-muted-foreground">
              Não há eventos reais cadastrados que correspondam à sua busca.
              Ajuste os termos, limpe os filtros ou volte mais tarde.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
