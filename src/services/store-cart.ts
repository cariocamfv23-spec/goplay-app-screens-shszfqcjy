/**
 * Etapa 3 — Loja Goplay: carrinho persistente, favoritos e CHECKOUT
 * COM UM PEDIDO INDIVIDUAL POR ITEM.
 *
 * DECISÃO ARQUITETURAL DEFINITIVA: cada item do carrinho vira UM pedido
 * próprio em store_orders. Nada aqui agrupa financeiramente: o
 * checkout_group_id é apenas um identificador informativo da sessão.
 *
 * Regras cumpridas neste módulo:
 * - Preços e estoque SEMPRE revalidados no SERVIDOR antes de criar pedido.
 * - Idempotência POR ITEM: reenvio do checkout não duplica pedidos (a RPC
 *   purchase_store_product / create_reserved_store_order é idempotente pela
 *   chave user_id + p_idempotency_key em store_order_idempotency).
 * - Falha parcial preserva carrinho e pedidos já criados.
 * - RPCs financeiras e edge functions chamadas pelos serviços existentes
 *   (storeService) — intocadas.
 */
import { supabase } from "@/lib/supabase/client"
import {
  storeService,
  type StorePaymentMethod,
  type StoreProduct,
} from "@/services/store"

export interface StoreProductVariant {
  id: string
  product_id: string
  size: string | null
  color: string | null
  price_delta_cents: number
  stock: number
  is_active: boolean
}

export interface CartItemView {
  id: string
  product_id: string
  variant_id: string | null
  quantity: number
  product: StoreProduct
  variant: StoreProductVariant | null
  unit_price_cents: number
  line_total_cents: number
}

export interface WishlistView {
  product_id: string
  product: StoreProduct
  added_at: string
}

export interface CheckoutOrderView {
  order_id: string
  order_number: string
  product_name: string
  quantity: number
  amount_cents: number
  payment_status: string
  payment_method: StorePaymentMethod
  external_payment_url: string | null
}

export interface CheckoutFailedItem {
  item_id: string
  product_name: string
  reason: string
}

export interface CheckoutResult {
  checkout_group_id: string
  processed_items: string[]
  failed_items: CheckoutFailedItem[]
  orders: CheckoutOrderView[]
}

const NOT_AUTHENTICATED = "Faça login para usar o carrinho."

export const CART_CHECKOUT_NOTICE =
  "Seus produtos serão registrados em pedidos individuais. Cada pedido poderá gerar uma cobrança separada, conforme a forma de pagamento escolhida."

/** Evento global para o badge do carrinho e outras telas se atualizarem. */
export const CART_UPDATED_EVENT = "goplay:cart-updated"

/** Evento global para o contador de favoritos do cabeçalho da /store. */
export const FAVORITES_UPDATED_EVENT = "goplay:favorites-updated"

export function emitFavoritesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(FAVORITES_UPDATED_EVENT))
  }
}

export function emitCartUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
  }
}

function normalizeProduct(raw: Record<string, unknown>): StoreProduct {
  return {
    ...raw as unknown as StoreProduct,
    images: Array.isArray(raw.images)
      ? (raw.images as string[]).filter((i) => typeof i === "string")
      : [],
    accepted_payment_methods: Array.isArray(raw.accepted_payment_methods)
      ? raw.accepted_payment_methods as StorePaymentMethod[]
      : [],
  }
}

function unitPriceOf(
  product: Pick<StoreProduct, "price_cents">,
  variant: Pick<StoreProductVariant, "price_delta_cents"> | null,
): number {
  return product.price_cents + (variant?.price_delta_cents ?? 0)
}

/** Rótulo legível da variação (tamanho/cor) para carrinho e pedidos. */
export function variantLabel(v: StoreProductVariant | null): string {
  if (!v) return ""
  return [v.size, v.color].filter(Boolean).join(" • ")
}

// ---------- Variações (leitura pública; escrita só admin, via RLS) ----------

export async function getProductVariants(
  productId: string,
): Promise<StoreProductVariant[]> {
  const { data, error } = await supabase
    .from("store_product_variants")
    .select("id, product_id, size, color, price_delta_cents, stock, is_active")
    .eq("product_id", productId)
    .eq("is_active", true)
    .order("size", { ascending: true })
  if (error) return []
  return (data || []) as unknown as StoreProductVariant[]
}

// ---------- Carrinho persistente (RLS: só o próprio usuário) ----------

