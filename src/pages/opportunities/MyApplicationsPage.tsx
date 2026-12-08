// C3 — Página "Minhas Candidaturas" do atleta (/oportunidades/candidaturas).
// Lista candidaturas com badge de status, histórico (opportunity_application_history),
// filtros por status/modalidade e cancelamento via RPC application_cancel.
// Interfaces nomeadas multilinha — formatter-proof (convenção 0.0.1349).
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  BookOpen,
  ChevronLeft,
  Inbox,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import {
  APPLICATION_STATUS_BADGE,
  APPLICATION_STATUS_LABELS,
  ATHLETE_CANCELLABLE_STATUSES,
  applicationService,
  type ApplicationHistoryEntry,
  type ApplicationStatus,
  type OpportunityApplication,
} from "@/services/sport-applications"
import {
  OpportunityActionButton,
  OpportunityHeroButton,
} from "./opportunity-visuals"

const STATUS_ORDER: ApplicationStatus[] = [
  "rascunho",
  "enviada",
  "em_analise",
  "pre_selecionada",
  "convocada",
  "selecionada",
  "reprovada",
  "nao_selecionada",
  "cancelada",
  "encerrada",
]

interface MyApplicationsPageProps {
  // Reservado para props futuras (padrão das páginas da Central).
  noop?: never
}

