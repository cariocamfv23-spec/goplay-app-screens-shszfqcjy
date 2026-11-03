import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Gift,
  Coins,
  AlertTriangle,
  CheckCircle2,
  Package,
  Calendar,
  FileText,
  Loader2,
  ArrowRight,
} from "lucide-react"
import {
  Reward,
  redeemReward,
  RedeemRewardResult,
} from "@/services/marketplace"
import { toast } from "sonner"
import { useNavigate } from "react-router-dom"

interface RedeemRewardModalProps {
  reward: Reward | null
  userBalance: number
  isOpen: boolean
  onClose: () => void
  onSuccess: (result: RedeemRewardResult) => void
}

export function RedeemRewardModal({
  reward,
  userBalance,
  isOpen,
  onClose,
  onSuccess,
}: RedeemRewardModalProps) {
  const navigate = useNavigate()
  const [isRedeeming, setIsRedeeming] = useState(false)
  const [redeemedResult, setRedeemedResult] =
    useState<RedeemRewardResult | null>(null)

  if (!reward) return null

  const hasEnoughPoints = userBalance >= reward.points_cost
  const remainingPoints = userBalance - reward.points_cost
  const isOutOfStock = reward.stock <= 0

  const handleConfirmRedeem = async () => {
    if (!hasEnoughPoints || isOutOfStock || isRedeeming) return

    setIsRedeeming(true)
    try {
      const result = await redeemReward(reward.id)
      if (result.success) {
        toast.success(result.message || "Recompensa resgatada com sucesso!")
        setRedeemedResult(result)
        onSuccess(result)
      } else {
        toast.error(result.message || "Não foi possível concluir o resgate.")
      }
    } catch {
      toast.error("Erro inesperado ao resgatar recompensa.")
    } finally {
      setIsRedeeming(false)
    }
  }

  const handleModalClose = () => {
    if (isRedeeming) return
    setRedeemedResult(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleModalClose()}>
      <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-xl border border-primary/20 shadow-2xl">
        {!redeemedResult ? (
          <>
            <DialogHeader className="text-left space-y-2">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-primary/10 text-primary border-primary/30 text-xs px-2.5 py-0.5 rounded-full"
                >
                  {reward.category}
                </Badge>
                {isOutOfStock ? (
                  <Badge variant="destructive" className="text-xs">
                    Esgotado
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 text-amber-500 bg-amber-500/10 text-xs"
                  >
                    {reward.stock}{" "}
                    {reward.stock === 1 ? "disponível" : "disponíveis"}
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-xl font-black text-foreground">
                {reward.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground line-clamp-3">
                {reward.description ||
                  "Recompensa exclusiva do programa Goplay Rewards."}
              </DialogDescription>
            </DialogHeader>

            {/* Imagem da recompensa */}
            <div className="relative w-full h-44 rounded-xl overflow-hidden bg-secondary/30 border border-border/40 my-1 flex items-center justify-center">
              {reward.image_url ? (
                <img
                  src={reward.image_url}
                  alt={reward.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Gift className="w-16 h-16 text-primary/40" />
              )}
            </div>

            {/* Regras e validade */}
            {(reward.rules || reward.expires_at) && (
              <div className="rounded-lg bg-secondary/30 p-3 border border-border/40 space-y-1.5 text-xs">
                {reward.rules && (
                  <div className="flex items-start gap-1.5 text-muted-foreground">
                    <FileText className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                    <span>
                      <strong className="text-foreground">Regras:</strong>{" "}
                      {reward.rules}
                    </span>
                  </div>
                )}
                {reward.expires_at && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>
                      <strong className="text-foreground">Válido até:</strong>{" "}
                      {new Date(reward.expires_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Painel financeiro do resgate */}
            <div className="rounded-xl bg-gradient-to-br from-primary/10 via-background to-amber-500/5 p-4 border border-primary/20 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-500" />
                  Seu saldo atual:
                </span>
                <span className="font-bold text-foreground">
                  {userBalance.toLocaleString("pt-BR")} pts
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-primary" />
                  Custo da recompensa:
                </span>
                <span className="font-extrabold text-primary">
                  {reward.points_cost.toLocaleString("pt-BR")} pts
                </span>
              </div>

              <Separator className="bg-border/60" />

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Saldo após o resgate:
                </span>
                <span
                  className={`font-black ${
                    hasEnoughPoints ? "text-emerald-500" : "text-destructive"
                  }`}
                >
                  {hasEnoughPoints
                    ? `${remainingPoints.toLocaleString("pt-BR")} pts`
                    : "Saldo insuficiente"}
                </span>
              </div>

              {!hasEnoughPoints && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Faltam{" "}
                    <strong>
                      {(reward.points_cost - userBalance).toLocaleString(
                        "pt-BR",
                      )}{" "}
                      pontos
                    </strong>{" "}
                    para você resgatar este item.
                  </span>
                </div>
              )}

              {isOutOfStock && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 text-xs">
                  <Package className="w-4 h-4 shrink-0" />
                  <span>
                    Esta recompensa está temporariamente com o estoque esgotado.
                  </span>
                </div>
              )}
            </div>

            <DialogFooter className="flex sm:flex-row gap-2 pt-2">
              <Button
                variant="outline"
                onClick={handleModalClose}
                disabled={isRedeeming}
                className="w-full sm:w-auto"
              >
                Voltar
              </Button>
              <Button
                onClick={handleConfirmRedeem}
                disabled={!hasEnoughPoints || isOutOfStock || isRedeeming}
                className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-primary-foreground font-bold shadow-lg shadow-primary/20"
              >
                {isRedeeming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processando resgate...
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4 mr-2" />
                    Confirmar Resgate
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          /* Estado de Sucesso */
          <div className="py-6 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-500">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <DialogTitle className="text-2xl font-black text-foreground">
                Resgate Confirmado!
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                Seu pedido foi registrado e os pontos foram debitados no saldo
                MyPoints.
              </p>
            </div>

            <div className="rounded-xl bg-secondary/30 p-4 border border-border/50 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nº do Pedido:</span>
                <span className="font-mono font-bold text-primary">
                  {redeemedResult.order_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Recompensa:</span>
                <span className="font-semibold text-foreground">
                  {reward.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Pontos Utilizados:
                </span>
                <span className="font-bold text-amber-500">
                  -{reward.points_cost} pts
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Novo Saldo:</span>
                <span className="font-bold text-emerald-500">
                  {redeemedResult.new_balance?.toLocaleString("pt-BR")} pts
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status Atual:</span>
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-500 border-amber-500/30"
                >
                  Aguardando aprovação
                </Badge>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                variant="outline"
                onClick={handleModalClose}
                className="w-full"
              >
                Continuar no Marketplace
              </Button>
              <Button
                onClick={() => {
                  handleModalClose()
                  navigate("/orders")
                }}
                className="w-full bg-primary text-primary-foreground font-bold"
              >
                Ver Meus Pedidos
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