export async function getCart(): Promise<CartItemView[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data: rows, error } = await supabase
    .from("store_cart_items")
    .select("id, product_id, variant_id, quantity, product:store_products(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
  if (error) throw new Error(error.message)

  const variantIds = (rows || [])
    .map((r) => (r as unknown as { variant_id: string | null }).variant_id)
    .filter((v): v is string => Boolean(v))
  const variantsById = new Map<string, StoreProductVariant>()
  if (variantIds.length > 0) {
    const { data: vRows } = await supabase
      .from("store_product_variants")
      .select(
        "id, product_id, size, color, price_delta_cents, stock, is_active",
      )
      .in("id", variantIds)
    for (const v of (vRows || []) as unknown as StoreProductVariant[]) {
      variantsById.set(v.id, v)
    }
  }

  const items: CartItemView[] = []
  for (const row of rows || []) {
    const r = row as unknown as {
      id: string
      product_id: string
      variant_id: string | null
      quantity: number
      product: Record<string, unknown> | null
    }
    if (!r.product) continue
    const product = normalizeProduct(r.product)
    const variant = r.variant_id
      ? (variantsById.get(r.variant_id) ?? null)
      : null
    if (r.variant_id && (!variant || !variant.is_active)) continue
    const stock = variant ? variant.stock : product.stock
    if (product.status !== "ativo" || stock <= 0) continue
    const unit = unitPriceOf(product, variant)
    items.push({
      id: r.id,
      product_id: r.product_id,
      variant_id: r.variant_id,
      quantity: r.quantity,
      product,
      variant,
      unit_price_cents: unit,
      line_total_cents: unit * r.quantity,
    })
  }
  return items
}

export type AddToCartResult = {
  ok: true
  quantity: number
} | {
  ok: false
  reason: string
}

export async function addToCart(
  productId: string,
  quantity: number,
  variantId: string | null,
): Promise<AddToCartResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, reason: NOT_AUTHENTICATED }

  // Estoque real do SERVIDOR, nunca confiado ao frontend.
  const { data: productRow, error: pErr } = await supabase
    .from("store_products")
    .select("id, stock, status")
    .eq("id", productId)
    .maybeSingle()
  if (pErr) return { ok: false, reason: pErr.message }
  const product = productRow as {
    stock: number
    status: string
  } | null
  if (!product || product.status !== "ativo") {
    return { ok: false, reason: "Produto indisponível" }
  }

  let serverStock = product.stock
  if (variantId) {
    const { data: vRow, error: vErr } = await supabase
      .from("store_product_variants")
      .select("stock, is_active")
      .eq("id", variantId)
      .eq("product_id", productId)
      .maybeSingle()
    if (vErr) return { ok: false, reason: vErr.message }
    const v = vRow as {
      stock: number
      is_active: boolean
    } | null
    if (!v || !v.is_active)
      return { ok: false, reason: "Variação indisponível" }
    serverStock = v.stock
  }

  // Já existe este item no carrinho? Somar respeitando o estoque.
  const existingQuery = supabase
    .from("store_cart_items")
    .select("id, quantity")
    .eq("user_id", user.id)
    .eq("product_id", productId)
  const { data: existingRows, error: eErr } = await (variantId
    ? existingQuery.eq("variant_id", variantId)
    : existingQuery.is("variant_id", null))
  if (eErr) return { ok: false, reason: eErr.message }

  const existing = (existingRows || [])[0] as {
    id: string
    quantity: number
  } | undefined
  const newQuantity = (existing?.quantity ?? 0) + quantity
  if (newQuantity > serverStock) {
    return {
      ok: false,
      reason:
        serverStock <= 0
          ? "Sem estoque disponível"
          : `Estoque disponível: ${serverStock}`,
    }
  }

  if (existing) {
    const { error: uErr } = await supabase
      .from("store_cart_items")
      .update({ quantity: newQuantity })
      .eq("id", existing.id)
      .eq("user_id", user.id)
    if (uErr) return { ok: false, reason: uErr.message }
  } else {
    const { error: iErr } = await supabase.from("store_cart_items").insert({
      user_id: user.id,
      product_id: productId,
      variant_id: variantId,
      quantity: newQuantity,
    })
    if (iErr) return { ok: false, reason: iErr.message }
  }
  emitCartUpdated()
  return { ok: true, quantity: newQuantity }
}

export async function updateCartQuantity(
  itemId: string,
  quantity: number,
): Promise<{
  ok: boolean
  reason?: string
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, reason: NOT_AUTHENTICATED }

  if (quantity < 1) return removeCartItem(itemId)

  // Valida estoque no servidor antes de gravar a nova quantidade.
  const { data: row, error } = await supabase
    .from("store_cart_items")
    .select(
      "variant_id, product:store_products(stock, status, variants:store_product_variants(stock, id, is_active))",
    )
    .eq("id", itemId)
    .eq("user_id", user.id)
    .maybeSingle()
  if (error) return { ok: false, reason: error.message }
  if (!row) return { ok: false, reason: "Item não encontrado" }

  const r = row as unknown as {
    variant_id: string | null
    product: {
      stock: number
      status: string
      variants: {
        id: string
        stock: number
        is_active: boolean
      }[] | null
    } | null
  }
  const p = r.product
  if (!p || p.status !== "ativo") {
    return { ok: false, reason: "Produto indisponível" }
  }
  let stock = p.stock
  if (r.variant_id) {
    const v = (p.variants || []).find((x) => x.id === r.variant_id)
    stock = v && v.is_active ? v.stock : 0
  }
  if (quantity > stock) {
    return { ok: false, reason: `Estoque disponível: ${stock}` }
  }

  const { error: uErr } = await supabase
    .from("store_cart_items")
    .update({ quantity })
    .eq("id", itemId)
    .eq("user_id", user.id)
  if (uErr) return { ok: false, reason: uErr.message }
  emitCartUpdated()
  return { ok: true }
}

