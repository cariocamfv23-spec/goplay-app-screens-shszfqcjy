// Etapa D — Painel administrativo do Flyer AI (só-leitura).
//
// Métricas 100% reais, sem dado fictício:
//  - usuários ativos mensais = distinct user_id em analytics_events (30d)
//    + criadores de eventos/inscrições no período (perfis não têm last_seen);
//  - flyers criados = PNGs reais no bucket flyer-exports (pasta yyyy/mm);
//  - solicitações de IA = tabela flyer_ai_requests (todas as tentativas);
//  - custo estimado = solicitações pagas x US$ 0,067/imagem 1K (Nano Banana 2);
//  - custo mensal projetado = uso dos últimos 30 dias x 0,067.
//
// SEM botão de ativação: ativação é decisão expressa do administrador, feita
// exclusivamente por configuração no banco (app_configs) e nos segredos.
import { useCallback, useEffect, useState } from "react"
import { RefreshCw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/supabase/client"

const COST_PER_IMAGE_USD = 0.067

interface FlyerAiMetrics {
  monthlyActiveUsers: number
  totalFlyers: number
  flyersLast30d: number
  aiRequestsTotal: number
  aiRequestsLast30d: number
  aiRequestsRegistered: number
  aiRequestsRejected: number
  aiRequestsRateLimited: number
  aiDistinctUsers: number
  estimatedCostTotalUsd: number
  projectedMonthlyCostUsd: number
  utilizationRate: number
}

function StatCard(props: {
  label: string
  value: string
  hint?: string
  accent?: string
}) {
  return (
    <Card className="border-border/50 bg-card/60 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {props.label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${props.accent ?? ""}`}>
          {props.value}
        </div>
        {props.hint && (
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            {props.hint}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export function FlyerAiAdminPanel() {
  const [metrics, setMetrics] = useState<FlyerAiMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    let cancelled = false
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

    try {
      const [flyersRes, aiReqRes, telemetryRes, registrationsRes] =
        await Promise.all([
          // Solicitações de IA: RLS só devolve linhas para admin.
          supabase
            .from("flyer_ai_requests")
            .select("user_id, kind, status, created_at"),
          // Atividade real (eventos de telemetria do app inteiro).
          supabase
            .from("analytics_events")
            .select("user_id, created_at")
            .gte("created_at", since),
          // Criadores reais de eventos e inscrições no período.
          supabase
            .from("event_registrations")
            .select("user_id, created_at")
            .gte("created_at", since),
          // Config viva da flag (leitura pública do app_configs).
          supabase
            .from("app_configs")
            .select("value_int")
            .eq("key", "flyer_ai_enabled")
            .maybeSingle(),
        ])
      const flyersFlag = flagRes.data

      if (cancelled) return

      const firstError =
        flyersRes.error?.message ||
        telemetryRes.error?.message ||
        registrationsRes.error?.message
      if (firstError) setError(firstError)

      const aiRows = (flyersRes.data ?? []) as {
        user_id: string | null
        status: string
        created_at: string
      }[]
      const telemetryRows = (telemetryRes.data ?? []) as {
        user_id: string | null
      }[]
      const registrationRows = (registrationsRes.data ?? []) as {
        user_id: string | null
      }[]

      // MAU: união de quem de fato usou o app nos últimos 30 dias.
      const activeUserIds = new Set<string>()
      for (const r of telemetryRows) if (r.user_id) activeUserIds.add(r.user_id)
      for (const r of registrationRows)
        if (r.user_id) activeUserIds.add(r.user_id)

      // Flyers criados: contagem REAL no Storage (exportação grava em
      // flyer-exports/<yyyy>/<mm>/<arquivo>.png).
      let totalFlyers = 0
      let flyersLast30d = 0
      const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
      const years = await supabase.storage
        .from("flyer-exports")
        .list("", { limit: 100 })
      if (!years.error) {
        for (const year of years.data) {
          if (!/^\d{4}$/.test(year.name)) continue
          const months = await supabase.storage
            .from("flyer-exports")
            .list(year.name, { limit: 100 })
          if (months.error) continue
          for (const month of months.data) {
            const files = await supabase.storage
              .from("flyer-exports")
              .list(`${year.name}/${month.name}`, { limit: 1000 })
            if (files.error) continue
            for (const file of files.data) {
              if (!file.name.toLowerCase().endsWith(".png")) continue
              totalFlyers++
              if (
                file.created_at &&
                new Date(file.created_at).getTime() >= cutoff
              ) {
                flyersLast30d++
              }
            }
          }
        }
      }

      const registered = aiRows.filter((r) => r.status === "registered").length
      const last30 = aiRows.filter((r) => r.created_at >= since).length
      const distinctAiUsers = new Set(
        aiRows.map((r) => r.user_id).filter(Boolean),
      ).size

      if (!cancelled) {
        setMetrics({
          monthlyActiveUsers: activeUserIds.size,
          totalFlyers,
          flyersLast30d,
          aiRequestsTotal: aiRows.length,
          aiRequestsLast30d: last30,
          aiRequestsRegistered: registered,
          aiRequestsRejected: aiRows.filter((r) => r.status === "rejected")
            .length,
          aiRequestsRateLimited: aiRows.filter((r) =>
            r.status.startsWith("rate_limited"),
          ).length,
          aiDistinctUsers: distinctAiUsers,
          // Custo estimado usa só solicitações que consumiram o provedor.
          estimatedCostTotalUsd: registered * COST_PER_IMAGE_USD,
          projectedMonthlyCostUsd:
            aiRows.filter(
              (r) => r.status === "registered" && r.created_at >= since,
            ).length * COST_PER_IMAGE_USD,
          // Taxa de utilização: solicitantes de IA / usuários ativos.
          utilizationRate:
            activeUserIds.size > 0
              ? (distinctAiUsers / activeUserIds.size) * 100
              : 0,
        })
        const flagValue = (flyersFlag as { value_int?: number | null } | null)
          ?.value_int
        setAiEnabled(flagValue === 1)
      }
    } catch (err) {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : "Erro inesperado.")
      }
    } finally {
      if (!cancelled) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            Flyer AI — métricas do piloto
          </h2>
          <p className="text-xs text-muted-foreground">
            Dados reais do banco e do Storage. Sem valor fictício.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {aiEnabled !== null && (
            <Badge
              variant="outline"
              className={
                aiEnabled
                  ? "border-emerald-500/40 text-emerald-600"
                  : "border-amber-500/40 text-amber-600"
              }
            >
              IA {aiEnabled ? "ativada" : "desativada"}
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Recarregar métricas do Flyer AI"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                loading ? "animate-spin motion-reduce:animate-none" : ""
              }`}
              aria-hidden
            />
            Recarregar
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Usuários ativos (30d)"
          value={loading ? "…" : String(metrics?.monthlyActiveUsers ?? 0)}
          hint="Distintos com atividade real no app no período"
        />
        <StatCard
          label="Flyers criados"
          value={loading ? "…" : String(metrics?.totalFlyers ?? 0)}
          hint={`${metrics?.flyersLast30d ?? 0} nos últimos 30 dias`}
        />
        <StatCard
          label="Solicitações de IA"
          value={loading ? "…" : String(metrics?.aiRequestsTotal ?? 0)}
          hint={`${metrics?.aiRequestsLast30d ?? 0} nos últimos 30 dias`}
        />
        <StatCard
          label="Taxa de utilização"
          value={
            loading ? "…" : `${(metrics?.utilizationRate ?? 0).toFixed(1)}%`
          }
          hint="Solicitantes de IA / usuários ativos"
        />
        <StatCard
          label="Custo estimado (total)"
          value={
            loading
              ? "…"
              : `US$ ${(metrics?.estimatedCostTotalUsd ?? 0).toFixed(2)}`
          }
          hint="Solicitações registradas x US$ 0,067/imagem 1K"
        />
        <StatCard
          label="Custo mensal projetado"
          value={
            loading
              ? "…"
              : `US$ ${(metrics?.projectedMonthlyCostUsd ?? 0).toFixed(2)}`
          }
          hint="Uso dos últimos 30 dias x US$ 0,067"
        />
        <StatCard
          label="Solicitações recusadas"
          value={loading ? "…" : String(metrics?.aiRequestsRejected ?? 0)}
          hint="Bloqueadas por teto/flag/provedor"
        />
        <StatCard
          label="Limitadas por cota"
          value={loading ? "…" : String(metrics?.aiRequestsRateLimited ?? 0)}
          hint="Teto global ou limite diário por usuário"
        />
      </div>

      <div
        role="note"
        className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-[11px] leading-snug text-muted-foreground"
      >
        Ativação da geração por IA será reavaliada ao marco de{" "}
        <strong className="font-semibold text-foreground">
          1.000 usuários ativos mensais
        </strong>{" "}
        — decisão expressa do administrador, nunca automática.
      </div>
    </div>
  )
}
