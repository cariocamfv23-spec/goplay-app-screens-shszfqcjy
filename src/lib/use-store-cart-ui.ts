import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase/client"
import {
  getCart,
  getFavorites,
  toggleFavorite,
  CART_UPDATED_EVENT,
} from "@/services/store-cart"

/**
 * Contagem de itens do carrinho, reagindo ao event bus
 * `goplay:cart-updated` (usado no cabeçalho da /store).
 */
export function useCartCount(): {
  count: number
  reload: () => void
} {
  const [count, setCount] = useState(0)

  const reload = useCallback(async () => {
    try {
      const items = await getCart()
      setCount(items.length)
    } catch {
      setCount(0)
    }
  }, [])

  useEffect(() => {
    let active = true
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active && data.user) reload()
        else if (active) setCount(0)
      })
      .catch(() => {})
    const handler = () => reload()
    window.addEventListener(CART_UPDATED_EVENT, handler)
    return () => {
      active = false
      window.removeEventListener(CART_UPDATED_EVENT, handler)
    }
  }, [reload])

  return { count, reload }
}

/**
 * Mapa productId → favorito, com toggle. Usado no catálogo e no detalhe do
 * produto para o coração de favorito.
 */
export function useFavoriteToggles(
  productIds: string[],
): {
  favoriteIds: Set<string>
  isFavorite: (productId: string) => boolean
  toggle: (productId: string) => Promise<boolean>
} {
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set())

  // Carrega TODOS os favoritos do usuário de uma vez (1 consulta, não N).
  useEffect(() => {
    let active = true
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return
        if (!data.user) {
          setFavoriteIds(new Set())
          return
        }
        return getFavorites().then((favs) => {
          if (active) setFavoriteIds(new Set(favs.map((f) => f.product_id)))
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const toggle = useCallback(async (productId: string): Promise<boolean> => {
    const nowFavorite = await toggleFavorite(productId)
    setFavoriteIds((prev) => {
      const next = new Set(prev)
      if (nowFavorite) next.add(productId)
      else next.delete(productId)
      return next
    })
    return nowFavorite
  }, [])

  return {
    favoriteIds,
    isFavorite: (id) => favoriteIds.has(id),
    toggle,
  }
}
