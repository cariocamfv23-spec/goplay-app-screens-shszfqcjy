import { useCallback, useEffect, useMemo, useState } from "react"
import { storeService, formatBRL } from "@/services/store"

/** Composição de pagamento calculada no cliente — o servidor recalcula tudo. */
export function usePaymentComposition() {
  const [rate, setRate] = useState(0)
  const [pointsBalance, setPointsBalance] = useState(0)
  const [wallet, setWallet] = useState({
    promoBalanceCents: 0,
    purchasedBalanceCents: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [rateRes, pointsRes, walletRes] = await Promise.all([
      storeService.getConversionRate(),
      storeService.getMyPointsBalance(),
      storeService.getMyWallet(),
    ])
    setRate(rateRes)
    setPointsBalance(pointsRes.balance)
    setWallet({
      promoBalanceCents: walletRes.promoBalanceCents,
      purchasedBalanceCents: walletRes.purchasedBalanceCents,
    })
    setError(walletRes.error)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  /**
   * Composição determinística:
   * 1. MyPoints (respeitando saldo e taxa);
   * 2. Cartão Goplay (promocional primeiro);
   * 3. Parte externa (pende de método externo ativo — não habilitado).
   */
  const compose = useCallback(
    (
      totalCents: number,
      opts: {
        pointsToUse: number
        useGoplayCard: boolean
      },
    ): {
      cardCents: number
      pointsUsed: number
      pointsCents: number
      externalCents: number
    } => {
      const pointsCents = Math.floor((opts.pointsToUse || 0) * rate)
      const externalCents = 0
      const cardCents = Math.max(0, totalCents - pointsCents - externalCents)
      return {
        cardCents,
        pointsUsed: opts.pointsToUse || 0,
        pointsCents,
        externalCents,
      }
    },
    [rate],
  )

  return { rate, pointsBalance, wallet, loading, error, compose, reload: load }
}

export function useStoreOrders() {
  const [orders, setOrders] =
    useState<Awaited<ReturnType<typeof storeService.getMyStoreOrders>>["data"]>(
      [],
    )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await storeService.getMyStoreOrders()
    setOrders(res.data)
    setError(res.error)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { orders, loading, error, reload: load }
}

export function useStoreCatalog() {
  const [products, setProducts] =
    useState<Awaited<ReturnType<typeof storeService.listProducts>>["data"]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await storeService.listProducts()
    setProducts(res.data)
    setError(res.error)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { products, loading, error, reload: load }
}

export function useStoreProductDetail(id: string | undefined) {
  const [product, setProduct] =
    useState<Awaited<ReturnType<typeof storeService.getProduct>>["data"]>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const res = await storeService.getProduct(id)
    setProduct(res.data)
    setError(res.error)
    setLoading(false)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  return { product, loading, error, reload: load }
}

/** Hook de uso interno em telas: formata centavos → BRL. */
export function useBRL() {
  return useMemo(() => (cents: number) => formatBRL(cents), [])
}
