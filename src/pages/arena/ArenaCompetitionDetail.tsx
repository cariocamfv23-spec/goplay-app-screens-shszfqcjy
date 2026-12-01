// Arena Go 3.7 — página individual de competição em rota própria.
// Mostra apenas dados confirmados; onde não há dado, exibe "Informação ainda não disponível".
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { supabase } from "@/lib/supabase/client"
import type { ArenaCompetition } from "@/types/arena-competitions"
import {
  CompetitionSituationBadge,
  competitionPeriodLabel,
  competitionNA,
  competitionFmtDate,
} from "@/pages/arena/ArenaCompetitionsSection"

export default function ArenaCompetitionDetail() {
  const { id } = useParams<{ id: string }>()
  const [comp, setComp] = useState<ArenaCompetition | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!id) return
      setLoading(true)
      setError(null)
      const { data, error } = await supabase
        .from("arena_competitions")
        .select("*")
        .eq("id", id)
        .maybeSingle()
      if (!active) return
      if (error) setError(error.message)
      setComp(data as unknown as ArenaCompetition || null)
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-dvh bg-background text-foreground p-4">
        <p className="text-sm text-muted-foreground">Carregando competição…</p>
      </div>
    )
  }

  if (error || !comp) {
    return (
      <div className="min-h-dvh bg-background text-foreground p-4">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/arena?tab=amateur">← Voltar para a Arena</Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          {error ? `Erro ao carregar: ${error}` : "Competição não encontrada."}
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-5">
        <Button asChild variant="ghost" size="sm">
          <Link to="/arena?tab=amateur">← Voltar para a Arena</Link>
        </Button>

        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <CompetitionSituationBadge situation={comp.situation} />
            <Badge variant="outline">{comp.sport}</Badge>
            {comp.gender ? (
              <Badge variant="outline">{comp.gender}</Badge>
            ) : null}
            {comp.verified ? null : (
              <Badge variant="outline" className="text-amber-600">
                {comp.validation_state === "Encontrada"
                  ? "Existência comprovada · temporada a confirmar"
                  : "Aguardando validação editorial"}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold leading-tight">{comp.name}</h1>
          <p className="text-sm text-muted-foreground">
            {[comp.city, comp.region, comp.state].filter(Boolean).join(" · ")}
          </p>
        </header>

        {comp.description ? (
          <Card>
            <CardContent className="pt-4 text-sm leading-relaxed">
              {comp.description}
            </CardContent>
          </Card>
        ) : null}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">
              Organizador
            </dt>
            <dd>{comp.organizer ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">Período</dt>
            <dd>{competitionPeriodLabel(comp) ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">
              Categoria
            </dt>
            <dd>{comp.category ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">
              Faixa etária
            </dt>
            <dd>{comp.age_group ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">Nível</dt>
            <dd>{comp.level ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">Divisão</dt>
            <dd>{comp.division ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">
              Temporada
            </dt>
            <dd>{comp.season ?? competitionNA}</dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs uppercase text-muted-foreground">
              Canal de divulgação
            </dt>
            <dd>{comp.disclosure_channel ?? competitionNA}</dd>
          </div>
        </dl>

        {comp.evidences && comp.evidences.length > 0 ? (
          <section className="rounded-lg border p-4 space-y-2 text-sm">
            <h2 className="font-semibold">Evidências da pesquisa</h2>
            <ul className="space-y-2">
              {comp.evidences.map((e, i) => (
                <li key={i} className="text-muted-foreground">
                  {e.url ? (
                    <a
                      className="text-primary underline underline-offset-2"
                      href={e.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {e.text}
                    </a>
                  ) : (
                    e.text
                  )}
                  {e.checked_at
                    ? ` (consultado em ${competitionFmtDate(e.checked_at)})`
                    : ""}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="rounded-lg border p-4 space-y-2 text-sm">
          <h2 className="font-semibold">Equipes, calendário e resultados</h2>
          <p className="text-muted-foreground">
            Informação ainda não disponível. Só publicamos equipes, tabela e
            resultados quando confirmados pelo organizador em fonte pública.
          </p>
        </section>

        <section className="rounded-lg border p-4 space-y-2 text-sm">
          <h2 className="font-semibold">Regulamento e página oficial</h2>
          <div className="flex flex-col gap-1">
            {comp.regulation_url ? (
              <a
                className="text-primary underline underline-offset-2"
                href={comp.regulation_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Regulamento (fonte oficial)
              </a>
            ) : (
              <span className="text-muted-foreground">
                Regulamento: {competitionNA}
              </span>
            )}
            {comp.official_url ? (
              <a
                className="text-primary underline underline-offset-2"
                href={comp.official_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Página pública oficial
              </a>
            ) : (
              <span className="text-muted-foreground">
                Página oficial: {competitionNA}
              </span>
            )}
            {comp.source_url ? (
              <a
                className="text-primary underline underline-offset-2"
                href={comp.source_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Fonte da informação: {comp.source_name || "fonte pública"}
                {comp.last_checked_at
                  ? ` (verificada em ${competitionFmtDate(comp.last_checked_at)})`
                  : ""}
              </a>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
