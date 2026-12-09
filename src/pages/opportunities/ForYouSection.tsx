// C4 — Seção "Para você" na Central de Oportunidades: recomendações
// compatíveis via RPC opportunities_for_you. Motivos legíveis do serviço
// ("Mesma modalidade", "Posição compatível"...) — SEM percentuais.
// Telemetria: recommendation_shown na exibição (uma vez por oportunidade por
// entrada na tela) e opportunity_click no toque. Visitante não logado não
// renderiza nada. Interfaces nomeadas multilinha — formatter-proof.
import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import {
  opportunitiesIntelligenceService,
  type RecommendedOpportunity,
} from "@/services/opportunities-intelligence"
import { MagicGoldButton } from "./opportunity-visuals"

interface ForYouSectionProps {
  // Reservado para props futuras (padrão das páginas da Central).
  noop?: never
}

function calcAgeFromBirthDate(birthDate: string | null): number | null {
  if (!birthDate) return null
  const parsed = new Date(birthDate)
  if (Number.isNaN(parsed.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - parsed.getFullYear()
  const monthDiff = now.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age = age - 1
  }
  return age >= 0 && age < 120 ? age : null
}

export default function ForYouSection(_props: ForYouSectionProps) {
  const { user, profile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<RecommendedOpportunity[]>([])
  // Uma marcação recommendation_shown por oportunidade, por entrada na tela.
  const shownIdsRef = useRef<Set<string>>(new Set())

  const load = useCallback(async () => {
    if (!user || !profile) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const result = await opportunitiesIntelligenceService.forYou({
      sport: profile.sport,
      position: profile.position,
      category: null,
      age: calcAgeFromBirthDate(profile.birth_date),
      gender: null,
      state: profile.state,
      city: profile.city,
      radiusKm: null,
      limit: 10,
    })
    if (result.error) {
      setError(result.error)
      setItems([])
    } else {
      setItems(result.data)
    }
    setLoading(false)
  }, [user, profile])

  useEffect(() => {
    void load()
  }, [load])

  // recommendation_shown — uma vez por oportunidade exibida nesta entrada.
  useEffect(() => {
    if (items.length === 0) return
    const newIds = items
      .map((item) => item.id)
      .filter((id) => !shownIdsRef.current.has(id))
    if (newIds.length === 0) return
    for (const id of newIds) shownIdsRef.current.add(id)
    void Promise.all(
      newIds.map((id) =>
        opportunitiesIntelligenceService.trackEvent("recommendation_shown", id),
      ),
    )
  }, [items])

  const handleClick = (id: string) => {
    void opportunitiesIntelligenceService.trackEvent("opportunity_click", id)
  }

  if (!user) return null

  return (
    <section
      aria-label="Para você — oportunidades compatíveis"
      className="rounded-2xl border border-amber-300/30 bg-gradient-to-b from-white/10 to-white/5 p-4 sm:p-5"
    >
      <header className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 shrink-0 text-amber-300" aria-hidden />
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Para você — oportunidades compatíveis
          </h2>
          <p className="text-xs text-purple-200/80">
            Sugestões com base no seu perfil esportivo. Sem ranking, sem notas.
          </p>
        </div>
      </header>

      {loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-purple-200/80">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Buscando compatibilidades...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200"
        >
          <AlertTriangle className="mr-1 inline h-4 w-4" aria-hidden />
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-purple-400/20 bg-white/5 p-4 text-center">
          <p className="text-sm font-semibold text-foreground/85">
            Nenhuma oportunidade compatível por enquanto
          </p>
          <p className="mt-1 text-xs text-purple-200/80">
            Complete seu Passaporte Esportivo (modalidade, posição, cidade) ou
            confira todas as vagas.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Link
              to="/oportunidades/lista"
              className="inline-flex h-9 items-center rounded-xl border border-amber-400/50 px-4 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
            >
              Ver todas as oportunidades
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <div className="rounded-xl border border-amber-300/20 bg-[#1b1233]/80 p-3">
                <Link
                  to={`/oportunidades/v/${item.id}`}
                  onClick={() => handleClick(item.id)}
                  className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-foreground">
                        {item.title || "Oportunidade"}
                      </span>
                      <span className="block truncate text-xs text-purple-200/80">
                        {item.organization_name ?? "Organização não informada"}
                        {item.sport ? ` · ${item.sport}` : ""}
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                      aria-hidden
                    />
                  </span>
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-purple-200/70">
                  {(item.city || item.state) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden />
                      {[item.city, item.state].filter(Boolean).join(" - ")}
                    </span>
                  )}
                  {item.application_deadline ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" aria-hidden />
                      até{" "}
                      {new Date(item.application_deadline).toLocaleDateString(
                        "pt-BR",
                      )}
                    </span>
                  ) : null}
                </div>
                {item.reasons.length > 0 ? (
                  <ul
                    className="mt-2 flex flex-wrap gap-1.5"
                    aria-label="Motivos da compatibilidade"
                  >
                    {item.reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <MagicGoldButton
          onClick={() => void load()}
          title="Atualizar recomendações"
          ariaLabel="Atualizar recomendações compatíveis"
        />
      </div>
    </section>
  )
}
