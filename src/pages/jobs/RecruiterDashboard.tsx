// Vagas 1.0 — Painel do Recrutador: oportunidades do usuário autenticado
// (via organizer_profiles) e candidaturas recebidas, reutilizando a camada da
// Central de Oportunidades (opportunityService.listMine + applicationService.
// listOrganizer/updateStatus) — RLS garante que só o dono vê. Sem mocks.
// Interfaces nomeadas multilinha (formatter-proof).
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowLeft,
  LayoutDashboard,
  MapPin,
  Users,
  AlertTriangle,
  Briefcase,
  SearchX,
  ExternalLink,
} from "lucide-react"
import {
  opportunityService,
  OPPORTUNITY_STATUS_LABELS,
  type SportOpportunity,
} from "@/services/opportunities"
import {
  applicationService,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_BADGE,
  ORGANIZER_ALLOWED_TRANSITIONS,
  type ApplicationStatus,
  type OpportunityApplication,
} from "@/services/sport-applications"
import { useAuth } from "@/hooks/use-auth"

interface DashboardState {
  loading: boolean
  loadError: string | null
  needsOrganizerProfile: boolean
  needsLogin: boolean
  myOpportunities: SportOpportunity[]
  applications: OpportunityApplication[]
}

const INITIAL_STATE: DashboardState = {
  loading: true,
  loadError: null,
  needsOrganizerProfile: false,
  needsLogin: false,
  myOpportunities: [],
  applications: [],
}

