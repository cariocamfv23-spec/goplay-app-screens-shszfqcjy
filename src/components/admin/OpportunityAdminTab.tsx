// Central de Oportunidades — Fase C1 — aba administrativa.
// Nova aba dentro do painel admin existente (AdminArenaManager), sem segundo
// painel. Indicadores REAIS via RPC opportunity_admin_stats (zeros verdadeiros,
// sem dados demonstrativos). Ações exclusivamente admin, server-side via RPCs.
import { useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import {
  OPPORTUNITY_LEVEL_LABELS,
  OPPORTUNITY_SPORT_OPTIONS,
  OPPORTUNITY_STATUS_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  opportunityService,
  type OpportunityAdminStats,
  type OpportunityStatus,
  type SportOpportunity,
} from "@/services/opportunities"

interface StatusFilterOption {
  value: string
  label: string
}

const STATUS_FILTERS: StatusFilterOption[] = [
  { value: "todos", label: "Todos" },
  { value: "aguardando_verificacao", label: "Aguardando verificação" },
  { value: "em_analise", label: "Em análise" },
  { value: "verificada", label: "Verificadas" },
  { value: "publicada", label: "Publicadas" },
  { value: "rejeitada", label: "Rejeitadas" },
  { value: "expirada", label: "Expiradas" },
  { value: "suspensa", label: "Suspensas" },
  { value: "rascunho", label: "Rascunhos" },
]

const STATUS_BADGE_STYLES: Record<OpportunityStatus, string> = {
  rascunho: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  aguardando_verificacao: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  em_analise: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  verificada: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  publicada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejeitada: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  expirada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  suspensa: "bg-orange-500/15 text-orange-300 border-orange-500/30",
}

type DialogKind = { kind: "none" } | {
  kind: "detail"
  opportunity: SportOpportunity
} | {
  kind: "justification"
  opportunity: SportOpportunity
  action: "reject" | "correction" | "suspend"
}

interface IndicatorCard {
  key: string
  label: string
  value: number
  tone: string
}

export function OpportunityAdminTab() {
  const { toast } = useToast()
  const [items, setItems] = useState<SportOpportunity[]>([])
  const [stats, setStats] = useState<OpportunityAdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("todos")
  const [sportFilter, setSportFilter] = useState("todas")
  const [typeFilter, setTypeFilter] = useState("todos")
  const [dialog, setDialog] = useState<DialogKind>({ kind: "none" })
  const [justification, setJustification] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [list, adminStats] = await Promise.all([
      opportunityService.adminListAll(),
      opportunityService.adminStats(),
    ])
    setItems(list)
    setStats(adminStats)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const sportOptions = useMemo(() => {
    const set = new Set<string>(OPPORTUNITY_SPORT_OPTIONS)
    for (const item of items) {
      if (item.sport) set.add(item.sport)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"))
  }, [items])

  const typeOptions = useMemo(() => {
    const set = new Set<string>(Object.keys(OPPORTUNITY_TYPE_LABELS))
    for (const item of items) {
      if (item.opportunity_type) set.add(item.opportunity_type)
    }
    return Array.from(set)
  }, [items])

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter !== "todos" && item.status !== statusFilter) return false
      if (sportFilter !== "todas" && item.sport !== sportFilter) return false
      if (typeFilter !== "todos" && item.opportunity_type !== typeFilter)
        return false
      if (!term) return true
      const haystack = [
        item.title,
        item.organization_name,
        item.city,
        item.state,
        item.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [items, statusFilter, sportFilter, typeFilter, searchTerm])

  const indicators: IndicatorCard[] = useMemo(() => {
    return [
      {
        key: "recebidas",
        label: "Recebidas",
        value: stats?.total ?? 0,
        tone: "text-foreground",
      },
      {
        key: "aguardando",
        label: "Aguardando",
        value: stats?.aguardando_verificacao ?? 0,
        tone: "text-amber-400",
      },
      {
        key: "em_analise",
        label: "Em análise",
        value: stats?.em_analise ?? 0,
        tone: "text-sky-400",
      },
      {
        key: "verificadas",
        label: "Verificadas",
        value: stats?.verificada ?? 0,
        tone: "text-cyan-400",
      },
      {
        key: "publicadas",
        label: "Publicadas",
        value: stats?.publicada ?? 0,
        tone: "text-emerald-400",
      },
      {
        key: "rejeitadas",
        label: "Rejeitadas",
        value: stats?.rejeitada ?? 0,
        tone: "text-rose-400",
      },
      {
        key: "expiradas",
        label: "Expiradas",
        value: stats?.expirada ?? 0,
        tone: "text-zinc-400",
      },
      {
        key: "suspensas",
        label: "Suspensas",
        value: stats?.suspensa ?? 0,
        tone: "text-orange-400",
      },
    ]
  }, [stats])

  const runRpc = useCallback(
    async (
      fn: () => Promise<{ ok: boolean error: string | null }>,
      successMessage: string,
    ) => {
      setBusy(true)
      const result = await fn()
      setBusy(false)
      if (result.ok) {
        toast({ title: "Sucesso", description: successMessage })
        setDialog({ kind: "none" })
        setJustification("")
        await load()
      } else {
        toast({
          title: "Não foi possível concluir",
          description: result.error ?? "Erro inesperado",
          variant: "destructive",
        })
      }
    },
    [load, toast],
  )

  const submitJustification = useCallback(() => {
    const text = justification.trim()
    if (dialog.kind !== "justification") return
    if (text.length < 10) {
      toast({
        title: "Justificativa obrigatória",
        description: "Escreva ao menos 10 caracteres explicando a decisão.",
        variant: "destructive",
      })
      return
    }
    const { opportunity, action } = dialog
    if (action === "reject") {
      void runRpc(
        () => opportunityService.adminReject(opportunity.id, text),
        "Oportunidade rejeitada.",
      )
    } else if (action === "correction") {
      void runRpc(
        () => opportunityService.adminRequestCorrection(opportunity.id, text),
        "Correção solicitada ao responsável.",
      )
    } else {
      void runRpc(
        () => opportunityService.adminSuspend(opportunity.id, text),
        "Oportunidade suspensa.",
      )
    }
  }, [dialog, justification, runRpc, toast])

  const typeLabel = (item: SportOpportunity): string => {
    if (item.opportunity_type === "outra" && item.opportunity_type_other) {
      return item.opportunity_type_other
    }
    return OPPORTUNITY_TYPE_LABELS[item.opportunity_type]
  }

  const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

  const shortId = (value: string | null): string =>
    value ? `${value.slice(0, 8)}…` : "—"

  return (
    <div className="space-y-4">
      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-semibold">
                Central de Oportunidades — verificações
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Nenhuma publicação automática: toda oportunidade passa por
                aprovação administrativa. Indicadores direto do banco.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
            >
              {loading ? "Atualizando…" : "Atualizar"}
            </Button>
          </div>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {indicators.map((card) => (
              <div
                key={card.key}
                className="rounded-lg border border-white/10 bg-black/20 px-3 py-2"
              >
                <div
                  className={cn("text-xl font-bold leading-none", card.tone)}
                >
                  {card.value}
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">
                  {card.label}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="opp-search">Buscar</Label>
              <Input
                id="opp-search"
                placeholder="Título, organização, cidade…"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger aria-label="Filtrar por status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Modalidade</Label>
              <Select value={sportFilter} onValueChange={setSportFilter}>
                <SelectTrigger aria-label="Filtrar por modalidade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  {sportOptions.map((sport) => (
                    <SelectItem key={sport} value={sport}>
                      {sport}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger aria-label="Filtrar por tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {typeOptions.map((type) => (
                    <SelectItem key={type} value={type}>
                      {OPPORTUNITY_TYPE_LABELS[
                        (type as keyof typeof OPPORTUNITY_TYPE_LABELS)
                      ] ?? type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card className="border-white/10 bg-white/5">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Carregando oportunidades…
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-white/10 bg-white/5">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {items.length === 0
              ? "Nenhuma oportunidade recebida ainda — o catálogo começa vazio por design."
              : "Nenhuma oportunidade corresponde aos filtros aplicados."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <Card key={item.id} className="border-white/10 bg-white/5">
              <CardContent className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold truncate">
                        {item.title}
                      </span>
                      <Badge
                        variant="outline"
                        className={STATUS_BADGE_STYLES[item.status]}
                      >
                        {OPPORTUNITY_STATUS_LABELS[item.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {typeLabel(item)} · {item.sport}
                      {item.level
                        ? ` · ${OPPORTUNITY_LEVEL_LABELS[item.level]}`
                        : ""}
                      {item.city ? ` · ${item.city}` : ""}
                      {item.state ? `/${item.state}` : ""}
                      {item.organization_name
                        ? ` · ${item.organization_name}`
                        : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setDialog({ kind: "detail", opportunity: item })
                      }
                    >
                      Detalhes
                    </Button>
                    {item.status === "aguardando_verificacao" && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void runRpc(
                            () => opportunityService.adminStartReview(item.id),
                            "Análise iniciada.",
                          )
                        }
                      >
                        Iniciar análise
                      </Button>
                    )}
                    {(item.status === "em_analise" ||
                      item.status === "correcao_solicitada") && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void runRpc(
                            () => opportunityService.adminMarkVerified(item.id),
                            "Oportunidade verificada.",
                          )
                        }
                      >
                        Verificar
                      </Button>
                    )}
                    {(item.status === "verificada" ||
                      item.status === "suspensa") && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void runRpc(
                            () => opportunityService.adminPublish(item.id),
                            "Oportunidade publicada.",
                          )
                        }
                      >
                        Publicar
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setDialog({
                          kind: "justification",
                          opportunity: item,
                          action: "correction",
                        })
                      }
                    >
                      Solicitar correção
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setDialog({
                          kind: "justification",
                          opportunity: item,
                          action: "reject",
                        })
                      }
                    >
                      Rejeitar
                    </Button>
                    {item.status === "publicada" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          setDialog({
                            kind: "justification",
                            opportunity: item,
                            action: "suspend",
                          })
                        }
                      >
                        Suspender
                      </Button>
                    )}
                    {item.status === "suspensa" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void runRpc(
                            () => opportunityService.adminPublish(item.id),
                            "Oportunidade republicada.",
                          )
                        }
                      >
                        Reativar
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={dialog.kind === "detail"}
        onOpenChange={(open) => {
          if (!open) setDialog({ kind: "none" })
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          {dialog.kind === "detail" && (
            <>
              <DialogHeader>
                <DialogTitle>{dialog.opportunity.title}</DialogTitle>
                <DialogDescription>
                  {typeLabel(dialog.opportunity)} ·{" "}
                  {OPPORTUNITY_STATUS_LABELS[dialog.opportunity.status]}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Descrição
                  </div>
                  <p className="whitespace-pre-wrap">
                    {dialog.opportunity.description}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Modalidade
                    </div>
                    {dialog.opportunity.sport}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Nível
                    </div>
                    {OPPORTUNITY_LEVEL_LABELS[dialog.opportunity.level]}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Local
                    </div>
                    {[
                      dialog.opportunity.city,
                      dialog.opportunity.state,
                      dialog.opportunity.country,
                    ]
                      .filter(Boolean)
                      .join(" / ") || "—"}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Organização
                    </div>
                    {dialog.opportunity.organization_name || "—"}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Faixa etária
                    </div>
                    {dialog.opportunity.age_min ?? "—"} a{" "}
                    {dialog.opportunity.age_max ?? "—"} anos
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Gênero
                    </div>
                    {dialog.opportunity.gender ?? "—"}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Prazo de inscrição
                    </div>
                    {dialog.opportunity.application_deadline
                      ? dateFormatter.format(
                          new Date(dialog.opportunity.application_deadline),
                        )
                      : "—"}
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">
                      Fonte
                    </div>
                    {dialog.opportunity.source ?? "—"}
                  </div>
                </div>
                {dialog.opportunity.requirements && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Requisitos
                    </div>
                    <p className="whitespace-pre-wrap">
                      {dialog.opportunity.requirements}
                    </p>
                  </div>
                )}
                {dialog.opportunity.legitimacy_evidence && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Evidências de legitimidade
                    </div>
                    <p className="whitespace-pre-wrap">
                      {dialog.opportunity.legitimacy_evidence}
                    </p>
                  </div>
                )}
                {dialog.opportunity.document_urls.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Documentos
                    </div>
                    <ul className="list-disc list-inside">
                      {dialog.opportunity.document_urls.map((url, index) => (
                        <li key={index}>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline break-all"
                          >
                            Documento {index + 1}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {dialog.opportunity.correction_requested && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Correção solicitada
                    </div>
                    <p className="whitespace-pre-wrap">
                      {dialog.opportunity.correction_requested}
                    </p>
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  Enviada por: {shortId(dialog.opportunity.submitted_by)} ·{" "}
                  {dateFormatter.format(
                    new Date(dialog.opportunity.created_at),
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDialog({ kind: "none" })}
                >
                  Fechar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog.kind === "justification"}
        onOpenChange={(open) => {
          if (!open) setDialog({ kind: "none" })
        }}
      >
        <DialogContent className="sm:max-w-md">
          {dialog.kind === "justification" && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {dialog.action === "reject"
                    ? "Rejeitar oportunidade"
                    : dialog.action === "correction"
                      ? "Solicitar correção"
                      : "Suspender oportunidade"}
                </DialogTitle>
                <DialogDescription>
                  Justificativa obrigatória, registrada no histórico com
                  responsável e data.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="opp-justification">Justificativa</Label>
                <Textarea
                  id="opp-justification"
                  value={justification}
                  onChange={(event) => setJustification(event.target.value)}
                  rows={4}
                  placeholder="Explique a decisão (mínimo 10 caracteres)…"
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDialog({ kind: "none" })}
                  disabled={busy}
                >
                  Cancelar
                </Button>
                <Button onClick={submitJustification} disabled={busy}>
                  Confirmar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
