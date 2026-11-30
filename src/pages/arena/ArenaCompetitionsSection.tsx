// Arena Go 3.7 — seção de competições amadoras reais na aba Amateur.
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { arenaCompetitionsService } from "@/services/arena-competitions"
import type {
  ArenaCompetition,
  ArenaCompetitionSituation,
} from "@/types/arena-competitions"
import { cn } from "@/lib/utils"

export const competitionNA = "Informação ainda não disponível"

export function competitionFmtDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString("pt-BR")
  } catch {
    return value
  }
}

const SITUATION_STYLE: Record<string, string> = {
  "Em andamento": "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "Inscrições abertas": "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Programada: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Encerrada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  Suspensa: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  "A confirmar": "bg-purple-500/15 text-purple-300 border-purple-500/30",
}

export function CompetitionSituationBadge({
  situation,
}: {
  situation: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        SITUATION_STYLE[situation] ??
          "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
      )}
    >
      {situation}
    </span>
  )
}

export function competitionPeriodLabel(c: {
  start_date: string | null
  end_date: string | null
}): string | null {
  if (!c.start_date && !c.end_date) return null
  const fmt = competitionFmtDate
  if (c.start_date && c.end_date)
    return `${fmt(c.start_date)} – ${fmt(c.end_date)}`
  const d = c.start_date ?? c.end_date
  return d ? fmt(d) : null
}

function CompetitionCard({ competition }: { competition: ArenaCompetition }) {
  const period = competitionPeriodLabel(competition)
  return (
    <Link
      to={`/arena/competicao/${competition.id}`}
      className="group block rounded-2xl border border-purple-500/20 bg-white/5 p-4 transition-colors hover:border-purple-400/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400"
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-bold text-white leading-snug group-hover:text-purple-200">
          {competition.name}
        </h4>
        <CompetitionSituationBadge situation={competition.situation} />
      </div>
      <p className="mt-1 text-xs text-zinc-400">
        {[competition.sport, competition.city, competition.region]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {competition.organizer && (
        <p className="mt-0.5 text-xs text-zinc-500">
          Org.: {competition.organizer}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
        {period ? (
          <span className="text-zinc-400">{period}</span>
        ) : (
          <span className="text-zinc-600">Período ainda não informado</span>
        )}
        {competition.source_url && (
          <span className="text-purple-300 underline decoration-purple-400/40">
            fonte
          </span>
        )}
      </div>
      <p className="mt-1 truncate text-[10px] text-zinc-600">
        Fonte: {competition.source_name ?? "—"}
      </p>
    </Link>
  )
}

function CompetitionRow({ competition }: { competition: ArenaCompetition }) {
  return (
    <li>
      <Link
        to={`/arena/competicao/${competition.id}`}
        className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2 hover:border-purple-400/30 hover:bg-white/10"
      >
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-white">
            {competition.name}
          </p>
          <p className="truncate text-[11px] text-zinc-500">
            {[competition.city, competition.region]
              .filter(Boolean)
              .join(" · ") || "—"}
          </p>
        </div>
        <CompetitionSituationBadge situation={competition.situation} />
      </Link>
    </li>
  )
}

export const ARENA_COMPETITION_SITUATIONS = [
  "Em andamento",
  "Inscrições abertas",
  "Programada",
  "Encerrada",
  "Suspensa",
] as const

export default function ArenaCompetitionsSection() {
  const [competitions, setCompetitions] = useState<ArenaCompetition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    arenaCompetitionsService.list({ verified: true }).then(({ data }) => {
      if (!active) return
      setCompetitions(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-zinc-400">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    )
  }

  if (competitions.length === 0) {
    return null
  }

  const highlighted = competitions.slice(0, 4)
  const varzea = competitions.filter(
    (c) =>
      c.sport.toLowerCase().includes("várzea") ||
      c.sport.toLowerCase().includes("amador"),
  )
  const byRegion = new Map<string, ArenaCompetition[]>()
  for (const c of competitions) {
    const key = c.city ?? "Região não informada"
    const arr = byRegion.get(key) ?? []
    arr.push(c)
    byRegion.set(key, arr)
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="competicoes-destaque">
        <h3
          id="competicoes-destaque"
          className="mb-3 text-xs font-bold uppercase tracking-widest text-purple-300"
        >
          Competições em destaque
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {highlighted.map((c) => (
            <CompetitionCard key={c.id} competition={c} />
          ))}
        </div>
      </section>

      <section aria-labelledby="varzea-destaque">
        <h3
          id="varzea-destaque"
          className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-300"
        >
          Várzea em destaque
        </h3>
        <ul className="space-y-2">
          {varzea.slice(0, 6).map((c) => (
            <CompetitionRow key={c.id} competition={c} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="competicoes-regiao">
        <h3
          id="competicoes-regiao"
          className="mb-3 text-xs font-bold uppercase tracking-widest text-sky-300"
        >
          Campeonatos da sua região
        </h3>
        <div className="space-y-4">
          {[...byRegion.entries()].map(([city, list]) => (
            <div key={city}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase text-zinc-400">
                {city}
              </p>
              <ul className="space-y-2">
                {list.map((c) => (
                  <CompetitionRow key={c.id} competition={c} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
