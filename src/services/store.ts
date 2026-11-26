import { supabase } from "@/lib/supabase/client"

// ============================================================
// Serviço da LOJA + CARTÃO GOPLAY (Marketplace Unificado 1.0)
// Fontes exclusivamente reais: store_products, store_orders,
// goplay_wallets, wallet_transactions e RPCs SECURITY DEFINER.
// Sem mocks, sem dados fictícios.
// ============================================================

export type StorePaymentMethod = "goplay_card" | "my_points" | "credit_card" | "pix"

export const STORE_CATEGORIES = [
  "Futebol",
  "Basquete",
  "Vôlei",
  "Corrida e atletismo",
  "Musculação e fitness",
  "Natação",
  "Tênis",
  "Artes marciais",
  "Ciclismo",
  "Acessórios esportivos",
  "Vestuário e calçados",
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
  modality: string
  is_featured: boolean
  points_conversion_factor: string | null
  available_from: string | null
  available_until: string | null
  created_at: string
  updated_at: string
}

export interface StoreIndicators {
  products: {
    total: number
    active: number
    inactive: number
    out_of_stock: number
    featured: number
  }
  orders: {
    reserved: number
    external_pending: number
    external_authorized: number
    external_other: number
    confirmed: number
    cancelled: number
    refunded: number
    confirmed_revenue_cents: number
  }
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

type RpcError = {
  message?: string
  code?: string
}

type RpcFn = (
  name: string,
  args?: Record<string, unknown>,
) => Promise<{
  data: unknown
  error: RpcError | null
}>

function isMissingFunctionError(error: RpcError | null): boolean {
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
): Promise<{
  data: T | null
  error: string | null
}> {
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
  async listProducts(): Promise<{
    data: StoreProduct[]
    error: string | null
  }> {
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
    const viaRpc = await callFirstRpc<StoreOrder[]>(["get_my_store_orders"], {})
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

  /**
   * Pagamento EXTERNO (Pix / cartão de crédito via Mercado Pago).
   * Fluxo: 1) cria pedido 'reservado' via RPC (valores SEMPRE do banco);
   * 2) chama a edge function create-store-payment, que gera a preferência no
   * servidor e devolve a URL de checkout (init_point); 3) o app redireciona.
   * Nenhum valor/status vem do frontend — tudo validado no servidor.
   */
  async purchaseExternal(input: {
    productId: string
    quantity: number
    method: "pix" | "credit_card"
    idempotencyKey: string
  }): Promise<{
    success: boolean
    checkoutUrl?: string
    orderId?: string
    orderNumber?: string
    unavailable?: boolean
    error?: string
    message?: string
  }> {
    // 1. Pedido 'reservado' (antes da confirmação financeira)
    const { data: reserveData, error: reserveError } = await supabase.rpc(
      "create_reserved_store_order",
      {
        p_product_id: input.productId,
        p_quantity: input.quantity,
        p_external_method: input.method,
        p_idempotency_key: input.idempotencyKey,
      },
    )
    if (reserveError) {
      return { success: false, error: reserveError.message }
    }
    const reserved = reserveData as Record<string, unknown> | null
    if (!reserved || reserved.success !== true) {
      return {
        success: false,
        error:
          reserved?.message as string || "Não foi possível reservar o pedido.",
      }
    }
    // Idempotência: pedido já reservado antes — reutilize (não crie outro)
    const orderId = reserved.order_id as string
    const orderNumber = reserved.order_number as string

    // 2. Preferência no Mercado Pago (edge function, valores do banco)
    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        "create-store-payment",
        {
          body: {
            order_id: orderId,
            idempotency_key: input.idempotencyKey,
          },
        },
      )
      if (fnError) {
        const status = (fnError as unknown as { status?: number }).status
        // 503: credenciais MP ausentes → indisponível claro, pedido fica
        // 'reservado' (pode ser pago depois ou cancelado pelo admin).
        if (status === 503) {
          return {
            success: false,
            unavailable: true,
            orderId,
            orderNumber,
            message:
              "Pagamento externo temporariamente indisponível. Seu pedido ficou reservado — tente novamente mais tarde ou pague com Cartão Goplay/MyPoints.",
          }
        }
        return {
          success: false,
          orderId,
          orderNumber,
          error:
            (fnError as unknown as { message?: string }).message ||
            "Falha ao iniciar o pagamento externo.",
        }
      }
      const fnResult = fnData as Record<string, unknown> | null
      if (!fnResult || fnResult.success !== true || !fnResult.init_point) {
        return {
          success: false,
          orderId,
          orderNumber,
          error:
            fnResult?.message as string ||
            "Checkout externo indisponível no momento.",
        }
      }
      return {
        success: true,
        checkoutUrl: fnResult.init_point as string,
        orderId,
        orderNumber,
        message: reserved.message as string | undefined,
      }
    } catch (e) {
      return {
        success: false,
        orderId,
        orderNumber,
        error:
          e instanceof Error
            ? e.message
            : "Falha inesperada no pagamento externo.",
      }
    }
  },

