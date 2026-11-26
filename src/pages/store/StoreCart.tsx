import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/hooks/use-auth"
import { useBRL } from "@/hooks/use-store"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { Plus, Minus, Trash2, ShoppingBag, ExternalLink } from "lucide-react"
import {
  getCart,
  updateCartQuantity,
  removeCartItem,
  checkoutCart,
  variantLabel,
  CART_CHECKOUT_NOTICE,
  type CartItemView,
  type CheckoutResult,
} from "@/services/store-cart"
import { formatBRL } from "@/services/store"

export default function StoreCart() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const brl = useBRL()

  const [items, setItems] = useState<CartItemView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyItemId, setBusyItemId] = useState<string | null>(null)
  const [itemToRemove, setItemToRemove] = useState<string | null>(null)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [method, setMethod] = useState<"goplay_card" | "pix" | "credit_card">(
    "goplay_card",
  )
  const [checkoutRunning, setCheckoutRunning] = useState(false)
  const [result, setResult] = useState<CheckoutResult | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const view = await getCart()
      setItems(view)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar o carrinho.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user) load()
    else setLoading(false)
  }, [user, load])

  // Reage ao event bus (mudanças em outras telas ou durante o checkout)
  useEffect(() => {
    const handler = () => {
      if (!checkoutRunning) load()
    }
    window.addEventListener("goplay:cart-updated", handler)
    return () => window.removeEventListener("goplay:cart-updated", handler)
  }, [load, checkoutRunning])

  const totalCents = useMemo(
    () => items.reduce((sum, i) => sum + i.line_total_cents, 0),
    [items],
  )

  async function handleQuantity(itemId: string, delta: number) {
    const item = items.find((i) => i.id === itemId)
    if (!item) return
    setBusyItemId(itemId)
    const res = await updateCartQuantity(itemId, item.quantity + delta)
    if (!res.ok) toast({ description: res.reason })
    await load()
    setBusyItemId(null)
  }

  async function handleRemove(itemId: string) {
    setBusyItemId(itemId)
    await removeCartItem(itemId)
    setItemToRemove(null)
    await load()
    setBusyItemId(null)
  }

  async function handleConfirmCheckout() {
    setConfirmOpen(false)
    setCheckoutRunning(true)
    try {
      const res = await checkoutCart(items, method)
      if (res.failed_items.length > 0) {
        toast({
          description: `${res.failed_items.length} ${
            res.failed_items.length === 1
              ? "item não pôde ser processado"
              : "itens não puderam ser processados"
          }. Verifique o detalhe abaixo.`,
        })
      }
      setResult(res)
    } finally {
      setCheckoutRunning(false)
      // Recarrega: a limpeza no servidor já removeu só os processados.
      await load()
    }
  }

  // ---------- Estados de carregamento / erro / vazio ----------

  if (loading) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl space-y-4 p-4 pt-6">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl p-4 pt-6">
          <Alert>
            <ShoppingBag className="h-4 w-4" />
            <AlertTitle>Carrinho da Loja</AlertTitle>
            <AlertDescription>
              Faça login para ver e gerenciar seu carrinho.
            </AlertDescription>
          </Alert>
          <Button className="mt-4 w-full" onClick={() => navigate("/login")}>
            Fazer login
          </Button>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl p-4 pt-6">
          <Alert variant="destructive">
            <AlertTitle>Erro</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button className="mt-4 w-full" onClick={load}>
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  if (result) {
    return (
      <CheckoutResultScreen
        result={result}
        brl={brl}
        onBack={() => {
          setResult(null)
        }}
      />
    )
  }

  if (items.length === 0) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 p-8 pt-24 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <ShoppingBag className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-xl font-semibold">Seu carrinho está vazio</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Explore a Loja Oficial Goplay e encontre produtos oficiais para
            adicionar aqui.
          </p>
          <Button className="mt-2" onClick={() => navigate("/store")}>
            Ir para a Loja
          </Button>
        </div>
      </div>
    )
  }

  // ---------- Carrinho com itens ----------

  return (
    <div className="min-h-dvh bg-background pb-24">
      <div className="mx-auto max-w-3xl space-y-4 p-4 pt-6">
        <div>
          <h1 className="text-2xl font-bold">Carrinho</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "itens"}
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex gap-3 rounded-xl border bg-card p-3"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.product.images[0] ? (
                  <img
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="h-full w-full object-cover"
                    width={80}
                    height={80}
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {item.product.name}
                </p>
                {item.variant ? (
                  <p className="text-xs text-muted-foreground">
                    {variantLabel(item.variant)}
                  </p>
                ) : null}
                <p className="mt-0.5 text-sm font-semibold text-primary">
                  {brl(item.unit_price_cents)}
                </p>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Diminuir quantidade de ${item.product.name}`}
                      disabled={busyItemId === item.id}
                      onClick={() => handleQuantity(item.id, -1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-8 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Aumentar quantidade de ${item.product.name}`}
                      disabled={busyItemId === item.id}
                      onClick={() => handleQuantity(item.id, +1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">
                      {brl(item.line_total_cents)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      aria-label={`Remover ${item.product.name} do carrinho`}
                      disabled={busyItemId === item.id}
                      onClick={() => setItemToRemove(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="sticky bottom-16 space-y-2 rounded-xl border bg-card p-4 shadow-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{brl(totalCents)}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between text-base font-semibold">
            <span>Total</span>
            <span className="text-primary">{brl(totalCents)}</span>
          </div>
          <Button
            className="w-full"
            size="lg"
            disabled={checkoutRunning}
            onClick={() => setConfirmOpen(true)}
          >
            {checkoutRunning ? "Processando..." : "Finalizar compra"}
          </Button>
        </div>
      </div>

      {/* Confirmação antes do checkout — aviso pedidos individuais */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar compra</DialogTitle>
            <DialogDescription>{CART_CHECKOUT_NOTICE}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Forma de pagamento</p>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: "goplay_card", label: "Cartão Goplay" },
                { id: "pix", label: "Pix" },
                { id: "credit_card", label: "Crédito" },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                    method === m.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                  onClick={() => setMethod(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <div className="flex w-full items-center justify-between text-sm font-semibold">
              <span>Total</span>
              <span className="text-primary">{brl(totalCents)}</span>
            </div>
            <Button
              className="w-full"
              disabled={checkoutRunning}
              onClick={handleConfirmCheckout}
            >
              {checkoutRunning ? "Processando..." : "Confirmar"}
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => setConfirmOpen(false)}
            >
              Voltar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de remoção de item */}
      <AlertDialog
        open={itemToRemove !== null}
        onOpenChange={(open) => !open && setItemToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover item</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza de que deseja remover este item do carrinho?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => itemToRemove && handleRemove(itemToRemove)}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ---------- Tela de resultado do checkout ----------

function CheckoutResultScreen({
  result,
  brl,
  onBack,
}: {
  result: CheckoutResult
  brl: (cents: number) => string
  onBack: () => void
}) {
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl space-y-4 p-4 pt-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Pedido finalizado</h1>
          <p className="text-sm text-muted-foreground">
            {result.orders.length}{" "}
            {result.orders.length === 1
              ? "pedido criado"
              : "pedidos criados individualmente"}
          </p>
        </div>

        {result.failed_items.length > 0 ? (
          <Alert variant="destructive">
            <AlertTitle>Alguns itens não puderam ser processados</AlertTitle>
            <AlertDescription>
              <ul className="list-inside list-disc space-y-1">
                {result.failed_items.map((f) => (
                  <li key={f.item_id}>
                    {f.product_name}: {f.reason}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-3">
          {result.orders.map((order) => (
            <div key={order.order_id} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{order.product_name}</p>
                  <p className="text-xs text-muted-foreground">
                    Pedido {order.order_number || order.order_id.slice(0, 8)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold">
                  {brl(order.amount_cents)}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {order.quantity}x ·{" "}
                  {order.payment_status === "pending"
                    ? "Pagamento pendente"
                    : "Confirmado"}
                </span>
                {order.payment_status === "pending" &&
                order.external_payment_url ? (
                  <Button size="sm" className="h-8" asChild>
                    <a
                      href={order.external_payment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Concluir pagamento no Mercado Pago
                      <ExternalLink className="ml-1 h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button onClick={() => navigate("/store/orders")}>
            Ver meus pedidos
          </Button>
          <Button variant="outline" onClick={onBack}>
            Voltar à loja
          </Button>
        </div>
      </div>
    </div>
  )
}
