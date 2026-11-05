import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  Loader2,
  PackageOpen,
  Wallet,
  Sparkles,
  CreditCard,
  RefreshCcw,
  Receipt,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"
import { useStoreOrders, useBRL } from "@/hooks/use-store"
import { formatBRL } from "@/services/store"

const ORDER_STATUS_BADGES: Record<string, string> = {
  reservado: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  confirmado: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  cancelado: "bg-destructive/10 text-destructive border-destructive/30",
  estornado: "bg-amber-500/10 text-amber-600 border-amber-500/30",
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  reservado: "Reservado",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
  estornado: "Estornado",
}

export default function StoreOrderHistory() {
  const navigate = useNavigate()
  const { orders, loading, error, reload } = useStoreOrders()
  const brl = useBRL()
  const [firstPaint, setFirstPaint] = useState(true)

  useEffect(() => {
    if (!loading) setFirstPaint(false)
  }, [loading])

  const summary = useMemo(() => {
    const active = orders.filter(
      (o) => o.status === "reservado" || o.status === "confirmado",
    )
    return {
      count: orders.length,
      activeCount: active.length,
    }
  }, [orders])

  if (loading && firstPaint) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 space-y-4">
        <Skeleton className="h-9 w-40" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Não foi possível carregar seus pedidos"
        message={error}
        onRetry={reload}
        showHomeButton={false}
        backPath="/store"
      />
    )
  }

  return (
    <div className="container max-w-3xl mx-auto py-4 px-4 pb-16 space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 -ml-2 text-muted-foreground"
        onClick={() => navigate("/store")}
      >
        <ArrowLeft className="h-4 w-4" /> Loja
      </Button>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Receipt className="h-6 w-6 text-primary" /> Meus pedidos
        </h1>
        <Button variant="ghost" size="sm" onClick={reload} className="gap-1.5">
          <RefreshCcw className="h-3.5 w-3.5" /> Atualizar
        </Button>
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">
        {summary.count} pedido{summary.count === 1 ? "" : "s"} registrado
        {summary.count === 1 ? "" : "s"}
        {summary.activeCount > 0
          ? ` • ${summary.activeCount} ativo${
              summary.activeCount === 1 ? "" : "s"
            }`
          : ""}
      </p>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16 px-6">
          <div className="p-6 rounded-3xl bg-gradient-to-br from-primary/10 to-gold/5 border border-border/40 mb-6">
            <PackageOpen className="h-12 w-12 text-primary" strokeWidth={1.4} />
          </div>
          <h2 className="text-lg font-semibold">Nenhum pedido na Loja ainda</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Quando você adquirir um produto da Loja Goplay, ele aparecerá aqui
            com o extrato completo do pagamento.
          </p>
          <Button className="mt-6" onClick={() => navigate("/store")}>
            Explorar Loja
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card
              key={order.id}
              className="border-border/50 bg-card/70 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate(`/store/orders/${order.id}`)}
            >
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-16 w-16 rounded-xl overflow-hidden bg-secondary/40 shrink-0 flex items-center justify-center">
                  {order.product_image ? (
                    <img
                      src={order.product_image}
                      alt={order.product_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PackageOpen className="h-7 w-7 text-muted-foreground/40" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {order.order_number}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] font-semibold ${
                        ORDER_STATUS_BADGES[order.status] || "bg-muted"
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status] || order.status}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm truncate">
                    {order.product_name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {order.quantity} un. •{" "}
                    {new Date(order.created_at).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    {order.paid_with_goplay_card_cents > 0 && (
                      <span className="text-[10px] text-primary flex items-center gap-1">
                        <Wallet className="h-3 w-3" />
                        {formatBRL(order.paid_with_goplay_card_cents)}
                      </span>
                    )}
                    {order.paid_with_my_points > 0 && (
                      <span className="text-[10px] text-gold flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        {order.paid_with_my_points.toLocaleString("pt-BR")} pts
                      </span>
                    )}
                    {order.paid_with_external_cents > 0 && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <CreditCard className="h-3 w-3" />
                        {formatBRL(order.paid_with_external_cents)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] text-muted-foreground">Total</p>
                  <p className="font-bold text-sm">{brl(order.total_cents)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {loading && !firstPaint && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  )
}
