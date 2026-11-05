import { useState, useEffect, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  SlidersHorizontal,
  Coins,
  History,
  Gift,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Clock,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth"
import { myPointsService } from "@/services/my-points"
import {
  Reward,
  REWARD_CATEGORIES,
  getActiveRewards,
  getMyRewardOrders,
  RewardOrder,
} from "@/services/marketplace"
import { RedeemRewardModal } from "@/components/marketplace/RedeemRewardModal"
import { StoreModeSwitcher } from "@/components/store/StoreModeSwitcher"

export default function Marketplace() {
  const navigate = useNavigate()
  const { user } = useAuth()

  // Estado do saldo real via getMyPointsSummary
  const [balance, setBalance] = useState<number>(0)
  const [isLoadingBalance, setIsLoadingBalance] = useState(true)

  // Estado do catálogo de recompensas
  const [rewards, setRewards] = useState<Reward[]>([])
  const [isLoadingRewards, setIsLoadingRewards] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")

  // Estado de pedidos recentes do usuário
  const [recentOrders, setRecentOrders] = useState<RewardOrder[]>([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(true)

  // Modal de resgate
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Carrega saldo real do usuário
  const loadBalance = useCallback(async () => {
    if (!user) {
      setBalance(0)
      setIsLoadingBalance(false)
      return
    }
    try {
      const res = await myPointsService.getSummary()
      setBalance(res.data?.balance || 0)
    } catch (err) {
      console.error("Erro ao carregar saldo:", err)
      setBalance(0)
    } finally {
      setIsLoadingBalance(false)
    }
  }, [user])

  // Carrega catálogo de recompensas reais
  const loadRewards = useCallback(async () => {
    setIsLoadingRewards(true)
    try {
      const data = await getActiveRewards(selectedCategory)
      setRewards(data)
    } catch (err) {
      console.error("Erro ao carregar recompensas:", err)
      setRewards([])
    } finally {
      setIsLoadingRewards(false)
    }
  }, [selectedCategory])

  // Carrega pedidos recentes do usuário
  const loadOrders = useCallback(async () => {
    if (!user) {
      setRecentOrders([])
      setIsLoadingOrders(false)
      return
    }
    setIsLoadingOrders(true)
    try {
      const orders = await getMyRewardOrders()
      setRecentOrders(orders.slice(0, 3))
    } catch (err) {
      console.error("Erro ao carregar pedidos:", err)
      setRecentOrders([])
    } finally {
      setIsLoadingOrders(false)
    }
  }, [user])

  useEffect(() => {
    loadBalance()
    loadRewards()
    loadOrders()
  }, [loadBalance, loadRewards, loadOrders])

  // Filtro por busca de texto
  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.category.toLowerCase().includes(searchQuery.toLowerCase())
      return matchSearch
    })
  }, [rewards, searchQuery])

  // Callback de resgate com sucesso para atualizar saldo, catálogo e pedidos
  const handleRedeemSuccess = () => {
    loadBalance()
    loadRewards()
    loadOrders()
  }

  const handleOpenRedeem = (reward: Reward) => {
    setSelectedReward(reward)
    setIsModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header unificado com identidade Roxo Serenity + Dourado Soft e alternador de abas */}
      <div className="sticky top-0 z-20 backdrop-blur-xl bg-background/90 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
          {/* Linha 1: Título de Recompensas + Ações (Meus Pedidos, Atualizar) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-primary to-amber-500/80 flex items-center justify-center text-primary-foreground shadow-md shadow-primary/20 shrink-0">
                <Gift className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="shrink-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base sm:text-lg font-black text-foreground whitespace-nowrap">
                    Goplay Rewards
                  </h1>
                  <Badge
                    variant="outline"
                    className="hidden sm:inline-flex bg-primary/10 text-primary border-primary/30 text-[10px] px-2 py-0 shrink-0"
                  >
                    Marketplace
                  </Badge>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate hidden md:block">
                  Troque seus Goplay Points por recompensas reais
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/orders")}
                className="relative text-xs flex items-center gap-1 sm:gap-1.5 border-border/60 hover:border-primary/50 h-8 px-2 sm:px-3"
              >
                <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
                <span className="hidden md:inline">Meus Pedidos</span>
                <span className="md:hidden text-[11px]">Pedidos</span>
                {recentOrders.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  loadBalance()
                  loadRewards()
                  loadOrders()
                }}
                title="Atualizar catálogo"
                className="text-muted-foreground hover:text-foreground h-8 w-8 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Linha 2: Alternador Loja Oficial × Recompensas */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <StoreModeSwitcher variant="inline" />
            <p className="text-[11px] text-muted-foreground/80 hidden sm:block truncate">
              Alterne entre resgate por Pontos e a Loja Oficial com Cartão
              Goplay
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Banner de Saldo Real MyPoints */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-card to-amber-500/10 border border-primary/20 p-5 sm:p-6 shadow-xl">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Saldo Disponível para Resgate
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
                  {isLoadingBalance ? "---" : balance.toLocaleString("pt-BR")}
                </span>
                <span className="text-sm font-bold text-amber-500">
                  Goplay Points
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Consultado diretamente do seu extrato oficial no MyPoints.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/my-points")}
                className="text-xs border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
              >
                <Coins className="w-3.5 h-3.5 mr-1.5" />
                Extrato MyPoints
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => navigate("/orders")}
                className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md shadow-primary/20"
              >
                <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                Histórico de Resgates
              </Button>
            </div>
          </div>
        </div>

        {/* Barra de Busca e Categorias */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos, uniformes, experiências..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-card/60 border-border/60 focus-visible:ring-primary text-sm"
              />
            </div>
          </div>

          {/* Chips de Categoria */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            <Button
              variant={selectedCategory === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full text-xs font-semibold whitespace-nowrap ${
                selectedCategory === "all"
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                  : "border-border/60 hover:border-primary/40 text-muted-foreground"
              }`}
            >
              Todos os Itens
            </Button>
            {REWARD_CATEGORIES.map((cat) => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full text-xs font-semibold whitespace-nowrap ${
                  selectedCategory === cat
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "border-border/60 hover:border-primary/40 text-muted-foreground"
                }`}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Resumo de Pedidos Recentes (se houver) */}
        {recentOrders.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" />
                Seus Pedidos Recentes
              </h2>
              <Button
                variant="link"
                size="sm"
                onClick={() => navigate("/orders")}
                className="text-xs text-primary p-0 h-auto"
              >
                Ver todos ({recentOrders.length})
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => navigate(`/marketplace/orders/${order.id}`)}
                  className="cursor-pointer p-3 rounded-xl bg-card/60 hover:bg-card border border-border/50 hover:border-primary/40 transition-all flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-secondary/40 shrink-0 flex items-center justify-center">
                    {order.reward_image_url ? (
                      <img
                        src={order.reward_image_url}
                        alt={order.reward_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Gift className="w-5 h-5 text-primary/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {order.reward_name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {order.order_number}
                      </span>
                      <span className="text-[10px] font-semibold text-amber-500">
                        {order.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grade de Recompensas Reais */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <span>Catálogo Disponível</span>
              <span className="text-xs font-normal text-muted-foreground">
                ({filteredRewards.length}{" "}
                {filteredRewards.length === 1 ? "item" : "itens"})
              </span>
            </h2>
          </div>

          {isLoadingRewards ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-border/40 bg-card p-4 space-y-3 animate-pulse"
                >
                  <div className="h-44 rounded-xl bg-muted/40" />
                  <div className="h-4 bg-muted/40 rounded w-3/4" />
                  <div className="h-3 bg-muted/30 rounded w-1/2" />
                  <div className="h-8 bg-muted/40 rounded" />
                </div>
              ))}
            </div>
          ) : filteredRewards.length === 0 ? (
            /* Estado Vazio Premium — conforme requisito do escopo */
            <div className="rounded-2xl border border-dashed border-primary/20 bg-card/40 p-10 text-center space-y-4 max-w-lg mx-auto my-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary/10 to-amber-500/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
                <Gift className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-foreground">
                  Catálogo em Preparação
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Novas recompensas oficiais do Goplay Rewards estão sendo
                  cadastradas pela nossa equipe. Continue acumulando Goplay
                  Points com suas atividades esportivas para resgatar primeiro!
                </p>
              </div>
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/my-points")}
                  className="text-xs border-amber-500/30 text-amber-500"
                >
                  <Coins className="w-3.5 h-3.5 mr-1.5" />
                  Ver Como Acumular Pontos
                </Button>
                {selectedCategory !== "all" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedCategory("all")}
                    className="text-xs text-primary"
                  >
                    Ver todas as categorias
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredRewards.map((reward) => {
                const canAfford = balance >= reward.points_cost
                const isOutOfStock = reward.stock <= 0

                return (
                  <Card
                    key={reward.id}
                    className="group overflow-hidden rounded-2xl border border-border/50 hover:border-primary/50 bg-card hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 flex flex-col justify-between"
                  >
                    <CardContent className="p-0 flex flex-col h-full">
                      {/* Imagem com badge de categoria e estoque */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/30">
                        {reward.image_url ? (
                          <img
                            src={reward.image_url}
                            alt={reward.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-primary/30">
                            <Gift className="w-16 h-16" />
                          </div>
                        )}
                        <div className="absolute top-2.5 left-2.5">
                          <Badge
                            variant="secondary"
                            className="bg-card/85 backdrop-blur-md text-[10px] font-semibold text-foreground border border-border/40"
                          >
                            {reward.category}
                          </Badge>
                        </div>
                        <div className="absolute top-2.5 right-2.5">
                          {isOutOfStock ? (
                            <Badge
                              variant="destructive"
                              className="text-[10px] shadow-sm"
                            >
                              Esgotado
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="bg-card/85 backdrop-blur-md text-[10px] border-amber-500/40 text-amber-500 font-semibold"
                            >
                              {reward.stock} rest.
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Conteúdo do Card */}
                      <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                        <div className="space-y-1">
                          <h3 className="font-bold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                            {reward.name}
                          </h3>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {reward.description ||
                              "Recompensa oficial do programa Goplay Rewards."}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                              Custo
                            </span>
                            <span className="text-base font-black text-amber-500 flex items-center gap-1">
                              <Coins className="w-4 h-4 text-amber-500" />
                              {reward.points_cost.toLocaleString("pt-BR")}
                              <span className="text-[10px] font-normal text-muted-foreground">
                                pts
                              </span>
                            </span>
                          </div>

                          <Button
                            size="sm"
                            disabled={!canAfford || isOutOfStock}
                            onClick={() => handleOpenRedeem(reward)}
                            className={`text-xs font-bold transition-all shadow-md ${
                              canAfford && !isOutOfStock
                                ? "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-primary-foreground shadow-primary/20"
                                : "bg-secondary text-muted-foreground border border-border/40"
                            }`}
                          >
                            {isOutOfStock
                              ? "Esgotado"
                              : canAfford
                                ? "Resgatar"
                                : "Pontos Insuficientes"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Resgate Atômico */}
      <RedeemRewardModal
        reward={selectedReward}
        userBalance={balance}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedReward(null)
        }}
        onSuccess={handleRedeemSuccess}
      />
    </div>
  )
}
