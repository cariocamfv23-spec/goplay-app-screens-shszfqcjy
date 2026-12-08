import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Share2,
  Copy,
  Check,
  CalendarClock,
  MapPin,
  ShieldCheck,
  Users,
  ClipboardList,
} from "lucide-react"
import { OpportunityBadges } from "./opportunities-shared"
import { MagicGoldButton, OpportunityActionButton } from "./opportunity-visuals"
import { ApplicationModal } from "@/components/opportunities/ApplicationModal"
import { useAuth } from "@/hooks/use-auth"
import { Sparkles } from "lucide-react"

interface OpportunityRow {
  id: string
  title: string | null
  description: string | null
  opportunity_type: string | null
  sport: string | null
  level: string | null
  category: string | null
  gender: string | null
  age_min: number | null
  age_max: number | null
  city: string | null
  state: string | null
  organization_name: string | null
  requirements: string | null
  application_instructions: string | null
  expires_at: string | null
  source_url: string | null
}

interface ShareActionsProps {
  url: string
  title: string
}

function ShareActions(props: ShareActionsProps) {
  const { url, title } = props
  const [copied, setCopied] = useState(false)

  const share = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // usuário cancelou ou share indisponível: segue para cópia
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard indisponível
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${title} - ${url}`)}`

  return (
    <div className="flex flex-wrap gap-2">
      <OpportunityActionButton
        onClick={() => void share()}
        ariaLabel="Compartilhar oportunidade"
        tone="gold"
        size="sm"
      >
        <Share2 className="h-3.5 w-3.5 text-amber-100" aria-hidden />
        Compartilhar
      </OpportunityActionButton>
      <OpportunityActionButton
        onClick={() =>
          window.open(whatsappUrl, "_blank", "noopener,noreferrer")
        }
        ariaLabel="Compartilhar no WhatsApp"
        tone="emerald"
        size="sm"
      >
        WhatsApp
      </OpportunityActionButton>
      <OpportunityActionButton
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          } catch {
            // clipboard indisponível
          }
        }}
        ariaLabel={copied ? "Link copiado" : "Copiar link da oportunidade"}
        tone="purple"
        size="sm"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-200" aria-hidden />
            Copiado!
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-amber-100" aria-hidden />
            Copiar link
          </>
        )}
      </OpportunityActionButton>
    </div>
  )
}

