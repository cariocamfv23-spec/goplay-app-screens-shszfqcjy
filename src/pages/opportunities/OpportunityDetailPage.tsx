import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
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
import { GoldSoftButton, OpportunityActionButton } from "./opportunity-visuals"

interface OpportunityRow {
  id: string
  title: string | null
  description: string | null
  type: string | null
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
  instructions: string | null
  expires_at: string | null
  published_at: string | null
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
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [row, setRow] = useState<OpportunityRow | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setNotFound(false)
    supabase
      .from("sport_opportunities")
      .select("*")
      .eq("id", id ?? "")
      .eq("status", "publicada")
      .eq("verification_state", "verificada")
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
              type: row.type ?? "",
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

        {row.instructions ? (
          <section className="mt-4 rounded-2xl border border-border/60 bg-card/60 p-4">
            <h2 className="text-sm font-semibold">Como participar</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {row.instructions}
            </p>
          </section>
        ) : null}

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
