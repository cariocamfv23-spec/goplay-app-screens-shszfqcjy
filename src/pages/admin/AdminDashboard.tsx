import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Search,
  Shield,
  Users,
  UserCheck,
  Calendar,
  Share2,
  Mail,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Eye,
  Activity,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Lock,
  ShieldAlert,
  Check,
  Loader2,
  Gift,
  ShoppingBag,
  Newspaper,
  Flag,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format } from "date-fns"
import { useAuth } from "@/hooks/use-auth"
import { analyticsService } from "@/services/analytics"
import { profileService, type ProfileRow } from "@/services/profiles"
import {
  moderationService,
  REPORT_REASONS,
  type ReportItem,
  type ReportStatus,
} from "@/services/moderation"
import { supabase } from "@/lib/supabase/client"
import MassEmailManager from "@/components/organizer/MassEmailManager"
import { AdminReferralTestCenter } from "@/components/admin/AdminReferralTestCenter"
import { AdminRewardsManager } from "@/components/admin/AdminRewardsManager"
import AdminStoreManager from "@/components/admin/AdminStoreManager"
import { AdminArenaManager } from "@/components/admin/AdminArenaManager"
import { FoodReportsAdminSection } from "@/components/admin/FoodReportsAdminSection"
import { FlyerAiAdminPanel } from "@/components/admin/FlyerAiAdminPanel"
import { useT } from "@/context/LanguageContext"
import { toast } from "sonner"

