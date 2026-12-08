// C3 — Painel do organizador: candidaturas recebidas nas oportunidades dele.
// RLS garante que ele só vê as candidaturas das oportunidades suas
// (policy "applications select organizer own opportunities").
// Ações: application_status_update (RPC valida transições) + histórico.
// Interfaces nomeadas multilinha — formatter-proof (convenção 0.0.1349).
import { useCallback, useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2, RefreshCw, ShieldCheck, Users } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { supabase } from "@/lib/supabase/client"
import {
  APPLICATION_STATUS_BADGE,
  APPLICATION_STATUS_LABELS,
  ORGANIZER_ALLOWED_TRANSITIONS,
  applicationService,
  type ApplicationHistoryEntry,
  type ApplicationStatus,
  type OpportunityApplication,
} from "@/services/sport-applications"
import {
  OpportunityActionButton,
  OpportunityHeroButton,
} from "./opportunity-visuals"

interface OrganizerProfileRow {
  id: string
  validation_state: string
}

interface AthleteProfileRow {
  id: string
  full_name: string | null
  sport: string | null
  position: string | null
  birth_date: string | null
  city: string | null
  state: string | null
}

interface ReceivedApplicationsPanelProps {
  isActive: boolean
}

function formatDate(value: string | null): string {
  if (!value) return "—"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "—"
  return parsed.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function athleteAge(birthDate: string | null): string {
  if (!birthDate) return "—"
  const parsed = new Date(birthDate)
  if (Number.isNaN(parsed.getTime())) return "—"
  const now = new Date()
  let age = now.getFullYear() - parsed.getFullYear()
  const monthDiff = now.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1
  }
  return `${age} anos`
}