export async function removeCartItem(
  itemId: string,
): Promise<{
  ok: boolean
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  const { error } = await supabase
    .from("store_cart_items")
    .delete()
    .eq("id", itemId)
    .eq("user_id", user.id)
  const ok = !error
  if (ok) emitCartUpdated()
  return { ok }
}

export async function clearCart(): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from("store_cart_items").delete().eq("user_id", user.id)
  emitCartUpdated()
}

// ---------- Favoritos / lista de desejos (RLS: só o próprio usuário) ----------

export async function getFavorites(): Promise<WishlistView[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []
  const { data: rows, error } = await supabase
    .from("store_favorites")
    .select("product_id, created_at, product:store_products(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return (rows || [])
    .filter((r) => (r as unknown as { product: unknown }).product)
    .map((r) => {
      const rr = r as unknown as {
        product_id: string
        created_at: string
        product: Record<string, unknown>
      }
      return {
        product_id: rr.product_id,
        product: normalizeProduct(rr.product),
        added_at: rr.created_at,
      }
    })
}

export async function isFavorite(productId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false
  const { data, error } = await supabase
    .from("store_favorites")
    .select("product_id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle()
  if (error) return false
  return Boolean(data)
}

export async function toggleFavorite(productId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false
  const { data: existing } = await supabase
    .from("store_favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle()
  if (existing) {
    const { error } = await supabase
      .from("store_favorites")
      .delete()
      .eq("id", (existing as unknown as { id: string }).id)
      .eq("user_id", user.id)
    if (error) return false
    emitFavoritesUpdated()
    return false
  }
  const { error } = await supabase
    .from("store_favorites")
    .insert({ user_id: user.id, product_id: productId })
  if (error) return false
  emitFavoritesUpdated()
  return true
}

export async function removeFavorite(productId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false
  const { error } = await supabase
    .from("store_favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", productId)
  if (error) return false
  emitFavoritesUpdated()
  return true
}

// ---------- Checkout: um pedido individual POR ITEM ----------

export async function checkoutCart(
  paymentMethod: StorePaymentMethod,
): Promise<CheckoutResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error(NOT_AUTHENTICATED)

  // 1. Carrega o carrinho — preço e estoque vêm do servidor.
  const items = await getCart()
  if (items.length === 0) {
    throw new Error("Seu carrinho está vazio.")
  }

  // 2. Agrupa a sessão (apenas informativo, sem efeito financeiro).
  const checkoutGroupId = crypto.randomUUID()

  const orders: CheckoutOrderView[] = []
  const failed: CheckoutFailedItem[] = []
  const processed: string[] = []

  // 3. Um pedido POR ITEM, cada um com idempotência própria.
  for (const item of items) {
    const idempotencyKey = `cart_${checkoutGroupId}_${item.id}`
    try {
      const hasExternal =
        paymentMethod === "pix_externo" || paymentMethod === "cartao_externo"
      const result = hasExternal
        ? await storeService.createReservedOrder(
            item.product_id,
            item.quantity,
            idempotencyKey,
            paymentMethod,
          )
        : await storeService.purchaseProduct(
            item.product_id,
            item.quantity,
            idempotencyKey,
            paymentMethod,
            false,
            0,
          )
      const payload = result as {
        order_id?: string
        order_number?: string
        payment_status?: string
        external_payment_url?: string | null
        error?: string
      }
      if (payload?.error || !payload?.order_id) {
        failed.push({
          item_id: item.id,
          product_name: item.product.name,
          reason: payload?.error || "Falha ao criar o pedido",
        })
        continue
      }
      processed.push(item.id)
      orders.push({
        order_id: payload.order_id,
        order_number: payload.order_number || "",
        product_name: item.product.name,
        quantity: item.quantity,
        amount_cents: item.line_total_cents,
        payment_status: payload.payment_status || "pending",
        payment_method: paymentMethod,
        external_payment_url: payload.external_payment_url ?? null,
      })
    } catch (e) {
      failed.push({
        item_id: item.id,
        product_name: item.product.name,
        reason: e instanceof Error ? e.message : "Erro inesperado",
      })
    }
  }

  // 4. Falha parcial preserva o carrinho; só limpa o que foi processado.
  if (processed.length > 0) {
    for (const itemId of processed) {
      await supabase
        .from("store_cart_items")
        .delete()
        .eq("id", itemId)
        .eq("user_id", user.id)
    }
    emitCartUpdated()
  }

  return {
    checkout_group_id: checkoutGroupId,
    processed_items: processed,
    failed_items: failed,
    orders,
  }
}