export default function AdminDashboard() {
  const { user: authUser, profile: authProfile } = useAuth()
  const { t } = useT()
  const [periodDays, setPeriodDays] = useState<number>(30)
  const [metrics, setMetrics] = useState<any>(null)
  const [metricsLoading, setMetricsLoading] = useState(true)
  const [metricsError, setMetricsError] = useState<string | null>(null)

  const [realProfiles, setRealProfiles] = useState<ProfileRow[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [profilesLoading, setProfilesLoading] = useState(true)

  // Moderation state
  const [reports, setReports] = useState<ReportItem[]>([])
  const [reportsLoading, setReportsLoading] = useState(true)
  const [reportFilter, setReportFilter] =
    useState<"all" | "pending" | "resolved">("all")
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null)

  const isAdmin = Boolean(authProfile?.is_admin)

  // Aba inicial via deep-link (?tab=store), ex.: botão "Cadastrar produto" da Loja
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get("tab") || "metrics"

  // 1. Fetch Real Users from Supabase
  useEffect(() => {
    async function loadUsers() {
      setProfilesLoading(true)
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })

      if (data) {
        setRealProfiles(data as unknown as ProfileRow[])
      }
      setProfilesLoading(false)
    }

    loadUsers()
  }, [])

  // 2. Fetch Real MVP Beta Metrics
  useEffect(() => {
    async function loadMetrics() {
      if (!isAdmin) {
        setMetricsLoading(false)
        return
      }

      setMetricsLoading(true)
      setMetricsError(null)

      const { data, error } = await analyticsService.getMvpMetrics(periodDays)

      if (error) {
        setMetricsError(error.message)
      } else {
        setMetrics(data)
      }
      setMetricsLoading(false)
    }

    loadMetrics()
  }, [isAdmin, periodDays])

  // 3. Fetch Real Reports from Supabase
  const loadReports = useCallback(async () => {
    if (!isAdmin) return
    setReportsLoading(true)
    const { data, error } = await moderationService.listAdminReports()
    if (!error && data) {
      setReports(data)
    }
    setReportsLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (isAdmin) {
      loadReports()
    }
  }, [isAdmin, loadReports])

  const handleUpdateReport = async (reportId: string, status: ReportStatus) => {
    if (!authUser?.id) return
    setUpdatingReportId(reportId)
    const { error } = await moderationService.updateReportStatus(
      reportId,
      status,
      authUser.id,
    )
    setUpdatingReportId(null)

    if (error) {
      toast.error("Erro ao atualizar denúncia: " + error.message)
    } else {
      toast.success(
        status === "resolved"
          ? "Denúncia marcada como resolvida."
          : status === "dismissed"
            ? "Denúncia arquivada/descartada."
            : "Status atualizado.",
      )
      loadReports()
    }
  }

  const filteredReports = reports.filter((r) => {
    if (reportFilter === "all") return true
    if (reportFilter === "pending")
      return r.status === "pending" || r.status === "investigating"
    if (reportFilter === "resolved")
      return r.status === "resolved" || r.status === "dismissed"
    return true
  })

  const filteredUsers = realProfiles.filter((u) => {
    if (!searchQuery) return true
    const term = searchQuery.toLowerCase()
    return (
      (u.full_name || "").toLowerCase().includes(term) ||
      (u.sport || "").toLowerCase().includes(term) ||
      (u.city || "").toLowerCase().includes(term) ||
      (u.account_type || "").toLowerCase().includes(term)
    )
  })

  // Access control check
  if (!isAdmin) {
    return (
      <div className="container max-w-4xl mx-auto py-16 px-4 text-center min-h-[70vh] flex flex-col items-center justify-center">
        <div className="p-4 rounded-full bg-destructive/10 text-destructive mb-4">
          <Lock className="h-10 w-10" />
        </div>
        <h1 className="text-2xl font-bold mb-2">
          Acesso Restrito a Administradores
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          Esta área é reservada para a gestão de métricas do MVP Beta do Goplay
          App. Apenas usuários autenticados com permissão de administrador podem
          visualizar estes relatórios.
        </p>
        <div className="text-xs text-muted-foreground bg-secondary/50 p-3 rounded-lg border border-border/50 max-w-sm">
          Usuário atual:{" "}
          <strong>{authUser?.email || "Visitante não logado"}</strong>
          <br />
          Para testes administrativos, utilize uma conta com privilégios de
          gestão.
        </div>
      </div>
    )
  }

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 space-y-8 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Shield className="h-8 w-8 text-primary" /> {t("admin.title")}
            </h1>
            <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
              Beta Real
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("admin.subtitle")}
          </p>
        </div>
        {/* Period Filter Buttons */}
        <div className="flex items-center gap-2 bg-secondary/40 p-1.5 rounded-xl border border-border/50 self-start md:self-auto">
          <span className="text-xs text-muted-foreground font-semibold px-2">
            Período:
          </span>
          <Button
            size="sm"
            variant={periodDays === 7 ? "default" : "ghost"}
            className="h-8 text-xs font-semibold"
            onClick={() => setPeriodDays(7)}
          >
            Últimos 7 dias
          </Button>
          <Button
            size="sm"
            variant={periodDays === 30 ? "default" : "ghost"}
            className="h-8 text-xs font-semibold"
            onClick={() => setPeriodDays(30)}
          >
            Últimos 30 dias
          </Button>
        </div>
      </div>

      <Tabs defaultValue={initialTab} className="w-full space-y-6">
        <TabsList className="bg-secondary/60 p-1 rounded-xl grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 h-auto w-full gap-1">
          <TabsTrigger
            value="metrics"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center"
          >
            <Activity className="w-4 h-4 shrink-0" />
            <span className="truncate">{t("admin.metricsTab")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="reports"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center"
          >
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{t("admin.moderationTab")}</span>
            {reports.filter((r) => r.status === "pending").length > 0 && (
              <Badge className="ml-1 px-1 py-0 h-4 bg-destructive text-white text-[10px] shrink-0">
                {reports.filter((r) => r.status === "pending").length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="users"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {t("admin.usersTab")} ({realProfiles.length})
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="emails"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-primary"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span className="truncate">E-mails</span>
          </TabsTrigger>
          <TabsTrigger
            value="rewards"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-primary bg-primary/5 border border-primary/20 data-[state=active]:bg-primary/20"
          >
            <Gift className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">Recompensas</span>
          </TabsTrigger>
          <TabsTrigger
            value="referral-tests"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-gold bg-gold/5 border border-gold/20 data-[state=active]:bg-gold/20"
          >
            <Sparkles className="w-4 h-4 text-gold shrink-0" />
            <span className="truncate">MyPoints</span>
          </TabsTrigger>
          <TabsTrigger
            value="store"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-emerald-600 bg-emerald-500/5 border border-emerald-500/20 data-[state=active]:bg-emerald-500/20"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Loja</span>
          </TabsTrigger>
          <TabsTrigger
            value="arena"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-primary bg-primary/5 border border-primary/20 data-[state=active]:bg-primary/20"
          >
            <Newspaper className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">Arena Go</span>
          </TabsTrigger>
          <TabsTrigger
            value="food-editorial"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-orange-600 bg-orange-500/5 border border-orange-500/20 data-[state=active]:bg-orange-500/20"
          >
            <Newspaper className="w-4 h-4 text-orange-600 shrink-0" />
            <span className="truncate">FOOD SPORT</span>
          </TabsTrigger>
          <TabsTrigger
            value="food-reports"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-violet-600 bg-violet-500/5 border border-violet-500/20 data-[state=active]:bg-violet-500/20"
          >
            <Flag className="w-4 h-4 text-violet-600 shrink-0" />
            <span className="truncate">Denúncias Food Sport</span>
          </TabsTrigger>
          <TabsTrigger
            value="flyer-ai"
            className="gap-1.5 text-xs font-semibold py-2 px-2 h-auto justify-center text-fuchsia-600 bg-fuchsia-500/5 border border-fuchsia-500/20 data-[state=active]:bg-fuchsia-500/20"
          >
            <Sparkles className="w-4 h-4 text-fuchsia-600 shrink-0" />
            <span className="truncate">Flyer AI</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="metrics" className="space-y-8 animate-fade-in">
          {metricsError && (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Erro ao carregar métricas analíticas: {metricsError}</span>
            </div>
          )}

          {/* Primary KPI Grid (Data real do banco) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in-up">
            <Card className="border-border/50 shadow-sm bg-card/60 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("admin.totalUsers")}
                </CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metricsLoading
                    ? "..."
                    : (metrics?.totalUsers ?? realProfiles.length)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {metrics?.totalAthletes ?? 0} atletas •{" "}
                  {metrics?.totalClubs ?? 0} clubes •{" "}
                  {metrics?.totalCoaches ?? 0} treinadores
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card/60 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Perfis Completos
                </CardTitle>
                <UserCheck className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-500">
                  {metricsLoading
                    ? "..."
                    : (metrics?.athletesWithCompleteProfile ?? 0)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Atletas com modalidade, cidade e bio/experiência
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card/60 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("admin.totalEvents")}
                </CardTitle>
                <Calendar className="h-4 w-4 text-gold" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metricsLoading ? "..." : (metrics?.totalEvents ?? 0)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {metrics?.eventsInPeriod ?? 0} criados no período selecionado
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card/60 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Taxa de Conversão
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-500">
                  {metricsLoading
                    ? "..."
                    : `${(metrics?.conversionRate ?? 0).toFixed(1)}%`}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Inscrições concluídas / Inícios de inscrição
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Secondary Metrics: Funil e Engajamento */}
          <div className="grid gap-4 md:grid-cols-3 animate-fade-in-up">
            {/* Funil de Inscrições */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" /> Funil de
                  Inscrições
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-border/30">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" /> Visualizações de Eventos
                  </span>
                  <span className="font-bold text-foreground">
                    {metricsLoading ? "..." : (metrics?.eventViewsCount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border/30">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-amber-500" />{" "}
                    Inícios de Inscrição
                  </span>
                  <span className="font-bold text-foreground">
                    {metricsLoading
                      ? "..."
                      : (metrics?.registrationsStartedCount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border/30">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />{" "}
                    Concluídas no Banco
                  </span>
                  <span className="font-bold text-emerald-500">
                    {metricsLoading
                      ? "..."
                      : (metrics?.registrationsCompletedCount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border/30">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />{" "}
                    Aprovadas pelo Clube
                  </span>
                  <span className="font-bold text-blue-500">
                    {metricsLoading
                      ? "..."
                      : (metrics?.registrationsApprovedCount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5 text-destructive" />{" "}
                    Recusadas pelo Clube
                  </span>
                  <span className="font-bold text-destructive">
                    {metricsLoading
                      ? "..."
                      : (metrics?.registrationsRejectedCount ?? 0)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Compartilhamento & Viralidade */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-gold" /> Compartilhamentos
                  (Web Share)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <div>
                    <span className="font-semibold block text-foreground">
                      Passaportes de Atleta
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Links públicos compartilhados
                    </span>
                  </div>
                  <span className="font-bold text-lg text-primary">
                    {metricsLoading
                      ? "..."
                      : (metrics?.profileSharesCount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <div>
                    <span className="font-semibold block text-foreground">
                      Eventos & Peneiras
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Links de eventos divulgados
                    </span>
                  </div>
                  <span className="font-bold text-lg text-primary">
                    {metricsLoading ? "..." : (metrics?.eventSharesCount ?? 0)}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed pt-1">
                  * Registrado quando o usuário aciona o menu nativo do
                  dispositivo ou copia o link oficial.
                </p>
              </CardContent>
            </Card>

            {/* Retenção & Usuários Ativos */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-indigo-500" /> Retenção no
                  Período
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <div>
                    <span className="font-semibold block text-foreground">
                      Usuários Ativos
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Interagiram nos últimos {periodDays} dias
                    </span>
                  </div>
                  <span className="font-bold text-lg text-foreground">
                    {metricsLoading
                      ? "..."
                      : (metrics?.activeUsersInPeriod ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <div>
                    <span className="font-semibold block text-foreground">
                      Usuários Recorrentes
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Cadastrados antes e ativos agora
                    </span>
                  </div>
                  <span className="font-bold text-lg text-emerald-500">
                    {metricsLoading
                      ? "..."
                      : (metrics?.returningUsersCount ?? 0)}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed pt-1">
                  Permite validar se atletas e clubes estão retornando à
                  plataforma após o primeiro cadastro.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Denúncias & Moderação */}
        <TabsContent value="reports" className="space-y-4 animate-fade-in">
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                    {t("admin.moderationTab")} — {t("admin.activeReports")}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Relatório de denúncias enviadas por atletas, clubes e
                    usuários do piloto.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={reportFilter === "all" ? "default" : "outline"}
                    className="h-8 text-xs font-semibold"
                    onClick={() => setReportFilter("all")}
                  >
                    Todas ({reports.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={reportFilter === "pending" ? "default" : "outline"}
                    className="h-8 text-xs font-semibold"
                    onClick={() => setReportFilter("pending")}
                  >
                    Pendentes (
                    {
                      reports.filter(
                        (r) =>
                          r.status === "pending" ||
                          r.status === "investigating",
                      ).length
                    }
                    )
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      reportFilter === "resolved" ? "default" : "outline"
                    }
                    className="h-8 text-xs font-semibold"
                    onClick={() => setReportFilter("resolved")}
                  >
                    Resolvidas (
                    {
                      reports.filter(
                        (r) =>
                          r.status === "resolved" || r.status === "dismissed",
                      ).length
                    }
                    )
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/50 whitespace-nowrap text-xs">
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Tipo / Alvo</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Descrição do Denunciante</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {reportsLoading ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-8 text-muted-foreground"
                        >
                          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                          Carregando denúncias...
                        </TableCell>
                      </TableRow>
                    ) : filteredReports.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-10 text-muted-foreground"
                        >
                          <CheckCircle2 className="w-8 h-8 text-emerald-500/60 mx-auto mb-2" />
                          Nenhuma denúncia encontrada para este filtro. A
                          comunidade está em dia!
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredReports.map((r) => {
                        const reasonObj = REPORT_REASONS.find(
                          (o) => o.value === r.reason,
                        )
                        const isPending =
                          r.status === "pending" || r.status === "investigating"
                        const isMinorAlert = r.reason === "minor_safety"

                        return (
                          <TableRow key={r.id} className="hover:bg-muted/30">
                            <TableCell className="text-muted-foreground whitespace-nowrap">
                              {r.createdAt
                                ? format(
                                    new Date(r.createdAt),
                                    "dd/MM/yyyy HH:mm",
                                  )
                                : "—"}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-semibold capitalize text-foreground">
                                  {r.contentType}
                                </span>
                                {r.reportedUserName ? (
                                  <span className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                                    Alvo: {r.reportedUserName}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground font-mono">
                                    ID: {r.contentId || "Geral"}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] ${
                                    isMinorAlert
                                      ? "border-destructive text-destructive bg-destructive/10"
                                      : "border-amber-500/40 text-amber-500 bg-amber-500/10"
                                  }`}
                                >
                                  {reasonObj?.label || r.reason}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <p className="text-xs text-foreground/90 truncate">
                                {r.description || (
                                  <span className="italic text-muted-foreground">
                                    Sem detalhes adicionais
                                  </span>
                                )}
                              </p>
                              <span className="text-[10px] text-muted-foreground block">
                                Por: {r.reporterName || "Usuário"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={`text-[10px] ${
                                  r.status === "resolved"
                                    ? "bg-emerald-500 text-white"
                                    : r.status === "dismissed"
                                      ? "bg-muted text-muted-foreground"
                                      : "bg-amber-500 text-black font-bold"
                                }`}
                              >
                                {r.status === "resolved"
                                  ? "Resolvida"
                                  : r.status === "dismissed"
                                    ? "Arquivada"
                                    : "Pendente"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              {isPending ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[11px] border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                                    disabled={updatingReportId === r.id}
                                    onClick={() =>
                                      handleUpdateReport(r.id, "resolved")
                                    }
                                  >
                                    <Check className="w-3.5 h-3.5 mr-1" />
                                    Resolver
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 text-[11px] text-muted-foreground hover:text-foreground"
                                    disabled={updatingReportId === r.id}
                                    onClick={() =>
                                      handleUpdateReport(r.id, "dismissed")
                                    }
                                  >
                                    Arquivar
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-[11px] text-muted-foreground"
                                  disabled={updatingReportId === r.id}
                                  onClick={() =>
                                    handleUpdateReport(r.id, "pending")
                                  }
                                >
                                  Reabrir
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: E-mails em Massa */}
        <TabsContent value="emails" className="space-y-4 animate-fade-in">
          <MassEmailManager />
        </TabsContent>

        {/* Tab 5: Recompensas & Marketplace (Etapa 2.4) */}
        <TabsContent value="rewards" className="space-y-4 animate-fade-in">
          <AdminRewardsManager />
        </TabsContent>

        {/* Tab 6: Central de Testes de Notificação MyPoints (Etapa 2.3) */}
        <TabsContent
          value="referral-tests"
          className="space-y-4 animate-fade-in"
        >
          <AdminReferralTestCenter />
        </TabsContent>

        {/* Tab 7: Gestão da Loja (Marketplace Unificado 1.0) */}
        <TabsContent value="store" className="space-y-4 animate-fade-in">
          <AdminStoreManager />
        </TabsContent>

        {/* Tab 8: Gestão Editorial Arena Go (Etapa 3.5-A) */}
        <TabsContent value="arena" className="space-y-4 animate-fade-in">
          <AdminArenaManager />
        </TabsContent>

        {/* Tab 9: Moderação Editorial FOOD SPORT (F3) */}
        <TabsContent
          value="food-editorial"
          className="space-y-4 animate-fade-in"
        >
          <FoodEditorialAdminSection />
        </TabsContent>

        {/* Tab 10: Denúncias FOOD SPORT (F6) */}
        <TabsContent value="food-reports" className="space-y-4 animate-fade-in">
          <FoodReportsAdminSection />
        </TabsContent>

        {/* Tab 11: Flyer AI — métricas do piloto (só-leitura, Etapa D) */}
        <TabsContent value="flyer-ai" className="space-y-4 animate-fade-in">
          <FlyerAiAdminPanel />
        </TabsContent>

        {/* Tab 3: Usuários Registrados */}
        <TabsContent value="users" className="space-y-4 animate-fade-in">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold">
                    {t("admin.usersTab")} — {t("admin.totalUsers")}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Total de {realProfiles.length} perfis persistidos no banco
                    de dados.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar usuário, esporte..."
                    className="pl-9 h-9 text-xs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/50 whitespace-nowrap text-xs">
                    <TableRow>
                      <TableHead>Perfil</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Esporte / Posição</TableHead>
                      <TableHead>Localização</TableHead>
                      <TableHead>Data de Criação</TableHead>
                      <TableHead className="text-right">Ação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {profilesLoading ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-8 text-muted-foreground"
                        >
                          Carregando perfis do Supabase...
                        </TableCell>
                      </TableRow>
                    ) : filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-8 text-muted-foreground"
                        >
                          Nenhum usuário encontrado na busca.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((p) => {
                        const isDemo = p.id.startsWith("11111111-")
                        return (
                          <TableRow
                            key={p.id}
                            className="hover:bg-muted/30 whitespace-nowrap"
                          >
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar className="h-8 w-8 border border-border/50">
                                  <AvatarImage src={p.avatar_url || ""} />
                                  <AvatarFallback>
                                    {(p.full_name || "U")[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                                    {p.full_name || "Sem nome"}
                                    {isDemo && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] px-1 py-0 h-4 bg-muted"
                                      >
                                        Demo
                                      </Badge>
                                    )}
                                    {p.is_admin && (
                                      <Badge className="text-[9px] px-1 py-0 h-4 bg-primary text-white">
                                        Admin
                                      </Badge>
                                    )}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px]">
                                    {p.id.slice(0, 13)}...
                                  </span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className="capitalize text-[10px]"
                              >
                                {p.account_type === "athlete"
                                  ? "Atleta"
                                  : p.account_type === "club"
                                    ? "Clube"
                                    : "Treinador"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {p.sport || "—"}{" "}
                              {p.position ? `• ${p.position}` : ""}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {[p.city, p.state].filter(Boolean).join(", ") ||
                                "—"}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {p.created_at
                                ? format(
                                    new Date(p.created_at),
                                    "dd/MM/yyyy HH:mm",
                                  )
                                : "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() =>
                                  window.open(`/passport/${p.id}`, "_blank")
                                }
                              >
                                Ver Passaporte
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
