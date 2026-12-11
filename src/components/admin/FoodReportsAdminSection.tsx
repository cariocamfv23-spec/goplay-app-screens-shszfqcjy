// GOPLAY FOOD SPORT — F6: seção admin "Denúncias Food Sport".
// Lista via food_reports_admin_list (última decisão via lateral join),
// filtros por tipo de conteúdo / motivo / status, consulta ao conteúdo
// denunciado via food_report_content, decisões (aprovar/ocultar/remover/
// restaurar) via food_report_decide com justificativa obrigatória (a RPC
// valida mínimo 3 caracteres) e histórico append-only em food_moderation_log.
// Redecisão permitida em denúncia já decidida (migration 20261213140000 —
// reabrir/reverter; cada redecisão é nova linha do histórico).
// Visual: Roxo Serenity / Dourado Soft / branco e cinza premium, no padrão
// FoodEditorialAdminSection. Convenções: interfaces nomeadas multilinha
// (formatter-proof, 0.0.1349).

import { useCallback, useEffect, useState } from "react"
import {
  Flag,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
  Trash2,
  Check,
  ArchiveRestore,
  History,
  ShieldAlert,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  FOOD_REPORT_REASONS,
  FOOD_REPORT_REASON_LABELS,
  decideFoodReport,
  fetchFoodReportContent,
  fetchFoodReportHistory,
  listFoodReportsAdmin,
  type FoodModerationAction,
  type FoodModerationLogEntry,
  type FoodReportAdminRow,
  type FoodReportContentType,
  type FoodReportReason,
  type FoodReportStatus,
} from "@/services/food-moderation"

const SERENITY = "#7C6FD9"
const GOLD = "#D9B36A"

const CONTENT_TYPE_LABELS: Record<FoodReportContentType, string> = {
  post: "Publicação",
  comment: "Comentário",
  editorial: "Editorial",
}

const STATUS_LABELS: Record<FoodReportStatus, string> = {
  pendente: "Pendente",
  em_analise: "Em análise",
  resolvida: "Resolvida",
  descartada: "Descartada",
}

const STATUS_STYLES: Record<FoodReportStatus, string> = {
  pendente: "bg-[#7C6FD9]/10 text-[#7C6FD9] border-[#7C6FD9]/30",
  em_analise: "bg-[#D9B36A]/15 text-[#8a6d2f] border-[#D9B36A]/40",
  resolvida: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
  descartada: "bg-muted text-muted-foreground border-border/50",
}

const ACTION_LABELS: Record<FoodModerationAction, string> = {
  aprovar: "Aprovado",
  ocultar: "Ocultado",
  remover: "Removido",
  descartar: "Descartada (sem procedência)",
  restaurar: "Restaurado",
}

function fmtDateTime(v: string | null): string {
  if (!v) return "—"
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return "—"
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}

interface DecisionPanelState {
  action: FoodModerationAction
  justification: string
}

const EMPTY_DECISION: DecisionPanelState = {
  action: "aprovar",
  justification: "",
}