export default function ReceivedApplicationsPanel(
  props: ReceivedApplicationsPanelProps,
) {
  const { isActive } = props
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [apps, setApps] = useState<OpportunityApplication[]>([])
  const [athletes, setAthletes] = useState<Record<string, AthleteProfileRow>>(
    {},
  )
  const [history, setHistory] =
    useState<Record<string, ApplicationHistoryEntry[]>>({})
  const [statusFilter, setStatusFilter] = useState<string>("todos")
  const [sportFilter, setSportFilter] = useState<string>("todas")
  const [actionApp, setActionApp] = useState<OpportunityApplication | null>(
    null,
  )
  const [newStatus, setNewStatus] = useState<string>("")
  const [observacao, setObservacao] = useState("")
  const [acting, setActing] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    // O organizador precisa ter perfil de organizador validado (mesma regra
    // usada no painel de oportunidades).
    const { data: orgRow, error: orgError } = await supabase
      .from("organizer_profiles")
      .select("id, validation_state")
      .eq("profile_id", user.id)
      .maybeSingle()
    if (orgError) {
      setLoading(false)
      setError("Não foi possível identificar seu perfil de organizador.")
      return
    }
    const organizer = orgRow as OrganizerProfileRow | null
    if (!organizer) {
      setApps([])
      setLoading(false)
      return
    }
    // Candidaturas das oportunidades dele — RLS restringe de qualquer forma.
    const listResult = await applicationService.listOrganizer()
    if (listResult.error) {
      setLoading(false)
      setError(listResult.error)
      return
    }
    const rows = listResult.data
    setApps(rows)
    // Perfis dos atletas (dados autorizados do Passaporte — colunas públicas).
    const athleteIds = Array.from(
      new Set(rows.map((r) => r.applicant_id).filter(Boolean)),
    )
    if (athleteIds.length > 0) {
      const { data: profileRows } = await supabase
        .from("profiles")
        .select("id, full_name, sport, position, birth_date, city, state")
        .in("id", athleteIds)
      const map: Record<string, AthleteProfileRow> = {}
      for (const p of (profileRows ?? []) as AthleteProfileRow[]) {
        map[p.id] = p
      }
      setAthletes(map)
    }
    // Histórico de todas as candidaturas visíveis.
    const historyResult = await applicationService.listHistory(
      rows.map((r) => r.id),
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
    setLoading(false)
  }, [user])

  useEffect(() => {
    if (isActive) {
      void load()
    }
  }, [isActive, load])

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

  const openAction = (app: OpportunityApplication) => {
    setActionApp(app)
    setNewStatus("")
    setObservacao("")
    setActionError(null)
  }

  const applyStatus = async () => {
    if (!actionApp || !newStatus || acting) return
    setActing(true)
    setActionError(null)
    const result = await applicationService.updateStatus(
      actionApp.id,
      newStatus as ApplicationStatus,
      observacao.trim() || null,
    )
    setActing(false)
    if (!result.ok) {
      setActionError(result.error)
      return
    }
    setActionApp(null)
    await load()
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center text-sm text-muted-foreground">
        Faça login com sua conta de organizador para ver as candidaturas
        recebidas.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-card/60 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Carregando candidaturas...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-center text-sm text-rose-200">
        {error}
        <div className="mt-3">
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            Tentar de novo
          </Button>
        </div>
      </div>
    )
  }

  return (
    <section aria-label="Candidaturas recebidas" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Users className="h-5 w-5 text-amber-300" aria-hidden />
          Candidaturas recebidas
        </h2>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          Atualizar
        </Button>
      </div>

      {apps.length === 0 ? (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center">
          <p className="text-sm font-medium text-foreground/80">
            Nenhuma candidatura recebida ainda
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Quando atletas se candidatarem às suas oportunidades, elas aparecem
            aqui com os dados autorizados do Passaporte.
          </p>
        </div>
      ) : (
        <>
          {/* Filtros por status e modalidade */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="received-status-filter" className="text-xs">
                Filtrar por status
              </Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger
                  id="received-status-filter"
                  aria-label="Filtrar por status"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os status</SelectItem>
                  {(Object.keys(
                    APPLICATION_STATUS_LABELS,
                  ) as ApplicationStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {APPLICATION_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="received-sport-filter" className="text-xs">
                Filtrar por modalidade
              </Label>
              <Select value={sportFilter} onValueChange={setSportFilter}>
                <SelectTrigger
                  id="received-sport-filter"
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

          <p className="text-xs text-muted-foreground" aria-live="polite">
            {filtered.length} candidatura(s) de {apps.length} no total
          </p>

          <div className="space-y-3">
            {filtered.map((app) => {
              const athlete = athletes[app.applicant_id]
              const transitions =
                ORGANIZER_ALLOWED_TRANSITIONS[app.status] ?? []
              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-border/60 bg-card/60 p-4"
                >
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold">
                        {athlete?.full_name ?? "Atleta Goplay"}
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">
                        {app.opportunity?.title ?? "Oportunidade"}
                        {app.opportunity?.organization_name
                          ? ` · ${app.opportunity.organization_name}`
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

                  {/* Dados autorizados do Passaporte */}
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-muted-foreground">Modalidade</dt>
                      <dd className="font-medium">
                        {athlete?.sport ?? app.opportunity?.sport ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Posição</dt>
                      <dd className="font-medium">
                        {athlete?.position ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Idade</dt>
                      <dd className="font-medium">
                        {athleteAge(athlete?.birth_date ?? null)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Cidade</dt>
                      <dd className="font-medium">
                        {[athlete?.city, athlete?.state]
                          .filter(Boolean)
                          .join(" - ") || "—"}
                      </dd>
                    </div>
                  </dl>

                  {app.message ? (
                    <p className="mt-3 rounded-xl border border-border/50 bg-background/60 p-2.5 text-xs text-foreground/80">
                      <span className="font-semibold">Mensagem:</span>{" "}
                      {app.message}
                    </p>
                  ) : null}

                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <ShieldCheck
                      className="h-3 w-3 text-emerald-400"
                      aria-hidden
                    />
                    {app.passport_share_consent
                      ? "Atleta autorizou o compartilhamento do Passaporte"
                      : "Sem consentimento de compartilhamento — só dados básicos"}
                    {app.minor ? " · menor de idade" : ""}
                    {" · "}
                    {formatDate(app.created_at)}
                  </p>

                  {transitions.length > 0 ? (
                    <div className="mt-3">
                      <OpportunityActionButton
                        onClick={() => openAction(app)}
                        tone="gold"
                        size="sm"
                        ariaLabel="Atualizar status da candidatura"
                      >
                        Atualizar status
                      </OpportunityActionButton>
                    </div>
                  ) : (
                    <p className="mt-3 text-[11px] italic text-muted-foreground">
                      Nenhuma transição disponível para este status.
                    </p>
                  )}

                  {history[app.id]?.length ? (
                    <Accordion type="single" collapsible className="mt-3">
                      <AccordionItem
                        value={`hist-${app.id}`}
                        className="border-0"
                      >
                        <AccordionTrigger className="py-2 text-xs font-semibold text-muted-foreground">
                          Histórico ({history[app.id].length})
                        </AccordionTrigger>
                        <AccordionContent>
                          <ol className="space-y-1.5 text-xs text-muted-foreground">
                            {history[app.id].map((h) => (
                              <li key={h.id} className="flex flex-wrap gap-x-2">
                                <span className="font-medium text-foreground/80">
                                  {h.previous_status
                                    ? `${APPLICATION_STATUS_LABELS[h.previous_status]} → ${APPLICATION_STATUS_LABELS[h.new_status]}`
                                    : APPLICATION_STATUS_LABELS[h.new_status]}
                                </span>
                                <span>{formatDate(h.created_at)}</span>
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
                </article>
              )
            })}
          </div>
        </>
      )}

      {/* Diálogo de atualização de status */}
      <Dialog
        open={actionApp != null}
        onOpenChange={(open) => {
          if (!open) setActionApp(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#150e28] text-purple-50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black">
              Atualizar status da candidatura
            </DialogTitle>
            <DialogDescription className="text-sm text-purple-200/80">
              {actionApp
                ? `Candidatura de ${
                    athletes[actionApp.applicant_id]?.full_name ?? "atleta"
                  } em ${actionApp.opportunity?.title ?? "sua oportunidade"}.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-status">Novo status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger id="new-status" aria-label="Novo status">
                  <SelectValue placeholder="Escolha o novo status" />
                </SelectTrigger>
                <SelectContent>
                  {actionApp
                    ? (
                        ORGANIZER_ALLOWED_TRANSITIONS[actionApp.status] ?? []
                      ).map((s) => (
                        <SelectItem key={s} value={s}>
                          {APPLICATION_STATUS_LABELS[s]}
                        </SelectItem>
                      ))
                    : null}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status-observacao">
                Observação interna (opcional)
              </Label>
              <Textarea
                id="status-observacao"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="Ex.: pré-selecionado para a peneira de sábado..."
                className="border-purple-400/30 bg-white/5 text-purple-50 placeholder:text-purple-200/40"
              />
            </div>
            {actionError ? (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-200"
              >
                {actionError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActionApp(null)}
              >
                Cancelar
              </Button>
              <OpportunityHeroButton
                onClick={() => void applyStatus()}
                disabled={!newStatus || acting}
                ariaLabel="Confirmar novo status"
              >
                {acting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : null}
                {acting ? "Aplicando..." : "Confirmar"}
              </OpportunityHeroButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
