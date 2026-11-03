import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  Calendar,
  Coins,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  RotateCcw,
  Gift,
  FileText,
  ShieldCheck,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  getMyRewardOrderById,
  RewardOrder,
  RewardOrderStatus,
} from "@/services/marketplace"

export default function OrderDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<RewardOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadOrder = async () => {
    if (!id) return
    setIsLoading(true)
    try {
      const data = await getMyRewardOrderById(id)
      setOrder(data)
    } catch (err) {
      console.error("Erro ao carregar pedido:", err)
      setOrder(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadOrder()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const getStatusBadge = (status: RewardOrderStatus) => {
    switch (status) {
      case "Aguardando aprovação":
        return (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-500 border-amber-500/30 flex items-center gap-1"
          >
            <Clock className="w-3.5 h-3.5" />
            Aguardando aprovação
          </Badge>
        )
      case "Aprovado":
      case "Em processamento":
        return (
          <Badge
            variant="outline"
            className="bg-primary/10 text-primary border-primary/30 flex items-center gap-1"
          >
            <Clock className="w-3.5 h-3.5" />
            {status}
          </Badge>
        )
      case "Disponível para retirada":
        return (
          <Badge
            variant="outline"
            className="bg-purple-500/10 text-purple-400 border-purple-500/30 flex items-center gap-1"
          >
            <Gift className="w-3.5 h-3.5" />
            Disponível para Retirada
          </Badge>
        )
      case "Enviado":
        return (
          <Badge
            variant="outline"
            className="bg-blue-500/10 text-blue-400 border-blue-500/30 flex items-center gap-1"
          >
            <Truck className="w-3.5 h-3.5" />
            Enviado
          </Badge>
        )
      case "Concluído":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Concluído
          </Badge>
        )
      case "Recusado":
      case "Cancelado":
        return (
          <Badge
            variant="outline"
            className="bg-destructive/10 text-destructive border-destructive/30 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {status} (Pontos Estornados)
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background p-6 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          Pedido não encontrado
        </h2>
        <p className="text-xs text-muted-foreground">
          O pedido solicitado não existe ou você não possui permissão para
          visualizá-lo.
        </p>
        <Button onClick={() => navigate("/orders")} variant="outline" size="sm">
          Voltar para meus pedidos
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="sticky top-0 z-20 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/orders")}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black text-foreground">
                  Detalhes do Pedido
                </h1>
                <span className="font-mono text-xs font-bold text-primary">
                  {order.order_number}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Resgate via Goplay Rewards
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={loadOrder}
            title="Atualizar pedido"
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Card Principal da Recompensa */}
        <Card className="rounded-2xl border border-border/50 bg-card overflow-hidden shadow-lg">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                  Status Atual
                </span>
                <div className="mt-1">{getStatusBadge(order.status)}</div>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-muted-foreground block">
                  Data do Resgate
                </span>
                <span className="text-xs font-semibold text-foreground flex items-center gap-1 sm:justify-end">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  {new Date(order.created_at).toLocaleString("pt-BR")}
                </span>
              </div>
            </div>

            <Separator className="bg-border/60" />

            {/* Item do Pedido */}
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden bg-secondary/30 border border-border/40 shrink-0 flex items-center justify-center">
                {order.reward_image_url ? (
                  <img
                    src={order.reward_image_url}
                    alt={order.reward_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Gift className="w-10 h-10 text-primary/40" />
                )}
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <Badge
                  variant="secondary"
                  className="text-[10px] px-2.5 py-0.5 bg-primary/10 text-primary border-primary/20"
                >
                  {order.reward_category}
                </Badge>
                <h2 className="text-lg font-bold text-foreground">
                  {order.reward_name}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Pontos Utilizados:
                  </span>
                  <span className="text-base font-black text-amber-500 flex items-center gap-1">
                    <Coins className="w-4 h-4 text-amber-500" />
                    {order.points_cost.toLocaleString("pt-BR")} pts
                  </span>
                </div>
              </div>
            </div>

            {/* Observações da equipe ou entrega se houver */}
            {(order.admin_notes || order.delivery_notes) && (
              <div className="rounded-xl bg-secondary/30 p-4 border border-border/40 space-y-2 text-xs">
                {order.admin_notes && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-primary" />
                      Observações da Equipe Goplay:
                    </span>
                    <p className="text-muted-foreground pl-5">
                      {order.admin_notes}
                    </p>
                  </div>
                )}
                {order.delivery_notes && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-blue-400" />
                      Instruções de Entrega / Retirada:
                    </span>
                    <p className="text-muted-foreground pl-5">
                      {order.delivery_notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Linha do Tempo / Histórico Real de Alterações */}
        <Card className="rounded-2xl border border-border/50 bg-card overflow-hidden">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Histórico de Acompanhamento
            </h3>

            {order.history && order.history.length > 0 ? (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
                {order.history.map((step, idx) => (
                  <div key={step.id || idx} className="relative">
                    <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary border-2 border-background flex items-center justify-center text-[10px] text-primary-foreground font-bold" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-foreground">
                          {step.new_status}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(step.created_at).toLocaleString("pt-BR")}
                        </span>
                      </div>
                      {step.note && (
                        <p className="text-xs text-muted-foreground bg-secondary/30 p-2 rounded-lg border border-border/30">
                          {step.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Nenhuma alteração registrada até o momento.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Informações de Segurança e Integridade */}
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 flex items-center gap-3 text-xs text-muted-foreground">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
          <span>
            Este resgate possui registro transacional atômico no ledger de
            pontos Goplay. Em caso de dúvidas ou cancelamento pelo suporte,
            entre em contato através da central.
          </span>
        </div>
      </div>
    </div>
  )
}
