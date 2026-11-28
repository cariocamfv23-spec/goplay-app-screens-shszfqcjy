// Arena Go 3.5-C: seção de indicadores editoriais reais do painel admin.
// Consumo exclusivo de arenaTaxonomyService.getAdminIndicators() — sem números fictícios.
import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Globe2,
  Home,
  Users,
  Trophy,
  Rss,
  AlertTriangle,
  FileEdit,
  Clock,
  RotateCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { arenaTaxonomyService } from "@/services/arena-taxonomy"
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"

type AdminIndicators = NonNullable<Awaited<ReturnType<typeof arenaTaxonomyService.getAdminIndicators>>["data"]>

interface Props {
  refreshKey?: number
}

function sortEntries(entries: [string, number][]) {
  return entries.sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"),
  )
}

function CountRow({
  label,
  count,
  muted,
}: {
  label: string
  count: number
  muted?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1 text-sm">
      <span className={muted ? "text-muted-foreground" : ""}>{label}</span>
      <Badge variant="outline" className="font-mono text-xs">
        {count}
      </Badge>
    </div>
  )
}

export function AdminArenaIndicators({ refreshKey = 0 }: Props) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<AdminIndicators | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    const res = await arenaTaxonomyService.getAdminIndicators()
    if (res.error) setError(res.error)
    else setData(res.data)
    setLoading(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Indicadores Editoriais</CardTitle>
          <CardDescription>
            Carregando indicadores reais do banco...
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </CardContent>
      </Card>
    )
  }

  if (error || !data) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="py-6 text-center space-y-2">
          <AlertTriangle className="w-6 h-6 text-destructive mx-auto" />
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar os indicadores editoriais: {error}
          </p>
          <Button variant="outline" size="sm" onClick={load} className="gap-2">
            <RotateCw className="w-4 h-4" />
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  const world = data.byArea["World"] ?? 0
  const amateur = data.byArea["Amateur"] ?? 0
  const unclassified = data.byArea[UNCLASSIFIED] ?? 0

  const areaRows: {
    key: string
    label: string
    count: number
    icon: React.ReactNode
    className?: string
  }[] = [
    {
      key: "world",
      label: "World (profissional/mundial)",
      count: world,
      icon: <Globe2 className="w-4 h-4 text-primary" />,
    },
    {
      key: "amateur",
      label: "Amateur (várzea/comunidade)",
      count: amateur,
      icon: <Home className="w-4 h-4 text-amber-500" />,
    },
    {
      key: "unclassified",
      label: "A classificar",
      count: unclassified,
      icon: <FileEdit className="w-4 h-4 text-muted-foreground" />,
      className: "opacity-80",
    },
  ]

  const genderRows = sortEntries(Object.entries(data.byGender)).map(
    ([label, count]) => ({
      label:
        label === GENDER_NOT_INFORMED ? `${label} (sem classificação)` : label,
      count,
      muted: label === GENDER_NOT_INFORMED,
    }),
  )
  const sportRows = sortEntries(Object.entries(data.bySport))
  const levelRows = sortEntries(Object.entries(data.byLevel))
  const ageRows = sortEntries(Object.entries(data.byAgeCategory))

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-primary" />
              Indicadores Editoriais (World × Amateur)
            </CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            className="gap-2"
            aria-label="Atualizar indicadores editoriais"
          >
            <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
        <CardDescription>
          Números reais de `news_articles` e `news_sources` — por área, gênero,
          modalidade, nível e faixa etária.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Resumo */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border bg-background/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
              <span>Total de artigos</span>
              <Trophy className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold">{data.total}</div>
            <p className="text-[11px] text-muted-foreground">
              {data.total >= 1000
                ? "Limite de leitura: 1000 notícias"
                : "Notícias na base"}
            </p>
          </div>
          <div className="p-3 rounded-xl border bg-background/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
              <span>Fontes ativas</span>
              <Rss className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-500">
              {data.activeSources}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Feeds monitorados
            </p>
          </div>
          <div className="p-3 rounded-xl border bg-background/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
              <span>Fontes com erro</span>
              <AlertTriangle className="w-4 h-4 text-destructive" />
            </div>
            <div className="text-2xl font-bold text-destructive">
              {data.sourcesWithErrors}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Ativas com last_error
            </p>
          </div>
          <div className="p-3 rounded-xl border bg-background/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
              <span>Pendentes de aprovação</span>
              <FileEdit className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-500">
              {data.pendingApproval}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Rascunhos aguardando curadoria
            </p>
          </div>
        </div>

        {/* Distribuição por área */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {areaRows.map((row) => (
            <div
              key={row.key}
              className={`p-3 rounded-xl border space-y-1 ${row.className ?? ""}`}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                {row.icon}
                <span>{row.label}</span>
              </div>
              <div className="text-2xl font-bold">{row.count}</div>
            </div>
          ))}
        </div>

        {/* Gênero, modalidade, faixa etária, nível */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl border space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
              <Users className="w-4 h-4 text-primary" />
              Por gênero
            </div>
            {genderRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum artigo classificado por gênero ainda.
              </p>
            ) : (
              genderRows.map((r) => (
                <CountRow
                  key={r.label}
                  label={r.label}
                  count={r.count}
                  muted={r.muted}
                />
              ))
            )}
          </div>
          <div className="p-3 rounded-xl border space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
              <Trophy className="w-4 h-4 text-primary" />
              Por modalidade
            </div>
            {sportRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum artigo classificado por modalidade ainda.
              </p>
            ) : (
              sportRows.map(([label, count]) => (
                <CountRow key={label} label={label} count={count} />
              ))
            )}
          </div>
          <div className="p-3 rounded-xl border space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
              <Users className="w-4 h-4 text-primary" />
              Por faixa etária
            </div>
            {ageRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum artigo classificado por faixa etária ainda.
              </p>
            ) : (
              ageRows.map(([label, count]) => (
                <CountRow key={label} label={label} count={count} />
              ))
            )}
          </div>
          <div className="p-3 rounded-xl border space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
              <Users className="w-4 h-4 text-primary" />
              Por nível
            </div>
            {levelRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum artigo classificado por nível ainda.
              </p>
            ) : (
              levelRows.map(([label, count]) => (
                <CountRow key={label} label={label} count={count} />
              ))
            )}
          </div>
          <div className="p-3 rounded-xl border space-y-1 md:col-span-2">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
              <Clock className="w-4 h-4 text-primary" />
              Última execução de ingestão
            </div>
            <p className="text-sm">
              {data.lastRunAt
                ? new Date(data.lastRunAt).toLocaleString("pt-BR")
                : "Nenhuma execução registrada"}
              {data.lastRunStatus ? (
                <Badge
                  variant="outline"
                  className="ml-2 capitalize text-[11px]"
                >
                  {data.lastRunStatus}
                </Badge>
              ) : null}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
