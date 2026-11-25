import { useState, useEffect, useCallback } from "react"
import {
  ShoppingBag,
  Plus,
  Edit2,
  Trash2,
  Coins,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  CreditCard,
  Wallet,
  ArrowUpRight,
  PackageOpen,
  Image as ImageIcon,
  Star,
  Power,
} from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import StoreIndicatorsCards from "@/components/admin/StoreIndicatorsCards"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import {
  storeService,
  formatBRL,
  type StoreProduct,
  type StoreOrder,
  type StorePaymentMethod,
  STORE_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_BADGES,
} from "@/services/store"

export default function AdminStoreManager() {
  const [activeTab, setActiveTab] = useState<"products" | "orders" | "credits">(
    "products",
  )

  // ----------------------------------------------------
  // PRODUTOS
  // ----------------------------------------------------
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [productSearch, setProductSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")

  // Modal Criar / Editar Produto
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(
    null,
  )
  const [formName, setFormName] = useState("")
  const [formDesc, setFormDesc] = useState("")
  const [formCategory, setFormCategory] = useState<string>(
    "Produtos esportivos",
  )
  const [formPriceBRL, setFormPriceBRL] = useState("0,00")
  const [formStock, setFormStock] = useState<number>(10)
  const [formStatus, setFormStatus] =
    useState<"ativo" | "inativo" | "esgotado">("ativo")
  const [formImage, setFormImage] = useState("")
  const [formPaymentMethods, setFormPaymentMethods] =
    useState<StorePaymentMethod[]>(["goplay_card", "pix", "credit_card"])
  const [formMinMyPoints, setFormMinMyPoints] = useState<number>(0)
  const [formModality, setFormModality] = useState("")
  const [formFeatured, setFormFeatured] = useState(false)
  const [indicatorsTick, setIndicatorsTick] = useState(0)
  const [isSavingProduct, setIsSavingProduct] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)

  // ----------------------------------------------------
  // PEDIDOS
  // ----------------------------------------------------
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(true)
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all")
  const [orderSearch, setOrderSearch] = useState("")

  // Modal Detalhes / Ações de Pedido
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [actionNote, setActionNote] = useState("")
  const [isProcessingAction, setIsProcessingAction] = useState(false)

  // ----------------------------------------------------
  // CONCESSÃO DE CRÉDITO CARTÃO GOPLAY
  // ----------------------------------------------------
  const [creditUserId, setCreditUserId] = useState("")
  const [creditAmountBRL, setCreditAmountBRL] = useState("50,00")
  const [creditDescription, setCreditDescription] = useState(
    "Crédito administrativo GoPlay",
  )
  const [isGrantingCredit, setIsGrantingCredit] = useState(false)

  // ====================================================
  // CARGAS
  // ====================================================
  const loadProducts = useCallback(async () => {
    setIsLoadingProducts(true)
    const res = await storeService.adminListProducts()
    if (res.error) {
      toast.error(`Erro ao carregar produtos: ${res.error}`)
    } else {
      setProducts(res.data)
    }
    setIsLoadingProducts(false)
  }, [])

  const loadOrders = useCallback(async () => {
    setIsLoadingOrders(true)
    const res = await storeService.adminListOrders()
    if (res.error) {
      toast.error(`Erro ao carregar pedidos: ${res.error}`)
    } else {
      setOrders(res.data)
    }
    setIsLoadingOrders(false)
  }, [])

  useEffect(() => {
    loadProducts()
    loadOrders()
  }, [loadProducts, loadOrders])

  // ====================================================
  // HANDLERS PRODUTOS
  // ====================================================
  const handleOpenCreateProduct = () => {
    setEditingProduct(null)
    setFormName("")
    setFormDesc("")
    setFormCategory("Produtos esportivos")
    setFormPriceBRL("0,00")
    setFormStock(10)
    setFormStatus("ativo")
    setFormImage("")
    setFormPaymentMethods(["goplay_card", "pix", "credit_card"])
    setFormMinMyPoints(0)
    setFormModality("")
    setFormFeatured(false)
    setIsProductModalOpen(true)
  }

  const handleOpenEditProduct = (prod: StoreProduct) => {
    setEditingProduct(prod)
    setFormName(prod.name)
    setFormDesc(prod.description || "")
    setFormCategory(prod.category)
    setFormPriceBRL((prod.price_cents / 100).toFixed(2).replace(".", ","))
    setFormStock(prod.stock)
    setFormStatus(prod.status)
    setFormImage(prod.images?.[0] || "")
    setFormPaymentMethods(
      prod.accepted_payment_methods?.length
        ? prod.accepted_payment_methods
        : ["goplay_card", "pix", "credit_card"],
    )
    setFormMinMyPoints(prod.min_my_points || 0)
    setFormModality(prod.modality || "")
    setFormFeatured(Boolean(prod.is_featured))
    setIsProductModalOpen(true)
  }

  const handleTogglePaymentMethod = (method: StorePaymentMethod) => {
    setFormPaymentMethods((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method],
    )
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingImage(true)
    const res = await storeService.adminUploadProductImage(file)
    if (res.error || !res.url) {
      toast.error(`Erro no upload: ${res.error || "falha ao enviar imagem"}`)
    } else {
      setFormImage(res.url)
      toast.success("Imagem enviada com sucesso!")
    }
    setIsUploadingImage(false)
  }

  const handleSaveProduct = async () => {
    if (!formName.trim()) {
      toast.error("Informe o nome do produto.")
      return
    }
    const cleanPrice = parseFloat(
      formPriceBRL.replace(/\./g, "").replace(",", "."),
    )
    if (isNaN(cleanPrice) || cleanPrice <= 0) {
      toast.error("Preço inválido. Informe um valor maior que zero.")
      return
    }
    if (formPaymentMethods.length === 0) {
      toast.error("Selecione pelo menos um método de pagamento aceito.")
      return
    }

    setIsSavingProduct(true)
    const priceCents = Math.round(cleanPrice * 100)
    const payload: Partial<StoreProduct> & { id?: string } = {
      ...(editingProduct?.id ? { id: editingProduct.id } : {}),
      name: formName.trim(),
      description: formDesc.trim(),
      category: formCategory,
      price_cents: priceCents,
      stock: Number(formStock) || 0,
      status: formStatus,
      images: formImage.trim() ? [formImage.trim()] : [],
      accepted_payment_methods: formPaymentMethods,
      min_my_points: Number(formMinMyPoints) || 0,
      modality: formModality.trim(),
      is_featured: formFeatured,
    }

    const res = await storeService.adminSaveProduct(payload)
    if (res.error) {
      toast.error(`Erro ao salvar produto: ${res.error}`)
    } else {
      toast.success(
        editingProduct
          ? "Produto atualizado com sucesso!"
          : "Produto criado com sucesso!",
      )
      setIsProductModalOpen(false)
      loadProducts()
      setIndicatorsTick((t) => t + 1)
    }
    setIsSavingProduct(false)
  }

  /** Ativar/desativar rápido direto no card (status persistido no servidor). */
  const handleToggleActive = async (prod: StoreProduct) => {
    const nextStatus = prod.status === "ativo" ? "inativo" : "ativo"
    const res = await storeService.adminSaveProduct({
      id: prod.id,
      name: prod.name,
      description: prod.description,
      images: prod.images,
      category: prod.category,
      modality: prod.modality,
      is_featured: Boolean(prod.is_featured),
      price_cents: prod.price_cents,
      stock: prod.stock,
      status: nextStatus,
      accepted_payment_methods: prod.accepted_payment_methods,
      min_my_points: prod.min_my_points,
    })
    if (res.error) {
      toast.error(`Erro ao alterar status: ${res.error}`)
    } else {
      toast.success(
        nextStatus === "ativo"
          ? "Produto ativado — visível na Loja."
          : "Produto desativado — oculto da Loja.",
      )
      loadProducts()
      setIndicatorsTick((t) => t + 1)
    }
  }

  const handleDeleteProduct = async (prod: StoreProduct) => {
    if (!confirm(`Deseja realmente excluir o produto "${prod.name}"?`)) return
    const res = await storeService.adminDeleteProduct(prod.id)
    if (res.error) {
      toast.error(`Erro ao excluir: ${res.error}`)
    } else {
      toast.success("Produto excluído com sucesso!")
      loadProducts()
    }
  }

  // ====================================================
  // HANDLERS PEDIDOS
  // ====================================================
  const handleOpenOrder = (order: StoreOrder) => {
    setSelectedOrder(order)
    setActionNote("")
    setIsOrderModalOpen(true)
  }

  const handleCancelOrder = async () => {
    if (!selectedOrder) return
    if (!confirm(`Cancelar o pedido #${selectedOrder.order_number}?`)) return
    setIsProcessingAction(true)
    const res = await storeService.adminCancelOrder(
      selectedOrder.id,
      actionNote.trim() || undefined,
    )
    if (res.error) {
      toast.error(`Erro ao cancelar: ${res.error}`)
    } else {
      toast.success("Pedido cancelado com sucesso!")
      setIsOrderModalOpen(false)
      loadOrders()
      setIndicatorsTick((t) => t + 1)
    }
    setIsProcessingAction(false)
  }

  const handleRefundOrder = async () => {
    if (!selectedOrder) return
    if (
      !confirm(
        `Estornar o pedido #${selectedOrder.order_number}? Os saldos pagos com Cartão Goplay e Pontos serão devolvidos à carteira do usuário.`,
      )
    )
      return
    setIsProcessingAction(true)
    const res = await storeService.adminRefundOrder(
      selectedOrder.id,
      actionNote.trim() || undefined,
    )
    if (res.error) {
      toast.error(`Erro ao estornar: ${res.error}`)
    } else {
      toast.success("Pedido estornado com sucesso!")
      setIsOrderModalOpen(false)
      loadOrders()
      setIndicatorsTick((t) => t + 1)
    }
    setIsProcessingAction(false)
  }

  // ====================================================
  // HANDLERS CRÉDITOS
  // ====================================================
  const handleGrantCredit = async () => {
    if (!creditUserId.trim()) {
      toast.error("Informe o UUID do usuário de destino.")
      return
    }
    const cleanAmount = parseFloat(
      creditAmountBRL.replace(/\./g, "").replace(",", "."),
    )
    if (isNaN(cleanAmount) || cleanAmount <= 0) {
      toast.error("Informe um valor de crédito válido (maior que zero).")
      return
    }
    setIsGrantingCredit(true)
    const amountCents = Math.round(cleanAmount * 100)
    const res = await storeService.adminGrantCredit({
      userId: creditUserId.trim(),
      amountCents,
      description: creditDescription.trim() || "Crédito administrativo GoPlay",
    })
    if (res.error) {
      toast.error(`Erro ao conceder crédito: ${res.error}`)
    } else {
      toast.success(
        `Crédito de ${formatBRL(amountCents)} concedido com sucesso ao usuário!`,
      )
      setCreditUserId("")
      setCreditAmountBRL("50,00")
      setCreditDescription("Crédito administrativo GoPlay")
    }
    setIsGrantingCredit(false)
  }

  // Filtros de produtos
  const filteredProducts = products.filter((p) => {
    const matchCategory =
      selectedCategory === "all" || p.category === selectedCategory
    const matchSearch =
      !productSearch ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(productSearch.toLowerCase())
    return matchCategory && matchSearch
  })

  // Filtros de pedidos
  const filteredOrders = orders.filter((o) => {
    const matchStatus =
      orderStatusFilter === "all" || o.status === orderStatusFilter
    const matchSearch =
      !orderSearch ||
      o.order_number.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.user_id.toLowerCase().includes(orderSearch.toLowerCase())
    return matchStatus && matchSearch
  })

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <Card className="border-border/60 bg-gradient-to-r from-card via-card to-primary/5">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-black text-foreground">
                Gestão da Loja & Cartão Goplay
              </CardTitle>
              <CardDescription className="text-xs">
                Administre catálogo de produtos oficiais, pedidos realizados e
                concessão de saldos no Cartão Goplay.
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadProducts()
                loadOrders()
                setIndicatorsTick((t) => t + 1)
              }}
              className="text-xs flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={handleOpenCreateProduct}
              className="text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Cadastrar novo produto
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(v as "products" | "orders" | "credits")
        }
        className="w-full space-y-4"
      >
        <TabsList className="bg-muted/60 p-1 border border-border/50">
          <TabsTrigger
            value="products"
            className="text-xs font-semibold flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Produtos ({products.length})
          </TabsTrigger>
          <TabsTrigger
            value="orders"
            className="text-xs font-semibold flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            Pedidos ({orders.length})
          </TabsTrigger>
          <TabsTrigger
            value="credits"
            className="text-xs font-semibold flex items-center gap-1.5"
          >
            <Wallet className="w-3.5 h-3.5" />
            Cartão Goplay (Créditos)
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------------------------ */}
        {/* TAB 1: PRODUTOS */}
        {/* ------------------------------------------------ */}
        <TabsContent value="products" className="space-y-4">
          {/* Indicadores básicos da operação (produtos × pedidos; reservado ≠ receita) */}
          <StoreIndicatorsCards refreshKey={indicatorsTick} />

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos pelo nome ou descrição..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="pl-9 text-xs h-9 bg-card"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
              >
                <SelectTrigger className="w-[180px] text-xs h-9 bg-card">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Categorias</SelectItem>
                  {STORE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoadingProducts ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Carregando catálogo de produtos...
            </div>
          ) : filteredProducts.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <PackageOpen className="w-10 h-10 text-muted-foreground/60 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Nenhum produto encontrado
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {productSearch || selectedCategory !== "all"
                  ? "Tente ajustar os filtros de busca ou categoria."
                  : "Cadastre o primeiro produto da Loja oficial Goplay."}
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={handleOpenCreateProduct}
                className="mt-4 text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Cadastrar Produto
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stock <= 0 || p.status === "esgotado"
                return (
                  <Card
                    key={p.id}
                    className="overflow-hidden border-border/50 hover:border-primary/40 transition-colors flex flex-col justify-between"
                  >
                    <CardHeader className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-[10px]">
                              {p.category}
                            </Badge>
                            {p.is_featured && (
                              <Badge className="text-[10px] bg-amber-500/15 text-amber-600 border border-amber-500/40 gap-1">
                                <Star className="w-2.5 h-2.5 fill-amber-500" />
                                Destaque
                              </Badge>
                            )}
                            <Badge
                              variant={
                                p.status === "ativo"
                                  ? "default"
                                  : p.status === "esgotado"
                                    ? "destructive"
                                    : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {p.status}
                            </Badge>
                          </div>
                          <CardTitle className="text-sm font-bold text-foreground line-clamp-1">
                            {p.name}
                          </CardTitle>
                        </div>
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted/40 border border-border/40 shrink-0 flex items-center justify-center">
                          {p.images?.[0] ? (
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ShoppingBag className="w-6 h-6 text-muted-foreground/40" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {p.description || "Sem descrição cadastrada."}
                      </p>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 space-y-3">
                      <div className="flex items-baseline justify-between pt-2 border-t border-border/40">
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase">
                            Preço
                          </span>
                          <span className="text-base font-black text-primary">
                            {formatBRL(p.price_cents)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-muted-foreground block uppercase">
                            Estoque
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              isOutOfStock
                                ? "text-destructive"
                                : "text-foreground"
                            }`}
                          >
                            {p.stock} un.
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {(p.accepted_payment_methods || []).map((m) => (
                          <Badge
                            key={m}
                            variant="outline"
                            className={`text-[9px] px-1.5 py-0 ${
                              PAYMENT_METHOD_BADGES[m] || ""
                            }`}
                          >
                            {PAYMENT_METHOD_LABELS[m]}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleActive(p)}
                          className="h-8 text-xs flex items-center gap-1"
                        >
                          <Power className="w-3.5 h-3.5" />
                          {p.status === "ativo" ? "Desativar" : "Ativar"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditProduct(p)}
                          className="h-8 text-xs flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteProduct(p)}
                          className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Excluir
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ------------------------------------------------ */}
        {/* TAB 2: PEDIDOS */}
        {/* ------------------------------------------------ */}
        <TabsContent value="orders" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por número do pedido, ID ou usuário..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="pl-9 text-xs h-9 bg-card"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <Select
                value={orderStatusFilter}
                onValueChange={setOrderStatusFilter}
              >
                <SelectTrigger className="w-[180px] text-xs h-9 bg-card">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="reservado">Reservado</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                  <SelectItem value="estornado">Estornado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoadingOrders ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Carregando pedidos da Loja...
            </div>
          ) : filteredOrders.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <Clock className="w-10 h-10 text-muted-foreground/60 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Nenhum pedido encontrado
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Os pedidos realizados pelos usuários aparecerão nesta lista.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => (
                <Card
                  key={o.id}
                  className="border-border/50 hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => handleOpenOrder(o)}
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-foreground">
                          #{o.order_number}
                        </span>
                        <Badge
                          variant={
                            o.status === "confirmado"
                              ? "default"
                              : o.status === "cancelado" ||
                                  o.status === "estornado"
                                ? "destructive"
                                : "outline"
                          }
                          className="text-[10px]"
                        >
                          {o.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Produto:{" "}
                        <strong className="text-foreground">
                          {o.product_name}
                        </strong>{" "}
                        (qtd: {o.quantity}) • Usuário:{" "}
                        <span className="font-mono text-[11px] text-foreground">
                          {o.user_id.slice(0, 8)}...
                        </span>{" "}
                        • Data: {new Date(o.created_at).toLocaleDateString()} às{" "}
                        {new Date(o.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground pt-1">
                        <span>
                          Cartão:{" "}
                          <strong className="text-foreground">
                            {formatBRL(o.paid_with_goplay_card_cents)}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Pontos:{" "}
                          <strong className="text-foreground">
                            {o.paid_with_my_points} pts
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Externo:{" "}
                          <strong className="text-foreground">
                            {formatBRL(o.paid_with_external_cents)}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-muted-foreground block uppercase">
                          Total
                        </span>
                        <span className="text-base font-black text-primary">
                          {formatBRL(o.total_cents)}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenOrder(o)
                        }}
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

        {/* ------------------------------------------------ */}
        {/* TAB 3: CONCESSÃO DE CRÉDITO CARTÃO GOPLAY */}
        {/* ------------------------------------------------ */}
        <TabsContent value="credits" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-foreground">
                    Concessão de Créditos do Cartão Goplay
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Credite saldo promocional ou bonificação diretamente na
                    carteira de qualquer atleta ou usuário através da RPC segura{" "}
                    <code className="text-[11px] text-primary">
                      admin_grant_wallet_credit
                    </code>
                    .
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="space-y-1.5">
                <Label htmlFor="credit-user-id" className="text-xs">
                  UUID do Usuário de Destino *
                </Label>
                <Input
                  id="credit-user-id"
                  placeholder="ex: 81b671a5-8ba9-4f7f-8557-b08e705bce39"
                  value={creditUserId}
                  onChange={(e) => setCreditUserId(e.target.value)}
                  className="text-xs font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Você pode copiar o UUID do perfil na aba "Usuários
                  Registrados" acima.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="credit-amount" className="text-xs">
                    Valor a Creditar (R$) *
                  </Label>
                  <Input
                    id="credit-amount"
                    placeholder="50,00"
                    value={creditAmountBRL}
                    onChange={(e) => setCreditAmountBRL(e.target.value)}
                    className="text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="credit-desc" className="text-xs">
                    Motivo / Descrição *
                  </Label>
                  <Input
                    id="credit-desc"
                    placeholder="ex: Bonificação torneio varzea"
                    value={creditDescription}
                    onChange={(e) => setCreditDescription(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <Button
                onClick={handleGrantCredit}
                disabled={isGrantingCredit}
                className="w-full sm:w-auto text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
              >
                {isGrantingCredit ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5 mr-1.5" />
                )}
                Conceder Crédito ao Cartão Goplay
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ==================================================== */}
      {/* MODAL CRIAR / EDITAR PRODUTO */}
      {/* ==================================================== */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {editingProduct ? "Editar Produto" : "Novo Produto da Loja"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Preencha as informações do produto, valores, estoque e métodos de
              pagamento aceitos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Nome do Produto *</Label>
              <Input
                placeholder="ex: Camisa Oficial GoPlay Pro"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Categoria *</Label>
                <Select value={formCategory} onValueChange={setFormCategory}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STORE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Status *</Label>
                <Select
                  value={formStatus}
                  onValueChange={(v) =>
                    setFormStatus(v as "ativo" | "inativo" | "esgotado")
                  }
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="esgotado">Esgotado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Modalidade livre (ex.: "Futsal", "Natação 50m") — texto opcional */}
            <div className="space-y-1.5">
              <Label htmlFor="product-modality" className="text-xs">
                Modalidade (opcional)
              </Label>
              <Input
                id="product-modality"
                placeholder="ex: Futsal, Kart, Natação 50m livre..."
                value={formModality}
                onChange={(e) => setFormModality(e.target.value)}
                className="text-xs"
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Preço (R$) *</Label>
                <Input
                  placeholder="99,90"
                  value={formPriceBRL}
                  onChange={(e) => setFormPriceBRL(e.target.value)}
                  className="text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Estoque *</Label>
                <Input
                  type="number"
                  min="0"
                  value={formStock}
                  onChange={(e) => setFormStock(parseInt(e.target.value) || 0)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Mínimo MyPoints</Label>
                <Input
                  type="number"
                  min="0"
                  value={formMinMyPoints}
                  onChange={(e) =>
                    setFormMinMyPoints(parseInt(e.target.value) || 0)
                  }
                  className="text-xs"
                />
              </div>
            </div>

            {/* Destaque comercial */}
            <label
              htmlFor="product-featured"
              className="flex items-center gap-2.5 cursor-pointer select-none"
            >
              <Checkbox
                id="product-featured"
                checked={formFeatured}
                onCheckedChange={(v) => setFormFeatured(v === true)}
              />
              <span className="text-xs text-foreground flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500" />
                Produto em destaque na Loja
              </span>
            </label>

            <div className="space-y-1.5">
              <Label className="text-xs">Descrição do Produto</Label>
              <Textarea
                rows={3}
                placeholder="Detalhes, especificações técnicas, tecido, tamanho..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="text-xs resize-none"
              />
            </div>

            {/* Imagem do Produto */}
            <div className="space-y-2">
              <Label className="text-xs">
                Imagem do Produto (URL ou Upload)
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://... ou faça upload"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  className="text-xs flex-1"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={isUploadingImage}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs shrink-0"
                    disabled={isUploadingImage}
                    asChild
                  >
                    <span>
                      {isUploadingImage ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 mr-1" />
                      )}
                      Upload
                    </span>
                  </Button>
                </label>
              </div>
              {formImage && (
                <div className="w-20 h-20 rounded-lg overflow-hidden border border-border/50 bg-muted/30">
                  <img
                    src={formImage}
                    alt="Prévia"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* Métodos de Pagamento */}
            <div className="space-y-2 pt-2 border-t border-border/40">
              <Label className="text-xs">Métodos de Pagamento Aceitos *</Label>
              <div className="flex flex-wrap gap-2">
                {([
                  "goplay_card",
                  "pix",
                  "credit_card",
                  "my_points",
                ] as StorePaymentMethod[]).map((method) => {
                  const selected = formPaymentMethods.includes(method)
                  return (
                    <Button
                      key={method}
                      type="button"
                      variant={selected ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleTogglePaymentMethod(method)}
                      className={`text-xs ${
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "border-border/60"
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 mr-1" />}
                      {PAYMENT_METHOD_LABELS[method]}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsProductModalOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveProduct}
              disabled={isSavingProduct}
              className="text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isSavingProduct ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />
              ) : (
                <Check className="w-3.5 h-3.5 mr-1" />
              )}
              {editingProduct ? "Salvar Alterações" : "Criar Produto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================================================== */}
      {/* MODAL DETALHES / AÇÃO DE PEDIDO */}
      {/* ==================================================== */}
      <Dialog open={isOrderModalOpen} onOpenChange={setIsOrderModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Pedido #{selectedOrder?.order_number}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Detalhes de valores e opções de cancelamento/estorno
              administrativo.
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 rounded-lg bg-muted/40 border border-border/50 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status atual:</span>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {selectedOrder.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Usuário:</span>
                  <span className="font-mono text-foreground">
                    {selectedOrder.user_id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Data da compra:</span>
                  <span className="text-foreground">
                    {new Date(selectedOrder.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 p-3 rounded-lg bg-muted/20 border border-border/40">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Pago com Cartão:
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatBRL(selectedOrder.paid_with_goplay_card_cents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Pago com Pontos:
                  </span>
                  <span className="font-semibold text-foreground">
                    {selectedOrder.paid_with_my_points} pts
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Pago Externamente:
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatBRL(selectedOrder.paid_with_external_cents)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border/40 text-sm font-bold">
                  <span>Total Geral:</span>
                  <span className="text-primary">
                    {formatBRL(selectedOrder.total_cents)}
                  </span>
                </div>
              </div>

              {selectedOrder.status !== "cancelado" &&
                selectedOrder.status !== "estornado" && (
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <Label className="text-xs">
                      Observação do Cancelamento / Estorno
                    </Label>
                    <Input
                      placeholder="Motivo da ação administrativa (opcional)"
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOrderModalOpen(false)}
              className="text-xs"
            >
              Fechar
            </Button>

            {selectedOrder?.status !== "cancelado" &&
              selectedOrder?.status !== "estornado" && (
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleCancelOrder}
                    disabled={isProcessingAction}
                    className="text-xs"
                  >
                    <X className="w-3.5 h-3.5 mr-1" />
                    Cancelar Pedido
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefundOrder}
                    disabled={isProcessingAction}
                    className="text-xs text-amber-500 border-amber-500/40 hover:bg-amber-500/10"
                  >
                    <Coins className="w-3.5 h-3.5 mr-1" />
                    Estornar Saldos
                  </Button>
                </div>
              )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
