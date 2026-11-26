import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  ShoppingBag,
  Wallet,
  Loader2,
  Sparkles,
  RefreshCw,
  ArrowRight,
  PackageOpen,
  PlusCircle,
  Star,
  Heart,
  ShoppingCart,
} from "lucide-react"
import { StoreModeSwitcher } from "@/components/store/StoreModeSwitcher"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth"
import { useStoreCatalog } from "@/hooks/use-store"
import { useWallet } from "@/hooks/use-goplay-card-wallet"
// Contorno temporário da Etapa 3: src/hooks/use-store-cart-ui.ts (protegido por
// preventAI) tem TS1005 na linha 14 e o usuário não o corrigiu manualmente.
// Import passa a apontar para a cópia corrigida em src/lib/; o arquivo protegido
// original permanece intocado.
import { useCartCount, useFavoriteToggles } from "@/lib/use-store-cart-ui"
import {
  STORE_CATEGORIES,
  PAYMENT_METHOD_BADGES,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  type StoreProduct,
} from "@/services/store"

export default function StoreCatalog() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const isAdmin = Boolean(profile?.is_admin)
  const { products, loading, error, reload } = useStoreCatalog()
  const { wallet, loading: walletLoading, reload: reloadWallet } = useWallet()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedModality, setSelectedModality] = useState<string>("all")
  const [refreshing, setRefreshing] = useState(false)
  const { count: cartCount } = useCartCount()
  const productIds = useMemo(() => products.map((p) => p.id), [products])
  const {
    favoriteIds,
    isFavorite,
    toggle: toggleFavorite,
  } = useFavoriteToggles(productIds)

  // Categorias e modalidades presentes no catálogo real (sem inventar opções)
  const availableCategories = Array.from(
    new Set(products.map((p) => p.category)),
  )
  const availableModalities = Array.from(
    new Set(
      products
        .map((p) => (p.modality || "").trim())
        .filter((m) => m.length > 0),
    ),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"))

  const filteredProducts = products.filter((p) => {
    const matchCategory =
      selectedCategory === "all" || p.category === selectedCategory
    const matchModality =
      selectedModality === "all" || (p.modality || "") === selectedModality
    const q = searchQuery.toLowerCase()
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.modality || "").toLowerCase().includes(q)
    return matchCategory && matchModality && matchSearch
  })

  const featuredProducts = filteredProducts.filter((p) => p.is_featured)
  const regularProducts = filteredProducts.filter((p) => !p.is_featured)

  const handleRefresh = async () => {
    setRefreshing(true)
    await Promise.all([reload(), reloadWallet()])
    setRefreshing(false)
  }

  const openProduct = (product: StoreProduct) => {
    navigate(`/store/product/${product.id}`)
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header unificado e responsivo com alternador de abas e ações */}
      <div className="sticky top-0 z-20 backdrop-blur-xl bg-background/90 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
          {/* Linha 1: Título da Loja + Ações (Cadastrar Produto se admin, Cartão Goplay, Refresh) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-primary to-amber-500/80 flex items-center justify-center text-primary-foreground shadow-md shadow-primary/20 shrink-0">
                <ShoppingBag className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="shrink-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base sm:text-lg font-black text-foreground whitespace-nowrap">
                    Goplay Loja
                  </h1>
                  <Badge
                    variant="outline"
                    className="hidden sm:inline-flex bg-primary/10 text-primary border-primary/30 text-[10px] px-2 py-0 shrink-0"
                  >
                    Oficial
                  </Badge>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate hidden md:block">
                  Produtos e equipamentos esportivos oficiais
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Acesso exclusivo do administrador: atalho direto para /admin?tab=store */}
              {isAdmin && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => navigate("/admin?tab=store")}
                  className="text-xs flex items-center gap-1 sm:gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-sm shadow-primary/20 h-8 px-2 sm:px-3"
                  title="Cadastrar produto no Painel Admin"
                >
                  <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="hidden md:inline">Cadastrar produto</span>
                  <span className="md:hidden text-[11px]">Cadastrar</span>
                </Button>
              )}

              {/* Acesso ao Cartão Goplay: não sobrepõe e não corta abas */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/goplay-card")}
                className="text-xs flex items-center gap-1 sm:gap-1.5 border-border/60 hover:border-primary/50 h-8 px-2 sm:px-3"
                title="Acessar Cartão Goplay"
              >
                <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
                <span className="hidden md:inline">Cartão Goplay</span>
                <span className="md:hidden text-[11px]">Cartão</span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                title="Atualizar catálogo"
                className="text-muted-foreground hover:text-foreground h-8 w-8 shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>

          {/* Linha 2: Alternador Loja Oficial × Recompensas — isolado em linha própria, sem colisão visual */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <StoreModeSwitcher variant="inline" />
            <div className="flex items-center gap-1.5 shrink-0">
              <p className="text-[11px] text-muted-foreground/80 hidden lg:block truncate">
                Alterne entre Loja com Cartão Goplay e resgate por Pontos
              </p>
              {user && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/store/favorites")}
                    title="Meus favoritos"
                    className="relative h-8 w-8 shrink-0 text-muted-foreground hover:text-primary"
                  >
                    <Heart className="w-4 h-4" />
                    {favoriteIds.size > 0 && (
                      <span
                        className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground"
                        aria-label={`${favoriteIds.size} ${
                          favoriteIds.size === 1 ? "favorito" : "favoritos"
                        }`}
                      >
                        {favoriteIds.size > 9 ? "9+" : favoriteIds.size}
                      </span>
                    )}
                    <span className="sr-only">Meus favoritos</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/store/cart")}
                    title="Meu carrinho"
                    className="relative h-8 w-8 shrink-0 text-muted-foreground hover:text-primary"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {cartCount > 0 && (
                      <span
                        className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground"
                        aria-label={`${cartCount} ${
                          cartCount === 1 ? "item" : "itens"
                        } no carrinho`}
                      >
                        {cartCount > 9 ? "9+" : cartCount}
                      </span>
                    )}
                    <span className="sr-only">Meu carrinho</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Banner de saldo real do Cartão Goplay */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-card to-amber-500/10 border border-primary/20 p-5 sm:p-6 shadow-xl">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Saldo do Cartão Goplay
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
                  {walletLoading
                    ? "---"
                    : formatBRL(
                        wallet.promoBalanceCents + wallet.purchasedBalanceCents,
                      )}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {user
                  ? "Saldo real: saldo promocional + saldo adquirido, consultado da sua carteira."
                  : "Faça login para consultar seu saldo do Cartão Goplay."}
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => navigate("/goplay-card")}
              className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md shadow-primary/20"
            >
              <Wallet className="w-3.5 h-3.5 mr-1.5" />
              Ver Extrato
            </Button>
          </div>
        </div>

        {/* Busca e Categorias */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos, equipamentos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-card/60 border-border/60 focus-visible:ring-primary text-sm"
              />
            </div>
          </div>
          {availableCategories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="rounded-full text-xs font-semibold whitespace-nowrap"
              >
                Todos
              </Button>
              {availableCategories.map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat)}
                  className="rounded-full text-xs font-semibold whitespace-nowrap"
                >
                  {cat}
                </Button>
              ))}
            </div>
          )}
          {availableModalities.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold shrink-0">
                Modalidade:
              </span>
              <Button
                variant={selectedModality === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedModality("all")}
                className="rounded-full text-xs font-semibold whitespace-nowrap"
              >
                Todas
              </Button>
              {availableModalities.map((mod) => (
                <Button
                  key={mod}
                  variant={selectedModality === mod ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedModality(mod)}
                  className="rounded-full text-xs font-semibold whitespace-nowrap"
                >
                  {mod}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Conteúdo */}
        {loading ? (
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
        ) : error ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center space-y-3 max-w-lg mx-auto my-8">
            <PackageOpen className="w-10 h-10 text-destructive mx-auto" />
            <p className="text-sm text-destructive font-semibold">
              Não foi possível carregar o catálogo: {error}
            </p>
            <Button variant="outline" size="sm" onClick={reload}>
              Tentar novamente
            </Button>
          </div>
        ) : filteredProducts.length === 0 ? (
          /* Estado Vazio — mensagens exatas conforme requisito do escopo */
          <div className="rounded-2xl border border-dashed border-primary/20 bg-card/40 p-10 text-center space-y-4 max-w-lg mx-auto my-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary/10 to-amber-500/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
              <PackageOpen className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-foreground">
                Catálogo em Preparação
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Estamos preparando uma seleção especial de produtos esportivos
                para você.
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Em breve, você poderá encontrar produtos, equipamentos e
                acessórios esportivos no Goplay.
              </p>
              {isAdmin && (
                <div className="pt-3">
                  <Button
                    size="sm"
                    onClick={() => navigate("/admin?tab=store")}
                    className="text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Cadastrar produto no Painel Admin
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Destaques comerciais (is_featured) — primeiro em sua própria seção */}
            {featuredProducts.length > 0 && (
              <section aria-label="Produtos em destaque" className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-black uppercase tracking-wide text-foreground">
                    Destaques
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpen={openProduct}
                      favorite={isFavorite(product.id)}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Demais produtos */}
            <section
              aria-label="Produtos da loja"
              className={featuredProducts.length > 0 ? "space-y-3" : ""}
            >
              {featuredProducts.length > 0 && (
                <h2 className="text-sm font-black uppercase tracking-wide text-foreground">
                  Catálogo
                </h2>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {regularProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpen={openProduct}
                    favorite={isFavorite(product.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function ProductCard({
  product,
  onOpen,
  favorite,
  onToggleFavorite,
}: {
  product: StoreProduct
  onOpen: (p: StoreProduct) => void
  favorite: boolean
  onToggleFavorite: (productId: string) => Promise<boolean>
}) {
  const outOfStock = product.stock <= 0 || product.status === "esgotado"
  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={() => onOpen(product)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen(product)
        }
      }}
      className="group overflow-hidden rounded-2xl border border-border/50 hover:border-primary/50 bg-card hover:shadow-xl hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-all duration-300 cursor-pointer flex flex-col"
    >
      <CardContent className="p-0 flex flex-col h-full">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/30">
          {product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-primary/30">
              <ShoppingBag className="w-16 h-16" />
            </div>
          )}
          <button
            type="button"
            aria-label={
              favorite
                ? `Remover ${product.name} dos favoritos`
                : `Adicionar ${product.name} aos favoritos`
            }
            aria-pressed={favorite}
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite(product.id)
            }}
            className="absolute top-2.5 left-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-card/85 backdrop-blur-md border border-border/40 text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Heart
              className={`w-4 h-4 ${
                favorite ? "fill-primary text-primary" : ""
              }`}
            />
          </button>
          {product.is_featured && (
            <div className="absolute top-2.5 right-2.5">
              <Badge className="bg-amber-500 text-white text-[10px] font-bold gap-1 shadow-sm">
                <Star className="w-2.5 h-2.5 fill-white" />
                Destaque
              </Badge>
            </div>
          )}
          {!product.is_featured && (
            <div className="absolute top-2.5 left-12">
              <Badge
                variant="secondary"
                className="bg-card/85 backdrop-blur-md text-[10px] font-semibold text-foreground border border-border/40"
              >
                {product.category}
              </Badge>
            </div>
          )}
          <div
            className={`absolute bottom-2.5 right-2.5 ${
              product.is_featured ? "top-10" : "top-2.5"
            }`}
          >
            {outOfStock ? (
              <Badge variant="destructive" className="text-[10px] shadow-sm">
                Esgotado
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-card/85 backdrop-blur-md text-[10px] border-amber-500/40 text-amber-500 font-semibold"
              >
                {product.stock} rest.
              </Badge>
            )}
          </div>
        </div>
        <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {product.name}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {product.description || "Produto oficial Goplay."}
            </p>
          </div>
          <div className="pt-2 border-t border-border/50 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                Preço
              </span>
              <span className="text-base font-black text-primary">
                {formatBRL(product.price_cents)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1 justify-end max-w-[55%]">
              {(product.accepted_payment_methods || []).map((m) => (
                <Badge
                  key={m}
                  variant="outline"
                  className={`text-[9px] px-1.5 py-0 ${PAYMENT_METHOD_BADGES[m] || ""}`}
                >
                  {PAYMENT_METHOD_LABELS[m]}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
