// Arena Go 3.7 — seção de competições amadoras reais na aba Amateur.
// 3.7.1: os cards vivem na aba Amateur, que tem FUNDO CLARO
// (bg-gradient sky-50/white/emerald-50) — os estilos antigos (text-white,
// text-zinc-400 sobre bg-white/5) deixavam os títulos quase invisíveis
// (screenshots A54). Agora: texto escuro no tema claro, mantendo a identidade
// Roxo Serenity / Dourado Soft nas bordas, selos e acentos.
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Loader2 } from "lucide-react"
import {
  arenaCompetitionsService,
  ARENA_COMPETITION_CURRENT_SITUATIONS,
} from "@/services/arena-competitions"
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

// Badges de situação: fundo translúcido + texto ESCURO da mesma matiz —
// legíveis sobre fundo claro (antes: text-*-300 quase invisível).
const SITUATION_STYLE: Record<string, string> = {
  "Em andamento": "bg-emerald-100 text-emerald-800 border-emerald-600/30",
  "Inscrições abertas": "bg-amber-100 text-amber-800 border-amber-600/30",
  Programada: "bg-sky-100 text-sky-800 border-sky-600/30",
  Encerrada: "bg-zinc-200 text-zinc-700 border-zinc-500/30",
  Suspensa: "bg-rose-100 text-rose-800 border-rose-600/30",
  "A confirmar": "bg-purple-100 text-purple-800 border-purple-600/30",
}

export function CompetitionSituationBadge({
  situation,
}: {
  situation: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        SITUATION_STYLE[situation] ??
          "bg-zinc-200 text-zinc-700 border-zinc-500/30",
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
      className="group block rounded-2xl border border-purple-600/25 bg-white/90 p-4 shadow-sm transition-colors hover:border-purple-500/50 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-500"
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-bold text-purple-950 leading-snug group-hover:text-purple-800">
          {competition.name}
        </h4>
        <CompetitionSituationBadge situation={competition.situation} />
      </div>
      <p className="mt-1 text-xs font-medium text-emerald-950/70">
        {[competition.sport, competition.city, competition.region]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {competition.organizer && (
        <p className="mt-0.5 text-xs text-emerald-950/50">
          Org.: {competition.organizer}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
        {period ? (
          <span className="font-medium text-emerald-950/60">{period}</span>
        ) : (
          <span className="text-emerald-950/40">
            Período ainda não informado
          </span>
        )}
        {competition.source_url && (
          <span className="font-semibold text-purple-700 underline decoration-purple-500/40">
            fonte
          </span>
        )}
      </div>
      <p className="mt-1 truncate text-[10px] text-emerald-950/40">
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
        className="flex items-center justify-between gap-3 rounded-xl border border-purple-600/15 bg-white/80 px-3 py-2 shadow-sm transition-colors hover:border-purple-500/40 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-500"
      >
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-purple-950">
            {competition.name}
          </p>
          <p className="truncate text-[11px] font-medium text-emerald-950/60">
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
    // 3.7.4: leitura pública inclui 'Encontrada' (com fonte real) —
    // o estado de validação é exibido, nada inventado é publicado.
    arenaCompetitionsService.listAllValid().then((data) => {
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
      <div className="flex items-center justify-center py-8 text-purple-700">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    )
  }

  if (competitions.length === 0) {
    return null
  }

  const normalizedSport = (c: ArenaCompetition) => c.sport.toLowerCase()
  const isVarzea = (c: ArenaCompetition) => {
    const s = normalizedSport(c)
    return s.includes("várzea") || s.includes("varzea")
  }
  const current = (c: ArenaCompetition) =>
    ARENA_COMPETITION_CURRENT_SITUATIONS.includes(
      c.situation as typeof ARENA_COMPETITION_CURRENT_SITUATIONS[number],
    )

  // Confirmadas = fonte oficial comprova atividade atual — destaque premium.
  const highlighted = competitions
    .filter((c) => c.validation_state === "Confirmada")
    .slice(0, 4)
  const varzea = competitions.filter(isVarzea)
  const openEnrollment = competitions.filter(
    (c) => c.situation === "Inscrições abertas",
  )
  const upcoming = competitions.filter(
    (c) => current(c) && c.situation !== "Inscrições abertas",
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
          className="mb-3 text-xs font-bold uppercase tracking-widest text-purple-700"
        >
          Competições em destaque
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {highlighted.map((c) => (
            <CompetitionCard key={c.id} competition={c} />
          ))}
        </div>
      </section>

      {varzea.length > 0 && (
        <section aria-labelledby="varzea-destaque">
          <h3
            id="varzea-destaque"
            className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-600"
          >
            Copas de várzea
          </h3>
          <ul className="space-y-2">
            {varzea.slice(0, 8).map((c) => (
              <CompetitionRow key={c.id} competition={c} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="competicoes-regiao">
        <h3
          id="competicoes-regiao"
          className="mb-3 text-xs font-bold uppercase tracking-widest text-sky-700"
        >
          Campeonatos da sua região
        </h3>
        <div className="space-y-4">
          {[...byRegion.entries()].map(([city, list]) => (
            <div key={city}>
              <p className="mb-1.5 text-[11px] font-bold uppercase text-emerald-950/60">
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

      {openEnrollment.length > 0 && (
        <section aria-labelledby="inscricoes-abertas">
          <h3
            id="inscricoes-abertas"
            className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-600"
          >
            Inscrições abertas
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {openEnrollment.map((c) => (
              <CompetitionCard key={c.id} competition={c} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="proximas-competicoes">
          <h3
            id="proximas-competicoes"
            className="mb-3 text-xs font-bold uppercase tracking-widest text-sky-700"
          >
            Próximas competições
          </h3>
          <ul className="space-y-2">
            {upcoming.slice(0, 6).map((c) => (
              <CompetitionRow key={c.id} competition={c} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
