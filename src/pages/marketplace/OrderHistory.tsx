import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Package,
  Calendar,
  Coins,
  ChevronRight,
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  RotateCcw,
  Gift,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  getMyRewardOrders,
  RewardOrder,
  RewardOrderStatus,
} from "@/services/marketplace"

export default function OrderHistory() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<RewardOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadOrders = async () => {
    setIsLoading(true)
    try {
      const data = await getMyRewardOrders()
      setOrders(data)
    } catch (err) {
      console.error("Erro ao carregar histórico de pedidos:", err)
      setOrders([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const getStatusBadge = (status: RewardOrderStatus) => {
    switch (status) {
      case "Aguardando aprovação":
        return (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-500 border-amber-500/30 flex items-center gap-1 text-xs"
          >
            <Clock className="w-3 h-3" />
            Aguardando aprovação
          </Badge>
        )
      case "Aprovado":
      case "Em processamento":
        return (
          <Badge
            variant="outline"
            className="bg-primary/10 text-primary border-primary/30 flex items-center gap-1 text-xs"
          >
            <Clock className="w-3 h-3" />
            {status}
          </Badge>
        )
      case "Disponível para retirada":
        return (
          <Badge
            variant="outline"
            className="bg-purple-500/10 text-purple-400 border-purple-500/30 flex items-center gap-1 text-xs"
          >
            <Gift className="w-3 h-3" />
            Pronto p/ Retirada
          </Badge>
        )
      case "Enviado":
        return (
          <Badge
            variant="outline"
            className="bg-blue-500/10 text-blue-400 border-blue-500/30 flex items-center gap-1 text-xs"
          >
            <Truck className="w-3 h-3" />
            Enviado
          </Badge>
        )
      case "Concluído":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 flex items-center gap-1 text-xs"
          >
            <CheckCircle2 className="w-3 h-3" />
            Concluído
          </Badge>
        )
      case "Recusado":
      case "Cancelado":
        return (
          <Badge
            variant="outline"
            className="bg-destructive/10 text-destructive border-destructive/30 flex items-center gap-1 text-xs"
          >
            <RotateCcw className="w-3 h-3" />
            {status} (Pontos Estornados)
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="sticky top-0 z-20 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/marketplace")}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-lg font-black text-foreground">
                Meus Resgates
              </h1>
              <p className="text-xs text-muted-foreground">
                Histórico de recompensas resgatadas com Goplay Points
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={loadOrders}
            title="Atualizar pedidos"
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-card border border-border/40 p-4 animate-pulse space-y-3"
              >
                <div className="h-4 bg-muted/40 rounded w-1/3" />
                <div className="h-4 bg-muted/30 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary/20 bg-card/40 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
              <Package className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                Nenhum resgate realizado ainda
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Explore o catálogo do Goplay Rewards e troque seus pontos
                acumulados por produtos, uniformes ou experiências esportivas
                exclusivas.
              </p>
            </div>
            <Button
              onClick={() => navigate("/marketplace")}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs"
            >
              Explorar Catálogo
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Card
                key={order.id}
                onClick={() => navigate(`/marketplace/orders/${order.id}`)}
                className="cursor-pointer group overflow-hidden rounded-2xl border border-border/50 hover:border-primary/50 bg-card hover:shadow-lg transition-all"
              >
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-secondary/30 border border-border/40 shrink-0 flex items-center justify-center">
                      {order.reward_image_url ? (
                        <img
                          src={order.reward_image_url}
                          alt={order.reward_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <Gift className="w-7 h-7 text-primary/40" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {order.order_number}
                        </span>
                        <span className="text-muted-foreground text-xs">•</span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(order.created_at).toLocaleDateString(
                            "pt-BR",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                        {order.reward_name}
                      </h3>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-amber-500 flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-amber-500" />
                          {order.points_cost.toLocaleString("pt-BR")} pts
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-2 py-0 bg-secondary/60 text-muted-foreground"
                        >
                          {order.reward_category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-border/40">
                    {getStatusBadge(order.status)}
                    <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground">
                      <span>Ver detalhes</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
