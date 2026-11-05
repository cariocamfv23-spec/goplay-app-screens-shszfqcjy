import { useCallback, useEffect, useState } from "react"
import { storeService, type WalletTransaction } from "@/services/store"

/** Linha do extrato no formato consumido pela tela do Cartão Goplay. */
export interface WalletViewTx {
  id: string
  kind: "entrada" | "saida" | "estorno"
  type: string
  amount_cents: number
  description: string | null
  order_number: string | null
  created_at: string
}

/** Carteira real do Cartão Goplay: saldos separados + extrato (RLS própria). */
export function useWallet() {
  const [wallet, setWallet] = useState({
    hasWallet: false,
    promoBalanceCents: 0,
    purchasedBalanceCents: 0,
    totalBalanceCents: 0,
  })
  const [transactions, setTransactions] = useState<WalletViewTx[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await storeService.getMyWallet()
    setWallet({
      hasWallet: res.hasWallet,
      promoBalanceCents: res.promoBalanceCents,
      purchasedBalanceCents: res.purchasedBalanceCents,
      totalBalanceCents: res.promoBalanceCents + res.purchasedBalanceCents,
    })
    setTransactions(
      (res.transactions || []).map(
        (t: WalletTransaction): WalletViewTx => ({
          id: t.id,
          kind:
            t.entry_kind === "saida" || t.entry_kind === "estorno"
              ? t.entry_kind as WalletViewTx["kind"]
              : "entrada",
          type: t.origin,
          amount_cents: t.amount_cents,
          description: t.description || null,
          order_number:
            t.reference_table === "store_orders" ? t.reference_id : null,
          created_at: t.created_at,
        }),
      ),
    )
    setError(res.error)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { wallet, transactions, loading, error, reload: load }
}
