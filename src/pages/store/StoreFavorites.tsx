import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Heart, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useAuth } from "@/hooks/use-auth"
import { formatBRL } from "@/services/store"
import {
  getFavorites,
  toggleFavorite,
  type WishlistView,
} from "@/services/store-cart"

export default function StoreFavorites() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<WishlistView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const rows = await getFavorites()
      setItems(rows)
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Erro ao carregar seus favoritos.",
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  async function handleUnfavorite(productId: string) {
    setBusyId(productId)
    try {
      await toggleFavorite(productId)
      setItems((prev) => prev.filter((f) => f.product_id !== productId))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao remover favorito.")
    } finally {
      setBusyId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl space-y-4 p-4 pt-6">
          <Skeleton className="h-8 w-56" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <EmptyState
        title="Favoritos da Loja"
        message="Faça login para ver e gerenciar os produtos que você salvou."
        action={
          <Button className="mt-2" onClick={() => navigate("/login")}>
            Fazer login
          </Button>
        }
      />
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

  if (items.length === 0) {
    return (
      <EmptyState
        title="Nenhum favorito ainda"
        message="Toque no coração dos produtos da Loja Oficial para salvá-los aqui."
        action={
          <Button className="mt-2" onClick={() => navigate("/store")}>
            Explorar a Loja
          </Button>
        }
      />
    )
  }

  return (
    <div className="min-h-dvh bg-background pb-24">
      <div className="mx-auto max-w-3xl space-y-4 p-4 pt-6">
        <div>
          <h1 className="text-2xl font-bold">Favoritos</h1>
          <p className="text-sm text-muted-foreground">
            {items.length}{" "}
            {items.length === 1 ? "produto salvo" : "produtos salvos"}
          </p>
        </div>

        <div className="space-y-3">
          {items.map((fav) => {
            const p = fav.product
            if (!p) return null
            return (
              <div
                key={fav.product_id}
                className="flex items-center gap-3 rounded-xl border bg-card p-3"
              >
                <button
                  type="button"
                  className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted"
                  aria-label={`Ver ${p.name}`}
                  onClick={() => navigate(`/store/product/${p.id}`)}
                >
                  {p.images[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                      width={64}
                      height={64}
                      loading="lazy"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <ShoppingBag className="h-6 w-6" />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  aria-label={`Ver detalhes de ${p.name}`}
                  onClick={() => navigate(`/store/product/${p.id}`)}
                >
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-sm font-semibold text-primary">
                    {formatBRL(p.price_cents)}
                  </p>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0 text-primary hover:text-primary"
                  aria-label={`Remover ${p.name} dos favoritos`}
                  disabled={busyId === fav.product_id}
                  onClick={() => handleUnfavorite(fav.product_id)}
                >
                  <Heart className="h-5 w-5 fill-current" />
                </Button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function EmptyState({
  title,
  message,
  action,
}: {
  title: string
  message: string
  action?: React.ReactNode
}) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 p-8 pt-24 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Heart className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
        {action}
      </div>
    </div>
  )
}
