import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flag,
  Gavel,
  History,
  PauseCircle,
  RefreshCw,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react"

// ---------------------------------------------------------------------------
// Tipos nomeados multilinha (formatter-proof — a plataforma re-achata tipos
// inline e quebra o bundle; nunca usar tipo inline achatado aqui)
// ---------------------------------------------------------------------------
interface SportMatchAdminStats {
  equipes_aguardando: number
  equipes_verificadas: number
  equipes_rejeitadas: number
  equipes_suspensas: number
  equipes_ativas: number
  atletas_ativos: number
  atletas_pausados: number
  interesses_enviados: number
  interesses_aceitos: number
  interesses_recusados: number
  denuncias_abertas: number
  denuncias_total: number
  reincidentes: number
}

interface SportTeamSeekingRow {
  id: string
  owner_id: string
  team_name: string
  sport: string
  position_sought: string
  position_other: string | null
  category: string | null
  state: string | null
  city: string | null
  status: string
  verification_state: string
  review_justification: string | null
  correction_requested: string | null
  created_at: string
  updated_at: string
  expires_at: string | null
}

interface SportListingReportRow {
  id: string
  reporter_id: string
  entity_type: string
  entity_id: string
  reason: string
  details: string | null
  status: string
  resolution_note: string | null
  created_at: string
}

