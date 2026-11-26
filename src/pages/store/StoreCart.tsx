/**
 * Etapa 3 — carrinho da Loja Oficial (/store/cart).
 * Usa o serviço store-cart.ts (fonte única): um pedido individual por item,
 * validação server-side, idempotência por item e event bus goplay:cart-updated.
 */
import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  ExternalLink,
  Loader2,
  Minus,
  PackageOpen,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/hooks/use-auth"
import { useBRL } from "@/hooks/use-store"
import { storeService, type StorePaymentMethod } from "@/services/store"
import {
  CART_CHECKOUT_NOTICE,
  CART_UPDATED_EVENT,
  checkoutCart,
  getCart,
  removeCartItem,
  updateCartQuantity,
  variantLabel,
  type CartItemView,
  type CheckoutResult,
} from "@/services/store-cart"

const CHECKOUT_METHODS: {
  id: StorePaymentMethod
  label: string
  icon: typeof Wallet
  hint: string
}[] = [
  {
    id: "goplay_card",
    label: "Cartão Goplay",
    icon: Wallet,
    hint: "Saldo promocional + adquirido",
  },
  {
    id: "my_points",
    label: "MyPoints",
    icon: Sparkles,
    hint: "Converte pontos em crédito",
  },
  {
    id: "pix",
    label: "Pix (externo)",
    icon: QrCode,
    hint: "Checkout do Mercado Pago",
  },
  {
    id: "credit_card",
    label: "Cartão de crédito",
    icon: CreditCard,
    hint: "Checkout do Mercado Pago",
  },
]