export default function MyApplicationsPage(_props: MyApplicationsPageProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [apps, setApps] = useState<OpportunityApplication[]>([])
  const [history, setHistory] =
    useState<Record<string, ApplicationHistoryEntry[]>>({})
  const [statusFilter, setStatusFilter] = useState<string>("todos")
  const [sportFilter, setSportFilter] = useState<string>("todas")
  const [cancelApp, setCancelApp] = useState<OpportunityApplication | null>(
    null,
  )
  const [cancelMotivo, setCancelMotivo] = useState("")
  const [canceling, setCanceling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const listResult = await applicationService.listMine()
    if (listResult.error) {
      setError(listResult.error)
      setLoading(false)
      return
    }
    setApps(listResult.data)
    if (listResult.data.length > 0) {
      const historyResult = await applicationService.listHistory(
        listResult.data.map((a) => a.id),
      )
      if (!historyResult.error) {
        const historyMap: Record<string, ApplicationHistoryEntry[]> = {}
        for (const entry of historyResult.data) {
          const list = historyMap[entry.application_id] ?? []
          list.push(entry)
          historyMap[entry.application_id] = list
        }
        setHistory(historyMap)
      }
    } else {
      setHistory({})
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  const sports = useMemo(() => {
    const set = new Set<string>()
    for (const app of apps) {
      const sport = app.opportunity?.sport
      if (sport) set.add(sport)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"))
  }, [apps])

  const filtered = useMemo(
    () =>
      apps.filter((app) => {
        if (statusFilter !== "todos" && app.status !== statusFilter) {
          return false
        }
        if (sportFilter !== "todas") {
          const sport = app.opportunity?.sport ?? ""
          if (sport.toLowerCase() !== sportFilter.toLowerCase()) return false
        }
        return true
      }),
    [apps, statusFilter, sportFilter],
  )

  const confirmCancel = async () => {
    if (!cancelApp || canceling) return
    setCanceling(true)
    setCancelError(null)
    const result = await applicationService.cancel(
      cancelApp.id,
      cancelMotivo.trim() || null,
    )
    setCanceling(false)
    if (!result.ok) {
      setCancelError(result.error)
      return
    }
    setCancelApp(null)
    setCancelMotivo("")
    await load()
  }

  const emptyState = (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center">
      <Inbox className="mx-auto h-10 w-10 text-amber-300/70" aria-hidden />
      <p className="mt-3 text-sm font-bold text-foreground/85">
        Nenhuma candidatura por aqui
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {statusFilter !== "todos" || sportFilter !== "todas"
          ? "Nenhuma candidatura corresponde aos filtros escolhidos."
          : "Quando você se candidatar a uma vaga, ela aparece aqui com o status em tempo real."}
      </p>
      <div className="mt-4">
        <GoldLinkCard />
      </div>
    </div>
  )

  if (!user) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-[#120c20] via-[#161026] to-[#0e0a18] px-4 py-8">
        <div className="mx-auto max-w-lg rounded-2xl border border-amber-400/30 bg-card/60 p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-amber-300" aria-hidden />
          <p className="mt-3 text-sm font-bold text-foreground/85">
            Entre para ver suas candidaturas
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            As candidaturas ficam vinculadas à sua conta Goplay.
          </p>
          <div className="mt-4">
            <Link
              to="/login"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white"
            >
              Entrar
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#120c20] via-[#161026] to-[#0e0a18] pb-16">
      <div className="mx-auto max-w-2xl px-4 py-6">
        <Link
          to="/oportunidades"
          className="inline-flex items-center gap-1 text-xs font-semibold text-purple-200 hover:text-amber-300"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          Voltar para a Central
        </Link>

        <header className="mt-3 flex items-center justify-between gap-2">
          <h1 className="flex items-center gap-2 text-xl font-black text-foreground">
            <BookOpen className="h-5 w-5 text-amber-300" aria-hidden />
            Minhas Candidaturas
          </h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            aria-label="Atualizar candidaturas"
          >
            <Loader2
              className={loading ? "h-3.5 w-3.5 animate-spin" : "hidden"}
              aria-hidden
            />
            Atualizar
          </Button>
        </header>
        <p className="mt-1 text-xs text-muted-foreground">
          Acompanhe o andamento de cada candidatura e o histórico de mudanças de
          status.
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Carregando candidaturas...
          </div>
        ) : apps.length === 0 ? (
          <div className="mt-6">{emptyState}</div>
        ) : (
          <>
            {/* Filtros por status e modalidade */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="my-status-filter" className="text-xs">
                  Status
                </Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger
                    id="my-status-filter"
                    aria-label="Filtrar por status"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os status</SelectItem>
                    {STATUS_ORDER.map((s) => (
                      <SelectItem key={s} value={s}>
                        {APPLICATION_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="my-sport-filter" className="text-xs">
                  Modalidade
                </Label>
                <Select value={sportFilter} onValueChange={setSportFilter}>
                  <SelectTrigger
                    id="my-sport-filter"
                    aria-label="Filtrar por modalidade"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as modalidades</SelectItem>
                    {sports.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p
              className="mt-3 text-xs text-muted-foreground"
              aria-live="polite"
            >
              {filtered.length} candidatura(s) de {apps.length} no total
            </p>

            <div className="mt-3 space-y-3">
              {filtered.map((app) => {
                const canCancel = ATHLETE_CANCELLABLE_STATUSES.includes(
                  app.status as typeof ATHLETE_CANCELLABLE_STATUSES[number],
                )
                const historyEntries = history[app.id] ?? []
                return (
                  <article
                    key={app.id}
                    className="rounded-2xl border border-border/60 bg-card/60 p-4"
                  >
                    <header className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-foreground/90">
                          {app.opportunity?.title ?? "Oportunidade"}
                        </h2>
                        <p className="truncate text-xs text-muted-foreground">
                          {app.opportunity?.organization_name ?? ""}
                          {app.opportunity?.sport
                            ? ` · ${app.opportunity.sport}`
                            : ""}
                          {app.opportunity?.category
                            ? ` · ${app.opportunity.category}`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={APPLICATION_STATUS_BADGE[app.status]}
                      >
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </Badge>
                    </header>

                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Candidatura enviada em{" "}
                      {app.created_at
                        ? new Date(app.created_at).toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </p>

                    {historyEntries.length > 0 ? (
                      <Accordion type="single" collapsible className="mt-2">
                        <AccordionItem
                          value={`hist-${app.id}`}
                          className="border-0"
                        >
                          <AccordionTrigger className="py-1.5 text-xs font-semibold text-muted-foreground">
                            Histórico de alterações ({historyEntries.length})
                          </AccordionTrigger>
                          <AccordionContent>
                            <ol className="space-y-1.5 text-xs text-muted-foreground">
                              {historyEntries.map((h) => (
                                <li
                                  key={h.id}
                                  className="flex flex-wrap gap-x-2"
                                >
                                  <span className="font-medium text-foreground/80">
                                    {h.previous_status
                                      ? `${APPLICATION_STATUS_LABELS[h.previous_status]} → ${APPLICATION_STATUS_LABELS[h.new_status]}`
                                      : APPLICATION_STATUS_LABELS[h.new_status]}
                                  </span>
                                  <span>
                                    {new Date(h.created_at).toLocaleDateString(
                                      "pt-BR",
                                      {
                                        day: "2-digit",
                                        month: "short",
                                      },
                                    )}
                                  </span>
                                  {h.reason ? (
                                    <span className="italic">“{h.reason}”</span>
                                  ) : null}
                                </li>
                              ))}
                            </ol>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    ) : null}

                    {canCancel ? (
                      <div className="mt-3 flex justify-end">
                        <OpportunityActionButton
                          onClick={() => setCancelApp(app)}
                          tone="rose"
                          size="sm"
                          ariaLabel={`Cancelar candidatura em ${app.opportunity?.title ?? "oportunidade"}`}
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden />
                          Cancelar candidatura
                        </OpportunityActionButton>
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Diálogo de confirmação de cancelamento */}
      <Dialog
        open={cancelApp != null}
        onOpenChange={(open) => {
          if (!open) setCancelApp(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#150e28] text-purple-50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black">
              Cancelar candidatura?
            </DialogTitle>
            <DialogDescription className="text-sm text-purple-200/80">
              {cancelApp
                ? `Sua candidatura em ${cancelApp.opportunity?.title ?? "oportunidade"} será cancelada.`
                : ""}{" "}
              Essa ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="cancel-motivo">Motivo (opcional)</Label>
              <textarea
                id="cancel-motivo"
                value={cancelMotivo}
                onChange={(e) => setCancelMotivo(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ex.: fiquei de aviso prévio no clube atual..."
                className="w-full rounded-xl border border-purple-400/30 bg-white/5 p-3 text-sm text-purple-50 placeholder:text-purple-200/40"
              />
            </div>
            {cancelError ? (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-200"
              >
                {cancelError}
              </p>
            ) : null}
            <DialogFooter className="gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCancelApp(null)}
              >
                Voltar
              </Button>
              <OpportunityHeroButton
                onClick={() => void confirmCancel()}
                disabled={canceling}
                ariaLabel="Confirmar cancelamento da candidatura"
              >
                {canceling ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : null}
                {canceling ? "Cancelando..." : "Confirmar cancelamento"}
              </OpportunityHeroButton>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Card de atalho para buscar vagas — usado no estado vazio.
function GoldLinkCard() {
  return (
    <Link
      to="/oportunidades"
      className="inline-flex h-10 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)] transition-all duration-200 hover:border-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
    >
      Buscar oportunidades
    </Link>
  )
}
