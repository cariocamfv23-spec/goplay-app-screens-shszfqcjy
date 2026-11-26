import { useEffect, useState } from "react"
import {
  ShoppingBag,
  PackageCheck,
  PackageX,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  RefreshCw,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { storeService, formatBRL, type StoreIndicators } from "@/services/store"

interface Props {
  /** Muda quando produtos/pedidos mudam — força nova leitura dos indicadores. */
  refreshKey?: number
}

function IndicatorCard({
  icon,
  label,
  value,
  tone,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  tone: "primary" | "amber" | "emerald" | "red" | "muted"
  hint?: string
}) {
  const tones: Record<string, string> = {
    primary: "text-primary bg-primary/10 border-primary/20",
    amber: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    emerald: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    red: "text-destructive bg-destructive/10 border-destructive/20",
    muted: "text-muted-foreground bg-muted/40 border-border/40",
  }
  return (
    <Card className="border-border/50 bg-card">
      <CardContent className="p-4 flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tones[tone]}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase font-semibold text-muted-foreground truncate">
            {label}
          </p>
          <p className="text-lg font-black text-foreground leading-tight">
            {value}
          </p>
          {hint && (
            <p className="text-[10px] text-muted-foreground truncate">{hint}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function StoreIndicatorsCards({ refreshKey = 0 }: Props) {
  const [indicators, setIndicators] = useState<StoreIndicators | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      const res = await storeService.adminGetIndicators()
      if (cancelled) return
      if (res.error) {
        toast.error(`Erro ao carregar indicadores: ${res.error}`)
      } else if (res.data) {
        setIndicators(res.data)
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [refreshKey, reloadTick])

  if (loading && !indicators) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-[76px] rounded-2xl" />
        ))}
      </div>
    )
  }

  if (!indicators) return null

  const p = indicators.products
  const o = indicators.orders

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-foreground uppercase tracking-wide">
          Indicadores da Loja
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setReloadTick((t) => t + 1)}
          title="Atualizar indicadores"
          aria-label="Atualizar indicadores"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <IndicatorCard
          icon={<ShoppingBag className="w-4 h-4" />}
          label="Produtos cadastrados"
          value={String(p.total)}
          tone="primary"
          hint={`${p.inactive} inativo(s)`}
        />
        <IndicatorCard
          icon={<PackageCheck className="w-4 h-4" />}
          label="Produtos ativos"
          value={String(p.active)}
          tone="emerald"
          hint={`${p.featured} em destaque`}
        />
        <IndicatorCard
          icon={<PackageX className="w-4 h-4" />}
          label="Sem estoque"
          value={String(p.out_of_stock)}
          tone="red"
        />
        {/* Pedidos reservados (aguardando pagamento, interna ou externa) NÃO
            são receita — separados dos confirmados. external_* soma reserved:
            breakdown mutuamente exclusivo, sem duplicidade. */}
        <IndicatorCard
          icon={<Clock className="w-4 h-4" />}
          label="Pedidos pendentes"
          value={String(o.reserved)}
          tone="amber"
          hint={
            o.external_pending > 0
              ? `${o.external_pending} c/ pgto. externo pendente`
              : "aguardando pagamento"
          }
        />
        <IndicatorCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="Pedidos pagos"
          value={String(o.confirmed)}
          tone="emerald"
          hint={`${o.cancelled + o.refunded} cancelado(s)/estornado(s)`}
        />
        <IndicatorCard
          icon={<TrendingUp className="w-4 h-4" />}
          label="Total vendido confirmado"
          value={formatBRL(o.confirmed_revenue_cents)}
          tone="primary"
          hint="só pedidos confirmados"
        />
      </div>
      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
        <XCircle className="w-3 h-3" />
        Pedidos pendentes (reservados, inclusive c/ pagamento externo pendente)
        não entram no total vendido — só contam receita os pedidos confirmados.
      </p>
    </div>
  )
}
