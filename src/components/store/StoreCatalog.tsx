import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { Store, PackageOpen, Loader2, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"
import { useStoreCatalog, useBRL } from "@/hooks/use-store"
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_BADGES,
  type StorePaymentMethod,
} from "@/services/store"

const CATEGORY_ACCENT: Record<string, string> = {
  "Produtos esportivos": "bg-primary/10 text-primary",
  Uniformes: "bg-blue-500/10 text-blue-600",
  "Tênis e acessórios": "bg-gold/10 text-gold",
  Equipamentos: "bg-emerald-500/10 text-emerald-600",
  "Serviços esportivos": "bg-purple-500/10 text-purple-600",
  Benefícios: "bg-amber-500/10 text-amber-600",
}

export function StoreEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 animate-fade-in">
      <div className="relative mb-6">
        <div className="p-6 rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-gold/10 border border-primary/20">
          <PackageOpen className="h-14 w-14 text-primary" strokeWidth={1.4} />
        </div>
        <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-gold animate-pulse" />
      </div>
      <h2 className="text-lg font-semibold text-foreground max-w-md leading-relaxed">
        Estamos preparando uma seleção especial de produtos esportivos para
        você.
      </h2>
      <p className="text-sm text-muted-foreground max-w-md mt-3 leading-relaxed">
        Em breve, você poderá encontrar produtos, equipamentos e acessórios
        esportivos no Goplay.
      </p>
      <div className="mt-6 flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
        <Store className="h-3.5 w-3.5" />
        Loja Goplay
      </div>
    </div>
  )
}

function ProductCard({
  product,
  onClick,
}: {
  product: {
    id: string
    name: string
    images: string[]
    category: string
    price_cents: number
    stock: number
    accepted_payment_methods: StorePaymentMethod[]
  }
  onClick: () => void
}) {
  const brl = useBRL()
  const image = product.images[0]
  const isOutOfStock = product.stock <= 0
  return (
    <Card
      className="group cursor-pointer overflow-hidden border-border/50 bg-card/70 backdrop-blur-sm hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
      onClick={onClick}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-br from-secondary/60 to-secondary/30">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <PackageOpen
              className="h-12 w-12 text-muted-foreground/40"
              strokeWidth={1.2}
            />
          </div>
        )}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/70 backdrop-blur-[2px] flex items-center justify-center">
            <Badge variant="secondary" className="font-semibold">
              Esgotado
            </Badge>
          </div>
        )}
      </div>
      <CardContent className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              CATEGORY_ACCENT[product.category] ||
              "bg-secondary text-secondary-foreground"
            }`}
          >
            {product.category}
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <h3 className="font-semibold text-sm leading-snug line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold text-primary">
            {brl(product.price_cents)}
          </span>
          {product.stock > 0 && product.stock <= 5 && (
            <span className="text-[10px] text-amber-600 font-medium">
              Últimas {product.stock} un.
            </span>
          )}
        </div>
        {product.accepted_payment_methods.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {product.accepted_payment_methods.slice(0, 3).map((m) => (
              <Badge
                key={m}
                variant="outline"
                className={`text-[9px] px-1.5 py-0 h-4 font-medium ${PAYMENT_METHOD_BADGES[m]}`}
              >
                {PAYMENT_METHOD_LABELS[m]}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function StoreCatalog() {
  const navigate = useNavigate()
  const { products, loading, error, reload } = useStoreCatalog()

  const hasProducts = useMemo(() => products.length > 0, [products])

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Não foi possível carregar a Loja"
          message={error}
          onRetry={reload}
          showHomeButton={false}
        />
      ) : !hasProducts ? (
        <StoreEmptyState />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onClick={() => navigate(`/store/product/${p.id}`)}
            />
          ))}
        </div>
      )}
      {!loading && error === null && (
        <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
          <Loader2 className="h-3 w-3" />
          Produtos oficiais cadastrados pela equipe Goplay
        </p>
      )}
    </div>
  )
}
