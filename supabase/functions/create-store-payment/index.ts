import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"

// ============================================================================
// create-store-payment — Loja Oficial GoPlay (Marketplace Unificado 1.0)
// Espelha create-unlock-payment, mas associado ao PEDIDO da Loja.
//
// Fluxo: pedido 'reservado' + external_payment_status 'pending' (criado pela
// RPC purchase_store_product) → preferência MP criada AQUI no servidor →
// init_point devolvido ao frontend. O frontend NUNCA manda valor, status ou
// ids confiáveis: tudo é recalculado do banco.
//
// Fail-closed: sem MERCADO_PAGO_ACCESS_TOKEN, retorna 503 e não cria pedido
// nem preferência falsa (comportamento exigido pela auditoria).
// ============================================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? ""
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
const MP_TOKEN = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN") ?? ""
const APP_URL =
  Deno.env.get("PUBLIC_APP_URL") ??
  Deno.env.get("VITE_PUBLIC_APP_URL") ??
  "https://goplay.app"
const MP_BASE = "https://api.mercadopago.com"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey",
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  })
}

interface StoreOrderRow {
  id: string
  order_number: string
  user_id: string
  total_cents: number
  status: string
  external_payment_status: string
  external_payment_method: string | null
  external_payment_ref: string | null
  external_payment_preference_id: string | null
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405)

  // ---- 1. Autenticação do usuário (JWT do próprio caller) ----
  const authHeader = req.headers.get("Authorization") ?? ""
  const token = authHeader.replace(/^Bearer\s+/i, "")
  if (!token) return json({ error: "unauthenticated" }, 401)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })
  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !userData?.user) return json({ error: "unauthenticated" }, 401)
  const userId = userData.user.id

  // ---- 2. Fail-closed: sem token MP não há preferência ----
  if (!MP_TOKEN) {
    return json(
      {
        error: "payment_unavailable",
        detail: "sem credenciais MP no servidor",
      },
      503,
    )
  }

  // ---- 3. Payload mínimo: o frontend só aponta o pedido existente ----
  let body: { order_id?: string } = {}
  try {
    body = await req.json()
  } catch {
    return json({ error: "invalid_json" }, 400)
  }
  const orderId = typeof body.order_id === "string" ? body.order_id : ""
  if (!orderId) return json({ error: "order_id_required" }, 400)

  // ---- 4. Carrega o pedido e valida posse + estado ----
  const { data: order, error: orderErr } = await admin
    .from("store_orders")
    .select(
      "id, order_number, user_id, total_cents, status, external_payment_status, external_payment_method, external_payment_ref, external_payment_preference_id",
    )
    .eq("id", orderId)
    .maybeSingle()
  if (orderErr) return json({ error: "order_lookup_failed" }, 500)
  const o = order as StoreOrderRow | null
  if (!o) return json({ error: "order_not_found" }, 404)
  if (o.user_id !== userId) return json({ error: "forbidden" }, 403)

  // Pedido precisa estar aguardando exatamente o pagamento externo.
  if (o.status !== "reservado" || o.external_payment_status !== "pending") {
    return json({ error: "order_not_awaiting_payment" }, 409)
  }

  // ---- 5. Idempotência: preferência já criada → devolve a mesma ----
  if (o.external_payment_preference_id) {
    // Devolve o MESMO resultado com a mesma forma (idempotente)
    return json({
      success: true,
      preference_id: o.external_payment_preference_id,
      init_point: `https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=${o.external_payment_preference_id}`,
      external_reference: o.external_payment_ref,
      order_number: o.order_number,
      reused: true,
    })
  }

  // ---- 6. external_reference determinístico para o webhook ----
  const externalReference =
    o.external_payment_ref || `store_order:${o.order_number}`

  // ---- 7. Cria a preferência na API oficial do MP ----
  const notificationUrl = `${SUPABASE_URL}/functions/v1/mercadopago-webhook`
  const mpPayload = {
    items: [
      {
        id: o.id,
        title: `GoPlay Store — pedido ${o.order_number}`,
        quantity: 1,
        currency_id: "BRL",
        // Valor SEMPRE do banco; o frontend não participa deste cálculo.
        unit_price: Number((o.total_cents / 100).toFixed(2)),
      },
    ],
    external_reference: externalReference,
    notification_url: notificationUrl,
    back_urls: {
      success: `${APP_URL}/store/orders?pedido=${o.order_number}`,
      pending: `${APP_URL}/store/orders?pedido=${o.order_number}`,
      failure: `${APP_URL}/store/orders?pedido=${o.order_number}`,
    },
    payment_methods: {
      // Pix e cartão conforme disponibilidade da conta; instalments liberados.
      installments: 12,
    },
  }

  const mpRes = await fetch(`${MP_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${MP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(mpPayload),
  })

  if (!mpRes.ok) {
    const detail = await mpRes.text().catch(() => "")
    console.error("mp_preference_create_failed", mpRes.status, detail)
    return json({ error: "mp_preference_create_failed" }, 502)
  }

  const pref = (await mpRes.json()) as {
    id?: string
    init_point?: string
  }
  if (!pref.id) return json({ error: "mp_preference_invalid" }, 502)

  // ---- 8. Grava a preferência no pedido (service role) ----
  const { error: updErr } = await admin
    .from("store_orders")
    .update({
      external_payment_preference_id: pref.id,
      external_payment_ref: externalReference,
    })
    .eq("id", o.id)
  if (updErr) return json({ error: "order_update_failed" }, 500)

  // ---- 9. Evento rastreável (append-only store_order_events) ----
  // Colunas reais da tabela: order_id, previous_status, new_status, changed_by, note
  await admin.from("store_order_events").insert({
    order_id: o.id,
    previous_status: "reservado",
    new_status: "reservado",
    changed_by: userId,
    note:
      "Preferência MP criada no servidor (pref " +
      (pref.id ?? "?") +
      ", ref " +
      externalReference +
      ", R$ " +
      (o.total_cents / 100).toFixed(2) +
      ", " +
      (o.external_payment_method ?? "?") +
      ").",
  })

  return json({
    success: true,
    preference_id: pref.id,
    init_point: pref.init_point,
    external_reference: externalReference,
    order_number: o.order_number,
    reused: false,
  })
})
