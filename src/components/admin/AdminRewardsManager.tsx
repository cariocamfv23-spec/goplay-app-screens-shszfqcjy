import { useState, useEffect, useCallback } from "react"
import {
  Gift,
  Plus,
  Edit2,
  Trash2,
  Package,
  Coins,
  CheckCircle2,
  RotateCcw,
  Clock,
  Eye,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Truck,
  AlertCircle,
  FileText,
  Calendar,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import {
  Reward,
  RewardOrder,
  RewardCategory,
  RewardOrderStatus,
  REWARD_CATEGORIES,
  REWARD_ORDER_STATUSES,
  adminListAllRewards,
  adminCreateReward,
  adminUpdateReward,
  adminDeleteReward,
  adminListRewardOrders,
  adminUpdateOrderStatus,
} from "@/services/marketplace"

export function AdminRewardsManager() {
  const [activeTab, setActiveTab] = useState<"catalog" | "orders">("catalog")

  // Catálogo
  const [rewards, setRewards] = useState<Reward[]>([])
  const [isLoadingRewards, setIsLoadingRewards] = useState(true)
  const [rewardSearch, setRewardSearch] = useState("")

  // Modal Criar/Editar Recompensa
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false)
  const [editingReward, setEditingReward] = useState<Reward | null>(null)
  const [formName, setFormName] = useState("")
  const [formDesc, setFormDesc] = useState("")
  const [formCategory, setFormCategory] = useState<RewardCategory>(
    "Produtos esportivos",
  )
  const [formImage, setFormImage] = useState("")
  const [formPoints, setFormPoints] = useState<number>(500)
  const [formStock, setFormStock] = useState<number>(10)
  const [formRules, setFormRules] = useState("")
  const [formExpires, setFormExpires] = useState("")
  const [formActive, setFormActive] = useState(true)
  const [isSavingReward, setIsSavingReward] = useState(false)

  // Pedidos
  const [orders, setOrders] = useState<RewardOrder[]>([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(true)
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all")
  const [orderSearch, setOrderSearch] = useState("")

  // Modal de Atualização de Pedido
  const [selectedOrder, setSelectedOrder] = useState<RewardOrder | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [newStatus, setNewStatus] = useState<RewardOrderStatus>("Aprovado")
  const [adminNote, setAdminNote] = useState("")
  const [refundPoints, setRefundPoints] = useState(true)
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false)

  // Carrega Recompensas
  const loadRewards = useCallback(async () => {
    setIsLoadingRewards(true)
    try {
      const data = await adminListAllRewards()
      setRewards(data)
    } catch {
      toast.error("Erro ao carregar catálogo administrativo")
    } finally {
      setIsLoadingRewards(false)
    }
  }, [])

  // Carrega Pedidos
  const loadOrders = useCallback(async () => {
    setIsLoadingOrders(true)
    try {
      const res = await adminListRewardOrders(orderStatusFilter)
      if (res.success) {
        setOrders(res.orders)
      } else {
        toast.error(res.error || "Erro ao carregar pedidos")
      }
    } catch {
      toast.error("Erro ao carregar pedidos administrativos")
    } finally {
      setIsLoadingOrders(false)
    }
  }, [orderStatusFilter])

  useEffect(() => {
    loadRewards()
    loadOrders()
  }, [loadRewards, loadOrders])

  // Abrir Modal de Criação
  const handleOpenCreateModal = () => {
    setEditingReward(null)
    setFormName("")
    setFormDesc("")
    setFormCategory("Produtos esportivos")
    setFormImage(
      "https://img.usecurling.com/p/600/400?q=sportswear&color=purple",
    )
    setFormPoints(500)
    setFormStock(10)
    setFormRules(
      "Válido para envio em todo território nacional. Prazo de entrega de 7 a 15 dias.",
    )
    setFormExpires("")
    setFormActive(true)
    setIsRewardModalOpen(true)
  }

  // Abrir Modal de Edição
  const handleOpenEditModal = (reward: Reward) => {
    setEditingReward(reward)
    setFormName(reward.name)
    setFormDesc(reward.description || "")
    setFormCategory(reward.category)
    setFormImage(reward.image_url)
    setFormPoints(reward.points_cost)
    setFormStock(reward.stock)
    setFormRules(reward.rules || "")
    setFormExpires(reward.expires_at ? reward.expires_at.split("T")[0] : "")
    setFormActive(reward.is_active)
    setIsRewardModalOpen(true)
  }

  // Salvar Recompensa (Criar ou Editar)
  const handleSaveReward = async () => {
    if (!formName.trim()) {
      toast.error("O nome da recompensa é obrigatório.")
      return
    }
    if (formPoints <= 0) {
      toast.error("O custo em pontos deve ser maior que zero.")
      return
    }
    if (formStock < 0) {
      toast.error("O estoque não pode ser negativo.")
      return
    }

    setIsSavingReward(true)
    try {
      if (editingReward) {
        const res = await adminUpdateReward(editingReward.id, {
          name: formName.trim(),
          description: formDesc.trim(),
          category: formCategory,
          image_url:
            formImage.trim() || "https://img.usecurling.com/p/600/400?q=sports",
          points_cost: formPoints,
          stock: formStock,
          rules: formRules.trim(),
          expires_at: formExpires ? new Date(formExpires).toISOString() : null,
          is_active: formActive,
        })
        if (res.success) {
          toast.success("Recompensa atualizada com sucesso!")
          setIsRewardModalOpen(false)
          loadRewards()
        } else {
          toast.error(res.error || "Erro ao atualizar recompensa.")
        }
      } else {
        const res = await adminCreateReward({
          name: formName.trim(),
          description: formDesc.trim(),
          category: formCategory,
          image_url:
            formImage.trim() || "https://img.usecurling.com/p/600/400?q=sports",
          points_cost: formPoints,
          stock: formStock,
          rules: formRules.trim(),
          expires_at: formExpires ? new Date(formExpires).toISOString() : null,
          is_active: formActive,
        })
        if (res.success) {
          toast.success("Recompensa criada com sucesso!")
          setIsRewardModalOpen(false)
          loadRewards()
        } else {
          toast.error(res.error || "Erro ao cadastrar recompensa.")
        }
      }
    } catch {
      toast.error("Erro inesperado ao salvar recompensa.")
    } finally {
      setIsSavingReward(false)
    }
  }

  // Toggle Ativo / Inativo
  const handleToggleActive = async (reward: Reward) => {
    try {
      const res = await adminUpdateReward(reward.id, {
        is_active: !reward.is_active,
      })
      if (res.success) {
        toast.success(
          !reward.is_active
            ? `Recompensa "${reward.name}" ativada!`
            : `Recompensa "${reward.name}" desativada!`,
        )
        loadRewards()
      } else {
        toast.error(res.error || "Erro ao alterar status.")
      }
    } catch {
      toast.error("Erro inesperado.")
    }
  }

  // Excluir Recompensa
  const handleDeleteReward = async (id: string, name: string) => {
    if (
      !confirm(
        `Tem certeza que deseja excluir a recompensa "${name}"? Se houver pedidos associados, recomenda-se apenas desativar.`,
      )
    ) {
      return
    }
    try {
      const res = await adminDeleteReward(id)
      if (res.success) {
        toast.success("Recompensa excluída!")
        loadRewards()
      } else {
        toast.error(
          res.error ||
            "Não foi possível excluir (pode haver pedidos vinculados; tente desativar).",
        )
      }
    } catch {
      toast.error("Erro ao excluir.")
    }
  }

  // Abrir Modal de Gestão de Pedido
  const handleOpenOrderModal = (order: RewardOrder) => {
    setSelectedOrder(order)
    setNewStatus(order.status)
    setAdminNote(order.admin_notes || "")
    setRefundPoints(true)
    setIsOrderModalOpen(true)
  }

  // Atualizar Status do Pedido
  const handleUpdateOrderStatus = async () => {
    if (!selectedOrder) return

    setIsUpdatingOrder(true)
    try {
      const res = await adminUpdateOrderStatus(
        selectedOrder.id,
        newStatus,
        adminNote.trim(),
        refundPoints,
      )
      if (res.success) {
        toast.success(res.message || "Pedido atualizado!")
        setIsOrderModalOpen(false)
        loadOrders()
      } else {
        toast.error(res.message || "Erro ao atualizar status.")
      }
    } catch {
      toast.error("Erro inesperado ao atualizar pedido.")
    } finally {
      setIsUpdatingOrder(false)
    }
  }

  // Filtros de busca
  const filteredRewards = rewards.filter(
    (r) =>
      r.name.toLowerCase().includes(rewardSearch.toLowerCase()) ||
      r.category.toLowerCase().includes(rewardSearch.toLowerCase()),
  )

  const filteredOrders = orders.filter(
    (o) =>
      o.order_number.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.reward_name.toLowerCase().includes(orderSearch.toLowerCase()) ||
      (o.user_name &&
        o.user_name.toLowerCase().includes(orderSearch.toLowerCase())),
  )

  return (
    <div className="space-y-6">
      {/* Abas Superiores */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "catalog" | "orders")}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
          <TabsList className="bg-card border border-border/40">
            <TabsTrigger
              value="catalog"
              className="text-xs flex items-center gap-1.5"
            >
              <Gift className="w-4 h-4 text-primary" />
              <span>Catálogo ({rewards.length})</span>
            </TabsTrigger>
            <TabsTrigger
              value="orders"
              className="text-xs flex items-center gap-1.5"
            >
              <Package className="w-4 h-4 text-amber-500" />
              <span>Pedidos ({orders.length})</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            {activeTab === "catalog" && (
              <Button
                onClick={handleOpenCreateModal}
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-md shadow-primary/20"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Cadastrar Recompensa
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (activeTab === "catalog") loadRewards()
                else loadOrders()
              }}
              title="Recarregar"
              className="text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* ABA CATÁLOGO DE RECOMPENSAS */}
        <TabsContent value="catalog" className="space-y-4 mt-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou categoria..."
                value={rewardSearch}
                onChange={(e) => setRewardSearch(e.target.value)}
                className="pl-9 text-xs bg-card/60"
              />
            </div>
          </div>

          {isLoadingRewards ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Carregando catálogo...
            </div>
          ) : filteredRewards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center space-y-3 bg-card/30">
              <Gift className="w-10 h-10 text-primary/40 mx-auto" />
              <p className="text-sm font-bold text-foreground">
                Nenhuma recompensa cadastrada
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                O catálogo inicia vazio por padrão. Cadastre a primeira
                recompensa real para disponibilizar no Marketplace aos atletas.
              </p>
              <Button
                onClick={handleOpenCreateModal}
                size="sm"
                className="text-xs font-bold"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Cadastrar Primeira Recompensa
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRewards.map((reward) => (
                <Card
                  key={reward.id}
                  className="rounded-2xl border border-border/50 bg-card overflow-hidden flex flex-col justify-between"
                >
                  <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-secondary/30 border border-border/40">
                        {reward.image_url ? (
                          <img
                            src={reward.image_url}
                            alt={reward.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-primary/30">
                            <Gift className="w-10 h-10" />
                          </div>
                        )}
                        <div className="absolute top-2 left-2">
                          <Badge
                            variant="secondary"
                            className="bg-card/90 backdrop-blur-md text-[10px]"
                          >
                            {reward.category}
                          </Badge>
                        </div>
                        <div className="absolute top-2 right-2">
                          <Badge
                            variant={reward.is_active ? "default" : "secondary"}
                            className="text-[10px]"
                          >
                            {reward.is_active ? "Ativo" : "Inativo"}
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-bold text-sm text-foreground line-clamp-1">
                          {reward.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {reward.description || "Sem descrição"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1 border-t border-border/40">
                        <span className="font-bold text-amber-500 flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5" />
                          {reward.points_cost} pts
                        </span>
                        <span className="text-muted-foreground">
                          Estoque:{" "}
                          <strong
                            className={
                              reward.stock > 0
                                ? "text-foreground"
                                : "text-destructive"
                            }
                          >
                            {reward.stock}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/40">
                      <div className="flex items-center gap-1.5">
                        <Switch
                          checked={reward.is_active}
                          onCheckedChange={() => handleToggleActive(reward)}
                        />
                        <span className="text-[10px] text-muted-foreground">
                          {reward.is_active ? "Ativo" : "Inativo"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEditModal(reward)}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            handleDeleteReward(reward.id, reward.name)
                          }
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ABA GESTÃO DE PEDIDOS */}
        <TabsContent value="orders" className="space-y-4 mt-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nº pedido, produto ou usuário..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="pl-9 text-xs bg-card/60"
              />
            </div>
            <Select
              value={orderStatusFilter}
              onValueChange={(val) => setOrderStatusFilter(val)}
            >
              <SelectTrigger className="w-full sm:w-[220px] text-xs bg-card/60">
                <SelectValue placeholder="Filtrar por Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                {REWARD_ORDER_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoadingOrders ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Carregando pedidos...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center space-y-2 bg-card/30">
              <Package className="w-10 h-10 text-amber-500/40 mx-auto" />
              <p className="text-sm font-bold text-foreground">
                Nenhum pedido de resgate encontrado
              </p>
              <p className="text-xs text-muted-foreground">
                Quando os usuários realizarem resgates com pontos, eles
                aparecerão aqui para moderação e acompanhamento.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredOrders.map((order) => (
                <Card
                  key={order.id}
                  className="rounded-xl border border-border/50 bg-card hover:border-primary/40 transition-all"
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-secondary/30 shrink-0 flex items-center justify-center">
                        {order.reward_image_url ? (
                          <img
                            src={order.reward_image_url}
                            alt={order.reward_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Gift className="w-6 h-6 text-primary/40" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-primary">
                            {order.order_number}
                          </span>
                          <span className="text-muted-foreground text-xs">
                            •
                          </span>
                          <span className="text-xs text-foreground font-semibold">
                            {order.user_name || "Usuário"}
                          </span>
                          {order.user_email && (
                            <span className="text-[10px] text-muted-foreground">
                              ({order.user_email})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-foreground truncate">
                            {order.reward_name}
                          </span>
                          <span className="text-amber-500 font-extrabold">
                            -{order.points_cost} pts
                          </span>
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                          {new Date(order.created_at).toLocaleString("pt-BR")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-border/40">
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          order.status === "Aguardando aprovação"
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                            : order.status === "Concluído"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              : order.status === "Recusado" ||
                                  order.status === "Cancelado"
                                ? "bg-destructive/10 text-destructive border-destructive/30"
                                : "bg-primary/10 text-primary border-primary/30"
                        }`}
                      >
                        {order.status}
                      </Badge>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenOrderModal(order)}
                        className="text-xs font-semibold"
                      >
                        Gerenciar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* MODAL CRIAR / EDITAR RECOMPENSA */}
      <Dialog open={isRewardModalOpen} onOpenChange={setIsRewardModalOpen}>
        <DialogContent className="sm:max-w-lg bg-card/95 backdrop-blur-xl border border-primary/20 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              {editingReward ? "Editar Recompensa" : "Nova Recompensa"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Preencha os dados oficiais do item que ficará disponível no Goplay
              Rewards.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">
                Nome da Recompensa *
              </Label>
              <Input
                placeholder="Ex: Camisa Oficial Goplay Pro"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Categoria *</Label>
                <Select
                  value={formCategory}
                  onValueChange={(val) =>
                    setFormCategory(val as RewardCategory)
                  }
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REWARD_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Custo em Pontos *
                </Label>
                <Input
                  type="number"
                  min="1"
                  value={formPoints}
                  onChange={(e) =>
                    setFormPoints(Math.max(1, parseInt(e.target.value) || 0))
                  }
                  className="text-xs font-bold text-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Estoque Disponível *
                </Label>
                <Input
                  type="number"
                  min="0"
                  value={formStock}
                  onChange={(e) =>
                    setFormStock(Math.max(0, parseInt(e.target.value) || 0))
                  }
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Validade (opcional)
                </Label>
                <Input
                  type="date"
                  value={formExpires}
                  onChange={(e) => setFormExpires(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">
                URL da Imagem * (Curling CDN)
              </Label>
              <Input
                placeholder="https://img.usecurling.com/p/600/400?q=jersey&color=purple"
                value={formImage}
                onChange={(e) => setFormImage(e.target.value)}
                className="text-xs font-mono text-[11px]"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">
                Descrição Detalhada
              </Label>
              <Textarea
                placeholder="Descreva as especificações, tamanhos ou detalhes da recompensa..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">
                Regras e Instruções de Uso
              </Label>
              <Textarea
                placeholder="Ex: Entrega em até 10 dias úteis; ou retire na sede parceira com RG..."
                value={formRules}
                onChange={(e) => setFormRules(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border/40">
              <div>
                <p className="text-xs font-bold text-foreground">
                  Disponível no Marketplace
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Se desativado, o item fica oculto para os usuários.
                </p>
              </div>
              <Switch checked={formActive} onCheckedChange={setFormActive} />
            </div>
          </div>

          <DialogFooter className="flex sm:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRewardModalOpen(false)}
              disabled={isSavingReward}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveReward}
              disabled={isSavingReward}
              className="bg-primary text-primary-foreground font-bold"
            >
              {isSavingReward ? "Salvando..." : "Salvar Recompensa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL GERENCIAR STATUS DO PEDIDO */}
      <Dialog open={isOrderModalOpen} onOpenChange={setIsOrderModalOpen}>
        <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-xl border border-primary/20">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-foreground">
              Gerenciar Pedido {selectedOrder?.order_number}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Atualize o status do pedido e adicione observações para o usuário.
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-2">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recompensa:</span>
                  <span className="font-bold text-foreground">
                    {selectedOrder.reward_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Usuário:</span>
                  <span className="font-semibold text-foreground">
                    {selectedOrder.user_name || "Usuário"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Pontos Utilizados:
                  </span>
                  <span className="font-extrabold text-amber-500">
                    {selectedOrder.points_cost} pts
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status Atual:</span>
                  <Badge variant="outline" className="text-[10px]">
                    {selectedOrder.status}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Novo Status *</Label>
                <Select
                  value={newStatus}
                  onValueChange={(val) =>
                    setNewStatus(val as RewardOrderStatus)
                  }
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REWARD_ORDER_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {(newStatus === "Recusado" || newStatus === "Cancelado") && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-destructive">
                        Estornar {selectedOrder.points_cost} Pontos ao Usuário?
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Insere crédito compensatório no ledger e devolve 1 item
                        ao estoque.
                      </p>
                    </div>
                    <Switch
                      checked={refundPoints}
                      onCheckedChange={setRefundPoints}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Observações / Nota da Equipe
                </Label>
                <Textarea
                  placeholder="Ex: Código de rastreio, horário de retirada ou motivo da recusa..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex sm:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOrderModalOpen(false)}
              disabled={isUpdatingOrder}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleUpdateOrderStatus}
              disabled={isUpdatingOrder}
              className="bg-primary text-primary-foreground font-bold"
            >
              {isUpdatingOrder ? "Atualizando..." : "Confirmar Alteração"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
