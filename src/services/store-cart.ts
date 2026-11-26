/**
 * Etapa 3 — Loja Goplay: carrinho persistente, favoritos e CHECKOUT
 * COM UM PEDIDO INDIVIDUAL POR ITEM.
 *
 * DECISÃO ARQUITETURAL DEFINITIVA: cada item do carrinho vira UM pedido
 * próprio em store_orders. Nada aqui agrupa financeiramente: o grupo
 * (checkout_group_id) é apenas um identificador informativo da sessão.
 *
 * Regras cumpridas neste módulo:
 * - Preços e estoque SEMPRE revalidados no SERVIDOR antes de criar pedido.
 * - Idempotência POR ITEM: reenvio do checkout não duplica pedidos
 *   (store_order_idempotency, chave única user_id + idempotency_key).
 * - Falha parcial preserva carrinho e pedidos já criados.
 * - Pagamento externo processado individualmente (create-store-payment).
 * - RPCs financeiras (purchase_store_product, create_reserved_store_order)
 * chamadas exatamente como o fluxo 1P existente — intocadas.
 */
import { supabase } from "@/lib/supabase/client"
import {
  createReservedStoreOrder,
  createStorePayment,
  purchaseStoreProduct,
  type StorePaymentMethod,
} from "@/services/store"
import type { StoreProduct, StoreProductVariant } from "@/services/store"

export type CartItemView = {
  id: string
  product_id: string
  variant_id: string | null
  quantity: number
  product: StoreProduct
  variant: StoreProductVariant | null
  unit_price_cents: number
  line_total_cents: number
}

export type WishlistView = {
  product_id: string
  product: StoreProduct
  added_at: string
}

export type CheckoutResult = {
  checkout_group_id: string
  processed_items: string[]
  failed_items: { item_id: string product_name: string reason: string }[]
  orders: {
    order_id: string
    order_code: string
    product_name: string
    quantity: number
    amount_cents: number
    payment_status: string
    payment_method: string
    external_payment_url: string | null
  }[]
}

const NOT_AUTHENTICATED = "Usuário não autenticado"

function unitPriceOf(
  product: StoreProduct,
  variant: StoreProductVariant | null,
): number {
  const base =
    (product as unknown as { price_cents?: number }).price_cents ??
    (product as unknown as { price: number }).price
  return base + (variant?.price_delta_cents ?? 0)
}

function variantStockOf(
  product: StoreProduct,
  variantId: string | null,
): number | null {
  if (!variantId) return null
  const variant = (product.variants ?? []).find((v) => v.id === variantId)
  return variant ? variant.stock : null
}

// ---------- Carrinho persistente (Supabase, RLS: só o próprio usuário) ----------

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

  const items: CartItemView[] = []
  for (const row of rows ?? []) {
    const product = (row as unknown as { product: StoreProduct }).product
    if (!product) continue
    const variantId =
      (row as unknown as { variant_id: string | null }).variant_id ?? null
    const variant =
      (product.variants ?? []).find((v) => v.id === variantId) ?? null
    const stock =
      variantStockOf(product, variantId) ??
      (product as unknown as { stock: number }).stock
    if (stock <= 0) continue // item sem estoque não entra no carrinho visível
    const unit = unitPriceOf(product, variant)
    items.push({
      id: row.id,
      product_id: row.product_id,
      variant_id: variantId,
      quantity: row.quantity,
      product,
      variant,
      unit_price_cents: unit,
      line_total_cents: unit * row.quantity,
    })
  }
  return items
}