export default function StoreCart() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const brl = useBRL()

  const [items, setItems] = useState<CartItemView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyItem, setBusyItem] = useState<string | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [method, setMethod] = useState<StorePaymentMethod>("goplay_card")
  const [checkingOut, setCheckingOut] = useState(false)
  const [result, setResult] = useState<CheckoutResult | null>(null)
  const [resumingOrder, setResumingOrder] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await getCart())
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar o carrinho.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, user?.id])

  useEffect(() => {
    const handler = () => {
      load()
    }
    window.addEventListener(CART_UPDATED_EVENT, handler)
    return () => window.removeEventListener(CART_UPDATED_EVENT, handler)
  }, [load])

  const total = items.reduce((acc, i) => acc + i.line_total_cents, 0)

  const changeQuantity = async (item: CartItemView, next: number) => {
    setBusyItem(item.id)
    const res = await updateCartQuantity(item.id, next)
    if (!res.ok && res.reason) toast.warning(res.reason)
    if (res.ok) setItems(await getCart())
    setBusyItem(null)
  }

  const removeItem = async (item: CartItemView) => {
    setBusyItem(item.id)
    const res = await removeCartItem(item.id)
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      toast.success("Item removido do carrinho.")
    }
    setBusyItem(null)
  }

  const handleCheckout = async () => {
    setCheckingOut(true)
    try {
      const r = await checkoutCart(items, method)
      setResult(r)
      setCheckoutOpen(false)
      setItems(await getCart())
      if (r.orders.length > 0) {
        toast.success(
          `${r.orders.length} pedido${
            r.orders.length === 1 ? "" : "s"
          } registrado${r.orders.length === 1 ? "" : "s"}.`,
        )
      }
      if (r.failed_items.length > 0) {
        toast.warning(
          `${r.failed_items.length} item${
            r.failed_items.length === 1 ? "" : "s"
          } não processado${
            r.failed_items.length === 1 ? "" : "s"
          } — permaneceu no carrinho.`,
        )
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no checkout.")
    } finally {
      setCheckingOut(false)
    }
  }

  const resumePayment = async (orderId: string) => {
    setResumingOrder(orderId)
    const res = await storeService.resumeExternalPayment(orderId)
    setResumingOrder(null)
    if (res.success && res.checkoutUrl) {
      window.location.href = res.checkoutUrl
      return
    }
    if (res.unavailable) {
      toast.warning(res.message || "Pagamento externo indisponível.")
      return
    }
    toast.error(res.error || "Não foi possível retomar o pagamento.")
  }

  if (loading) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container max-w-3xl mx-auto py-10 px-4 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={load}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  // Lista de pedidos gerados pelo checkout (interna e retorno desta tela)
  if (result) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 pb-16 space-y-5">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 -ml-2 text-muted-foreground"
          onClick={() => setResult(null)}
        >
          <ArrowLeft className="h-4 w-4" /> Carrinho
        </Button>
        <h1 className="text-2xl font-bold">Pedidos gerados</h1>
        <p className="-mt-3 text-xs text-muted-foreground">
          Cada item do carrinho virou um pedido individual. Acompanhe todos em
          “Meus pedidos”.
        </p>
        <div className="space-y-3">
          {result.orders.map((o) => (
            <Card key={o.order_id} className="border-border/50 bg-card/70">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {o.order_number}
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-semibold ${
                      o.payment_status === "confirmado"
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        : "bg-blue-500/10 text-blue-600 border-blue-500/30"
                    }`}
                  >
                    {o.payment_status === "confirmado"
                      ? "Confirmado"
                      : "Pagamento pendente"}
                  </Badge>
                </div>
                <p className="font-semibold text-sm">{o.product_name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {o.quantity} un. • {brl(o.amount_cents)}
                </p>
                {(o.payment_status === "pending" ||
                  o.payment_status === "reservado") && (
                  <Button
                    size="sm"
                    className="w-full mt-1"
                    disabled={resumingOrder === o.order_id}
                    onClick={() => resumePayment(o.order_id)}
                  >
                    {resumingOrder === o.order_id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Concluir pagamento no Mercado Pago
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {result.failed_items.length > 0 && (
            <Card className="border-amber-500/30 bg-amber-500/5">
              <CardHeader className="pb-1">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="h-4 w-4" /> Não processados
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {result.failed_items.map((f) => (
                  <p key={f.item_id} className="text-xs text-muted-foreground">
                    <strong className="text-foreground">
                      {f.product_name}
                    </strong>{" "}
                    — {f.reason}
                  </p>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => setResult(null)}
                >
                  Voltar ao carrinho
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => navigate("/store/orders")}
        >
          Ver meus pedidos
        </Button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container max-w-3xl mx-auto py-10 px-4 text-center space-y-5">
        <div className="p-6 rounded-3xl bg-gradient-to-br from-primary/10 to-gold/5 border border-border/40 inline-flex">
          <ShoppingBag className="h-12 w-12 text-primary" strokeWidth={1.4} />
        </div>
        <h1 className="text-xl font-bold">Seu carrinho está vazio</h1>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          Explore a Loja Oficial Goplay e adicione produtos e equipamentos
          esportivos para continuar.
        </p>
        <Button onClick={() => navigate("/store")}>Explorar Loja</Button>
      </div>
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

      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ShoppingBag className="h-6 w-6 text-primary" /> Carrinho
      </h1>
      <p className="-mt-3 text-xs text-muted-foreground">
        {items.length} item{items.length === 1 ? "" : "s"}
      </p>

      <div className="space-y-3">
        {items.map((item) => {
          const stock = item.variant ? item.variant.stock : item.product.stock
          const insufficient = item.quantity > stock
          return (
            <Card key={item.id} className="border-border/50 bg-card/70">
              <CardContent className="p-4 flex gap-3">
                <div className="h-20 w-20 rounded-xl overflow-hidden bg-secondary/40 shrink-0 flex items-center justify-center">
                  {item.product.images[0] ? (
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PackageOpen className="h-8 w-8 text-muted-foreground/40" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm leading-snug line-clamp-2">
                      {item.product.name}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label={`Remover ${item.product.name} do carrinho`}
                      disabled={busyItem === item.id}
                      onClick={() => removeItem(item)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  {item.variant && (
                    <Badge variant="secondary" className="text-[10px]">
                      {variantLabel(item.variant)}
                    </Badge>
                  )}
                  {insufficient ? (
                    <p className="text-[11px] text-destructive flex items-center gap-1 font-medium">
                      <AlertTriangle className="h-3 w-3" /> Estoque insuficiente
                      ({stock} disponível{stock === 1 ? "" : "is"})
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      {brl(item.unit_price_cents)} / unidade
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        aria-label="Diminuir quantidade"
                        disabled={busyItem === item.id || item.quantity <= 1}
                        onClick={() => changeQuantity(item, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        aria-label={`Quantidade de ${item.product.name}`}
                        value={item.quantity}
                        disabled={busyItem === item.id}
                        onChange={(e) =>
                          changeQuantity(
                            item,
                            Math.max(
                              1,
                              Math.floor(Number(e.target.value) || 1),
                            ),
                          )
                        }
                        className="h-7 w-14 text-center text-xs"
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        aria-label="Aumentar quantidade"
                        disabled={
                          busyItem === item.id || item.quantity >= stock
                        }
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="font-bold text-sm text-primary">
                      {brl(item.line_total_cents)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="border-primary/25 bg-gradient-to-br from-primary/[0.04] to-gold/[0.04]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">Resumo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold">{brl(total)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Itens</span>
            <span>{items.length}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-sm font-bold">
            <span>Total estimado</span>
            <span className="text-primary">{brl(total)}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            O valor final é revalidado no servidor antes de cada pedido.
          </p>
        </CardContent>
        <CardFooter>
          <Button
            className="w-full gap-2 h-11 text-sm font-semibold"
            disabled={items.some(
              (i) =>
                i.quantity > (i.variant ? i.variant.stock : i.product.stock),
            )}
            onClick={() => setCheckoutOpen(true)}
          >
            <ShieldCheck className="h-4 w-4" /> Finalizar compra
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar checkout</DialogTitle>
            <DialogDescription>{CART_CHECKOUT_NOTICE}</DialogDescription>
          </DialogHeader>
          <div
            role="radiogroup"
            aria-label="Forma de pagamento"
            className="grid grid-cols-2 gap-2"
          >
            {CHECKOUT_METHODS.map((m) => {
              const Icon = m.icon
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={method === m.id}
                  onClick={() => setMethod(m.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                    method === m.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background/60 text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Icon className="h-3.5 w-3.5" /> {m.label}
                  </span>
                  <span className="block text-[10px] mt-0.5">{m.hint}</span>
                </button>
              )
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {items.length} item{items.length === 1 ? "" : "s"} • total estimado{" "}
            {brl(total)}
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCheckoutOpen(false)}
              disabled={checkingOut}
            >
              Cancelar
            </Button>
            <Button onClick={handleCheckout} disabled={checkingOut}>
              {checkingOut ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Processando…
                </>
              ) : (
                <ShieldCheck className="h-4 w-4 mr-2" />
              )}
              {checkingOut ? "Processando…" : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
