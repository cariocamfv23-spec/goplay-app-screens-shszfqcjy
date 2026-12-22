// Vagas 1.0 — Detalhe da vaga real: sport_opportunities (vaga_profissional
// publicada) + candidatura real reutilizando o ApplicationModal e a RPC
// application_submit da Central de Oportunidades (sport-applications.ts).
// Sem mocks — fonte única do banco, estados distintos de carregamento/erro/
// encerrada/não encontrada. Interfaces nomeadas multilinha (formatter-proof).
import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  CalendarClock,
  ClipboardList,
  Users,
  ShieldCheck,
  AlertTriangle,
  SearchX,
  Sparkles,
  Hourglass,
} from "lucide-react"
import { OPPORTUNITY_LEVEL_LABELS } from "@/services/opportunities"
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_BADGE,
  type ApplicationStatus,
} from "@/services/sport-applications"
import { ApplicationModal } from "@/components/opportunities/ApplicationModal"
import { useAuth } from "@/hooks/use-auth"

interface JobRow {
  id: string
  title: string | null
  description: string | null
  sport: string | null
  category: string | null
  gender: string | null
  age_min: number | null
  age_max: number | null
  level: string | null
  city: string | null
  state: string | null
  organization_name: string | null
  requirements: string | null
  application_instructions: string | null
  application_deadline: string | null
  expires_at: string | null
  status: string | null
  submitted_by: string | null
  created_at: string | null
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function levelLabel(value: string | null): string {
  if (!value) return ""
  return (
    OPPORTUNITY_LEVEL_LABELS[
      (value as keyof typeof OPPORTUNITY_LEVEL_LABELS)
    ] ?? value
  )
}

function categoryLabel(value: string | null): string {
  if (!value) return ""
  const map: Record<string, string> = {
    sub_13: "Sub-13",
    sub_15: "Sub-15",
    sub_17: "Sub-17",
    sub_20: "Sub-20",
    adulto: "Adulto",
    master: "Master (30+)",
  }
  return map[value] ?? value
}

function applicationStateClasses(status: ApplicationStatus): string {
  // As classes do serviço foram pensadas para fundo escuro; em tela clara
  // mantemos a semântica com versões legíveis.
  const map: Partial<Record<ApplicationStatus, string>> = {
    enviada: "border-sky-400/40 bg-sky-500/10 text-sky-700",
    em_analise: "border-amber-400/40 bg-amber-500/10 text-amber-700",
    pre_selecionada: "border-violet-400/40 bg-violet-500/10 text-violet-700",
    convocada: "border-amber-400/50 bg-amber-500/15 text-amber-800",
    selecionada: "border-emerald-400/40 bg-emerald-500/10 text-emerald-700",
    aprovada: "border-emerald-400/40 bg-emerald-500/10 text-emerald-700",
    reprovada: "border-rose-400/40 bg-rose-500/10 text-rose-700",
    nao_selecionada: "border-rose-400/30 bg-rose-500/10 text-rose-700",
    cancelada: "border-zinc-400/40 bg-zinc-500/10 text-zinc-600",
    encerrada: "border-zinc-400/40 bg-zinc-500/10 text-zinc-600",
  }
  return map[status] ?? "border-border bg-secondary text-foreground"
}

export default function JobDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [job, setJob] = useState<JobRow | null>(null)
  const [existingStatus, setExistingStatus] =
    useState<ApplicationStatus | null>(null)
  const [isAuthor, setIsAuthor] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [justApplied, setJustApplied] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(false)
    setNotFound(false)
    supabase
      .from("sport_opportunities")
      .select("*")
      .eq("id", id ?? "")
      .eq("status", "publicada")
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setLoadError(true)
          setJob(null)
        } else if (data) {
          setJob(data as JobRow)
        } else {
          setNotFound(true)
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  // Candidatura ativa do usuário nesta vaga (impede duplicata e mostra estado).
  useEffect(() => {
    let active = true
    if (!user || !id) {
      setExistingStatus(null)
      setIsAuthor(false)
      return
    }
    supabase
      .from("opportunity_applications")
      .select("status")
      .eq("opportunity_id", id)
      .eq("applicant_id", user.id)
      .then(({ data }) => {
        if (!active) return
        const rows = ((data ?? []) as { status: ApplicationStatus }[]).filter(
          (r) => r.status !== "cancelada" && r.status !== "nao_selecionada",
        )
        setExistingStatus(rows.length > 0 ? rows[0].status : null)
      })
    return () => {
      active = false
    }
  }, [id, user, justApplied])

  // O autor da vaga (quem submeteu) não se candidata à própria vaga.
  useEffect(() => {
    setIsAuthor(Boolean(user && job && job.submitted_by === user.id))
  }, [job, user])

  if (loading) {
    return (
      <div className="min-h-dvh bg-background pb-24">
        <div className="sticky top-0 z-20 flex items-center gap-4 border-b border-border/50 bg-background p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Button>
          <h1 className="text-lg font-bold">Detalhes da Vaga</h1>
        </div>
        <div className="mx-auto max-w-2xl space-y-4 p-5" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">
          <AlertTriangle
            className="mx-auto h-8 w-8 text-destructive"
            aria-hidden
          />
          <h1 className="mt-3 text-xl font-semibold">
            Não foi possível carregar a vaga
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Verifique sua conexão e tente novamente.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => window.location.reload()}
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  if (!job || notFound) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">
          <SearchX
            className="mx-auto h-8 w-8 text-muted-foreground"
            aria-hidden
          />
          <h1 className="mt-3 text-xl font-semibold">Vaga não disponível</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ela pode ter sido encerrada, expirada ou ainda estar em verificação
            pela curadoria.
          </p>
          <Link
            to="/explore/jobs"
            className="mt-4 inline-block rounded-xl px-4 py-2 text-sm font-bold text-purple-700 no-underline hover:text-purple-900"
          >
            ← Ver vagas
          </Link>
        </div>
      </div>
    )
  }

  const expired = job.expires_at != null && job.expires_at < todayIso()
  const deadlinePassed =
    job.application_deadline != null && job.application_deadline < todayIso()
  const closed = expired || deadlinePassed

  const backLink = (
    <Link
      to="/explore/jobs"
      className="text-sm text-muted-foreground hover:text-foreground"
    >
      ← Vagas no Esporte
    </Link>
  )

  return (
    <div className="min-h-dvh bg-background pb-28">
      <div className="sticky top-0 z-20 flex items-center gap-4 border-b border-border/50 bg-background p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Button>
        <h1 className="text-lg font-bold">Detalhes da Vaga</h1>
      </div>

      <div className="mx-auto max-w-2xl p-5">
        {backLink}

        <div className="mt-4 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-800 to-amber-500 text-white">
            <Briefcase className="h-6 w-6" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold leading-tight">
              {job.title ?? "Vaga"}
            </h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              {job.organization_name ?? "Organização"}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge className="bg-purple-600/90 text-white hover:bg-purple-600">
            Vaga profissional
          </Badge>
          {job.sport && <Badge variant="secondary">{job.sport}</Badge>}
          {job.level && (
            <Badge variant="outline">{levelLabel(job.level)}</Badge>
          )}
          {(job.city || job.state) && (
            <Badge variant="outline" className="gap-1">
              <MapPin className="h-3 w-3" aria-hidden />
              {[job.city, job.state].filter(Boolean).join(" - ")}
            </Badge>
          )}
          <Badge className="inline-flex items-center gap-1 bg-emerald-600/90 text-white hover:bg-emerald-600">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Verificada
          </Badge>
          {closed && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
              Encerrada
            </Badge>
          )}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {job.created_at
            ? `Publicada em ${new Date(job.created_at).toLocaleDateString("pt-BR")}`
            : null}
          {job.expires_at
            ? ` · Prazo final: ${new Date(job.expires_at).toLocaleDateString("pt-BR")}`
            : ""}
          {job.application_deadline
            ? ` · Candidaturas até ${new Date(job.application_deadline).toLocaleDateString("pt-BR")}`
            : ""}
        </p>

        {job.description ? (
          <section className="mt-5">
            <h3 className="text-lg font-bold">Sobre a vaga</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
              {job.description}
            </p>
          </section>
        ) : null}

        {(job.category ||
          job.gender ||
          job.age_min != null ||
          job.age_max != null) && (
          <section className="mt-5 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Users className="h-4 w-4" aria-hidden />
              Perfil procurado
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {[
                categoryLabel(job.category),
                job.gender,
                job.age_min != null || job.age_max != null
                  ? `${job.age_min ?? "?"} a ${job.age_max ?? "?"} anos`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </section>
        )}

        {job.requirements ? (
          <section className="mt-4 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <ClipboardList className="h-4 w-4" aria-hidden />
              Requisitos
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {job.requirements}
            </p>
          </section>
        ) : null}

        {job.application_instructions ? (
          <section className="mt-4 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h3 className="text-sm font-semibold">Sobre o processo seletivo</h3>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {job.application_instructions}
            </p>
          </section>
        ) : null}

        <section className="mt-6">
          {!user ? (
            <Link
              to="/login"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)] no-underline transition-transform motion-safe:hover:-translate-y-0.5"
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              Entrar para se candidatar
            </Link>
          ) : closed ? (
            <p className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-700">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
              Esta vaga está encerrada — não aceita novas candidaturas.
            </p>
          ) : isAuthor ? (
            <p className="rounded-xl border border-border/60 bg-secondary px-4 py-3 text-sm text-muted-foreground">
              Esta é uma vaga publicada por você. Acompanhe as candidaturas no{" "}
              <Link
                to="/jobs/dashboard"
                className="font-semibold text-purple-700 underline"
              >
                Painel do Recrutador
              </Link>
              .
            </p>
          ) : existingStatus || justApplied ? (
            <p
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${applicationStateClasses(existingStatus ?? "enviada")}`}
            >
              <Hourglass className="h-4 w-4 shrink-0" aria-hidden />
              {justApplied && !existingStatus
                ? "Candidatura enviada! Acompanhe o andamento em Minhas candidaturas."
                : `Sua candidatura está como "${APPLICATION_STATUS_LABELS[existingStatus ?? "enviada"]}". Acompanhe em Minhas candidaturas.`}
            </p>
          ) : (
            <Button
              size="lg"
              className="w-full rounded-full bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)]"
              onClick={() => setModalOpen(true)}
            >
              <Briefcase className="mr-2 h-5 w-5" aria-hidden />
              Candidatar-se
            </Button>
          )}
        </section>

        <ApplicationModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          opportunityId={job.id}
          opportunityTitle={job.title ?? "Vaga profissional"}
          opportunitySport={job.sport}
          onSubmitted={(result) => {
            if (result.ok) setJustApplied(true)
          }}
        />

        <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden />
          Processo conduzido pela organização responsável — status atualizados
          pela Central de Oportunidades.
        </p>
      </div>
    </div>
  )
}
