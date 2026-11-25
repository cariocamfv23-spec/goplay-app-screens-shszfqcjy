import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Loader2,
  PackageOpen,
  Wallet,
  Sparkles,
  CreditCard,
  ShieldCheck,
  Clock,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"
import { useBRL } from "@/hooks/use-store"
import { formatBRL, storeService, type StoreOrder } from "@/services/store"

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

export default function StoreOrderDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const brl = useBRL()
  const [order, setOrder] = useState<StoreOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    const res = await storeService.getMyStoreOrders()
    const found = res.data.find((o) => o.id === id) || null
    setOrder(found)
    setError(res.error)
    setLoading(false)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // Retorno do checkout do Mercado Pago (back_urls do MP): /store/orders?pedido=...
  // na LISTA de pedidos; aqui o deep-link direto ?order=<id> reabre o checkout
  // se o pedido ainda estiver reservado e sem confirmação legítima.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("order") === id) {
      window.history.replaceState({}, "", window.location.pathname)
    }
  }, [id])

  const handleResumePayment = async () => {
    if (!order || paying) return
    setPaying(true)
    const result = await storeService.resumeExternalPayment(order.id)
    setPaying(false)
    if (result.success && result.checkoutUrl) {
      window.location.href = result.checkoutUrl
      return
    }
    if (result.unavailable) {
      toast.warning(result.message || "Pagamento externo indisponível.")
      return
    }
    toast.error(result.error || "Não foi possível retomar o pagamento.")
  }

  if (loading) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Não foi possível carregar o pedido"
        message={error}
        onRetry={() => window.location.reload()}
        showHomeButton={false}
      />
    )
  }

  if (!order) {
    return (
      <div className="container max-w-3xl mx-auto py-10 px-4 text-center space-y-4">
        <PackageOpen className="h-12 w-12 text-muted-foreground/50 mx-auto" />
        <h1 className="text-xl font-bold">Pedido não encontrado</h1>
        <Button onClick={() => navigate("/store/orders")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar aos pedidos
        </Button>
      </div>
    )
  }

  const pointsCents = Math.floor(
    (order.paid_with_my_points || 0) *
      (Number(order.points_to_cents_rate) || 0),
  )

  return (
    <div className="container max-w-3xl mx-auto py-4 px-4 pb-16 space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 -ml-2 text-muted-foreground"
        onClick={() => navigate("/store/orders")}
      >
        <ArrowLeft className="h-4 w-4" /> Meus pedidos
      </Button>

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono text-muted-foreground">
            {order.order_number}
          </p>
          <h1 className="text-2xl font-bold">{order.product_name}</h1>
        </div>
        <Badge
          variant="outline"
          className={`text-[10px] font-semibold ${
            ORDER_STATUS_BADGES[order.status] || "bg-muted"
          }`}
        >
          {ORDER_STATUS_LABELS[order.status] || order.status}
        </Badge>
      </div>

      <Card className="border-border/50 bg-card/70">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="h-20 w-20 rounded-xl overflow-hidden bg-secondary/40 shrink-0 flex items-center justify-center">
            {order.product_image ? (
              <img
                src={order.product_image}
                alt={order.product_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <PackageOpen className="h-9 w-9 text-muted-foreground/40" />
            )}
          </div>
          <div className="flex-1 space-y-1">
            <Badge variant="secondary" className="text-[10px]">
              {order.product_category}
            </Badge>
            <p className="text-sm text-muted-foreground">
              Quantidade: <strong>{order.quantity}</strong> • Unidade:{" "}
              <strong>{brl(order.unit_price_cents)}</strong>
            </p>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(order.created_at).toLocaleString("pt-BR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Extrato do pagamento */}
      <Card className="border-primary/25 bg-gradient-to-br from-primary/[0.04] to-gold/[0.04]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Extrato do pagamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total do pedido</span>
            <span className="font-bold">{brl(order.total_cents)}</span>
          </div>
          {order.paid_with_my_points > 0 && (
            <div className="flex justify-between text-gold">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                MyPoints ({order.paid_with_my_points.toLocaleString("pt-BR")}{" "}
                pts)
              </span>
              <span>−{formatBRL(pointsCents)}</span>
            </div>
          )}
          {order.paid_with_goplay_card_cents > 0 && (
            <div className="flex justify-between text-primary">
              <span className="flex items-center gap-1">
                <Wallet className="h-3 w-3" /> Cartão Goplay
              </span>
              <span>−{formatBRL(order.paid_with_goplay_card_cents)}</span>
            </div>
          )}
          {order.paid_with_external_cents > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span className="flex items-center gap-1">
                <CreditCard className="h-3 w-3" /> Parte externa (
                {order.external_payment_method === "pix" ? "Pix" : "Cartão"})
              </span>
              <span>{formatBRL(order.paid_with_external_cents)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Status do pagamento externo</span>
            <span>
              {order.external_payment_status === "not_required"
                ? "Não necessário"
                : order.external_payment_status}
            </span>
          </div>
          {order.status === "reservado" &&
            order.external_payment_status === "pending" && (
              <Button
                size="sm"
                className="w-full mt-2"
                onClick={handleResumePayment}
                disabled={paying}
              >
                {paying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    Concluir pagamento no Mercado Pago
                  </>
                )}
              </Button>
            )}
        </CardContent>
      </Card>
    </div>
  )
}
