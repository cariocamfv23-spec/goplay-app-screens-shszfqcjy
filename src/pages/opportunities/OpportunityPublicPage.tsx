// C4 — Página pública compartilhável da oportunidade: /oportunidade/:id,
// acessível sem login. Visual Roxo Serenity + Dourado Soft. Mostra SOMENTE
// dados públicos autorizados; nunca contatos, documentos ou dados privados.
// Oportunidade rejeitada/suspensa/expirada nunca é renderizada como aberta.
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { supabase } from "@/lib/supabase/client"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  ArrowRight,
  CalendarClock,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react"

interface PublicOpportunityData {
  id: string
  title: string | null
  sport: string | null
  category: string | null
  gender: string | null
  city: string | null
  state: string | null
  organization_name: string | null
  expires_at: string | null
  verification_state: string | null
  status: string | null
}

interface PublicOpportunityState {
  loading: boolean
  notAvailable: boolean
  expired: boolean
  row: PublicOpportunityData | null
}

function isExpiredRow(expiresAt: string | null): boolean {
  if (!expiresAt) return false
  const deadline = new Date(expiresAt)
  if (Number.isNaN(deadline.getTime())) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return deadline < today
}

function StatusBadge(props: { expired: boolean }) {
  const { expired } = props
  return expired ? (
    <Badge
      variant="outline"
      className="border-rose-400/40 bg-rose-500/10 text-rose-200"
    >
      Encerrada
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
    >
      Inscrições abertas
    </Badge>
  )
}

function PageShell(props: { children: React.ReactNode }) {
  const { children } = props
  return (
    <div className="min-h-dvh bg-[#160f2b]">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-8">{children}</div>
    </div>
  )
}

function UnavailableCard() {
  return (
    <PageShell>
      <div className="rounded-2xl border border-amber-300/30 bg-white/5 p-6 text-center">
        <h1 className="text-lg font-bold text-amber-100">
          Oportunidade não disponível
        </h1>
        <p className="mt-2 text-sm text-purple-200/80">
          Este link pode ter expirado ou a vaga não está mais aberta.
        </p>
        <Link
          to="/oportunidades"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-4 text-sm font-bold text-white no-underline"
        >
          Ver oportunidades no Goplay
        </Link>
      </div>
    </PageShell>
  )
}

function PublicDetailCard(props: {
  row: PublicOpportunityData
  expired: boolean
}) {
  const { row, expired } = props
  return (
    <div className="rounded-2xl border border-amber-300/30 bg-white/5 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="border border-amber-300/40 bg-amber-400/15 text-amber-100">
          {row.sport ?? "Esporte não informado"}
        </Badge>
        <StatusBadge expired={expired} />
      </div>

      <h1 className="mt-3 text-2xl font-bold leading-tight text-amber-50">
        {row.title ?? "Oportunidade"}
      </h1>
      {row.organization_name ? (
        <p className="mt-1 text-sm font-medium text-purple-200/90">
          {row.organization_name}
        </p>
      ) : null}

      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        {(row.city || row.state) && (
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden
            />
            <div>
              <dt className="font-medium text-amber-100">Local</dt>
              <dd className="text-purple-200/80">
                {[row.city, row.state].filter(Boolean).join(" - ")}
              </dd>
            </div>
          </div>
        )}
        {(row.category || row.gender) && (
          <div className="flex items-start gap-2">
            <Users
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden
            />
            <div>
              <dt className="font-medium text-amber-100">Categoria</dt>
              <dd className="text-purple-200/80">
                {[row.category, row.gender].filter(Boolean).join(" · ")}
              </dd>
            </div>
          </div>
        )}
        {row.expires_at ? (
          <div className="flex items-start gap-2">
            <CalendarClock
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden
            />
            <div>
              <dt className="font-medium text-amber-100">Prazo</dt>
              <dd className="text-purple-200/80">
                {new Date(row.expires_at).toLocaleDateString("pt-BR")}
              </dd>
            </div>
          </div>
        ) : null}
      </dl>

      <Separator className="my-5 bg-purple-300/20" />

      <Link
        to={`/oportunidades/v/${row.id}`}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)] transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        Abrir no Goplay e candidatar-se
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  )
}

export default function OpportunityPublicPage() {
  const { id } = useParams<{ id: string }>()
  const [state, setState] = useState<PublicOpportunityState>({
    loading: true,
    notAvailable: false,
    expired: false,
    row: null,
  })

  useEffect(() => {
    let active = true
    supabase
      .from("sport_opportunities")
      .select(
        "id, title, sport, category, gender, city, state, organization_name, expires_at, verification_state, status",
      )
      .eq("id", id ?? "")
      .eq("status", "publicada")
      .eq("verification_state", "verificada")
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return
        if (!data) {
          setState({
            loading: false,
            notAvailable: true,
            expired: false,
            row: null,
          })
          return
        }
        const row = data as PublicOpportunityData
        const expired = isExpiredRow(row.expires_at)
        setState({ loading: false, notAvailable: false, expired, row })
      })
    return () => {
      active = false
    }
  }, [id])

  if (state.loading) {
    return (
      <PageShell>
        <p className="flex items-center justify-center gap-2 text-sm text-purple-200/80">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Carregando oportunidade...
        </p>
      </PageShell>
    )
  }

  if (state.notAvailable || !state.row) {
    return <UnavailableCard />
  }

  return (
    <PageShell>
      <PublicDetailCard row={state.row} expired={state.expired} />
      <p className="mt-6 text-center text-[11px] text-purple-200/60">
        <ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden />
        Fonte verificada pelo Goplay. Detalhes completos dentro do app.
      </p>
    </PageShell>
  )
}
