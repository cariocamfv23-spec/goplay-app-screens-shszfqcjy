import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  Calendar,
  MapPin,
  X,
  PlusCircle,
  Loader2,
  Trophy,
  Filter,
} from "lucide-react"
import { useNavigate, Link } from "react-router-dom"
import { useState, useEffect, useMemo } from "react"
import { eventsService, type EventItem } from "@/services/events"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"

type PeriodFilter = "all" | "next7" | "next30" | "future" | "past"
type TypeFilter = "all" | "tryout" | "event"

export default function EventsList() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useT()
  const [search, setSearch] = useState("")
  const [selectedType, setSelectedType] = useState<TypeFilter>("all")
  const [selectedSport, setSelectedSport] = useState("all")
  const [selectedCity, setSelectedCity] = useState("all")
  const [selectedState, setSelectedState] = useState("all")
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>("all")
  const [realEvents, setRealEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    eventsService
      .getEvents({
        type: selectedType,
        currentUserId: user?.id,
      })
      .then(({ data }) => {
        if (!active) return
        // Deduplicação defensiva por id: nunca listar o mesmo evento duas vezes
        const seen = new Set<string>()
        const unique = (data || []).filter((e) => {
          if (seen.has(e.id)) return false
          seen.add(e.id)
          return true
        })
        setRealEvents(unique)
        setLoading(false)
      })
      .catch(() => {
        if (active) {
          setRealEvents([])
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [selectedType, user?.id])

  // Derivar opções reais a partir dos eventos carregados (nada inventado)
  const sportOptions = useMemo(() => {
    const set = new Set<string>()
    realEvents.forEach((e) => {
      if (e.sport && e.sport.trim()) set.add(e.sport.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"))
  }, [realEvents])

  const cityOptions = useMemo(() => {
    const set = new Set<string>()
    realEvents.forEach((e) => {
      if (e.city && e.city.trim()) set.add(e.city.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"))
  }, [realEvents])

  const stateOptions = useMemo(() => {
    const set = new Set<string>()
    realEvents.forEach((e) => {
      if (e.state && e.state.trim()) set.add(e.state.trim().toUpperCase())
    })
    return Array.from(set).sort()
  }, [realEvents])

  const toLocalDate = (value: string) => {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d
  }

  const startOfToday = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  const matchesPeriod = (eventDate: string, period: PeriodFilter) => {
    if (period === "all") return true
    const d = toLocalDate(eventDate)
    if (!d) return false
    if (period === "past") return d < startOfToday
    if (d < startOfToday) return false
    if (period === "future") return true
    const diffDays = Math.floor(
      (d.getTime() - startOfToday.getTime()) / 86400000,
    )
    if (period === "next7") return diffDays < 7
    if (period === "next30") return diffDays < 30
    return true
  }

  const filtered = realEvents
    .filter((e) => {
      const location = [e.locationName, e.city, e.state]
        .filter(Boolean)
        .join(" - ")
      const haystack = [e.title, e.sport, location]
        .map((v) => (v || "").toLowerCase())
        .join(" ")
      const matchesSearch = haystack.includes(search.trim().toLowerCase())

      const isTryout =
        e.type === "tryout" ||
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

      const matchesSport =
        selectedSport === "all" ||
        (e.sport || "").trim().toLowerCase() === selectedSport.toLowerCase()

      const matchesCity =
        selectedCity === "all" ||
        (e.city || "").trim().toLowerCase() === selectedCity.toLowerCase()

      const matchesState =
        selectedState === "all" ||
        (e.state || "").trim().toUpperCase() === selectedState.toUpperCase()

      const matchesPeriodOk = matchesPeriod(e.eventDate, selectedPeriod)

      return (
        matchesSearch &&
        matchesType &&
        matchesSport &&
        matchesCity &&
        matchesState &&
        matchesPeriodOk
      )
    })
    .map((e) => ({
      id: e.id,
      title: e.title,
      dateLabel: e.eventDate
        ? `${new Date(e.eventDate).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "short",
          })}${e.eventTime ? `, ${e.eventTime}` : ""}`
        : null,
      locationLabel:
        [e.locationName, e.city, e.state].filter(Boolean).join(" - ") || null,
      city: e.city,
      state: e.state,
      attendees: e.registrationsCount || 0,
      price: e.price === 0 ? t("events.free") : `R$ ${e.price.toFixed(2)}`,
      image: e.bannerUrl,
      sport: e.sport,
      rawType: e.type,
      type:
        e.type === "tryout"
          ? "Peneira Oficial"
          : e.type === "championship"
            ? "Campeonato"
            : "Torneio Oficial",
      isRegistered: e.isRegistered,
      organizer: e.creator?.name,
    }))

  const hasActiveFilters =
    selectedSport !== "all" ||
    selectedCity !== "all" ||
    selectedState !== "all" ||
    selectedPeriod !== "all" ||
    search.trim() !== ""

  const clearFilters = () => {
    setSearch("")
    setSelectedSport("all")
    setSelectedCity("all")
    setSelectedState("all")
    setSelectedPeriod("all")
  }

  const activeFilterCount = [
    selectedSport !== "all",
    selectedCity !== "all",
    selectedState !== "all",
    selectedPeriod !== "all",
  ].filter(Boolean).length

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

        {/* Filtro por tipo de evento */}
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

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            aria-label={t("events.searchPlaceholder")}
            placeholder={t("events.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-secondary/50 rounded-xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 border border-border/40"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label={t("events.clearFilters")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filtros avançados: modalidade, cidade, UF e período */}
        <div className="flex items-center gap-2 mb-1">
          <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
            {t("events.filtersTitle")}
          </span>
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {t("events.activeFilters", { count: activeFilterCount })}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-sport" className="sr-only">
              {t("events.filterBySport")}
            </label>
            <Select value={selectedSport} onValueChange={setSelectedSport}>
              <SelectTrigger
                id="filter-sport"
                className="h-9 text-xs rounded-xl bg-secondary/50 border-border/40"
              >
                <SelectValue placeholder={t("events.filterBySport")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("events.filterAll")}</SelectItem>
                {sportOptions.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="filter-city" className="sr-only">
              {t("events.filterByCity")}
            </label>
            <Select value={selectedCity} onValueChange={setSelectedCity}>
              <SelectTrigger
                id="filter-city"
                className="h-9 text-xs rounded-xl bg-secondary/50 border-border/40"
              >
                <SelectValue placeholder={t("events.filterByCity")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("events.periodAll")}</SelectItem>
                {cityOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="filter-state" className="sr-only">
              {t("events.filterByState")}
            </label>
            <Select value={selectedState} onValueChange={setSelectedState}>
              <SelectTrigger
                id="filter-state"
                className="h-9 text-xs rounded-xl bg-secondary/50 border-border/40"
              >
                <SelectValue placeholder={t("events.filterByState")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("events.periodAll")}</SelectItem>
                {stateOptions.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="filter-period" className="sr-only">
              {t("events.filterByPeriod")}
            </label>
            <Select
              value={selectedPeriod}
              onValueChange={(v) => setSelectedPeriod(v as PeriodFilter)}
            >
              <SelectTrigger
                id="filter-period"
                className="h-9 text-xs rounded-xl bg-secondary/50 border-border/40"
              >
                <SelectValue placeholder={t("events.filterByPeriod")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("events.periodAll")}</SelectItem>
                <SelectItem value="next7">{t("events.periodNext7")}</SelectItem>
                <SelectItem value="next30">
                  {t("events.periodNext30")}
                </SelectItem>
                <SelectItem value="future">
                  {t("events.periodFuture")}
                </SelectItem>
                <SelectItem value="past">{t("events.periodPast")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="mt-2 text-xs text-primary underline underline-offset-2"
          >
            {t("events.clearFilters")}
          </button>
        )}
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
          filtered.map((event) => (
            <Link
              key={event.id}
              to={`/events/${event.id}`}
              className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={`${event.title}${
                event.dateLabel ? ` - ${event.dateLabel}` : ""
              }`}
            >
              <Card className="overflow-hidden border-none shadow-md hover:scale-[1.01] transition-transform active:scale-[0.99]">
                <div className="h-32 relative bg-secondary/30">
                  {event.image && (
                    <img
                      src={event.image}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                  )}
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
                          event.rawType === "tryout"
                            ? "backdrop-blur-md bg-amber-500/25 border-amber-500 text-amber-500 font-bold shadow-xs"
                            : "backdrop-blur-md bg-background/80"
                        }
                      >
                        {event.type}
                      </Badge>
                    )}
                    <Badge className="bg-primary/90 text-white font-semibold text-[10px]">
                      {t("events.officialBadge")}
                    </Badge>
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
                    {event.dateLabel && (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-primary" />
                        <span>{event.dateLabel}</span>
                      </div>
                    )}
                    {event.locationLabel && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="line-clamp-1">
                          {event.locationLabel}
                        </span>
                      </div>
                    )}
                    {event.organizer && (
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-primary" />
                        <span className="line-clamp-1">
                          {t("events.organizerLabel")}: {event.organizer}
                        </span>
                      </div>
                    )}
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
            </Link>
          ))
        ) : (
          <div className="text-center py-12 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2">
            <Trophy className="h-8 w-8 mx-auto text-muted-foreground/60" />
            {hasActiveFilters ? (
              <>
                <p className="font-medium text-foreground">
                  {t("events.emptyFiltersTitle")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("events.emptyFiltersDesc")}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 rounded-full"
                  onClick={clearFilters}
                >
                  {t("events.clearFilters")}
                </Button>
              </>
            ) : (
              <>
                <p className="font-medium text-foreground">
                  {t("events.emptyListTitle")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("events.emptyListDesc")}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