export default function RecruiterDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState<DashboardState>(INITIAL_STATE)
  const [tab, setTab] = useState<"vagas" | "candidaturas">("vagas")
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [updateError, setUpdateError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, loadError: null }))
    try {
      if (!user) {
        setState({
          ...INITIAL_STATE,
          loading: false,
          needsLogin: true,
        })
        return
      }
      // O organizador enxerga somente as SUAS oportunidades (RLS filtra);
      // o serviço da Central é reutilizado — nenhuma consulta paralela nova.
      const mine = await opportunityService.listMine()
      const jobOpportunities = mine.filter(
        (o) => o.opportunity_type === "vaga_profissional",
      )
      const received = await applicationService.listOrganizer()
      setState({
        loading: false,
        loadError: null,
        needsLogin: false,
        needsOrganizerProfile: false,
        myOpportunities: jobOpportunities,
        applications: received.data,
      })
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        loadError:
          "Não foi possível carregar seu painel agora. Verifique sua conexão.",
      }))
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  const applicationsByOpportunity = useMemo(() => {
    const map: Record<string, OpportunityApplication[]> = {}
    for (const app of state.applications) {
      const key = app.opportunity_id
      if (!map[key]) map[key] = []
      map[key].push(app)
    }
    return map
  }, [state.applications])

  const totalApplications = state.applications.length
  const pendingCount = state.applications.filter(
    (a) => a.status === "enviada" || a.status === "em_analise",
  ).length

  const handleStatusChange = async (
    applicationId: string,
    newStatus: ApplicationStatus,
  ) => {
    setUpdatingId(applicationId)
    setUpdateError(null)
    const result = await applicationService.updateStatus(
      applicationId,
      newStatus,
      null,
    )
    setUpdatingId(null)
    if (!result.ok) {
      setUpdateError(result.error ?? "Não foi possível atualizar o status.")
      return
    }
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId ? { ...a, status: newStatus } : a,
      ),
    }))
  }

  return (
    <div className="min-h-dvh bg-background pb-24">
      <div className="sticky top-0 z-20 border-b border-border/50 bg-background p-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Button>
          <h1 className="flex items-center gap-2 text-lg font-bold">
            <LayoutDashboard className="h-5 w-5 text-purple-700" aria-hidden />
            Painel do Recrutador
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 p-4">
        {state.loading && (
          <div
            aria-busy="true"
            aria-label="Carregando painel"
            className="space-y-4"
          >
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        )}

        {!state.loading && state.needsLogin && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-8 text-center">
            <Briefcase className="h-8 w-8 text-purple-700" aria-hidden />
            <p className="font-semibold">Acesse sua conta</p>
            <p className="text-sm text-muted-foreground">
              Faça login para gerenciar as vagas profissionais publicadas pela
              sua organização.
            </p>
            <Link
              to="/login"
              className="rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 py-2 text-sm font-bold text-white no-underline"
            >
              Entrar
            </Link>
          </div>
        )}

        {!state.loading && state.loadError && (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center"
          >
            <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
            <p className="text-sm font-medium">{state.loadError}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        )}

        {!state.loading &&
          !state.needsLogin &&
          !state.loadError &&
          state.myOpportunities.length === 0 &&
          state.applications.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/50 p-10 text-center">
              <SearchX
                className="h-10 w-10 text-muted-foreground"
                aria-hidden
              />
              <p className="font-medium">Nenhuma vaga publicada ainda</p>
              <p className="max-w-md text-sm text-muted-foreground">
                publique vagas profissionais pela Central de Oportunidades —
                elas aparecem aqui com as candidaturas recebidas.
              </p>
              <Link
                to="/oportunidades"
                className="text-sm font-semibold text-purple-700 underline"
              >
                Ir para a Central de Oportunidades
              </Link>
            </div>
          )}

        {!state.loading && !state.needsLogin && !state.loadError && (
          <>
            {/* Resumo */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border/60 bg-card/60 p-3 text-center">
                <p className="text-2xl font-bold text-purple-700">
                  {state.myOpportunities.length}
                </p>
                <p className="text-xs text-muted-foreground">Vagas suas</p>
              </div>
              <div className="rounded-2xl border border-border/60 bg-card/60 p-3 text-center">
                <p className="text-2xl font-bold text-amber-600">
                  {totalApplications}
                </p>
                <p className="text-xs text-muted-foreground">Candidaturas</p>
              </div>
              <div className="rounded-2xl border border-border/60 bg-card/60 p-3 text-center">
                <p className="text-2xl font-bold">{pendingCount}</p>
                <p className="text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>

            {/* Tabs */}
            <div
              className="flex gap-2"
              role="tablist"
              aria-label="Seções do painel"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "vagas"}
                onClick={() => setTab("vagas")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === "vagas"
                    ? "bg-purple-700 text-white"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                Minhas vagas
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "candidaturas"}
                onClick={() => setTab("candidaturas")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === "candidaturas"
                    ? "bg-purple-700 text-white"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                Candidaturas recebidas ({totalApplications})
              </button>
            </div>

            {updateError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {updateError}
              </p>
            )}

            {tab === "vagas" && (
              <div className="space-y-3">
                {state.myOpportunities.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border/70 bg-card/50 p-6 text-center text-sm text-muted-foreground">
                    Você ainda não publicou vagas profissionais.
                  </p>
                ) : (
                  state.myOpportunities.map((op) => {
                    const count = applicationsByOpportunity[op.id]?.length ?? 0
                    return (
                      <div
                        key={op.id}
                        className="rounded-2xl border border-border/60 bg-card/60 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate font-bold">{op.title}</h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" aria-hidden />
                              {[op.city, op.state]
                                .filter(Boolean)
                                .join(" - ") || "Brasil"}
                            </p>
                          </div>
                          <Badge variant="secondary">
                            {OPPORTUNITY_STATUS_LABELS[op.status] ?? op.status}
                          </Badge>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Users className="h-3.5 w-3.5" aria-hidden />
                            {count}{" "}
                            {count === 1 ? "candidatura" : "candidaturas"}
                          </span>
                          <Link
                            to={`/jobs/${op.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 no-underline hover:text-purple-900"
                          >
                            <ExternalLink className="h-3 w-3" aria-hidden />
                            Ver vaga
                          </Link>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {tab === "candidaturas" && (
              <div className="space-y-3">
                {state.applications.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border/70 bg-card/50 p-6 text-center text-sm text-muted-foreground">
                    Nenhuma candidatura recebida ainda.
                  </p>
                ) : (
                  state.applications.map((app) => {
                    const opp = app.opportunity
                    const allowed =
                      ORGANIZER_ALLOWED_TRANSITIONS[app.status] ?? []
                    return (
                      <div
                        key={app.id}
                        className="rounded-2xl border border-border/60 bg-card/60 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold">
                              {opp?.title ?? "Vaga"}
                            </h3>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Candidatura em{" "}
                              {app.created_at
                                ? new Date(app.created_at).toLocaleDateString(
                                    "pt-BR",
                                  )
                                : "—"}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={APPLICATION_STATUS_BADGE[app.status]}
                          >
                            {APPLICATION_STATUS_LABELS[app.status] ??
                              app.status}
                          </Badge>
                        </div>

                        {app.message && (
                          <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                            {app.message}
                          </p>
                        )}
                        {/* Contato só aparece com o consentimento dado na candidatura. */}
                        {(app.contact_email || app.contact_phone) && (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Contato:{" "}
                            {[app.contact_email, app.contact_phone]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        {app.minor && app.guardian_consent && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Candidato menor de idade — autorização do
                            responsável {app.guardian_name ?? "registrada"}.
                          </p>
                        )}

                        {allowed.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <label
                              htmlFor={`status-${app.id}`}
                              className="sr-only"
                            >
                              Mudar status da candidatura
                            </label>
                            <select
                              id={`status-${app.id}`}
                              className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-sm"
                              value={app.status}
                              disabled={updatingId === app.id}
                              onChange={(e) =>
                                void handleStatusChange(
                                  app.id,
                                  e.target.value as ApplicationStatus,
                                )
                              }
                            >
                              <option value={app.status}>
                                Atual: {APPLICATION_STATUS_LABELS[app.status]}
                              </option>
                              {allowed.map((s) => (
                                <option key={s} value={s}>
                                  Mover para: {APPLICATION_STATUS_LABELS[s]}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
