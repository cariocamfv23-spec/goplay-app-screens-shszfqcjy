import { useState, useEffect, useCallback } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  arenaService,
  type IngestionStatusSummary,
  type NewsIngestionRun,
  type IngestionRunReport,
  type NewsSource,
  type NewsSourceRun,
} from "@/services/arena"
import { AdminArenaIndicators } from "@/components/admin/AdminArenaIndicators"
import {
  Play,
  RotateCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Layers,
  FileCheck2,
  CopyX,
  FileEdit,
  Rss,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react"

interface IngestionTabProps {
  onIngestionComplete?: () => void
}

export function AdminArenaIngestionTab({
  onIngestionComplete,
}: IngestionTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [statusSummary, setStatusSummary] =
    useState<IngestionStatusSummary | null>(null)
  const [runs, setRuns] = useState<NewsIngestionRun[]>([])
  const [sources, setSources] = useState<NewsSource[]>([])
  const [lastReport, setLastReport] = useState<IngestionRunReport | null>(null)
  const [frequencyHours, setFrequencyHours] = useState<string>("2")
  const [savingFrequency, setSavingFrequency] = useState(false)
  const [updatingSourceId, setUpdatingSourceId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [sourceRuns, setSourceRuns] = useState<NewsSourceRun[]>([])

  const loadData = useCallback(async () => {
    setLoading(true)
    const [statusRes, runsRes, sourcesRes, sourceRunsRes] = await Promise.all([
      arenaService.getIngestionStatus(),
      arenaService.getIngestionRuns(20),
      arenaService.adminListSources(),
      arenaService.getSourceRuns(200),
    ])

    if (statusRes.data) {
      setStatusSummary(statusRes.data)
      setFrequencyHours(String(statusRes.data.ingestion_frequency_hours || 2))
    }

    if (runsRes.data) {
      setRuns(runsRes.data)
    }

    if (sourcesRes.data) {
      setSources(sourcesRes.data)
    }

    if (sourceRunsRes.data) {
      setSourceRuns(sourceRunsRes.data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleTriggerIngestion = async () => {
    setTriggering(true)
    toast({
      title: "Central de Ingestão Acionada",
      description:
        "Consultando feeds RSS ativos, processando dedupe e regras editoriais...",
    })

    const { data, error } = await arenaService.adminTriggerIngestion()
    setTriggering(false)

    if (error || !data) {
      toast({
        title: "Falha na execução",
        description: error || "Não foi possível concluir a ingestão.",
        variant: "destructive",
      })
      return
    }

    setLastReport(data)
    toast({
      title: "Ingestão Concluída com Sucesso!",
      description: `Coletados: ${data.itemsCollected} | Publicados: ${data.itemsPublished} | Rascunhos: ${data.itemsDrafted} | Duplicados: ${data.itemsDuplicated}`,
    })

    void loadData()
    setRefreshKey((k) => k + 1)
    onIngestionComplete?.()
  }

  const handleToggleAutoPublish = async (
    source: NewsSource,
    newAutoPublish: boolean,
  ) => {
    setUpdatingSourceId(source.id)
    const { error } = await arenaService.adminUpdateSource(source.id, {
      auto_publish: newAutoPublish,
    })
    setUpdatingSourceId(null)

    if (error) {
      toast({
        title: "Erro ao atualizar auto-publicação",
        description: error,
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Auto-publicação atualizada",
      description: `${source.name}: ${
        newAutoPublish
          ? "Matérias serão publicadas automaticamente."
          : "Matérias entrarão como rascunho para revisão."
      }`,
    })

    // Atualizar estado local otimista
    setSources((prev) =>
      prev.map((s) =>
        s.id === source.id ? { ...s, auto_publish: newAutoPublish } : s,
      ),
    )
    void loadData()
  }

  const handleToggleActive = async (source: NewsSource, newActive: boolean) => {
    setUpdatingSourceId(source.id)
    const { error } = await arenaService.adminUpdateSource(source.id, {
      is_active: newActive,
    })
    setUpdatingSourceId(null)

    if (error) {
      toast({
        title: "Erro ao alterar status da fonte",
        description: error,
        variant: "destructive",
      })
      return
    }

    toast({
      title: newActive ? "Fonte Ativada" : "Fonte Desativada",
      description: `${source.name} ${
        newActive ? "agora será coletada" : "não será mais coletada"
      }.`,
    })

    setSources((prev) =>
      prev.map((s) =>
        s.id === source.id ? { ...s, is_active: newActive } : s,
      ),
    )
    void loadData()
  }

  const handleUpdateMaxAge = async (source: NewsSource, val: string) => {
    const days = parseInt(val, 10)
    if (isNaN(days) || days <= 0) return
    setUpdatingSourceId(source.id)
    const { error } = await arenaService.adminUpdateSource(source.id, {
      max_age_days: days,
    })
    setUpdatingSourceId(null)

    if (error) {
      toast({
        title: "Erro ao salvar janela de idade",
        description: error,
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Janela de idade atualizada",
      description: `${source.name}: itens até ${days} dias serão aceitos na ingestão.`,
    })
    setSources((prev) =>
      prev.map((s) => (s.id === source.id ? { ...s, max_age_days: days } : s)),
    )
  }

  const handleUpdateFrequency = async (val: string) => {
    const hours = parseInt(val, 10)
    if (isNaN(hours) || hours <= 0) return
    setFrequencyHours(val)
    setSavingFrequency(true)
    const { error } = await arenaService.adminSetIngestionFrequency(hours)
    setSavingFrequency(false)
    if (error) {
      toast({
        title: "Erro ao salvar frequência",
        description: error,
        variant: "destructive",
      })
    } else {
      toast({
        title: "Frequência atualizada",
        description: `Ingestão automática configurada para a cada ${hours} horas.`,
      })
      void loadData()
      setRefreshKey((k) => k + 1)
    }
  }

  const formatDateTime = (iso: string | null | undefined) => {
    if (!iso) return "N/A"
    try {
      const d = new Date(iso)
      return d.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return iso
    }
  }

  return (
    <div className="space-y-6">
      {/* Indicadores editoriais reais (World × Amateur, gênero, modalidade, fontes, pendências) */}
      <AdminArenaIndicators refreshKey={refreshKey} />

      {/* Card de Controle da Central */}
      <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">
                  Central Automática de Ingestão de Notícias
                </CardTitle>
                <Badge
                  variant="outline"
                  className="border-primary/40 text-primary"
                >
                  100% Autônomo
                </Badge>
              </div>
              <CardDescription className="mt-1">
                Coleta contínua de feeds RSS esportivos reais, com deduplicação
                atômica por URL/hash, classificação de modalidades e publicação
                automática de fontes autorizadas.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={loadData}
                disabled={loading || triggering}
                className="gap-2"
              >
                <RotateCw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
                Atualizar Telemetria
              </Button>
              <Button
                size="sm"
                onClick={handleTriggerIngestion}
                disabled={triggering}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                <Play
                  className={`w-4 h-4 fill-current ${
                    triggering ? "animate-pulse" : ""
                  }`}
                />
                {triggering
                  ? "Processando Feeds..."
                  : "Executar Ingestão Agora"}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Métricas Principais */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border bg-background/60 space-y-1">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Fontes Ativas</span>
                <Layers className="w-4 h-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">
                {statusSummary?.active_sources_count ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {statusSummary?.auto_publish_sources_count ?? 0} com
                auto-publicação
              </p>
            </div>

            <div className="p-3 rounded-xl border bg-background/60 space-y-1">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Notícias no Ar</span>
                <FileCheck2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-emerald-500">
                {statusSummary?.total_published_articles ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Publicadas e visíveis na Arena
              </p>
            </div>

            <div className="p-3 rounded-xl border bg-background/60 space-y-1">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Rascunhos / Revisão</span>
                <FileEdit className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-amber-500">
                {statusSummary?.total_draft_articles ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Fontes novas/não autorizadas
              </p>
            </div>

            <div className="p-3 rounded-xl border bg-background/60 space-y-1">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Frequência Automática</span>
                <Clock className="w-4 h-4 text-blue-500" />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <Select
                  value={frequencyHours}
                  onValueChange={handleUpdateFrequency}
                  disabled={savingFrequency}
                >
                  <SelectTrigger className="h-8 text-xs font-semibold">
                    <SelectValue placeholder="A cada..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">A cada 1 hora</SelectItem>
                    <SelectItem value="2">A cada 2 horas</SelectItem>
                    <SelectItem value="4">A cada 4 horas</SelectItem>
                    <SelectItem value="6">A cada 6 horas</SelectItem>
                    <SelectItem value="12">A cada 12 horas</SelectItem>
                    <SelectItem value="24">A cada 24 horas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Agendamento autônomo (padrão: 2h)
              </p>
            </div>
          </div>

          {/* Banner de Último Resultado Manual (se houver) */}
          {lastReport && (
            <div className="p-4 rounded-xl border border-primary/30 bg-primary/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Última Execução Disparada (Nesta Sessão)
                </span>
                <Badge
                  variant="outline"
                  className="text-xs border-primary/40 text-primary"
                >
                  {lastReport.durationMs
                    ? `${lastReport.durationMs}ms`
                    : "Concluído"}
                </Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground block">
                    Fontes OK:
                  </span>
                  <span className="font-semibold text-emerald-500">
                    {lastReport.successfulSources} / {lastReport.totalSources}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">
                    Coletados:
                  </span>
                  <span className="font-semibold">
                    {lastReport.itemsCollected}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">
                    Publicados Auto:
                  </span>
                  <span className="font-semibold text-emerald-500">
                    {lastReport.itemsPublished}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">
                    Rascunhos:
                  </span>
                  <span className="font-semibold text-amber-500">
                    {lastReport.itemsDrafted}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">
                    Duplicados (Dedupe):
                  </span>
                  <span className="font-semibold text-muted-foreground">
                    {lastReport.itemsDuplicated}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Status da última execução registrada */}
          {statusSummary?.last_run_started_at && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-muted/40 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  Última execução do sistema:
                </span>
                <span className="font-medium">
                  {formatDateTime(statusSummary.last_run_started_at)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">
                  Coletadas:{" "}
                  <strong className="text-foreground">
                    {statusSummary.last_run_collected ?? 0}
                  </strong>
                </span>
                <span className="text-muted-foreground">
                  Publicadas:{" "}
                  <strong className="text-emerald-500">
                    {statusSummary.last_run_published ?? 0}
                  </strong>
                </span>
                <Badge
                  variant={
                    statusSummary.last_run_status === "failed"
                      ? "destructive"
                      : "outline"
                  }
                  className="capitalize text-[11px]"
                >
                  {statusSummary.last_run_status || "Concluído"}
                </Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Fontes RSS com alternância de auto-publicação */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Rss className="w-4 h-4 text-primary" />
                Fontes RSS Monitoradas e Regras de Publicação
              </CardTitle>
              <CardDescription>
                Controle individual de auto-publicação: fontes com permissão
                publicam matérias imediatamente; fontes desmarcadas entram como
                rascunho para curadoria.
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {sources.length} fontes
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Carregando fontes...
            </div>
          ) : sources.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Nenhuma fonte cadastrada.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground font-medium text-left">
                    <th className="py-2.5 px-3">Nome da Fonte</th>
                    <th className="py-2.5 px-3">Feed URL</th>
                    <th className="py-2.5 px-3">Janela (dias)</th>
                    <th className="py-2.5 px-3">Última Coleta</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-center">Coletados</th>
                    <th className="py-2.5 px-3 text-center">Importados</th>
                    <th className="py-2.5 px-3 text-center">Duplicados</th>
                    <th className="py-2.5 px-3 text-center">Erros</th>
                    <th className="py-2.5 px-3 text-center">Ativa</th>
                    <th className="py-2.5 px-3 text-center">Auto-Publicar</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sources.map((src) => {
                    const isBusy = updatingSourceId === src.id
                    const isSuccess = src.last_status === "success"
                    const isError = src.last_status === "error"
                    const lastRun = sourceRuns.find(
                      (r) => r.source_name === src.name,
                    )
                    const maxAgeValue = String(src.max_age_days ?? 7)

                    return (
                      <tr
                        key={src.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-semibold text-foreground">
                          {src.name}
                        </td>
                        <td className="py-2.5 px-3 max-w-[260px] truncate text-muted-foreground">
                          {src.feed_url ? (
                            <a
                              href={src.feed_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:underline text-primary"
                            >
                              <span className="truncate">{src.feed_url}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            "Sem URL"
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <Select
                            value={maxAgeValue}
                            onValueChange={(v) => handleUpdateMaxAge(src, v)}
                            disabled={isBusy}
                          >
                            <SelectTrigger
                              className="w-[86px] h-8 text-xs"
                              aria-label={`Janela de idade da fonte ${src.name}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="7">7 dias</SelectItem>
                              <SelectItem value="15">15 dias</SelectItem>
                              <SelectItem value="30">30 dias</SelectItem>
                              <SelectItem value="60">60 dias</SelectItem>
                              <SelectItem value="90">90 dias</SelectItem>
                              <SelectItem value="120">120 dias</SelectItem>
                              <SelectItem value="180">180 dias</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          {formatDateTime(src.last_fetched_at)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {isSuccess && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-emerald-500/40 text-emerald-500"
                            >
                              OK
                            </Badge>
                          )}
                          {isError && (
                            <Badge
                              variant="destructive"
                              className="text-[10px]"
                              title={src.last_error || "Erro"}
                            >
                              Falha
                            </Badge>
                          )}
                          {!isSuccess && !isError && (
                            <Badge variant="outline" className="text-[10px]">
                              Pendente
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <Switch
                            checked={src.is_active}
                            disabled={isBusy}
                            onCheckedChange={(checked) =>
                              handleToggleActive(src, checked)
                            }
                            aria-label={`Ativar fonte ${src.name}`}
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-2 justify-center">
                            <Switch
                              checked={src.auto_publish}
                              disabled={isBusy}
                              onCheckedChange={(checked) =>
                                handleToggleAutoPublish(src, checked)
                              }
                              aria-label={`Auto-publicar para ${src.name}`}
                            />
                            {src.auto_publish ? (
                              <span title="Publicação automática ativada">
                                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                              </span>
                            ) : (
                              <span title="Rascunho obrigatório para curadoria">
                                <ShieldAlert className="w-4 h-4 text-amber-500" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-foreground">
                          {lastRun?.items_found ?? "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-emerald-600">
                          {lastRun?.items_imported ?? "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-amber-600">
                          {lastRun?.items_ignored_duplicates ?? "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-red-600">
                          {lastRun?.error
                            ? 1
                            : lastRun?.status === "success"
                              ? 0
                              : "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Histórico de Ingestões */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">
                Histórico de Execuções e Telemetria
              </CardTitle>
              <CardDescription>
                Auditoria de execuções automáticas e manuais, itens coletados,
                deduplicações e falhas por fonte.
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {runs.length} registros
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Carregando histórico de execuções...
            </div>
          ) : runs.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Nenhuma execução registrada até o momento. Clique em
              &quot;Executar Ingestão Agora&quot; acima.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground font-medium text-left">
                    <th className="py-2.5 px-3">Data/Hora</th>
                    <th className="py-2.5 px-3">Origem</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-center">Fontes</th>
                    <th className="py-2.5 px-3 text-center">Coletados</th>
                    <th className="py-2.5 px-3 text-center">Publicados</th>
                    <th className="py-2.5 px-3 text-center">Rascunhos</th>
                    <th className="py-2.5 px-3 text-center">Duplicados</th>
                    <th className="py-2.5 px-3 text-right">Duração</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {runs.map((run) => {
                    const statusStr = String(run.status)
                    const isSuccess =
                      statusStr === "completed" || statusStr === "success"
                    const isPartial =
                      statusStr === "partial" || statusStr === "partial_error"
                    const isFailed = statusStr === "failed"

                    return (
                      <tr
                        key={run.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                          {formatDateTime(run.started_at)}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono"
                          >
                            {run.triggered_by}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            {isSuccess && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                            {isPartial && (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                            )}
                            {isFailed && (
                              <XCircle className="w-3.5 h-3.5 text-destructive" />
                            )}
                            <span
                              className={`capitalize font-medium ${
                                isSuccess
                                  ? "text-emerald-500"
                                  : isPartial
                                    ? "text-amber-500"
                                    : "text-destructive"
                              }`}
                            >
                              {run.status}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {run.successful_sources}/{run.total_sources}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold">
                          {run.items_collected}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-emerald-500">
                          {run.items_published}
                        </td>
                        <td className="py-2.5 px-3 text-center text-amber-500">
                          {run.items_drafted}
                        </td>
                        <td className="py-2.5 px-3 text-center text-muted-foreground flex items-center justify-center gap-1">
                          <CopyX className="w-3 h-3 text-muted-foreground" />
                          <span>{run.items_duplicated}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-muted-foreground whitespace-nowrap">
                          {run.duration_ms ? `${run.duration_ms}ms` : "-"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
