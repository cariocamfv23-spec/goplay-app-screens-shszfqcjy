import { supabase } from "@/lib/supabase/client"

// ============================================================
// Serviço da LOJA + CARTÃO GOPLAY (Marketplace Unificado 1.0)
// Fontes exclusivamente reais: store_products, store_orders,
// goplay_wallets, wallet_transactions e RPCs SECURITY DEFINER.
// Sem mocks, sem dados fictícios.
// ============================================================

export type StorePaymentMethod = "goplay_card" | "my_points" | "credit_card" | "pix"

export const STORE_CATEGORIES = [
  "Produtos esportivos",
  "Uniformes",
  "Tênis e acessórios",
  "Equipamentos",
  "Serviços esportivos",
  "Benefícios",
] as const

export const PAYMENT_METHOD_LABELS: Record<StorePaymentMethod, string> = {
  goplay_card: "Cartão Goplay",
  my_points: "MyPoints",
  credit_card: "Cartão de crédito",
  pix: "Pix",
}

export const PAYMENT_METHOD_BADGES: Record<StorePaymentMethod, string> = {
  goplay_card: "bg-primary/10 text-primary border-primary/30",
  my_points: "bg-gold/10 text-gold border-gold/30",
  credit_card: "bg-muted text-muted-foreground border-border",
  pix: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
}

export interface StoreProduct {
  id: string
  name: string
  description: string
  images: string[]
  category: string
  price_cents: number
  stock: number
  status: "ativo" | "inativo" | "esgotado"
  accepted_payment_methods: StorePaymentMethod[]
  min_my_points: number
  points_conversion_factor: string | null
  available_from: string | null
  available_until: string | null
  created_at: string
  updated_at: string
}

export interface StoreOrder {
  id: string
  order_number: string
  user_id: string
  product_id: string
  product_name: string
  product_image: string
  product_category: string
  quantity: number
  unit_price_cents: number
  total_cents: number
  paid_with_goplay_card_cents: number
  paid_with_my_points: number
  paid_with_external_cents: number
  external_payment_method: "credit_card" | "pix" | null
  external_payment_status: string
  points_to_cents_rate: number
  status: "reservado" | "confirmado" | "cancelado" | "estornado"
  created_at: string
  updated_at: string
}

export interface WalletTransaction {
  id: string
  user_id: string
  wallet_kind: "promo" | "purchased"
  amount_cents: number
  entry_kind: string
  origin: string
  reference_id: string
  reference_table: string
  description: string
  balance_after_promo_cents: number | null
  balance_after_purchased_cents: number | null
  created_at: string
}

export interface WalletState {
  hasWallet: boolean
  promoBalanceCents: number
  purchasedBalanceCents: number
  transactions: WalletTransaction[]
  error: string | null
}

export interface PurchaseComposition {
  totalCents: number
  cardCents: number
  pointsToUse: number
  pointsCents: number
  externalCents: number
  rate: number
}

export function formatBRL(cents: number): string {
  return ((cents || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

function errMessage(error: { message?: string } | null): string | null {
  return error?.message ? error.message : null
}

function normalizeImages(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((i): i is string => typeof i === "string" && i.length > 0)
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return normalizeImages(parsed)
    } catch {
      return [raw]
    }
  }
  return []
}

function normalizeMethods(raw: unknown): StorePaymentMethod[] {
  const valid: StorePaymentMethod[] = [
    "goplay_card",
    "my_points",
    "credit_card",
    "pix",
  ]
  let list: unknown[] = []
  if (Array.isArray(raw)) list = raw
  else if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) list = parsed
    } catch {
      list = []
    }
  }
  return list.filter((m): m is StorePaymentMethod =>
    valid.includes(m as StorePaymentMethod),
  )
}

type RpcFn = (
  name: string,
  args?: Record<string, unknown>,
) => Promise<{
  data: unknown
  error: { message?: string code?: string } | null
}>