export type AddToCartResult = { ok: true quantity: number } | {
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
    .select("id, name, stock, is_active")
    .eq("id", productId)
    .single()
  if (pErr || !productRow || !productRow.is_active) {
    return { ok: false, reason: "Produto indisponível" }
  }

  let variant: StoreProductVariant | null = null
  if (variantId) {
    const { data: vRow, error: vErr } = await supabase
      .from("store_product_variants")
      .select("id, size, color, stock, is_active")
      .eq("id", variantId)
      .eq("product_id", productId)
      .maybeSingle()
    if (vErr) return { ok: false, reason: vErr.message }
    if (!vRow || !vRow.is_active)
      return { ok: false, reason: "Variação indisponível" }
    variant = (vRow as unknown as StoreProductVariant)
  }

  const serverStock =
    variant !== null
      ? variant.stock
      : (productRow as unknown as { stock: number }).stock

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

  const existing = existingRows?.[0] ?? null
  const newQuantity = (existing?.quantity ?? 0) + quantity
  if (newQuantity > serverStock) {
    return {
      ok: false,
      reason:
        serverStock === 0
          ? "Sem estoque disponível"
          : `Estoque disponível: ${serverStock}`,
    }
  }

  if (existing) {
    const { error: uErr } = await supabase
      .from("store_cart_items")
      .update({ quantity: newQuantity, updated_at: new Date().toISOString() })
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
  return { ok: true, quantity: newQuantity }
}

export async function updateCartQuantity(
  itemId: string,
  quantity: number,
): Promise<{ ok: boolean reason?: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, reason: NOT_AUTHENTICATED }

  if (quantity < 1) {
    return removeCartItem(itemId)
  }

  // Valida estoque no servidor antes de gravar a nova quantidade.
  const { data: row, error } = await supabase
    .from("store_cart_items")
    .select(
      "product_id, variant_id, product:store_products(stock, variants:store_product_variants(stock, id, is_active))",
    )
    .eq("id", itemId)
    .eq("user_id", user.id)
    .maybeSingle()
  if (error) return { ok: false, reason: error.message }
  if (!row) return { ok: false, reason: "Item não encontrado" }

  const product = row.product as unknown as {
    stock: number
    variants: { id: string stock: number is_active: boolean }[] | null
  }
  let stock = product?.stock ?? 0
  if (row.variant_id) {
    const v = (product.variants ?? []).find((x) => x.id === row.variant_id)
    stock = v && v.is_active ? v.stock : 0
  }
  if (quantity > stock) {
    return { ok: false, reason: `Estoque disponível: ${stock}` }
  }

  const { error: uErr } = await supabase
    .from("store_cart_items")
    .update({ quantity, updated_at: new Date().toISOString() })
    .eq("id", itemId)
    .eq("user_id", user.id)
  if (uErr) return { ok: false, reason: uErr.message }
  return { ok: true }
}

export async function removeCartItem(itemId: string): Promise<{ ok: boolean }> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  const { error } = await supabase
    .from("store_cart_items")
    .delete()
    .eq("id", itemId)
    .eq("user_id", user.id)
  if (error) return { ok: false }
  return { ok: true }
}

export async function clearCart(): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from("store_cart_items").delete().eq("user_id", user.id)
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
  return (rows ?? [])
    .filter((r) => r.product)
    .map((r) => ({
      product_id: r.product_id,
      product: r.product as unknown as StoreProduct,
      added_at: r.created_at,
    }))
}