export function FoodReportsAdminSection() {
  const { toast } = useToast()
  const [reports, setReports] = useState<FoodReportAdminRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<"all" | FoodReportContentType>(
    "all",
  )
  const [reasonFilter, setReasonFilter] = useState<"all" | FoodReportReason>(
    "all",
  )
  const [statusFilter, setStatusFilter] = useState<"all" | FoodReportStatus>(
    "all",
  )
  const [busyId, setBusyId] = useState<string | null>(null)
  const [decisionBy, setDecisionBy] =
    useState<Record<string, DecisionPanelState>>({})
  const [contentBy, setContentBy] = useState<Record<string, {
    loading: boolean
    text: string | null
    error: string | null
  }>>({})
  const [historyBy, setHistoryBy] = useState<Record<string, {
    loading: boolean
    entries: FoodModerationLogEntry[]
    error: string | null
  }>>({})

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await listFoodReportsAdmin()
    if (result.ok) {
      setReports(result.reports)
    } else {
      setError(result.error ?? "Não foi possível carregar as denúncias.")
      setReports([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visiveis = reports.filter((r) => {
    if (typeFilter !== "all" && r.content_type !== typeFilter) return false
    if (reasonFilter !== "all" && r.reason !== reasonFilter) return false
    if (statusFilter !== "all" && r.status !== statusFilter) return false
    return true
  })

  const counters = {
    total: reports.length,
    pendentes: reports.filter((r) => r.status === "pendente").length,
    emAnalise: reports.filter((r) => r.status === "em_analise").length,
  }

  function setDecision(id: string, patch: Partial<DecisionPanelState>) {
    setDecisionBy((prev) => ({
      ...prev,
      [id]: { ...EMPTY_DECISION, ...(prev[id] ?? {}), ...patch },
    }))
  }

  const loadContent = useCallback(async (report: FoodReportAdminRow) => {
    setContentBy((prev) => ({
      ...prev,
      [report.id]: { loading: true, text: null, error: null },
    }))
    const result = await fetchFoodReportContent(
      report.content_id,
      report.content_type,
    )
    setContentBy((prev) => ({
      ...prev,
      [report.id]:
        result.ok && result.content
          ? { loading: false, text: result.content.content, error: null }
          : {
              loading: false,
              text: null,
              error: result.error ?? "Não foi possível carregar o conteúdo.",
            },
    }))
  }, [])

  const loadHistory = useCallback(async (reportId: string) => {
    setHistoryBy((prev) => ({
      ...prev,
      [reportId]: { loading: true, entries: [], error: null },
    }))
    const result = await fetchFoodReportHistory(reportId)
    setHistoryBy((prev) => ({
      ...prev,
      [reportId]: result.ok
        ? { loading: false, entries: result.entries, error: null }
        : {
            loading: false,
            entries: [],
            error: result.error ?? "Não foi possível carregar o histórico.",
          },
    }))
  }, [])

  function toggleDetails(report: FoodReportAdminRow) {
    const isOpen = contentBy[report.id] !== undefined
    if (isOpen) {
      setContentBy((prev) => {
        const next = { ...prev }
        delete next[report.id]
        return next
      })
      setHistoryBy((prev) => {
        const next = { ...prev }
        delete next[report.id]
        return next
      })
      setDecisionBy((prev) => {
        const next = { ...prev }
        delete next[report.id]
        return next
      })
      return
    }
    void loadContent(report)
    void loadHistory(report.id)
    setDecision(report.id, EMPTY_DECISION)
  }

  const decide = useCallback(
    async (report: FoodReportAdminRow, action: FoodModerationAction) => {
      const panel = decisionBy[report.id] ?? EMPTY_DECISION
      const justification = (panel.justification ?? "").trim()
      if (justification.length < 3) {
        toast({
          title: "Justificativa obrigatória",
          description:
            "Descreva o motivo da decisão (mínimo 3 caracteres) antes de registrar.",
          variant: "destructive",
        })
        return
      }
      setBusyId(report.id)
      const result = await decideFoodReport(report.id, action, justification)
      setBusyId(null)
      if (result.ok) {
        toast({
          title: "Decisão registrada",
          description:
            "A ação foi aplicada ao conteúdo e gravada no histórico permanente.",
        })
        setDecisionBy((prev) => {
          const next = { ...prev }
          delete next[report.id]
          return next
        })
        await load()
        await loadHistory(report.id)
      } else {
        toast({
          title: "Não foi possível registrar a decisão",
          description: result.error ?? "Tente novamente em instantes.",
          variant: "destructive",
        })
      }
    },
    [decisionBy, load, loadHistory, toast],
  )

  const pendingCount = counters.pendentes + counters.emAnalise

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | FoodReportStatus)}
        >
          <SelectTrigger
            className="h-9 text-xs rounded-full bg-secondary/40 border-border/40 w-[150px]"
            aria-label="Filtrar por status da denúncia"
          >
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Todos os status
            </SelectItem>
            {(Object.keys(STATUS_LABELS) as FoodReportStatus[]).map((s) => (
              <SelectItem key={s} value={s} className="text-xs">
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={typeFilter}
          onValueChange={(v) =>
            setTypeFilter(v as "all" | FoodReportContentType)
          }
        >
          <SelectTrigger
            className="h-9 text-xs rounded-full bg-secondary/40 border-border/40 w-[160px]"
            aria-label="Filtrar por tipo de conteúdo"
          >
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Todos os tipos
            </SelectItem>
            {(Object.keys(CONTENT_TYPE_LABELS) as FoodReportContentType[]).map(
              (t) => (
                <SelectItem key={t} value={t} className="text-xs">
                  {CONTENT_TYPE_LABELS[t]}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
        <Select
          value={reasonFilter}
          onValueChange={(v) => setReasonFilter(v as "all" | FoodReportReason)}
        >
          <SelectTrigger
            className="h-9 text-xs rounded-full bg-secondary/40 border-border/40 w-[200px]"
            aria-label="Filtrar por motivo da denúncia"
          >
            <SelectValue placeholder="Motivo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Todos os motivos
            </SelectItem>
            {FOOD_REPORT_REASONS.map((r) => (
              <SelectItem key={r} value={r} className="text-xs">
                {FOOD_REPORT_REASON_LABELS[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
          />
          Atualizar
        </Button>
        {pendingCount > 0 && (
          <Badge
            variant="outline"
            className="text-[10px] rounded-full border-[#7C6FD9]/40 bg-[#7C6FD9]/10 text-[#7C6FD9]"
          >
            {pendingCount} aguardando análise
          </Badge>
        )}
      </div>

      {loading && (
        <div className="space-y-3" aria-busy="true" aria-live="polite">
          <span className="sr-only">Carregando denúncias FOOD SPORT...</span>
          {[0, 1, 2].map((i) => (
            <Card key={i} className="rounded-2xl">
              <CardContent className="p-4 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="border-destructive/30">
          <CardContent className="p-6 text-center space-y-2">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => void load()}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && visiveis.length === 0 && (
        <div className="text-center py-10 text-muted-foreground text-sm flex flex-col items-center border rounded-2xl border-dashed">
          <Flag className="w-10 h-10 opacity-20 mb-2" />
          <p>Nenhuma denúncia FOOD SPORT com estes filtros.</p>
        </div>
      )}

      {!loading && !error && visiveis.length > 0 && (
        <div className="space-y-3">
          {visiveis.map((report) => {
            const decision = decisionBy[report.id] ?? EMPTY_DECISION
            const content = contentBy[report.id]
            const history = historyBy[report.id]
            const aberta =
              report.status === "pendente" || report.status === "em_analise"
            return (
              <Card key={report.id} className="rounded-2xl">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${STATUS_STYLES[report.status]}`}
                    >
                      {STATUS_LABELS[report.status]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-secondary/40"
                    >
                      {CONTENT_TYPE_LABELS[report.content_type]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-[#D9B36A]/10 text-[#8a6d2f] border-[#D9B36A]/30"
                    >
                      {FOOD_REPORT_REASON_LABELS[report.reason]}
                    </Badge>
                  </div>
                  <CardTitle className="text-sm font-bold leading-snug pt-1 flex items-center gap-1.5">
                    <ShieldAlert
                      className="w-4 h-4 shrink-0"
                      style={{ color: SERENITY }}
                    />
                    Denúncia de{" "}
                    {CONTENT_TYPE_LABELS[report.content_type].toLowerCase()} —{" "}
                    {FOOD_REPORT_REASON_LABELS[report.reason]}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {report.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Descrição do denunciante: “{report.description}”
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>Denunciante: {report.reporter_name}</span>
                    <span>Enviada: {fmtDateTime(report.created_at)}</span>
                    <span>Decidida: {fmtDateTime(report.resolved_at)}</span>
                  </div>
                  {report.action && (
                    <p className="text-[11px] text-muted-foreground">
                      Última decisão:{" "}
                      <span className="font-semibold text-foreground">
                        {ACTION_LABELS[report.action]}
                      </span>
                      {report.justification && (
                        <span> — “{report.justification}”</span>
                      )}
                    </p>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full text-xs"
                    onClick={() => toggleDetails(report)}
                    aria-expanded={content !== undefined}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1.5" />
                    {content !== undefined
                      ? "Fechar detalhes"
                      : "Ver conteúdo e histórico"}
                  </Button>

                  {content !== undefined && (
                    <div className="space-y-2 pt-2 border-t border-border/40">
                      {content.loading && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Carregando conteúdo denunciado...
                        </div>
                      )}
                      {!content.loading && content.error && (
                        <p className="text-xs text-destructive">
                          {content.error}
                        </p>
                      )}
                      {!content.loading && content.text && (
                        <blockquote
                          className="text-xs leading-relaxed rounded-xl p-3 border"
                          style={{
                            borderColor: `${GOLD}55`,
                            background: `${SERENITY}0d`,
                          }}
                        >
                          {content.text}
                        </blockquote>
                      )}

                      {history?.loading && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Carregando histórico de moderação...
                        </div>
                      )}
                      {history && !history.loading && history.error && (
                        <p className="text-xs text-destructive">
                          {history.error}
                        </p>
                      )}
                      {history &&
                        !history.loading &&
                        !history.error &&
                        history.entries.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                              <History className="w-3.5 h-3.5" />
                              Histórico de moderação ({history.entries.length})
                            </p>
                            <ul className="space-y-1.5">
                              {history.entries.map((entry) => (
                                <li
                                  key={entry.id}
                                  className="text-[11px] rounded-lg bg-muted/50 px-2.5 py-1.5"
                                >
                                  <span className="font-semibold">
                                    {ACTION_LABELS[entry.action]}
                                  </span>{" "}
                                  — {fmtDateTime(entry.created_at)}
                                  {entry.admin_name && (
                                    <span> • por {entry.admin_name}</span>
                                  )}
                                  <span className="block text-muted-foreground">
                                    “{entry.justification}”
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      {history &&
                        !history.loading &&
                        !history.error &&
                        history.entries.length === 0 && (
                          <p className="text-[11px] text-muted-foreground">
                            Sem decisões registradas ainda.
                          </p>
                        )}
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`food-report-just-${report.id}`}
                        className="text-[11px]"
                      >
                        Justificativa da decisão (obrigatória, mín. 3
                        caracteres)
                      </Label>
                      <Textarea
                        id={`food-report-just-${report.id}`}
                        value={decision.justification}
                        onChange={(e) =>
                          setDecision(report.id, {
                            justification: e.target.value,
                          })
                        }
                        rows={2}
                        className="text-xs"
                        maxLength={1000}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="rounded-full bg-green-600 hover:bg-green-700 text-white"
                        disabled={busyId === report.id}
                        onClick={() => void decide(report, "aprovar")}
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full border-[#D9B36A]/50 text-[#8a6d2f] hover:bg-[#D9B36A]/10"
                        disabled={busyId === report.id}
                        onClick={() => void decide(report, "ocultar")}
                      >
                        <EyeOff className="w-3.5 h-3.5 mr-1" />
                        Ocultar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full text-red-600 border-red-500/30 hover:bg-red-500/10"
                        disabled={busyId === report.id}
                        onClick={() => void decide(report, "remover")}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Remover
                      </Button>
                      {!aberta ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full border-[#7C6FD9]/40 text-[#7C6FD9] hover:bg-[#7C6FD9]/10"
                          disabled={busyId === report.id}
                          onClick={() => void decide(report, "restaurar")}
                        >
                          <ArchiveRestore className="w-3.5 h-3.5 mr-1" />
                          Reabrir / Restaurar
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-full"
                          disabled={busyId === report.id}
                          onClick={() => void decide(report, "descartar")}
                        >
                          Descartar denúncia
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