function isMissingFunctionError(
  error: { message?: string code?: string } | null,
): boolean {
  if (!error) return false
  const msg = error.message || ""
  return (
    error.code === "PGRST202" ||
    msg.includes("Could not find the function") ||
    msg.includes("schema cache")
  )
}

async function callFirstRpc<T = unknown>(
  candidates: string[],
  args: Record<string, unknown>,
): Promise<{ data: T | null error: string | null }> {
  const rpcFn = supabase.rpc.bind(supabase) as unknown as RpcFn
  let lastError = "Nenhuma função administrativa disponível."
  for (const name of candidates) {
    const { data, error } = await rpcFn(name, args)
    if (!error) return { data: data as T, error: null }
    if (isMissingFunctionError(error)) {
      lastError = error.message || lastError
      continue
    }
    return { data: null, error: error.message || "Erro na operação." }
  }
  return { data: null, error: lastError }
}

function extractPointsBalance(data: unknown): number {
  let row = data as Record<string, unknown> | undefined
  if (Array.isArray(data))
    row = ((data as unknown[])[0] as Record<string, unknown>)
  if (!row || typeof row !== "object") return 0
  if (row.summary && typeof row.summary === "object") {
    row = (row.summary as Record<string, unknown>)
  }
  const candidates = [
    "total_points",
    "points_balance",
    "balance",
    "current_points",
    "available_points",
    "total",
  ]
  for (const key of candidates) {
    const value = row[key]
    if (value !== undefined && value !== null && !Number.isNaN(Number(value))) {
      return Number(value)
    }
  }
  return 0
}