interface SportSeekingHistoryRow {
  id: string
  entity_type: string
  entity_id: string
  action: string
  previous_state: string | null
  new_state: string | null
  performed_by: string | null
  justification: string | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Constantes de visual (Roxo Serenity + Dourado Soft) e de domínio
// ---------------------------------------------------------------------------
const PURPLE = "#7C6BAF"
const GOLD = "#C9A45C"

const VERIFICATION_LABELS: Record<string, string> = {
  aguardando_verificacao: "Aguardando verificação",
  verificada: "Verificada",
  rejeitada: "Rejeitada",
  suspensa: "Suspensa",
}

const VERIFICATION_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> =
  {
    aguardando_verificacao: "secondary",
    verificada: "default",
    rejeitada: "destructive",
    suspensa: "outline",
  }

const STATUS_LABELS: Record<string, string> = {
  ativa: "Ativa",
  pausada: "Pausada",
  encerrada: "Encerrada",
  expirada: "Expirada",
}

const ACTION_LABELS: Record<string, string> = {
  verificar: "Verificada",
  rejeitar: "Rejeitada",
  suspender: "Suspensa",
  reativar: "Reativada",
  solicitar_correcao: "Correção solicitada",
  denuncia_em_analise: "Denúncia em análise",
  denuncia_resolvida: "Denúncia resolvida",
  denuncia_descartada: "Denúncia descartada",
}

const REPORT_REASON_LABELS: Record<string, string> = {
  anuncio_falso: "Anúncio falso",
  discriminacao: "Discriminação",
  fraude: "Fraude",
  assedio: "Assédio",
  informacao_enganosa: "Informação enganosa",
  outro: "Outro",
}

const REPORT_STATUS_LABELS: Record<string, string> = {
  aberta: "Aberta",
  em_analise: "Em análise",
  resolvida: "Resolvida",
  descartada: "Descartada",
}

// ---------------------------------------------------------------------------
// Subcomponentes visuais pequenos
// ---------------------------------------------------------------------------
function StatChip({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent?: boolean
}) {
  return (
    <div
      className="rounded-xl border px-3 py-2 flex flex-col items-center justify-center min-w-[92px]"
      style={{
        borderColor: accent ? GOLD : PURPLE,
        backgroundColor: accent ? `${GOLD}14` : `${PURPLE}0D`,
      }}
    >
      <span
        className="text-xl font-bold tabular-nums"
        style={{ color: accent ? GOLD : PURPLE }}
      >
        {value}
      </span>
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground text-center leading-tight mt-0.5">
        {label}
      </span>
    </div>
  )
}

// formatter-proof: interface nomeada multilinha (tipo inline é re-achatado
// pelo formatter da plataforma e quebra o bundle com TS1005)
interface RpcDecisionPayload {
  ok?: boolean
  error?: string
}

interface DecisionDialogState {
  open: boolean
  entityId: string | null
  teamName: string
  action: string | null
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export default function MatchModerationAdminTab() {
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [stats, setStats] = useState<SportMatchAdminStats | null>(null)
  const [seekings, setSeekings] = useState<SportTeamSeekingRow[]>([])
  const [reports, setReports] = useState<SportListingReportRow[]>([])
  const [history, setHistory] = useState<SportSeekingHistoryRow[]>([])
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [decision, setDecision] = useState<DecisionDialogState>({
    open: false,
    entityId: null,
    teamName: "",
    action: null,
  })
  const [justification, setJustification] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // 1) O usuário atual é admin?
      const adminRpc = await supabase.rpc("is_current_user_admin")
      const adminFlag = adminRpc.data === true
      setIsAdmin(adminFlag)

      if (!adminFlag) {
        setStats(null)
        setSeekings([])
        setReports([])
        setHistory([])
        return
      }

      // 2) Indicadores reais (RPC SECURITY DEFINER — zeros verdadeiros)
      const statsRes = await supabase.rpc("sport_match_admin_stats")
      if (statsRes.error) throw statsRes.error
      setStats(statsRes.data as SportMatchAdminStats)

      // 3) Anúncios de equipes (RLS admin: vê todos)
      const seekRes = await supabase
        .from("sport_team_seekings")
        .select(
          "id, owner_id, team_name, sport, position_sought, position_other, category, state, city, status, verification_state, review_justification, correction_requested, created_at, updated_at, expires_at",
        )
        .order("created_at", { ascending: false })
        .limit(200)
      if (seekRes.error) throw seekRes.error
      setSeekings((seekRes.data ?? []) as SportTeamSeekingRow[])

      // 4) Denúncias (RLS admin: vê todas)
      const repRes = await supabase
        .from("sport_listing_reports")
        .select(
          "id, reporter_id, entity_type, entity_id, reason, details, status, resolution_note, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(100)
      if (repRes.error) throw repRes.error
      setReports((repRes.data ?? []) as SportListingReportRow[])

      // 5) Histórico de decisões (RLS admin-only)
      const histRes = await supabase
        .from("sport_seeking_history")
        .select(
          "id, entity_type, entity_id, action, previous_state, new_state, performed_by, justification, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(150)
      if (histRes.error) throw histRes.error
      setHistory((histRes.data ?? []) as SportSeekingHistoryRow[])
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erro ao carregar dados."
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredSeekings = useMemo(() => {
    if (statusFilter === "all") return seekings
    if (statusFilter === "aguardando") {
      return seekings.filter(
        (s) => s.verification_state === "aguardando_verificacao",
      )
    }
    return seekings.filter((s) => s.verification_state === statusFilter)
  }, [seekings, statusFilter])

  const openDecision = useCallback(
    (entityId: string, teamName: string, action: string) => {
      setActionError(null)
      setJustification("")
      setDecision({ open: true, entityId, teamName, action })
    },
    [],
  )

  const handleConfirm = useCallback(async () => {
    if (!decision.entityId || !decision.action) return
    setSubmitting(true)
    setActionError(null)
    try {
      const { data, error: rpcError } = await supabase.rpc(
        "seeking_admin_decide",
        {
          p_entity_type: "team_seeking",
          p_entity_id: decision.entityId,
          p_action: decision.action,
          p_justification: justification.trim() || null,
        },
      )
      if (rpcError) throw rpcError
      const payload = data as RpcDecisionPayload
      if (!payload?.ok) {
        throw new Error(payload?.error || "Decisão não registrada.")
      }
      setDecision({ open: false, entityId: null, teamName: "", action: null })
      setJustification("")
      await fetchData()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erro ao registrar decisão."
      setActionError(msg)
    } finally {
      setSubmitting(false)
    }
  }, [decision, justification, fetchData])

  const needsJustification =
    decision.action === "rejeitar" ||
    decision.action === "suspender" ||
    decision.action === "solicitar_correcao"
  const canConfirm = !needsJustification || justification.trim().length >= 10

  if (!loading && !isAdmin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" style={{ color: PURPLE }} />
            Moderação do Goplay Match
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Acesso restrito à administração.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" style={{ color: PURPLE }} />
            Moderação do Goplay Match
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={fetchData}>
            <RefreshCw className="w-4 h-4 mr-1" /> Tentar novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <TooltipProvider>
      <div className="space-y-5">
        {/* ----------------------------------------------------------------- */}
        {/* INDICADORES REAIS                                                  */}
        {/* ----------------------------------------------------------------- */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="w-5 h-5" style={{ color: PURPLE }} />
              Indicadores Goplay Match
              <span
                className="text-[10px] font-medium px-2 py-0.5 rounded-full border"
                style={{
                  color: GOLD,
                  borderColor: GOLD,
                  backgroundColor: `${GOLD}14`,
                }}
              >
                dados reais do banco
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              <StatChip
                label="Equipes aguardando"
                value={stats?.equipes_aguardando ?? 0}
                accent
              />
              <StatChip
                label="Equipes verificadas"
                value={stats?.equipes_verificadas ?? 0}
              />
              <StatChip
                label="Equipes rejeitadas"
                value={stats?.equipes_rejeitadas ?? 0}
              />
              <StatChip
                label="Equipes suspensas"
                value={stats?.equipes_suspensas ?? 0}
              />
              <StatChip
                label="Equipes ativas"
                value={stats?.equipes_ativas ?? 0}
              />
              <StatChip
                label="Atletas ativos"
                value={stats?.atletas_ativos ?? 0}
              />
              <StatChip
                label="Atletas pausados"
                value={stats?.atletas_pausados ?? 0}
              />
              <StatChip
                label="Interesses enviados"
                value={stats?.interesses_enviados ?? 0}
              />
              <StatChip
                label="Interesses aceitos"
                value={stats?.interesses_aceitos ?? 0}
              />
              <StatChip
                label="Interesses recusados"
                value={stats?.interesses_recusados ?? 0}
              />
              <StatChip
                label="Denúncias abertas"
                value={stats?.denuncias_abertas ?? 0}
                accent
              />
              <StatChip
                label="Denúncias total"
                value={stats?.denuncias_total ?? 0}
              />
              <StatChip
                label="Equipes reincidentes"
                value={stats?.reincidentes ?? 0}
              />
            </div>
          </CardContent>
        </Card>

        {/* ----------------------------------------------------------------- */}
        {/* FILA DE ANÚNCIOS DE EQUIPES                                        */}
        {/* ----------------------------------------------------------------- */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="w-5 h-5" style={{ color: PURPLE }} />
              Anúncios de equipes
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[200px] h-9">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="aguardando">
                    Aguardando verificação
                  </SelectItem>
                  <SelectItem value="verificada">Verificadas</SelectItem>
                  <SelectItem value="rejeitada">Rejeitadas</SelectItem>
                  <SelectItem value="suspensa">Suspensas</SelectItem>
                </SelectContent>
              </Select>
              <Button
                size="sm"
                variant="outline"
                onClick={fetchData}
                aria-label="Recarregar listas"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {filteredSeekings.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhum anúncio encontrado para este filtro.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipe</TableHead>
                      <TableHead>Modalidade / Posição</TableHead>
                      <TableHead>Região</TableHead>
                      <TableHead>Verificação</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSeekings.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <div className="font-medium">{s.team_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(s.created_at).toLocaleDateString("pt-BR")}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{s.sport}</div>
                          <div className="text-xs text-muted-foreground">
                            {s.position_sought === "outro"
                              ? s.position_other || "Outra posição"
                              : s.position_sought}
                            {s.category ? ` · ${s.category}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {[s.city, s.state].filter(Boolean).join(" / ") || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              VERIFICATION_VARIANTS[s.verification_state] ??
                              "outline"
                            }
                          >
                            {VERIFICATION_LABELS[s.verification_state] ??
                              s.verification_state}
                          </Badge>
                          {s.correction_requested && (
                            <p className="text-xs text-muted-foreground mt-1 max-w-[220px] truncate">
                              Correção: {s.correction_requested}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {STATUS_LABELS[s.status] ?? s.status}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            {s.verification_state !== "verificada" && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    aria-label={`Aprovar anúncio de ${s.team_name}`}
                                    onClick={() =>
                                      openDecision(
                                        s.id,
                                        s.team_name,
                                        "verificar",
                                      )
                                    }
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Aprovar</TooltipContent>
                              </Tooltip>
                            )}
                            {s.verification_state !== "rejeitada" && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    aria-label={`Rejeitar anúncio de ${s.team_name}`}
                                    onClick={() =>
                                      openDecision(
                                        s.id,
                                        s.team_name,
                                        "rejeitar",
                                      )
                                    }
                                  >
                                    <XCircle className="w-4 h-4 text-red-600" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Rejeitar</TooltipContent>
                              </Tooltip>
                            )}
                            {s.verification_state !== "suspensa" && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    aria-label={`Suspender anúncio de ${s.team_name}`}
                                    onClick={() =>
                                      openDecision(
                                        s.id,
                                        s.team_name,
                                        "suspender",
                                      )
                                    }
                                  >
                                    <PauseCircle className="w-4 h-4 text-amber-600" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Suspender</TooltipContent>
                              </Tooltip>
                            )}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  aria-label={`Solicitar correção do anúncio de ${s.team_name}`}
                                  onClick={() =>
                                    openDecision(
                                      s.id,
                                      s.team_name,
                                      "solicitar_correcao",
                                    )
                                  }
                                >
                                  <Flag className="w-4 h-4 text-sky-600" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                Solicitar correção
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ----------------------------------------------------------------- */}
        {/* DENÚNCIAS                                                          */}
        {/* ----------------------------------------------------------------- */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="w-5 h-5" style={{ color: GOLD }} />
              Denúncias de anúncios
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhuma denúncia registrada.
              </p>
            ) : (
              <div className="space-y-2">
                {reports.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border px-3 py-2 flex flex-wrap items-center gap-2 justify-between"
                    style={{ borderColor: `${PURPLE}33` }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium">
                        {REPORT_REASON_LABELS[r.reason] ?? r.reason}
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          ·{" "}
                          {r.entity_type === "team_seeking"
                            ? "anúncio de equipe"
                            : "procura de atleta"}
                        </span>
                      </div>
                      {r.details && (
                        <p className="text-xs text-muted-foreground truncate max-w-[420px]">
                          {r.details}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          r.status === "aberta" ? "destructive" : "secondary"
                        }
                      >
                        {REPORT_STATUS_LABELS[r.status] ?? r.status}
                      </Badge>
                      {r.status === "aberta" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await supabase.rpc("report_resolve", {
                                p_report_id: r.id,
                                p_status: "em_analise",
                              })
                              fetchData()
                            }}
                          >
                            Em análise
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await supabase.rpc("report_resolve", {
                                p_report_id: r.id,
                                p_status: "resolvida",
                              })
                              fetchData()
                            }}
                          >
                            Resolver
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ----------------------------------------------------------------- */}
        {/* HISTÓRICO DE DECISÕES                                              */}
        {/* ----------------------------------------------------------------- */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="w-5 h-5" style={{ color: PURPLE }} />
              Histórico de decisões
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhuma decisão registrada.
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border px-3 py-2 flex flex-wrap items-center gap-2 justify-between"
                    style={{ borderColor: `${GOLD}33` }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium flex items-center gap-1.5">
                        <Gavel
                          className="w-3.5 h-3.5"
                          style={{ color: GOLD }}
                        />
                        {ACTION_LABELS[h.action] ?? h.action}
                        <span className="text-muted-foreground font-normal">
                          ·{" "}
                          {h.entity_type === "team_seeking"
                            ? "anúncio de equipe"
                            : h.entity_type === "athlete_seeking"
                              ? "procura de atleta"
                              : h.entity_type}
                        </span>
                      </div>
                      {h.justification && (
                        <p className="text-xs text-muted-foreground truncate max-w-[420px]">
                          Justificativa: {h.justification}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(h.created_at).toLocaleString("pt-BR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ----------------------------------------------------------------- */}
        {/* DIÁLOGO DE DECISÃO                                                 */}
        {/* ----------------------------------------------------------------- */}
        <Dialog
          open={decision.open}
          onOpenChange={(open) => setDecision((d) => ({ ...d, open }))}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {decision.action === "verificar" && "Aprovar anúncio"}
                {decision.action === "rejeitar" && "Rejeitar anúncio"}
                {decision.action === "suspender" && "Suspender anúncio"}
                {decision.action === "solicitar_correcao" &&
                  "Solicitar correção"}
              </DialogTitle>
              <DialogDescription>
                {decision.teamName
                  ? `Anúncio de ${decision.teamName}. A decisão será registrada no histórico.`
                  : "A decisão será registrada no histórico."}
              </DialogDescription>
            </DialogHeader>
            {needsJustification && (
              <div className="space-y-1.5 py-2">
                <Label htmlFor="match-decision-justification">
                  Justificativa (mínimo 10 caracteres)
                </Label>
                <Textarea
                  id="match-decision-justification"
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  rows={3}
                  placeholder="Ex: dados de contato divergentes do anúncio."
                />
              </div>
            )}
            {actionError && (
              <p className="text-sm text-destructive">{actionError}</p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() =>
                  setDecision({
                    open: false,
                    entityId: null,
                    teamName: "",
                    action: null,
                  })
                }
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={submitting || !canConfirm}
                style={{ backgroundColor: PURPLE, color: "#fff" }}
              >
                {submitting ? "Registrando..." : "Confirmar decisão"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}