export async function isFavorite(productId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false
  const { data } = await supabase
    .from("store_favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle()
  return !!data
}

export async function toggleFavorite(productId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error(NOT_AUTHENTICATED)
  const fav = await isFavorite(productId)
  if (fav) {
    const { error } = await supabase
      .from("store_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId)
    if (error) throw new Error(error.message)
    return false
  }
  const { error } = await supabase
    .from("store_favorites")
    .insert({ user_id: user.id, product_id: productId })
  if (error) throw new Error(error.message)
  return true
}

// ---------- CHECKOUT: um pedido individual POR ITEM ----------

async function validateCartOnServer(
  items: CartItemView[],
): Promise<{ ok: boolean reason?: string fresh: CartItemView[] }> {
  // Reobtém preços/estoque/disponibilidade DIRETO DO SERVIDOR (fonte da verdade).
  const fresh: CartItemView[] = []
  for (const item of items) {
    const { data: productRow, error } = await supabase
      .from("store_products")
      .select(
        "id, name, price, price_cents, stock, is_active, variants:store_product_variants(id, size, color, price_delta_cents, stock, is_active)",
      )
      .eq("id", item.product_id)
      .maybeSingle()
    if (error) return { ok: false, reason: error.message, fresh: [] }
    const p = productRow as unknown as {
      name: string
      price: number
      price_cents?: number
      stock: number
      is_active: boolean
      variants: StoreProductVariant[] | null
    } | null
    if (!p || !p.is_active) {
      return {
        ok: false,
        reason: `Produto indisponível: ${item.product.name}`,
        fresh: [],
      }
    }
    const variant = item.variant_id
      ? ((p.variants ?? []).find((v) => v.id === item.variant_id) ?? null)
      : null
    if (item.variant_id && !variant) {
      return {
        ok: false,
        reason: `Variação indisponível: ${item.product.name}`,
        fresh: [],
      }
    }
    const stock = variant ? variant.stock : p.stock
    if (item.quantity > stock) {
      return {
        ok: false,
        reason: `Estoque insuficiente para ${p.name} (disponível: ${stock})`,
        fresh: [],
      }
    }
    const unit = (p.price_cents ?? p.price) + (variant?.price_delta_cents ?? 0)
    fresh.push({
      ...item,
      product: { ...item.product, name: p.name },
      variant,
      unit_price_cents: unit,
      line_total_cents: unit * item.quantity,
    })
  }
  return { ok: true, fresh }
}

export async function checkoutCart(
  items: CartItemView[],
  paymentMethod: StorePaymentMethod,
): Promise<CheckoutResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error(NOT_AUTHENTICATED)
  if (items.length === 0) throw new Error("Carrinho vazio")

  // 1. Validação server-side de TODOS os itens antes de criar qualquer pedido.
  const validation = await validateCartOnServer(items)
  if (!validation.ok) {
    throw new Error(validation.reason ?? "Falha ao validar carrinho")
  }
  const fresh = validation.fresh

  const checkoutGroupId = crypto.randomUUID()
  const result: CheckoutResult = {
    checkout_group_id: checkoutGroupId,
    processed_items: [],
    failed_items: [],
    orders: [],
  }

  // 2. Um pedido individual por item; falha parcial preserva o restante.
  for (const item of fresh) {
    const idempotencyKey = `${checkoutGroupId}:${item.id}`
    try {
      // Já existe pedido deste item neste grupo? (reenvio não duplica)
      const { data: existing } = await supabase
        .from("store_order_idempotency")
        .select("order_id")
        .eq("user_id", user.id)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle()
      if (existing) {
        // Pedido já criado em reenvio anterior: reaproveita, sem duplicar.
        const { data: existingOrder } = await supabase
          .from("store_orders")
          .select(
            "id, order_code, quantity, total_cents, status, external_payment_status",
          )
          .eq("id", existing.order_id)
          .maybeSingle()
        if (existingOrder) {
          result.orders.push({
            order_id: existingOrder.id,
            order_code: existingOrder.order_code,
            product_name: item.product.name,
            quantity: existingOrder.quantity,
            amount_cents: existingOrder.total_cents,
            payment_status:
              existingOrder.external_payment_status ?? existingOrder.status,
            payment_method: paymentMethod,
            external_payment_url: null,
          })
          result.processed_items.push(item.id)
          continue
        }
      }

      if (paymentMethod === "goplay_card" || paymentMethod === "my_points") {
        const created = await purchaseStoreProduct({
          product_id: item.product_id,
          quantity: item.quantity,
          payment_method: paymentMethod,
          ...(item.variant_id ? { variant_id: item.variant_id } : {}),
          idempotency_key: idempotencyKey,
          checkout_group_id: checkoutGroupId,
        })
        result.orders.push({
          order_id: created.order_id,
          order_code: created.order_code ?? "",
          product_name: item.product.name,
          quantity: item.quantity,
          amount_cents: created.amount_cents ?? item.line_total_cents,
          payment_status: "pago",
          payment_method: paymentMethod,
          external_payment_url: null,
        })
      } else {
        // Externo (Mercado Pago): reserva + cobrança individual por item.
        const reserved = await createReservedStoreOrder({
          product_id: item.product_id,
          quantity: item.quantity,
          payment_method: paymentMethod,
          ...(item.variant_id ? { variant_id: item.variant_id } : {}),
          idempotency_key: idempotencyKey,
          checkout_group_id: checkoutGroupId,
        })
        const payment = await createStorePayment(reserved.order_id)
        result.orders.push({
          order_id: reserved.order_id,
          order_code: reserved.order_code ?? "",
          product_name: item.product.name,
          quantity: item.quantity,
          amount_cents: reserved.amount_cents ?? item.line_total_cents,
          payment_status: "pending",
          payment_method: paymentMethod,
          external_payment_url:
            payment?.checkout_url ?? payment?.init_point ?? null,
        })
      }
      result.processed_items.push(item.id)
    } catch (err) {
      result.failed_items.push({
        item_id: item.id,
        product_name: item.product.name,
        reason: err instanceof Error ? err.message : "Falha ao processar item",
      })
      // item NÃO marcado como processado → permanece no carrinho
    }
  }

  // 3. Limpa SOMENTE os itens efetivamente processados.
  if (result.processed_items.length > 0) {
    await supabase
      .from("store_cart_items")
      .delete()
      .eq("user_id", user.id)
      .in("id", result.processed_items)
  }

  return result
}

export type { CartItemView as StoreCartItemView }