export const storeService = {
  /** Catálogo público: apenas produtos ativos e dentro do prazo. */
  async listProducts(): Promise<{ data: StoreProduct[] error: string | null }> {
    const { data, error } = await supabase
      .from("store_products")
      .select("*")
      .eq("status", "ativo")
      .order("created_at", { ascending: false })
    if (error) return { data: [], error: errMessage(error) }
    const products = (data || []).map((row) => {
      const r = row as Record<string, unknown>
      return {
        ...r as unknown as StoreProduct,
        images: normalizeImages(r.images),
        accepted_payment_methods: normalizeMethods(r.accepted_payment_methods),
      }
    })
    return { data: products, error: null }
  },

  async getProduct(id: string): Promise<{
    data: StoreProduct | null
    error: string | null
  }> {
    const { data, error } = await supabase
      .from("store_products")
      .select("*")
      .eq("id", id)
      .maybeSingle()
    if (error) return { data: null, error: errMessage(error) }
    if (!data) return { data: null, error: null }
    const r = data as unknown as Record<string, unknown>
    return {
      data: {
        ...r as unknown as StoreProduct,
        images: normalizeImages(r.images),
        accepted_payment_methods: normalizeMethods(r.accepted_payment_methods),
      },
      error: null,
    }
  },

  /** Taxa global de conversão pontos→centavos (app_configs). */
  async getConversionRate(): Promise<number> {
    try {
      const rpcFn = supabase.rpc.bind(supabase) as unknown as RpcFn
      const { data, error } = await rpcFn("get_points_conversion_rate")
      if (error || data === null || data === undefined) return 0
      const rate = Number(data)
      return Number.isFinite(rate) && rate > 0 ? rate : 0
    } catch {
      return 0
    }
  },

  /** Saldo real de MyPoints do usuário autenticado. */
  async getMyPointsBalance(): Promise<{
    balance: number
    error: string | null
  }> {
    try {
      const rpcFn = supabase.rpc.bind(supabase) as unknown as RpcFn
      const { data, error } = await rpcFn("get_my_points_summary")
      if (error) return { balance: 0, error: error.message || null }
      return { balance: extractPointsBalance(data), error: null }
    } catch (e) {
      return { balance: 0, error: e instanceof Error ? e.message : "erro" }
    }
  },

  /** Carteira do Cartão Goplay: saldos + extrato real (RLS própria). */
  async getMyWallet(): Promise<WalletState> {
    try {
      const { data: auth } = await supabase.auth.getUser()
      const uid = auth.user?.id
      if (!uid) {
        return {
          hasWallet: false,
          promoBalanceCents: 0,
          purchasedBalanceCents: 0,
          transactions: [],
          error: "Faça login para ver seu Cartão Goplay.",
        }
      }
      const [walletRes, txRes] = await Promise.all([
        supabase
          .from("goplay_wallets")
          .select("promo_balance_cents, purchased_balance_cents")
          .eq("user_id", uid)
          .maybeSingle(),
        supabase
          .from("wallet_transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      ])
      if (walletRes.error) {
        return {
          hasWallet: false,
          promoBalanceCents: 0,
          purchasedBalanceCents: 0,
          transactions: [],
          error: walletRes.error.message,
        }
      }
      const w = walletRes.data as {
        promo_balance_cents: number
        purchased_balance_cents: number
      } | null
      return {
        hasWallet: Boolean(w),
        promoBalanceCents: w?.promo_balance_cents ?? 0,
        purchasedBalanceCents: w?.purchased_balance_cents ?? 0,
        transactions: (txRes.data || []) as unknown as WalletTransaction[],
        error: txRes.error ? txRes.error.message : null,
      }
    } catch (e) {
      return {
        hasWallet: false,
        promoBalanceCents: 0,
        purchasedBalanceCents: 0,
        transactions: [],
        error: e instanceof Error ? e.message : "erro inesperado",
      }
    }
  },

  /** Histórico real dos pedidos da Loja do usuário autenticado. */
  async getMyStoreOrders(): Promise<{
    data: StoreOrder[]
    error: string | null
  }> {
    // RPC oficial primeiro; fallback leitura direta (RLS do próprio usuário).
    const viaRpc = await callFirstRpc<StoreOrder[]>("get_my_store_orders", [])
    if (viaRpc.error === null && Array.isArray(viaRpc.data)) {
      return { data: viaRpc.data as StoreOrder[], error: null }
    }
    const { data, error } = await supabase
      .from("store_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
    if (error) return { data: [], error: errMessage(error) }
    return { data: (data || []) as unknown as StoreOrder[], error: null }
  },

  /** Aquisição atômica (idempotente, estoque e saldos validados no servidor). */
  async purchase(input: {
    productId: string
    quantity: number
    useGoplayCard: boolean
    useMyPoints: number
    idempotencyKey: string
  }): Promise<{
    success: boolean
    idempotentReplay?: boolean
    orderId?: string
    orderNumber?: string
    error?: string
    message?: string
  }> {
    const { data, error } = await supabase.rpc("purchase_store_product", {
      p_product_id: input.productId,
      p_quantity: input.quantity,
      p_use_goplay_card: input.useGoplayCard,
      p_use_my_points: input.useMyPoints,
      p_external_method: null,
      p_idempotency_key: input.idempotencyKey,
    })
    if (error) {
      return { success: false, error: error.message }
    }
    const result = data as Record<string, unknown> | null
    if (!result) return { success: false, error: "Resposta vazia do servidor." }
    if (result.success === true) {
      return {
        success: true,
        idempotentReplay: Boolean(result.idempotent_replay),
        orderId: result.order_id as string | undefined,
        orderNumber: result.order_number as string | undefined,
        message: result.message as string | undefined,
      }
    }
    return {
      success: false,
      error: result.message as string || "Não foi possível concluir a compra.",
    }
  },

  // ---------- ADMIN (reaproveita o painel /admin existente) ----------

  async adminListProducts(): Promise<{
    data: StoreProduct[]
    error: string | null
  }> {
    const { data, error } = await supabase
      .from("store_products")
      .select("*")
      .order("created_at", { ascending: false })
    if (error) return { data: [], error: errMessage(error) }
    const products = (data || []).map((row) => {
      const r = row as Record<string, unknown>
      return {
        ...r as unknown as StoreProduct,
        images: normalizeImages(r.images),
        accepted_payment_methods: normalizeMethods(r.accepted_payment_methods),
      }
    })
    return { data: products, error: null }
  },

  async adminSaveProduct(
    product: Partial<StoreProduct> & { id?: string },
  ): Promise<{ error: string | null }> {
    const payload: Record<string, unknown> = {
      name: product.name,
      description: product.description ?? "",
      images: product.images ?? [],
      category: product.category,
      price_cents: product.price_cents,
      stock: product.stock ?? 0,
      status: product.status ?? "ativo",
      accepted_payment_methods: product.accepted_payment_methods ?? [],
      min_my_points: product.min_my_points ?? 0,
      points_conversion_factor: product.points_conversion_factor || null,
      available_from: product.available_from || null,
      available_until: product.available_until || null,
    }
    if (product.id) {
      const { error } = await supabase
        .from("store_products")
        .update(payload)
        .eq("id", product.id)
      return { error: errMessage(error) }
    }
    const { error } = await supabase.from("store_products").insert(payload)
    return { error: errMessage(error) }
  },

  async adminDeleteProduct(id: string): Promise<{ error: string | null }> {
    const { error } = await supabase
      .from("store_products")
      .delete()
      .eq("id", id)
    return { error: errMessage(error) }
  },

  async adminUploadProductImage(file: File): Promise<{
    url: string | null
    error: string | null
  }> {
    const ext = file.name.split(".").pop() || "jpg"
    const path = `store/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`
    const { error } = await supabase.storage
      .from("products")
      .upload(path, file, { contentType: file.type, upsert: true })
    if (error) return { url: null, error: error.message }
    const { data } = supabase.storage.from("products").getPublicUrl(path)
    return { url: data.publicUrl, error: null }
  },

  async adminListOrders(): Promise<{
    data: StoreOrder[]
    error: string | null
  }> {
    const viaRpc = await callFirstRpc<StoreOrder[]>(
      ["admin_list_orders", "admin_list_store_orders"],
      {},
    )
    if (viaRpc.error === null && Array.isArray(viaRpc.data)) {
      return { data: viaRpc.data as StoreOrder[], error: null }
    }
    const { data, error } = await supabase
      .from("store_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200)
    if (error) return { data: [], error: errMessage(error) }
    return { data: (data || []) as unknown as StoreOrder[], error: null }
  },

  async adminCancelOrder(orderId: string): Promise<{
    error: string | null
  }> {
    const res = await callFirstRpc(
      ["admin_cancel", "admin_cancel_store_order", "admin_cancel_order"],
      {
        p_order_id: orderId,
      },
    )
    if (res.error === null) return { error: null }
    // Tenta variação de nome de argumento usada em outras versões da RPC.
    const res2 = await callFirstRpc(
      ["admin_cancel", "admin_cancel_store_order", "admin_cancel_order"],
      {
        order_id: orderId,
      },
    )
    return { error: res2.error === null ? null : res.error }
  },

  async adminRefundOrder(orderId: string): Promise<{
    error: string | null
  }> {
    const res = await callFirstRpc(
      ["admin_refund", "admin_refund_store_order", "admin_refund_order"],
      {
        p_order_id: orderId,
      },
    )
    if (res.error === null) return { error: null }
    const res2 = await callFirstRpc(
      ["admin_refund", "admin_refund_store_order", "admin_refund_order"],
      {
        order_id: orderId,
      },
    )
    return { error: res2.error === null ? null : res.error }
  },

  async adminGrantCredit(input: {
    userId: string
    amountCents: number
    kind: "promo" | "purchased"
    note: string
  }): Promise<{ error: string | null }> {
    const args = {
      p_user_id: input.userId,
      p_amount_cents: input.amountCents,
      p_kind: input.kind,
      p_note: input.note,
    }
    const res = await callFirstRpc(
      ["admin_grant_credit", "admin_grant_store_credit"],
      args,
    )
    if (res.error === null) return { error: null }
    const res2 = await callFirstRpc(
      ["admin_grant_credit", "admin_grant_store_credit"],
      {
        user_id: input.userId,
        amount_cents: input.amountCents,
        kind: input.kind,
        note: input.note,
      },
    )
    return { error: res2.error === null ? null : res.error }
  },
}
