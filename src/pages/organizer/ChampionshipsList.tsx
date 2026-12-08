import { useChampionshipStore } from "@/stores/useChampionshipStore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Trophy,
  Calendar,
  Search,
  CheckCircle,
  XCircle,
  ExternalLink,
  Check,
  X,
  Loader2,
  MessageSquare,
  Award,
  UserCheck,
  UserX,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"
import {
  eventsService,
  type EventItem,
  type RegistrationItem,
  type RegistrationStatus,
  type AttendanceStatus,
  type AthleteEvaluationStatus,
} from "@/services/events"
import { OpportunityEntryCard } from "@/pages/arena/OpportunityEntryCard"
import { TryoutEvaluationModal } from "@/components/organizer/TryoutEvaluationModal"
import MassEmailManager from "@/components/organizer/MassEmailManager"
import { Mail } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  CreateEventHeroButton,
  PanelKpiCard,
  PanelTabPill,
  PanelSearchField,
  PanelEmptyCard,
  PanelLoading,
} from "./panel-visuals"
import ReceivedApplicationsPanel from "@/pages/opportunities/ReceivedApplicationsPanel"

export default function ChampionshipsList() {
  const { championships } = useChampionshipStore()
  const { user, profile } = useAuth()
  const { t } = useT()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] =
    useState<"peneiras" | "events" | "registrations" | "emails" | "tournaments" | "applications">(
      "peneiras",
    )
  const [statusFilter, setStatusFilter] =
    useState<"all" | "pending" | "approved" | "rejected">("all")

  // Selected event filter for Peneiras tab
  const [selectedTryoutId, setSelectedTryoutId] = useState<string>("all")

  const [realEvents, setRealEvents] = useState<EventItem[]>([])
  const [realRegistrations, setRealRegistrations] =
    useState<RegistrationItem[]>([])
  const [loading, setLoading] = useState(true)

  // Evaluation modal state
  const [evaluationModalReg, setEvaluationModalReg] =
    useState<RegistrationItem | null>(null)
  const [isEvaluationOpen, setIsEvaluationOpen] = useState(false)

  // Updating registration attendance/status spinner
  const [updatingRegId, setUpdatingRegId] = useState<string | null>(null)

  // Decision state for confirmation modal
  const [decisionItem, setDecisionItem] = useState<{
    item: RegistrationItem
    action: "approved" | "rejected"
  } | null>(null)
  const [decisionLoading, setDecisionLoading] = useState(false)

  // Load real events & registrations for current organizer
  const loadOrganizerData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    const [eventsRes, regsRes] = await Promise.all([
      eventsService.getOrganizerEvents(user.id),
      eventsService.getOrganizerAllRegistrations(user.id),
    ])
    setRealEvents(eventsRes.data || [])
    setRealRegistrations(regsRes.data || [])
    setLoading(false)
  }, [user?.id])

  useEffect(() => {
    loadOrganizerData()
  }, [loadOrganizerData])

  const filteredTournaments = championships.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  )

  const filteredRealEvents = realEvents.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.sport.toLowerCase().includes(search.toLowerCase()) ||
      e.city.toLowerCase().includes(search.toLowerCase()),
  )

  const filteredRegistrations = realRegistrations.filter((r) => {
    const matchesSearch =
      (r.participant?.name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (r.eventTitle || "").toLowerCase().includes(search.toLowerCase()) ||
      (r.participant?.sport || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (r.participant?.city || "").toLowerCase().includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === "all"
        ? true
        : statusFilter === "pending"
          ? r.status === "pending"
          : statusFilter === "approved"
            ? r.status === "approved" || r.status === "confirmed"
            : r.status === "rejected"

    return matchesSearch && matchesStatus
  })

  // Metric counts
  const totalEventsCount = realEvents.length
  const totalRegistrationsCount = realRegistrations.length
  const pendingCount = realRegistrations.filter(
    (r) => r.status === "pending",
  ).length
  const approvedCount = realRegistrations.filter(
    (r) => r.status === "approved" || r.status === "confirmed",
  ).length
  const rejectedCount = realRegistrations.filter(
    (r) => r.status === "rejected",
  ).length

  const handleDecisionConfirm = async () => {
    if (!decisionItem || !user?.id) return
    setDecisionLoading(true)
    const { error, success } = await eventsService.updateRegistrationStatus({
      registrationId: decisionItem.item.id,
      newStatus: decisionItem.action,
      organizerId: user.id,
    })
    setDecisionLoading(false)

    if (error || !success) {
      toast.error(error?.message || "Erro ao processar decisão.")
      return
    }

    setRealRegistrations((prev) =>
      prev.map((r) =>
        r.id === decisionItem.item.id
          ? { ...r, status: decisionItem.action as RegistrationStatus }
          : r,
      ),
    )

    toast.success(
      decisionItem.action === "approved"
        ? "Inscrição aprovada com sucesso! O atleta foi notificado."
        : "Inscrição recusada com sucesso. O atleta foi notificado.",
    )
    setDecisionItem(null)
  }

  // Handle Attendance mark (Present / Absent)
  const handleAttendanceChange = async (
    reg: RegistrationItem,
    newAttendance: AttendanceStatus,
  ) => {
    if (!user?.id) return
    setUpdatingRegId(reg.id)

    // Automatically set athlete_status to 'compareceu' if marking present and not already decided
    let nextAthleteStatus = reg.athleteStatus
    if (
      newAttendance === "present" &&
      (!reg.athleteStatus || reg.athleteStatus === "inscrito")
    ) {
      nextAthleteStatus = "compareceu"
    }

    const { error, success } = await eventsService.updateAthleteTryoutStatus({
      registrationId: reg.id,
      organizerId: user.id,
      attendance: newAttendance,
      athleteStatus: nextAthleteStatus,
      previousAthleteStatus: reg.athleteStatus,
    })
    setUpdatingRegId(null)

    if (error || !success) {
      toast.error(error?.message || "Erro ao atualizar presença do atleta.")
      return
    }

    setRealRegistrations((prev) =>
      prev.map((r) =>
        r.id === reg.id
          ? {
              ...r,
              attendance: newAttendance,
              athleteStatus: nextAthleteStatus,
              statusUpdatedAt: new Date().toISOString(),
            }
          : r,
      ),
    )

    toast.success(
      newAttendance === "present"
        ? "Presença confirmada no treino/peneira!"
        : "Atleta marcado como ausente.",
    )
  }

  // Handle Athlete Status change (inscrito | compareceu | aprovado | convocado | nao_selecionado)
  const handleAthleteStatusChange = async (
    reg: RegistrationItem,
    newStatus: AthleteEvaluationStatus,
  ) => {
    if (!user?.id) return
    setUpdatingRegId(reg.id)

    const { error, success } = await eventsService.updateAthleteTryoutStatus({
      registrationId: reg.id,
      organizerId: user.id,
      athleteStatus: newStatus,
      previousAthleteStatus: reg.athleteStatus,
    })
    setUpdatingRegId(null)

    if (error || !success) {
      toast.error(error?.message || "Erro ao atualizar status do atleta.")
      return
    }

    setRealRegistrations((prev) =>
      prev.map((r) =>
        r.id === reg.id
          ? {
              ...r,
              athleteStatus: newStatus,
              statusUpdatedAt: new Date().toISOString(),
            }
          : r,
      ),
    )

    const labelMap: Record<string, string> = {
      inscrito: "Inscrito",
      compareceu: "Compareceu",
      aprovado: "Aprovado",
      convocado: "Convocado",
      nao_selecionado: "Não Selecionado",
    }

    toast.success(
      `Status atualizado para "${labelMap[newStatus || ""] || newStatus}". O atleta foi notificado!`,
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500 hover:bg-green-600"
      case "completed":
        return "bg-zinc-500 hover:bg-zinc-600"
      case "open":
        return "bg-blue-500 hover:bg-blue-600"
      default:
        return "bg-yellow-500 hover:bg-yellow-600"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Em Andamento"
      case "completed":
        return "Finalizado"
      case "open":
        return "Inscrições"
      default:
        return "Rascunho"
    }
  }

  const searchPlaceholder =
    activeTab === "peneiras"
      ? "Buscar atleta ou peneira pelo nome..."
      : activeTab === "registrations"
        ? "Buscar atleta, modalidade, cidade ou evento..."
        : activeTab === "events"
          ? "Buscar por título, modalidade ou cidade..."
          : "Buscar campeonato..."

  return (
    <div className="min-h-dvh bg-background pb-24 animate-fade-in p-4 pt-6 max-w-4xl mx-auto">
      {/* ======================= Header ======================= */}
      <header className="mb-6 animate-slide-up">
        <div className="relative overflow-hidden rounded-3xl border border-purple-500/25 bg-gradient-to-br from-[#1b1133] via-[#171029] to-[#120d1f] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)]">
          {/* Luz de fundo — estática, sem custo de animação */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full bg-purple-600/25 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-14 -left-8 h-32 w-32 rounded-full bg-amber-500/10 blur-3xl"
          />
          <div className="relative z-10 flex items-start gap-3 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/50 bg-gradient-to-br from-purple-700/80 to-indigo-900/80 text-2xl shadow-[0_4px_22px_rgba(124,58,237,0.5),0_0_14px_rgba(245,158,11,0.25)]"
              aria-hidden="true"
            >
              🏆
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black leading-tight">
                  {t("organizer.title")}
                </h1>
                {profile?.account_type && (
                  <Badge
                    variant="outline"
                    className="shrink-0 rounded-full border-gold/40 bg-gold/10 px-2.5 text-[10px] font-bold uppercase tracking-wide text-amber-300"
                  >
                    {profile.account_type === "club"
                      ? t("profile.typeClub")
                      : profile.account_type === "coach"
                        ? t("profile.typeCoach")
                        : t("profile.typeAthlete")}
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("organizer.subtitle")}
              </p>
            </div>
          </div>

          {/* Botão-herói: Criar Peneira ou Evento */}
          <div className="relative z-10 mt-4">
            <CreateEventHeroButton
              onClick={() => navigate("/organizer/create")}
            />
          </div>
        </div>
      </header>

      {/* Helpful banner if user is currently logged in as athlete */}
      {user && profile && profile.account_type === "athlete" && (
        <div className="mb-6 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 to-transparent p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className="text-lg leading-none">
              💡
            </span>
            <div className="flex-1 text-xs leading-relaxed text-amber-200/90">
              {t("organizer.athleteWarning", { name: profile.full_name || "" })}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 rounded-full border-amber-400/40 text-amber-300 hover:bg-amber-400/10"
            onClick={() => navigate("/profile/me")}
          >
            {t("profile.editProfile")}
          </Button>
        </div>
      )}

      {/* Central de Oportunidades — destaque na aba Painel (pedido do usuário:
          a função estava escondida no fim das notícias da Arena Go). O card
          decide sozinho a visibilidade via canSubmit() do serviço: só aparece
          para organizador elegível (não rejeitado/suspenso). */}
      <div className="mb-6">
        <OpportunityEntryCard />
      </div>

      {/* ======================= KPIs ======================= */}
      <section
        aria-label="Resumo do painel"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
      >
        <PanelKpiCard
          label={t("organizer.myEventsCount")}
          value={totalEventsCount}
          emoji="📅"
          tone="neutral"
        />
        <PanelKpiCard
          label={t("organizer.pendingRegistrations")}
          value={pendingCount}
          emoji="⏳"
          tone="gold"
        />
        <PanelKpiCard
          label={t("organizer.approvedRegistrations")}
          value={approvedCount}
          emoji="✅"
          tone="emerald"
        />
        <PanelKpiCard
          label={t("organizer.rejectedRegistrations")}
          value={rejectedCount}
          emoji="🚫"
          tone="rose"
        />
      </section>

      {/* ======================= Tabs ======================= */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as any)}
        className="w-full"
      >
        {/* Abas — pills flutuantes premium (mesmos values/handlers da página).
            Botões diretos com role="tab"/aria-selected: Radix asChild não
            repassa props a um componente sem spread de props. */}
        <div
          role="tablist"
          aria-label="Seções do painel"
          className="mb-4 hidden w-full grid-cols-5 gap-1.5 rounded-2xl border border-border/40 bg-secondary/30 p-1.5 sm:grid"
        >
          <PanelTabPill
            active={activeTab === "peneiras"}
            emoji="⭐"
            label={t("organizer.tabTryouts")}
            onClick={() => setActiveTab("peneiras")}
          />
          <PanelTabPill
            active={activeTab === "events"}
            emoji="📅"
            label={t("organizer.tabEvents", { count: realEvents.length })}
            onClick={() => setActiveTab("events")}
          />
          <PanelTabPill
            active={activeTab === "registrations"}
            emoji="📋"
            label={t("organizer.tabRegistrations", {
              count: realRegistrations.length,
            })}
            onClick={() => setActiveTab("registrations")}
          />
          <PanelTabPill
            active={activeTab === "emails"}
            emoji="✉️"
            label={t("organizer.tabEmails")}
            onClick={() => setActiveTab("emails")}
          />
          <PanelTabPill
            active={activeTab === "tournaments"}
            emoji="🏟️"
            label={t("organizer.tabTournaments")}
            count={championships.length}
            onClick={() => setActiveTab("tournaments")}
          />
          <PanelTabPill
            active={activeTab === "applications"}
            emoji="📨"
            label="Candidaturas"
            onClick={() => setActiveTab("applications")}
          />
        </div>

        {/* Abas mobile (pills flutuantes, mesmos values) */}
        <div
          role="tablist"
          aria-label="Seções do painel"
          className="mb-4 grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-border/40 bg-secondary/30 p-1.5 sm:hidden"
        >
          <PanelTabPill
            active={activeTab === "peneiras"}
            emoji="⭐"
            label="Peneiras"
            onClick={() => setActiveTab("peneiras")}
          />
          <PanelTabPill
            active={activeTab === "events"}
            emoji="📅"
            label={`Eventos (${realEvents.length})`}
            onClick={() => setActiveTab("events")}
          />
          <PanelTabPill
            active={activeTab === "registrations"}
            emoji="📋"
            label={`Inscrições (${realRegistrations.length})`}
            onClick={() => setActiveTab("registrations")}
          />
          <PanelTabPill
            active={activeTab === "emails"}
            emoji="✉️"
            label="E-mails"
            onClick={() => setActiveTab("emails")}
          />
          <PanelTabPill
            active={activeTab === "tournaments"}
            emoji="🏟️"
            label="Campeonatos Legados"
            count={championships.length}
            onClick={() => setActiveTab("tournaments")}
            className="col-span-2"
          />
          <PanelTabPill
            active={activeTab === "applications"}
            emoji="📨"
            label="Candidaturas"
            onClick={() => setActiveTab("applications")}
            className="col-span-2"
          />
        </div>

        {/* Busca */}
        <div className="mb-4">
          <PanelSearchField
            value={search}
            onChange={setSearch}
            placeholder={searchPlaceholder}
          />
        </div>

        {/* TAB 0: Peneiras Operantes (Presença, Status do Atleta e Avaliação Técnica) */}
        <TabsContent value="peneiras" className="space-y-4 animate-fade-in">
          {/* Tryout filter dropdown */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/40 bg-gradient-to-br from-secondary/50 to-secondary/20 p-3.5">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-foreground">
                🎯 Selecione a peneira ou evento
              </span>
              <p className="text-[11px] text-muted-foreground">
                Gerencie presença, notas técnicas e status de cada candidato
              </p>
            </div>
            <div className="w-full sm:w-64">
              <Select
                value={selectedTryoutId}
                onValueChange={(val) => setSelectedTryoutId(val)}
              >
                <SelectTrigger className="h-9 rounded-xl text-xs bg-background border-border/60">
                  <SelectValue placeholder="Todas as minhas peneiras" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as minhas peneiras</SelectItem>
                  {realEvents.map((ev) => (
                    <SelectItem key={ev.id} value={ev.id}>
                      {ev.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <PanelLoading label="Carregando atletas inscritos na seletiva..." />
          ) : (
            (() => {
              const tryoutRegistrations = realRegistrations.filter((r) => {
                if (
                  selectedTryoutId !== "all" &&
                  r.eventId !== selectedTryoutId
                ) {
                  return false
                }
                if (search.trim()) {
                  const q = search.toLowerCase()
                  const name = r.participant?.name?.toLowerCase() || ""
                  const evTitle = r.eventTitle?.toLowerCase() || ""
                  const pos = r.participant?.position?.toLowerCase() || ""
                  return (
                    name.includes(q) || evTitle.includes(q) || pos.includes(q)
                  )
                }
                return true
              })

              if (tryoutRegistrations.length === 0) {
                return (
                  <PanelEmptyCard
                    emoji="📋"
                    title="Nenhum atleta inscrito nesta peneira ainda."
                    description="Divulgue sua peneira para receber inscrições. Quando os atletas se inscreverem, você poderá marcar presença, avaliar nota técnica de 1 a 10 e definir se foi aprovado ou convocado."
                  />
                )
              }

              return (
                <div className="space-y-3">
                  {tryoutRegistrations.map((r) => {
                    const isUpdating = updatingRegId === r.id
                    const athleteStatusLabel =
                      r.athleteStatus === "aprovado"
                        ? "Aprovado"
                        : r.athleteStatus === "convocado"
                          ? "Convocado"
                          : r.athleteStatus === "compareceu"
                            ? "Compareceu"
                            : r.athleteStatus === "nao_selecionado"
                              ? "Não Selecionado"
                              : r.athleteStatus === "inscrito"
                                ? "Inscrito"
                                : "Sem status"

                    return (
                      <Card
                        key={r.id}
                        className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-purple-400/40 active:scale-[0.99] motion-reduce:transition-none"
                      >
                        <CardContent className="p-4 space-y-3">
                          {/* Top row: Athlete identity and Quick Info */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <Avatar
                                className="h-12 w-12 shrink-0 cursor-pointer border border-gold/30 ring-2 ring-purple-500/20 transition-opacity hover:opacity-85"
                                onClick={() => navigate(`/profile/${r.userId}`)}
                              >
                                <AvatarImage src={r.participant?.avatar} />
                                <AvatarFallback>
                                  {r.participant?.name?.[0] || "A"}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4
                                    onClick={() =>
                                      navigate(`/profile/${r.userId}`)
                                    }
                                    className="font-bold text-sm sm:text-base text-foreground hover:text-primary cursor-pointer transition-colors"
                                  >
                                    {r.participant?.name}
                                  </h4>

                                  {/* Attendance badge */}
                                  {r.attendance === "present" && (
                                    <Badge className="rounded-full border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">
                                      <UserCheck className="w-3 h-3 mr-1" />
                                      Presente
                                    </Badge>
                                  )}
                                  {r.attendance === "absent" && (
                                    <Badge className="rounded-full border-red-500/30 bg-red-500/10 text-red-500 text-[10px] font-bold">
                                      <UserX className="w-3 h-3 mr-1" />
                                      Ausente
                                    </Badge>
                                  )}

                                  {/* Athlete status badge */}
                                  {r.athleteStatus && (
                                    <Badge
                                      variant="outline"
                                      className={
                                        r.athleteStatus === "aprovado" ||
                                        r.athleteStatus === "convocado"
                                          ? "rounded-full border-gold/40 bg-gold/10 text-[10px] font-bold text-amber-300"
                                          : r.athleteStatus ===
                                              "nao_selecionado"
                                            ? "rounded-full border-zinc-500/30 bg-zinc-500/10 text-[10px] text-zinc-400"
                                            : "rounded-full border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-400"
                                      }
                                    >
                                      {athleteStatusLabel}
                                    </Badge>
                                  )}
                                </div>

                                <p className="text-xs text-muted-foreground mt-0.5">
                                  <strong className="text-foreground/90">
                                    {r.participant?.sport || "Atleta"}
                                  </strong>
                                  {r.participant?.position &&
                                    ` • ${r.participant.position}`}
                                  {r.participant?.city &&
                                    ` • ${r.participant.city}/${r.participant.state || ""}`}
                                </p>

                                <p className="text-[11px] text-amber-300/90 truncate font-medium mt-0.5">
                                  ⭐ Peneira: {r.eventTitle}
                                </p>
                              </div>
                            </div>

                            {/* Quick profile actions */}
                            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-full text-xs"
                                onClick={() => navigate(`/profile/${r.userId}`)}
                              >
                                Ver Perfil
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-8 rounded-full text-xs"
                                onClick={() =>
                                  navigate(`/messages/user-${r.userId}`)
                                }
                              >
                                <MessageSquare className="w-3.5 h-3.5 mr-1" />
                                Mensagem
                              </Button>
                            </div>
                          </div>

                          {/* Interactive Controls Row: Attendance + Status + Evaluation */}
                          <div className="rounded-xl border border-border/30 bg-background/40 p-2.5 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                            {/* Attendance toggle buttons */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-muted-foreground shrink-0 w-16">
                                Presença:
                              </span>
                              <div className="flex items-center gap-1 flex-1">
                                <Button
                                  size="sm"
                                  variant={
                                    r.attendance === "present"
                                      ? "default"
                                      : "outline"
                                  }
                                  disabled={isUpdating}
                                  onClick={() =>
                                    handleAttendanceChange(r, "present")
                                  }
                                  className={`h-8 flex-1 rounded-full text-xs ${
                                    r.attendance === "present"
                                      ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                      : "border-border/60 hover:bg-emerald-500/10 hover:text-emerald-500"
                                  }`}
                                >
                                  <UserCheck className="w-3.5 h-3.5 mr-1" />
                                  Presente
                                </Button>
                                <Button
                                  size="sm"
                                  variant={
                                    r.attendance === "absent"
                                      ? "default"
                                      : "outline"
                                  }
                                  disabled={isUpdating}
                                  onClick={() =>
                                    handleAttendanceChange(r, "absent")
                                  }
                                  className={`h-8 flex-1 rounded-full text-xs ${
                                    r.attendance === "absent"
                                      ? "bg-red-600 hover:bg-red-700 text-white font-bold"
                                      : "border-border/60 hover:bg-red-500/10 hover:text-red-500"
                                  }`}
                                >
                                  <UserX className="w-3.5 h-3.5 mr-1" />
                                  Ausente
                                </Button>
                              </div>
                            </div>

                            {/* Athlete status selector */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-muted-foreground shrink-0">
                                Status:
                              </span>
                              <div className="flex-1">
                                <Select
                                  value={r.athleteStatus || "inscrito"}
                                  disabled={isUpdating}
                                  onValueChange={(val) =>
                                    handleAthleteStatusChange(
                                      r,
                                      val as AthleteEvaluationStatus,
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-8 rounded-full text-xs bg-background">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="inscrito">
                                      Inscrito
                                    </SelectItem>
                                    <SelectItem value="compareceu">
                                      Compareceu
                                    </SelectItem>
                                    <SelectItem value="aprovado">
                                      Aprovado ⭐
                                    </SelectItem>
                                    <SelectItem value="convocado">
                                      Convocado 🏆
                                    </SelectItem>
                                    <SelectItem value="nao_selecionado">
                                      Não Selecionado
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            {/* Open Evaluation modal button */}
                            <div className="flex justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEvaluationModalReg(r)
                                  setIsEvaluationOpen(true)
                                }}
                                className="w-full sm:w-auto h-8 rounded-full text-xs font-bold border-gold/40 text-amber-300 hover:bg-gold/10 gap-1.5"
                              >
                                <Award className="w-3.5 h-3.5" />
                                Avaliação Técnica (1–10)
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )
            })()
          )}
        </TabsContent>

        {/* TAB 1: Peneiras & Eventos Oficiais */}
        <TabsContent value="events" className="space-y-3 animate-fade-in">
          {loading ? (
            <PanelLoading label="Carregando eventos do clube..." />
          ) : filteredRealEvents.length === 0 ? (
            <PanelEmptyCard
              emoji="🏟️"
              title={
                search
                  ? "Nenhum evento encontrado para esta busca."
                  : "Nenhum evento ou peneira criado ainda."
              }
              description="Crie sua primeira peneira oficial para receber inscrições de atletas pelo Goplay."
              action={
                <Button
                  onClick={() => navigate("/organizer/create")}
                  className="rounded-full bg-gradient-to-r from-purple-700 to-indigo-600 text-white text-xs font-bold shadow-[0_4px_16px_rgba(124,58,237,0.4)]"
                  size="sm"
                >
                  ➕ Criar Peneira Oficial
                </Button>
              }
            />
          ) : (
            filteredRealEvents.map((ev) => (
              <Card
                key={ev.id}
                className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-purple-400/40 active:scale-[0.99] motion-reduce:transition-none"
              >
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={
                        ev.bannerUrl ||
                        "https://img.usecurling.com/p/800/400?q=sports%20stadium"
                      }
                      alt={ev.title}
                      width={64}
                      height={64}
                      className="h-16 w-16 rounded-xl object-cover shrink-0 border border-gold/25 ring-1 ring-purple-500/20"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <Badge
                          variant="outline"
                          className={
                            ev.type === "tryout"
                              ? "rounded-full border-gold/40 bg-gold/10 text-[10px] font-bold text-amber-300"
                              : "rounded-full border-purple-400/30 bg-purple-500/10 text-[10px] text-purple-300"
                          }
                        >
                          {ev.type === "tryout"
                            ? "⭐ Peneira Oficial"
                            : "Torneio / Evento"}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px]"
                        >
                          {ev.sport}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                          {ev.category}
                        </span>
                      </div>
                      <h3
                        onClick={() => navigate(`/events/${ev.id}`)}
                        className="font-bold text-sm sm:text-base leading-snug truncate hover:text-primary cursor-pointer transition-colors"
                      >
                        {ev.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(ev.eventDate).toLocaleDateString("pt-BR")} às{" "}
                        {ev.eventTime} • {ev.city}/{ev.state}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-border/40 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="text-xs font-bold text-amber-300 block">
                        {ev.registrationsCount || 0} candidatos
                      </span>
                      {ev.maxParticipants && (
                        <span className="text-[10px] text-muted-foreground">
                          máx. {ev.maxParticipants} vagas
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-full text-xs gap-1 border-purple-400/40 text-purple-300 hover:bg-purple-500/10"
                        onClick={() => navigate(`/events/${ev.id}`)}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Ver Inscrições
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* TAB 2: Inscrições e Candidatos Reais */}
        <TabsContent
          value="registrations"
          className="space-y-3 animate-fade-in"
        >
          {/* Status filter chips */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <Button
              size="sm"
              variant={statusFilter === "all" ? "default" : "outline"}
              className="h-7 rounded-full text-xs"
              onClick={() => setStatusFilter("all")}
            >
              Todas ({realRegistrations.length})
            </Button>
            <Button
              size="sm"
              variant={statusFilter === "pending" ? "default" : "outline"}
              className={`h-7 rounded-full text-xs ${
                statusFilter === "pending"
                  ? "bg-gradient-to-r from-purple-700 to-indigo-600 text-white border-transparent"
                  : "border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
              }`}
              onClick={() => setStatusFilter("pending")}
            >
              ⏳ Pendentes ({pendingCount})
            </Button>
            <Button
              size="sm"
              variant={statusFilter === "approved" ? "default" : "outline"}
              className={`h-7 rounded-full text-xs ${
                statusFilter === "approved"
                  ? "bg-gradient-to-r from-purple-700 to-indigo-600 text-white border-transparent"
                  : "border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
              }`}
              onClick={() => setStatusFilter("approved")}
            >
              ✅ Aprovadas ({approvedCount})
            </Button>
            <Button
              size="sm"
              variant={statusFilter === "rejected" ? "default" : "outline"}
              className={`h-7 rounded-full text-xs ${
                statusFilter === "rejected"
                  ? "bg-gradient-to-r from-purple-700 to-indigo-600 text-white border-transparent"
                  : "border-red-500/40 text-red-400 hover:bg-red-500/10"
              }`}
              onClick={() => setStatusFilter("rejected")}
            >
              🚫 Recusadas ({rejectedCount})
            </Button>
          </div>

          {loading ? (
            <PanelLoading label="Buscando candidatos inscritos..." />
          ) : filteredRegistrations.length === 0 ? (
            <PanelEmptyCard
              emoji="👥"
              title={
                statusFilter !== "all"
                  ? `Nenhuma inscrição com status "${statusFilter}".`
                  : "Nenhuma inscrição registrada ainda."
              }
              description="Quando atletas se inscreverem nas suas peneiras e torneios, eles aparecerão aqui com dados completos de perfil para aprovação."
            />
          ) : (
            filteredRegistrations.map((r) => (
              <Card
                key={r.id}
                className="rounded-2xl border border-border/40 bg-card/60 shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-purple-400/40 active:scale-[0.99] motion-reduce:transition-none"
              >
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar
                      className="h-11 w-11 cursor-pointer border border-gold/30 ring-2 ring-purple-500/20 transition-opacity hover:opacity-85"
                      onClick={() => navigate(`/profile/${r.userId}`)}
                    >
                      <AvatarImage src={r.participant?.avatar} />
                      <AvatarFallback>
                        {r.participant?.name?.[0] || "A"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4
                          onClick={() => navigate(`/profile/${r.userId}`)}
                          className="font-bold text-sm text-foreground hover:text-primary cursor-pointer transition-colors flex items-center gap-1.5"
                        >
                          {r.participant?.name}
                          <ExternalLink className="w-3 h-3 text-muted-foreground" />
                        </h4>
                        <Badge
                          variant="outline"
                          className={
                            r.status === "approved" || r.status === "confirmed"
                              ? "rounded-full text-[10px] text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
                              : r.status === "rejected"
                                ? "rounded-full text-[10px] text-red-400 border-red-500/40 bg-red-500/10"
                                : "rounded-full text-[10px] text-amber-300 border-gold/40 bg-gold/10"
                          }
                        >
                          {r.status === "approved"
                            ? "Aprovado"
                            : r.status === "confirmed"
                              ? "Confirmado"
                              : r.status === "rejected"
                                ? "Recusado"
                                : "Pendente"}
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground mt-0.5">
                        <strong className="text-foreground/80">
                          {r.participant?.sport || "Atleta"}
                        </strong>
                        {r.participant?.position &&
                          ` • ${r.participant.position}`}
                        {r.participant?.city && ` • ${r.participant.city}`}
                        {r.participant?.state && `/${r.participant.state}`}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground mt-1">
                        <span className="text-amber-300/90 font-medium truncate">
                          Evento: {r.eventTitle}
                        </span>
                        <span>•</span>
                        <span>
                          Inscrição em{" "}
                          {new Date(r.createdAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-full text-xs gap-1"
                      onClick={() => navigate(`/profile/${r.userId}`)}
                    >
                      Ver Perfil
                    </Button>

                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-8 rounded-full text-xs gap-1"
                      onClick={() => navigate(`/messages/user-${r.userId}`)}
                      title="Enviar mensagem direta ao atleta"
                    >
                      <MessageSquare className="w-3.5 h-3.5 mr-1" />
                      Mensagem
                    </Button>

                    <Button
                      size="sm"
                      variant="default"
                      disabled={
                        r.status === "approved" || r.status === "confirmed"
                      }
                      className="h-8 rounded-full px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-[0_3px_12px_rgba(16,185,129,0.35)]"
                      onClick={() =>
                        setDecisionItem({ item: r, action: "approved" })
                      }
                    >
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Aprovar
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={r.status === "rejected"}
                      className="h-8 rounded-full px-3 text-xs text-red-400 border-red-500/30 hover:bg-red-500/10 font-semibold"
                      onClick={() =>
                        setDecisionItem({ item: r, action: "rejected" })
                      }
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Recusar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* TAB: E-mails em Massa */}
        <TabsContent value="emails" className="space-y-4 animate-fade-in">
          <MassEmailManager />
        </TabsContent>

        {/* TAB 3: Torneios e Chaveamentos */}
        <TabsContent value="tournaments" className="space-y-4 animate-fade-in">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs text-muted-foreground">
              🏟️ Estruturas de ligas e chaves de mata-mata
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full text-xs h-8 border-purple-400/40 text-purple-300 hover:bg-purple-500/10"
              onClick={() => navigate("/organizer/create")}
            >
              ➕ Novo Torneio
            </Button>
          </div>

          {filteredTournaments.length === 0 ? (
            <PanelEmptyCard
              emoji="🏆"
              title="Nenhum campeonato encontrado."
              description="Os campeonatos legados aparecem aqui quando existirem no seu clube."
            />
          ) : (
            filteredTournaments.map((champ) => (
              <Card
                key={champ.id}
                className="overflow-hidden rounded-2xl border border-border/40 bg-card/60 shadow-[0_4px_16px_rgba(0,0,0,0.3)] cursor-pointer transition-all duration-200 hover:border-purple-400/40 hover:shadow-[0_6px_24px_rgba(124,58,237,0.25)] active:scale-[0.99] motion-reduce:transition-none"
                onClick={() => navigate(`/organizer/${champ.id}`)}
              >
                <div className="h-1.5 bg-gradient-to-r from-purple-700 via-purple-500 to-amber-400" />
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2 gap-2">
                    <h3 className="font-bold text-base leading-tight">
                      {champ.name}
                    </h3>
                    <Badge
                      className={`${getStatusColor(champ.status)} text-white border-none text-[10px] rounded-full font-bold`}
                    >
                      {getStatusLabel(champ.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                    {champ.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5" />
                      {champ.modality}
                    </span>
                    {champ.startDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(champ.startDate).toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* TAB: Candidaturas recebidas às oportunidades publicadas (C3) */}
        <TabsContent value="applications" className="space-y-4 animate-fade-in">
          <ReceivedApplicationsPanel isActive={activeTab === "applications"} />
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={!!decisionItem}
        onOpenChange={(open) => !open && setDecisionItem(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {decisionItem?.action === "approved"
                ? "Confirmar Aprovação do Atleta"
                : "Confirmar Recusa da Inscrição"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {decisionItem?.action === "approved" ? (
                <>
                  Deseja aprovar a inscrição de{" "}
                  <strong>{decisionItem?.item.participant?.name}</strong> no
                  evento <strong>"{decisionItem?.item.eventTitle}"</strong>?
                  <br />
                  <br />O atleta receberá uma notificação instantânea e sua vaga
                  será oficializada.
                </>
              ) : (
                <>
                  Deseja recusar a inscrição de{" "}
                  <strong>{decisionItem?.item.participant?.name}</strong> no
                  evento <strong>"{decisionItem?.item.eventTitle}"</strong>?
                  <br />
                  <br />O atleta será notificado de forma cordial e a inscrição
                  será marcada como recusada, mantendo o histórico seguro.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={decisionLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={decisionLoading}
              className={
                decisionItem?.action === "approved"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              }
              onClick={(e) => {
                e.preventDefault()
                handleDecisionConfirm()
              }}
            >
              {decisionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
              ) : null}
              {decisionItem?.action === "approved"
                ? t("events.approveBtn")
                : t("events.rejectBtn")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Tryout Evaluation Modal */}
      <TryoutEvaluationModal
        open={isEvaluationOpen}
        onOpenChange={setIsEvaluationOpen}
        registration={evaluationModalReg}
        currentUserId={user?.id || ""}
      />
    </div>
  )
}