export default function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [row, setRow] = useState<OpportunityRow | null>(null)
  const [hasActiveApplication, setHasActiveApplication] = useState(false)
  const [isAuthor, setIsAuthor] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [justApplied, setJustApplied] = useState(false)

  // Candidatura ativa do usuário nesta oportunidade (esconde o botão).
  useEffect(() => {
    let active = true
    if (!user || !id) {
      setHasActiveApplication(false)
      setIsAuthor(false)
      return
    }
    supabase
      .from("opportunity_applications")
      .select("id, status")
      .eq("opportunity_id", id)
      .eq("applicant_id", user.id)
      .then(({ data }) => {
        if (!active) return
        const rows = (data ?? []) as { status: string }[]
        setHasActiveApplication(
          rows.some(
            (r) => r.status !== "cancelada" && r.status !== "nao_selecionada",
          ),
        )
      })
    return () => {
      active = false
    }
  }, [id, user])

  // O autor da oportunidade (organizador) não se candidata à própria vaga.
  useEffect(() => {
    let active = true
    if (!user || !row) {
      setIsAuthor(false)
      return
    }
    supabase
      .from("sport_opportunities")
      .select("organizer_profile_id, organizer_profiles!inner(profile_id)")
      .eq("id", row.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return
        const nested = data as {
          organizer_profiles?: { profile_id?: string } | null
        } | null
        setIsAuthor(nested?.organizer_profiles?.profile_id === user.id)
      })
    return () => {
      active = false
    }
  }, [row, user])

  useEffect(() => {
    let active = true
    setLoading(true)
    setNotFound(false)
    supabase
      .from("sport_opportunities")
      .select("*")
      .eq("id", id ?? "")
      .eq("status", "publicada")
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return
        if (data) {
          setRow(data as OpportunityRow)
        } else {
          setNotFound(true)
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-dvh bg-background px-4 py-10 text-center text-sm text-muted-foreground">
        Carregando oportunidade...
      </div>
    )
  }

  if (!row || notFound) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">
          <h1 className="text-xl font-semibold">Oportunidade não disponível</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ela pode ter sido encerrada, expirada ou ainda estar em verificação.
          </p>
          <Link
            to="/oportunidades/lista"
            className="mt-4 inline-block rounded-xl px-4 py-2 text-sm font-bold text-amber-200 no-underline transition-colors hover:text-amber-100"
          >
            ← Ver oportunidades
          </Link>
        </div>
      </div>
    )
  }

  const publicUrl = `${window.location.origin}/oportunidades/v/${row.id}`

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <Link
          to="/oportunidades/lista"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Oportunidades esportivas
        </Link>

        <div className="mt-3">
          <OpportunityBadges
            opportunity={{
              type: row.opportunity_type ?? "",
              modality: row.sport,
              level: row.level,
            }}
          />
        </div>
        <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight">
          {row.title ?? "Oportunidade"}
        </h1>
        {row.organization_name ? (
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {row.organization_name}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="secondary" className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Fonte verificada
          </Badge>
          {row.expires_at ? (
            <Badge variant="outline" className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden />
              Prazo: {new Date(row.expires_at).toLocaleDateString("pt-BR")}
            </Badge>
          ) : null}
        </div>

        {row.description ? (
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {row.description}
          </p>
        ) : null}

        <Separator className="my-5" />

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          {(row.city || row.state) && (
            <div className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div>
                <dt className="font-medium">Local</dt>
                <dd className="text-muted-foreground">
                  {[row.city, row.state].filter(Boolean).join(" - ")}
                </dd>
              </div>
            </div>
          )}
          {(row.category ||
            row.gender ||
            row.age_min != null ||
            row.age_max != null) && (
            <div className="flex items-start gap-2">
              <Users
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div>
                <dt className="font-medium">Categoria</dt>
                <dd className="text-muted-foreground">
                  {[
                    row.category,
                    row.gender,
                    row.age_min != null || row.age_max != null
                      ? `${row.age_min ?? "?"} a ${row.age_max ?? "?"} anos`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
            </div>
          )}
        </dl>

        {row.requirements ? (
          <section className="mt-5 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <ClipboardList className="h-4 w-4" aria-hidden />
              Requisitos
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {row.requirements}
            </p>
          </section>
        ) : null}

        {row.application_instructions ? (
          <section className="mt-4 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h2 className="text-sm font-semibold">Como participar</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {row.application_instructions}
            </p>
          </section>
        ) : null}

        <Separator className="my-5" />

        {/* C3 — Candidatura com Passaporte. Oculto para o autor da vaga ou
            quando já existe candidatura ativa. */}
        {!user ? (
          <Link
            to="/login"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)] transition-transform motion-safe:hover:-translate-y-0.5"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            Entrar para se candidatar
          </Link>
        ) : !isAuthor ? (
          hasActiveApplication || justApplied ? (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-200">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
              {justApplied
                ? "Candidatura enviada! Acompanhe o status em Minhas candidaturas."
                : "Você já tem uma candidatura ativa nesta oportunidade."}
            </p>
          ) : (
            <MagicGoldButton
              onClick={() => setModalOpen(true)}
              icon={<Sparkles className="h-5 w-5" aria-hidden />}
              title="Candidatar-me ✨"
              subtitle="Envie sua candidatura com os dados do seu Passaporte Esportivo."
              ariaLabel="Candidatar-me a esta oportunidade"
            />
          )
        ) : null}

        {/* C3 — Modal de candidatura com revisão do Passaporte */}
        <ApplicationModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          opportunityId={row.id}
          opportunityTitle={row.title ?? "Oportunidade"}
          opportunitySport={row.sport}
          onSubmitted={(result) => {
            if (result.ok) setJustApplied(true)
          }}
        />

        <Separator className="my-5" />

        <section aria-label="Compartilhar esta oportunidade">
          <h2 className="text-sm font-semibold">Compartilhar</h2>
          <div className="mt-2">
            <ShareActions
              url={publicUrl}
              title={row.title ?? "Oportunidade Goplay"}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