  /**
   * Retoma o checkout do Mercado Pago de um pedido 'reservado' cuja
   * preferência já existe (retorno/cancelamento do MP ou falha de rede).
   * Se a preferência ainda não foi criada, cria agora (a edge function é
   * idempotente e recalcula o valor do banco). Nada é confirmado aqui:
   * só o webhook, com a verificação oficial do MP, confirma o pedido.
   */
  async resumeExternalPayment(orderId: string): Promise<{
    success: boolean
    checkoutUrl?: string
    unavailable?: boolean
    error?: string
    message?: string
  }> {
    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        "create-store-payment",
        {
          body: { order_id: orderId },
        },
      )
      if (fnError) {
        const status = (fnError as unknown as { status?: number }).status
        if (status === 503) {
          return {
            success: false,
            unavailable: true,
            message:
              "Pagamento externo temporariamente indisponível. Tente novamente mais tarde.",
          }
        }
        return {
          success: false,
          error:
            (fnError as unknown as { message?: string }).message ||
            "Falha ao retomar o pagamento externo.",
        }
      }
      const fnResult = fnData as Record<string, unknown> | null
      if (!fnResult || fnResult.success !== true || !fnResult.init_point) {
        return {
          success: false,
          error:
            fnResult?.message as string ||
            "Este pedido não está mais aguardando pagamento.",
        }
      }
      return {
        success: true,
        checkoutUrl: fnResult.init_point as string,
      }
    } catch (e) {
      return {
        success: false,
        error:
          e instanceof Error
            ? e.message
            : "Falha inesperada ao retomar o pagamento.",
      }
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
      modality: (product.modality ?? "").trim(),
      is_featured: Boolean(product.is_featured),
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
        .update(payload as never)
        .eq("id", product.id)
      return { error: errMessage(error) }
    }
    const { error } = await supabase
      .from("store_products")
      .insert(payload as never)
    return { error: errMessage(error) }
  },

  async adminDeleteProduct(id: string): Promise<{ error: string | null }> {
    const { error } = await supabase
      .from("store_products")
      .delete()
      .eq("id", id)
    return { error: errMessage(error) }
  },

  /**
   * Indicadores da operação (RPC SECURITY DEFINER, apenas admin).
   * 'reserved' = total de pedidos aguardando pagamento (status='reservado',
   * incluindo os com pagamento externo 'pending' no Mercado Pago); o breakdown
   * external_* detalha o estágio do pagamento, sem duplicidade.
   * Pedidos 'reservado' NÃO contam como receita — só 'confirmado'.
   */
  async adminGetIndicators(): Promise<{
    data: StoreIndicators | null
    error: string | null
  }> {
    const res = await callFirstRpc<StoreIndicators>(
      ["admin_store_indicators"],
      {},
    )
    if (res.error || !res.data) return { data: null, error: res.error }
    // Normalização defensiva (rpc retorna jsonb)
    const raw = res.data as unknown as Record<string, unknown>
    const p = (raw.products ?? {}) as Record<string, number>
    const o = (raw.orders ?? {}) as Record<string, number>
    return {
      data: {
        products: {
          total: Number(p.total ?? 0),
          active: Number(p.active ?? 0),
          inactive: Number(p.inactive ?? 0),
          out_of_stock: Number(p.out_of_stock ?? 0),
          featured: Number(p.featured ?? 0),
        },
        orders: {
          reserved: Number(o.reserved ?? 0),
          external_pending: Number(o.external_pending ?? 0),
          external_authorized: Number(o.external_authorized ?? 0),
          external_other: Number(o.external_other ?? 0),
          confirmed: Number(o.confirmed ?? 0),
          cancelled: Number(o.cancelled ?? 0),
          refunded: Number(o.refunded ?? 0),
          confirmed_revenue_cents: Number(o.confirmed_revenue_cents ?? 0),
        },
      },
      error: null,
    }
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
      .from("public-assets")
      .upload(path, file, { contentType: file.type, upsert: true })
    if (error) return { url: null, error: error.message }
    const { data } = supabase.storage.from("public-assets").getPublicUrl(path)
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

  async adminCancelOrder(orderId: string, note?: string): Promise<{
    error: string | null
  }> {
    const res = await callFirstRpc(["admin_cancel_store_order"], {
      p_order_id: orderId,
      p_note: note ?? null,
    })
    return { error: res.error }
  },

  async adminRefundOrder(orderId: string, note?: string): Promise<{
    error: string | null
  }> {
    const res = await callFirstRpc(["admin_refund_store_order"], {
      p_order_id: orderId,
      p_note: note ?? null,
    })
    return { error: res.error }
  },

  async adminGrantCredit(input: {
    userId: string
    amountCents: number
    description: string
  }): Promise<{ error: string | null }> {
    // RPC real: admin_grant_wallet_credit(p_target_user_id, p_amount_cents, p_description)
    const res = await callFirstRpc(["admin_grant_wallet_credit"], {
      p_target_user_id: input.userId,
      p_amount_cents: input.amountCents,
      p_description: input.description,
    })
    return { error: res.error }
  },
}
