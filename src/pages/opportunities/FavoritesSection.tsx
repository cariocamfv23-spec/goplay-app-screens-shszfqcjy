// C4 — Seção/lista "Favoritos" da Central de Oportunidades: lista via RPC
// opportunity_favorites_list. Oportunidade expirada/fechada aparece com
// indicador de status — nunca apresentada como aberta. Interfaces nomeadas
// multilinha — formatter-proof.
import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  CalendarClock,
  Heart,
  Loader2,
  MapPin,
} from "lucide-react"
import {
  opportunitiesIntelligenceService,
  type OpportunityFavoriteItem,
} from "@/services/opportunities-intelligence"
import { FavoriteHeartButton } from "./FavoriteHeartButton"

interface FavoritesSectionProps {
  noop?: never
}

function FavoriteItemRow(props: { item: OpportunityFavoriteItem }) {
  const { item } = props
  const opp = item.opportunity
  return (
    <li className="rounded-xl border border-amber-300/20 bg-[#1b1233]/80 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/oportunidades/v/${opp.id}`}
            className="block truncate text-sm font-bold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
          >
            {opp.title || "Oportunidade"}
          </Link>
          <p className="truncate text-xs text-purple-200/80">
            {opp.organization_name ?? "Organização não informada"}
            {opp.sport ? ` · ${opp.sport}` : ""}
          </p>
        </div>
        <FavoriteHeartButton
          opportunityId={item.opportunity_id}
          initialFavorited
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-purple-200/70">
        {item.expired ? (
          <span className="rounded-full border border-rose-400/40 bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-200">
            Encerrada / expirada
          </span>
        ) : (
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-200">
            Aberta
          </span>
        )}
        {(opp.city || opp.state) && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden />
            {[opp.city, opp.state].filter(Boolean).join(" - ")}
          </span>
        )}
        {opp.application_deadline ? (
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="h-3 w-3" aria-hidden />
            até {new Date(opp.application_deadline).toLocaleDateString("pt-BR")}
          </span>
        ) : null}
      </div>
    </li>
  )
}

export default function FavoritesSection(_props: FavoritesSectionProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<OpportunityFavoriteItem[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await opportunitiesIntelligenceService.listFavorites()
    if (result.error) {
      setError(result.error)
      setItems([])
    } else {
      setItems(result.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <section
      aria-label="Favoritos — oportunidades salvas"
      className="rounded-2xl border border-amber-300/30 bg-gradient-to-b from-white/10 to-white/5 p-4 sm:p-5"
    >
      <header className="flex items-center gap-2">
        <Heart className="h-5 w-5 shrink-0 text-rose-300" aria-hidden />
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Favoritos
          </h2>
          <p className="text-xs text-purple-200/80">
            Oportunidades que você salvou para não perder.
          </p>
        </div>
      </header>

      {loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-purple-200/80">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Carregando favoritos...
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
        <p className="mt-4 rounded-xl border border-purple-400/20 bg-white/5 p-4 text-center text-xs text-purple-200/80">
          Você ainda não salvou oportunidades. Toque no coração de uma vaga para
          guardá-la aqui.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <FavoriteItemRow key={item.opportunity_id} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}
