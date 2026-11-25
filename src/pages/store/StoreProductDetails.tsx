import { useMemo, useState } from "react"
import { ExternalLink, QrCode } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  PackageOpen,
  Loader2,
  ShieldCheck,
  Wallet,
  Sparkles,
  CreditCard,
  Info,
  BadgeCheck,
  AlertTriangle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/use-auth"
import {
  useBRL,
  usePaymentComposition,
  useStoreProductDetail,
} from "@/hooks/use-store"
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_BADGES,
  formatBRL,
  type StorePaymentMethod,
} from "@/services/store"
import { storeService } from "@/services/store"
import { toast } from "sonner"

const EXTERNAL_METHODS: StorePaymentMethod[] = ["credit_card", "pix"]

export default function StoreProductDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { product, loading, error, reload } = useStoreProductDetail(id)
  const {
    rate,
    pointsBalance,
    wallet,
    loading: walletLoading,
  } = usePaymentComposition()
  const brl = useBRL()

  const [quantity, setQuantity] = useState(1)
  const [useGoplayCard, setUseGoplayCard] = useState(true)
  const [pointsInput, setPointsInput] = useState("0")
  const [purchasing, setPurchasing] = useState(false)
  // Método externo escolhido quando o saldo interno não cobre o pedido
  const [externalMethod, setExternalMethod] = useState<"pix" | "credit_card">(
    "pix",
  )

  const total = useMemo(
    () => (product ? product.price_cents * quantity : 0),
    [product, quantity],
  )

  const pointsWanted = Math.max(0, Math.floor(Number(pointsInput) || 0))
  const effectivePoints = Math.min(
    pointsWanted,
    Math.floor(total / (rate || 1)) || 0,
    pointsBalance,
  )

  const hasExternalMethod = useMemo(
    () =>
      Boolean(
        product?.accepted_payment_methods?.some((m) =>
          EXTERNAL_METHODS.includes(m),
        ),
      ),
    [product],
  )

  const composition = useMemo(() => {
    if (!product) return null
    const pointsCents = Math.floor(effectivePoints * rate)
    const cardCents = Math.max(0, total - pointsCents)
    const cardBalance = wallet.promoBalanceCents + wallet.purchasedBalanceCents
    const coveredByCard = useGoplayCard ? Math.min(cardCents, cardBalance) : 0
    const externalCents = cardCents - coveredByCard
    return {
      pointsCents,
      cardCents,
      coveredByCard,
      externalCents,
      cardBalance,
      shortfall: externalCents > 0,
    }
  }, [product, effectivePoints, rate, total, useGoplayCard, wallet])

  const canBuy = useMemo(() => {
    if (!product || !composition || !user) return false
    if (product.stock < quantity) return false
    // Coberto por saldos internos OU produto aceita pagamento externo
    // (o restante vai para o checkout do Mercado Pago).
    return !composition.shortfall || hasExternalMethod
  }, [product, composition, user, quantity, hasExternalMethod])

  const isExternalCheckout =
    Boolean(composition?.shortfall) && hasExternalMethod

  const handlePurchase = async () => {
    if (!product || !canBuy || purchasing || !user) return
    setPurchasing(true)
    try {
      if (isExternalCheckout) {
        // ----- Fluxo EXTERNO (Pix / cartão via Mercado Pago) -----
        // 1. pedido 'reservado' (valores validados no servidor); 2. preferência
        // MP na edge function; 3. redirect para o checkout oficial.
        const idempotencyKey = `web-ext-${user.id}-${product.id}-${quantity}-${Date.now()}`
        const result = await storeService.purchaseExternal({
          productId: product.id,
          quantity,
          method: externalMethod,
          idempotencyKey,
        })
        if (result.success && result.checkoutUrl) {
          toast.success(
            `Pedido ${result.orderNumber} reservado — conclua o pagamento no Mercado Pago.`,
          )
          // Checkout oficial do MP abre em nova aba/janela; o retorno do
          // usuário acontece em /store/orders (back_urls configuradas).
          window.location.href = result.checkoutUrl
          return
        }
        if (result.unavailable) {
          // Fail-closed: sem credencial MP no servidor, mensagem clara e o
          // pedido permanece 'reservado' — nada é confirmado sem pagamento.
          toast.warning(result.message || "Pagamento externo indisponível.")
          return
        }
        toast.error(result.error || "Não foi possível iniciar o pagamento.")
        return
      }
      // ----- Fluxo INTERNO (Cartão Goplay / MyPoints) — intacto -----
      const result = await storeService.purchase({
        productId: product.id,
        quantity,
        useGoplayCard,
        useMyPoints: effectivePoints,
        idempotencyKey: `web-${user.id}-${product.id}-${Date.now()}`,
      })
      if (result.success) {
        toast.success(
          result.idempotentReplay
            ? "Pedido já registrado anteriormente."
            : `Pedido ${result.orderNumber} confirmado!`,
        )
        navigate("/store/orders")
      } else {
        toast.error(result.error || "Não foi possível concluir a aquisição.")
      }
    } finally {
      setPurchasing(false)
    }
  }

  if (loading) {
    return (
      <div className="container max-w-3xl mx-auto py-6 px-4 space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="aspect-square w-full rounded-2xl max-w-sm" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container max-w-3xl mx-auto py-10 px-4 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={reload}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container max-w-3xl mx-auto py-10 px-4 text-center space-y-4">
        <PackageOpen className="h-12 w-12 text-muted-foreground/50 mx-auto" />
        <h1 className="text-xl font-bold">Produto não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Este produto pode ter sido removido do catálogo da Loja Goplay.
        </p>
        <Button onClick={() => navigate("/store")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar à Loja
        </Button>
      </div>
    )
  }

  const isOutOfStock = product.stock <= 0
  const expired =
    product.available_until && new Date(product.available_until) < new Date()

  return (
    <div className="container max-w-3xl mx-auto py-4 px-4 pb-24 space-y-5">
      {/* Voltar */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 -ml-2 text-muted-foreground"
        onClick={() => navigate("/store")}
      >
        <ArrowLeft className="h-4 w-4" /> Loja
      </Button>

      {/* Galeria */}
      <div className="relative rounded-2xl overflow-hidden border border-border/50 bg-gradient-to-br from-secondary/60 to-secondary/30 aspect-square max-w-sm mx-auto">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <PackageOpen
              className="h-16 w-16 text-muted-foreground/40"
              strokeWidth={1.2}
            />
          </div>
        )}
        {product.images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {product.images.slice(1, 4).map((img, i) => (
              <div
                key={i}
                className="h-10 w-10 rounded-lg overflow-hidden border-2 border-background/80"
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Informações */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-[10px] font-semibold">
            {product.category}
          </Badge>
          {product.stock > 0 && product.stock <= 5 && (
            <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30 text-[10px]">
              Últimas {product.stock} unidades
            </Badge>
          )}
          {product.stock > 5 && (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px]">
              <BadgeCheck className="h-3 w-3 mr-1" /> Disponível
            </Badge>
          )}
          {isOutOfStock && (
            <Badge className="bg-destructive/10 text-destructive border-destructive/30 text-[10px]">
              Esgotado
            </Badge>
          )}
          {expired && (
            <Badge className="bg-destructive/10 text-destructive border-destructive/30 text-[10px]">
              Prazo encerrado
            </Badge>
          )}
        </div>

        <h1 className="text-2xl font-bold leading-tight">{product.name}</h1>
        <p className="text-3xl font-extrabold text-primary">
          {brl(product.price_cents)}
        </p>

        {product.description && (
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {product.description}
          </p>
        )}
      </div>

      {/* Formas de pagamento aceitas */}
      <Card className="border-border/50 bg-card/70">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            Formas de pagamento aceitas
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {product.accepted_payment_methods.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhuma forma de pagamento configurada para este item.
            </p>
          ) : (
            product.accepted_payment_methods.map((m) => (
              <Badge
                key={m}
                variant="outline"
                className={`text-[11px] px-2.5 py-1 font-medium ${PAYMENT_METHOD_BADGES[m]}`}
              >
                {PAYMENT_METHOD_LABELS[m]}
              </Badge>
            ))
          )}
        </CardContent>
      </Card>

      {/* Simulação de composição de pagamento */}
      <Card className="border-primary/25 bg-gradient-to-br from-primary/[0.04] to-gold/[0.04]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Composição do pagamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {walletLoading ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-background/60 border border-border/40">
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <Wallet className="h-3 w-3" /> Cartão Goplay
                  </div>
                  <p className="font-bold text-sm">
                    {formatBRL(
                      wallet.promoBalanceCents + wallet.purchasedBalanceCents,
                    )}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Promo. {formatBRL(wallet.promoBalanceCents)} • Adquirido{" "}
                    {formatBRL(wallet.purchasedBalanceCents)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background/60 border border-border/40">
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <Sparkles className="h-3 w-3" /> MyPoints
                  </div>
                  <p className="font-bold text-sm">
                    {pointsBalance.toLocaleString("pt-BR")} pts
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {rate > 0
                      ? `1 pt ≈ ${formatBRL(rate)}`
                      : "Conversão indisponível"}
                  </p>
                </div>
              </div>

              {/* Quantidade */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Quantidade
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </Button>
                  <Input
                    type="number"
                    min={1}
                    max={Math.min(10, Math.max(product.stock, 1))}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.min(
                          10,
                          Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        ),
                      )
                    }
                    className="h-8 w-16 text-center text-sm"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0"
                    disabled={quantity >= Math.min(10, product.stock)}
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  >
                    +
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Usar MyPoints */}
              {product.accepted_payment_methods.includes("my_points") &&
                rate > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-gold" /> Usar
                        MyPoints
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          min={0}
                          max={pointsBalance}
                          value={pointsInput}
                          onChange={(e) => setPointsInput(e.target.value)}
                          className="h-8 w-24 text-right text-sm"
                        />
                        <span className="text-[10px] text-muted-foreground">
                          de {pointsBalance.toLocaleString("pt-BR")}
                        </span>
                      </div>
                    </div>
                    {effectivePoints > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        {effectivePoints.toLocaleString("pt-BR")} pts ×{" "}
                        {formatBRL(rate)}/pt ={" "}
                        <strong>
                          {formatBRL(Math.floor(effectivePoints * rate))}
                        </strong>{" "}
                        em crédito
                      </p>
                    )}
                  </div>
                )}

              {/* Usar Cartão Goplay */}
              {product.accepted_payment_methods.includes("goplay_card") && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    <Wallet className="h-3.5 w-3.5 text-primary" /> Usar Cartão
                    Goplay
                  </div>
                  <Switch
                    checked={useGoplayCard}
                    onCheckedChange={setUseGoplayCard}
                  />
                </div>
              )}

              <Separator />

              {/* Resumo da composição */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total do pedido</span>
                  <span className="font-bold">{formatBRL(total)}</span>
                </div>
                {composition && composition.pointsCents > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>
                      MyPoints ({effectivePoints.toLocaleString("pt-BR")} pts)
                    </span>
                    <span>−{formatBRL(composition.pointsCents)}</span>
                  </div>
                )}
                {composition && composition.coveredByCard > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Cartão Goplay</span>
                    <span>−{formatBRL(composition.coveredByCard)}</span>
                  </div>
                )}
                {composition && composition.externalCents > 0 && (
                  <div className="flex justify-between text-amber-600">
                    <span>Parte externa (em breve)</span>
                    <span>{formatBRL(composition.externalCents)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-sm">
                  <span>Restante a pagar</span>
                  <span>{formatBRL(composition?.externalCents ?? total)}</span>
                </div>
              </div>

              {/* Escolha do método externo (Pix / cartão) */}
              {isExternalCheckout && (
                <div
                  className="space-y-2"
                  role="radiogroup"
                  aria-label="Forma de pagamento externa"
                >
                  <p className="text-xs font-medium flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-primary" />
                    Pagar o restante com:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {EXTERNAL_METHODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={externalMethod === m}
                        onClick={() =>
                          setExternalMethod(m as "pix" | "credit_card")
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                          externalMethod === m
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background/60 text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        {m === "pix" ? (
                          <QrCode className="h-3.5 w-3.5" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5" />
                        )}
                        {PAYMENT_METHOD_LABELS[m]}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      Você será direcionado ao checkout seguro do Mercado Pago.
                      O pedido fica reservado até a confirmação do pagamento.
                    </span>
                  </div>
                </div>
              )}

              {!user && (
                <p className="text-[11px] text-muted-foreground text-center">
                  Faça login para adquirir este produto.
                </p>
              )}

              <Button
                className="w-full gap-2 h-11 text-sm font-semibold"
                disabled={
                  purchasing ||
                  !canBuy ||
                  isOutOfStock ||
                  Boolean(expired) ||
                  !user
                }
                onClick={handlePurchase}
              >
                {purchasing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Processando…
                  </>
                ) : canBuy ? (
                  isExternalCheckout ? (
                    <>
                      <ExternalLink className="h-4 w-4" /> Pagar com{" "}
                      {PAYMENT_METHOD_LABELS[externalMethod]}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" /> Confirmar aquisição
                    </>
                  )
                ) : composition?.shortfall ? (
                  "Saldo insuficiente"
                ) : isOutOfStock ? (
                  "Produto esgotado"
                ) : (
                  "Indisponível"
                )}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
