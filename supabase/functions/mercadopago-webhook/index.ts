import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

/**
 * Validates Mercado Pago Webhook signature using HMAC-SHA256.
 * Header x-signature format: ts=<timestamp>,v1=<hash>
 * Header x-request-id: <uuid or request id>
 * Query/Data ID: the resource id being notified (e.g. data.id)
 */
async function verifyMercadoPagoSignature(
  xSignature: string | null,
  xRequestId: string | null,
  dataId: string | null,
  secret: string,
): Promise<{
  valid: boolean
  reason?: string
}> {
  if (!xSignature) {
    return { valid: false, reason: "Missing x-signature header" }
  }

  // Parse ts and v1 from x-signature
  const parts = xSignature.split(",").map((p) => p.trim())
  let ts: string | null = null
  let hashV1: string | null = null

  for (const part of parts) {
    const [key, val] = part.split("=")
    if (key === "ts") ts = val
    if (key === "v1") hashV1 = val
  }

  if (!ts || !hashV1) {
    return { valid: false, reason: "Malformed x-signature (missing ts or v1)" }
  }

  // Mercado Pago manifest template:
  // "id:[data.id_url];request-id:[x-request-id_header];ts:[ts_header];"
  const manifest = `id:${dataId || ""};request-id:${xRequestId || ""};ts:${ts};`

  try {
    const encoder = new TextEncoder()
    const keyData = encoder.encode(secret)
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    )

    const signatureBytes = await crypto.subtle.sign(
      "HMAC",
      cryptoKey,
      encoder.encode(manifest),
    )

    const calculatedHex = Array.from(new Uint8Array(signatureBytes))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")

    if (calculatedHex.toLowerCase() === hashV1.toLowerCase()) {
      return { valid: true }
    }

    return {
      valid: false,
      reason: "HMAC-SHA256 signature mismatch",
    }
  } catch (err: any) {
    return {
      valid: false,
      reason: `Signature computation failed: ${err?.message || String(err)}`,
    }
  }
}

// ============================================================================
// Roteamento para a Loja Oficial GoPlay (store_orders).
// Chamado APENAS quando external_reference começa com 'store_order:' — o
// fluxo de unlock (goplay_unlock_…) permanece exatamente como antes.
//
// Requisitos do usuário, atendidos AQUI:
//  * a confirmação legítima é delegada à RPC confirm_store_external_payment
//    (idempotente: notificação duplicada não reconfirma nem remexe estoque);
//  * correspondência pedido↔valor↔moeda↔referência validada na RPC contra o
//    banco (nada confiado no payload do webhook);
//  * pendentes → nenhum movimento (pedido continua reservado);
//  * recusado/cancelado → libera o pedido (sem estoque/carteira: nada foi
//    debitado na reserva); reembolsado → evento + estorno só por admin;
//  * NÃO cria créditos promocionais, saldos nem conversão de pontos.
// ============================================================================
async function handleStoreOrderPayment(
  adminDb: any,
  paymentId: string,
  externalReference: string,
  mpPayment: any,
): Promise<Response> {
  const mpStatus: string = mpPayment.status
  const paidCents = Math.round(
    (Number(mpPayment.transaction_amount) || 0) * 100,
  )
  const currency = (mpPayment.currency_id || "BRL").toUpperCase()

  // Referência esperada: store_order:<order_number>
  const expectedOrderNumber = externalReference.slice("store_order:".length)
  const { data: orders, error: lookupErr } = await adminDb
    .from("store_orders")
    .select(
      "id, order_number, status, external_payment_status, total_cents, external_payment_ref",
    )
    .eq("order_number", expectedOrderNumber)
    .limit(2)

  if (lookupErr) {
    console.error(
      "[mercadopago-webhook][store] Erro ao buscar pedido:",
      lookupErr,
    )
    return new Response(JSON.stringify({ error: "Database lookup error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    })
  }

  if (!orders || orders.length === 0) {
    console.warn(
      `[mercadopago-webhook][store] Nenhum pedido para '${externalReference}'.`,
    )
    return new Response(JSON.stringify({ received: true, not_found: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    })
  }

  // Correspondência referência↔pedido: external_payment_ref gravado no banco
  // tem de bater com o que veio do MP (proteção contra referência trocada).
  const order = orders.find(
    (o: any) => o.external_payment_ref === externalReference,
  )
  if (!order) {
    console.warn(
      `[mercadopago-webhook][store] Referência '${externalReference}' não corresponde a nenhum pedido (external_payment_ref divergente).`,
    )
    return new Response(
      JSON.stringify({
        received: true,
        ignored: true,
        reason: "external_reference_mismatch",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }

  // 1. APROVADO → confirmação idempotente via RPC (valida valor, moeda,
  //    estado do pedido e já garante uma única confirmação/estoque).
  if (mpStatus === "approved") {
    const { data: confirmRes, error: confirmErr } = await adminDb.rpc(
      "confirm_store_external_payment",
      {
        p_order_id: order.id,
        p_payment_id: paymentId,
        p_expected_total_cents: paidCents,
        p_expected_currency: currency,
        p_status: mpStatus,
        p_paid_at: mpPayment.date_approved || null,
        p_note: "Webhook MP assinado e consultado na API oficial.",
      },
    )
    if (confirmErr) {
      console.error(
        "[mercadopago-webhook][store] Falha na confirmação:",
        confirmErr,
      )
      return new Response(
        JSON.stringify({ error: "Failed to confirm store order" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }
    if (!confirmRes?.success) {
      console.warn(
        `[mercadopago-webhook][store] Confirmação recusada (${confirmRes?.error}) para pedido ${order.order_number}.`,
      )
      return new Response(
        JSON.stringify({
          received: true,
          rejected: true,
          reason: confirmRes?.error || "confirmation_refused",
          detail: confirmRes?.message || null,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }
    console.log(
      `[mercadopago-webhook][store] Pedido ${order.order_number}: ${
        confirmRes.already_confirmed
          ? "já confirmado (idempotente)"
          : "confirmado"
      }.`,
    )
    return new Response(
      JSON.stringify({
        received: true,
        action: confirmRes.already_confirmed
          ? "store_order_already_confirmed"
          : "store_order_confirmed",
        order_id: confirmRes.order_id,
        order_number: confirmRes.order_number,
        idempotent: !!confirmRes.already_confirmed,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }

  // 2. RECUSADO / CANCELADO → libera a reserva (sem estoque/carteira).
  if (mpStatus === "rejected" || mpStatus === "cancelled") {
    const { data: releaseRes, error: releaseErr } = await adminDb.rpc(
      "release_reserved_store_order",
      {
        p_order_id: order.id,
        p_terminal_status: "cancelado",
        p_payment_id: mpStatus === "rejected" ? paymentId : null,
        p_note:
          mpStatus === "rejected"
            ? "Pagamento recusado pelo gateway."
            : "Pagamento cancelado/expirado no gateway.",
      },
    )
    if (releaseErr) {
      console.error(
        "[mercadopago-webhook][store] Falha ao liberar pedido:",
        releaseErr,
      )
      return new Response(
        JSON.stringify({ error: "Failed to release store order" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }
    if (!releaseRes?.success) {
      console.warn(
        `[mercadopago-webhook][store] Liberação recusada (${releaseRes?.error}) para pedido ${order.order_number}.`,
      )
      return new Response(
        JSON.stringify({
          received: true,
          rejected: true,
          reason: releaseRes?.error || "release_refused",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }
    return new Response(
      JSON.stringify({
        received: true,
        action: releaseRes.already_cancelled
          ? "store_order_already_cancelled"
          : "store_order_cancelled",
        order_id: releaseRes.order_id,
        idempotent: !!releaseRes.already_cancelled,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }

  // 3. REEMBOLSADO / CHARGEBACK: um pedido já confirmado NÃO é estornado
  //    automaticamente pelo webhook — estorno é decisão administrativa
  //    (admin_refund_store_order). Apenas evento de rastreabilidade é gravado.
  if (mpStatus === "refunded" || mpStatus === "charged_back") {
    if (
      order.status === "confirmado" &&
      order.external_payment_status === "paid"
    ) {
      await adminDb.from("store_order_events").insert({
        order_id: order.id,
        previous_status: "confirmado",
        new_status: "confirmado",
        note: `Gateway reportou ${mpStatus} do pagamento ${paymentId}. Estorno administrativo pendente (não automatizado).`,
      })
    }
    return new Response(
      JSON.stringify({
        received: true,
        action: "store_order_refund_reported",
        note: "Estorno administrativo manual; pedido preservado.",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }

  // 4. PENDENTES (pending / in_process / authorized): nenhuma movimentação —
  //    o pedido permanece 'reservado' aguardando confirmação legítima.
  return new Response(
    JSON.stringify({
      received: true,
      action: "store_order_pending_retained",
      mp_status: mpStatus,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    },
  )
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  // Mercado Pago may send webhooks via POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    })
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

    if (!supabaseUrl || !serviceRoleKey) {
      console.error(
        "[mercadopago-webhook] Erro: SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes.",
      )
      return new Response(
        JSON.stringify({ error: "Server configuration missing" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const mpWebhookSecret = Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET")
    const mpAccessToken = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN")

    if (!mpWebhookSecret || !mpAccessToken) {
      // If webhook secrets are not configured, reject clearly and write NOTHING
      console.error(
        "[mercadopago-webhook] MERCADO_PAGO_WEBHOOK_SECRET ou MERCADO_PAGO_ACCESS_TOKEN não configurados no servidor. Webhook recusado sem gravação.",
      )
      return new Response(
        JSON.stringify({
          error: "Webhook credentials not configured on server",
          code: "WEBHOOK_CREDENTIALS_MISSING",
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Read payload
    const rawBody = await req.text()
    let payload: Record<string, any> = {}
    try {
      payload = JSON.parse(rawBody)
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      })
    }

    // Extract headers for signature verification
    const xSignature = req.headers.get("x-signature")
    const xRequestId = req.headers.get("x-request-id")

    // Target data id can come from query param or payload.data.id
    const url = new URL(req.url)
    const dataId =
      payload?.data?.id?.toString() ||
      url.searchParams.get("data.id") ||
      url.searchParams.get("id") ||
      payload?.id?.toString() ||
      null

    // 1. Mandatory Security: Validate Mercado Pago HMAC-SHA256 signature
    const sigCheck = await verifyMercadoPagoSignature(
      xSignature,
      xRequestId,
      dataId,
      mpWebhookSecret,
    )

    if (!sigCheck.valid) {
      console.warn(
        `[mercadopago-webhook] Assinatura do webhook inválida: ${sigCheck.reason}`,
      )
      return new Response(
        JSON.stringify({
          error: "Invalid signature",
          reason: sigCheck.reason,
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 2. Identify event type (payment vs other)
    // Mercado Pago webhook formats:
    // - type = 'payment', action = 'payment.created' / 'payment.updated'
    // - topic = 'payment'
    const eventType =
      payload.type || payload.topic || url.searchParams.get("topic")
    const paymentId = dataId

    if (eventType !== "payment" || !paymentId) {
      // Event not related to payment (e.g. merchant_order or test ping) -> acknowledge 200 without DB change
      console.log(
        `[mercadopago-webhook] Evento ignorado (tipo '${eventType}', id '${paymentId}').`,
      )
      return new Response(
        JSON.stringify({ received: true, ignored: true, eventType }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 3. Consult payment details directly on Mercado Pago API to verify real status
    console.log(
      `[mercadopago-webhook] Consultando status do pagamento ${paymentId} na API Mercado Pago...`,
    )
    const mpPayRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
        },
      },
    )

    if (!mpPayRes.ok) {
      console.error(
        `[mercadopago-webhook] Falha ao consultar pagamento no Mercado Pago (${mpPayRes.status})`,
      )
      return new Response(
        JSON.stringify({ error: "Failed to fetch payment details from MP" }),
        {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const mpPayment = await mpPayRes.json()
    const externalReference: string | undefined = mpPayment.external_reference
    const mpStatus: string = mpPayment.status // 'approved', 'rejected', 'cancelled', 'refunded', 'charged_back', 'pending', 'in_process'

    console.log(
      `[mercadopago-webhook] Pagamento ${paymentId}: status = '${mpStatus}', external_reference = '${externalReference}'`,
    )

    if (!externalReference) {
      // Unrelated payment without GoPlay external_reference
      return new Response(
        JSON.stringify({
          received: true,
          ignored: true,
          reason: "No external_reference",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 4. Connect to Supabase with service role
    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    // 5. ROUTING by external_reference PREFIX:
    //    - 'store_order:'  -> Loja Oficial GoPlay (store_orders, confirmação
    //      idempotente confirm_store_external_payment)
    //    - anything else   -> fluxo de unlock de perfil (unlock_payments),
    //      EXATAMENTE como antes (regressão zero).
    if (externalReference.startsWith("store_order:")) {
      return await handleStoreOrderPayment(
        adminDb,
        paymentId,
        externalReference,
        mpPayment,
      )
    }

    // 5b. Look up corresponding record in unlock_payments by gateway_reference
    const { data: currentPaymentRecord, error: findPaymentErr } = await adminDb
      .from("unlock_payments")
      .select(
        "id, athlete_id, accessor_id, gateway_reference, status, amount_cents, paid_at",
      )
      .eq("gateway_reference", externalReference)
      .maybeSingle()

    if (findPaymentErr) {
      console.error(
        `[mercadopago-webhook] Erro ao buscar unlock_payments por ref '${externalReference}':`,
        findPaymentErr,
      )
      return new Response(JSON.stringify({ error: "Database lookup error" }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      })
    }

    if (!currentPaymentRecord) {
      console.warn(
        `[mercadopago-webhook] Nenhuma transação GoPlay encontrada para gateway_reference '${externalReference}'.`,
      )
      return new Response(JSON.stringify({ received: true, not_found: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      })
    }

    const {
      id: paymentRecordId,
      athlete_id: athleteId,
      accessor_id: accessorId,
      status: currentStatus,
    } = currentPaymentRecord

    // 6. IDEMPOTENCY: Check current status before taking action.
    // Repeated events from the gateway must not re-process release or create duplicates.
    if (mpStatus === "approved") {
      if (currentStatus === "confirmed") {
        console.log(
          `[mercadopago-webhook] Idempotência: Pagamento ${paymentRecordId} já está 'confirmed'. Nenhuma ação duplicada.`,
        )
        return new Response(
          JSON.stringify({
            received: true,
            idempotent: true,
            status: "already_confirmed",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }

      // Mark unlock_payments as confirmed with paid_at
      const paidAt = mpPayment.date_approved || new Date().toISOString()
      const { error: updatePaymentErr } = await adminDb
        .from("unlock_payments")
        .update({
          status: "confirmed",
          paid_at: paidAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", paymentRecordId)

      if (updatePaymentErr) {
        console.error(
          `[mercadopago-webhook] Falha ao atualizar unlock_payments para 'confirmed':`,
          updatePaymentErr,
        )
        return new Response(
          JSON.stringify({ error: "Failed to confirm payment" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }

      // Upsert profile_unlocks mode='paid' status='active' (respecting UNIQUE (accessor_id, athlete_id))
      const { data: existingUnlock } = await adminDb
        .from("profile_unlocks")
        .select("id, mode, status")
        .eq("accessor_id", accessorId)
        .eq("athlete_id", athleteId)
        .maybeSingle()

      if (existingUnlock) {
        await adminDb
          .from("profile_unlocks")
          .update({
            mode: "paid",
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingUnlock.id)
      } else {
        await adminDb.from("profile_unlocks").insert({
          athlete_id: athleteId,
          accessor_id: accessorId,
          mode: "paid",
          status: "active",
        })
      }

      console.log(
        `[mercadopago-webhook] Sucesso: Desbloqueio pago ativado para accessor ${accessorId} no atleta ${athleteId}.`,
      )

      // Notify the athlete via internal notification + Push Notification (following validated project standard)
      try {
        // Fetch accessor profile to obtain buyer's name and photo
        const { data: accessorProfile } = await adminDb
          .from("profiles")
          .select("full_name, club_name, avatar_url")
          .eq("id", accessorId)
          .maybeSingle()

        const accessorName =
          accessorProfile?.full_name ||
          accessorProfile?.club_name ||
          "Um clube / treinador"
        const accessorAvatar = accessorProfile?.avatar_url || null

        // 1. Insert in-app notification
        await adminDb.from("notifications").insert({
          user_id: athleteId,
          actor_id: accessorId,
          type: "pro_unlock_paid",
          title: "Desbloqueio Profissional Confirmado!",
          message: `${accessorName} desbloqueou seus dados profissionais e histórico esportivo.`,
          link: `/profile/${accessorId}`,
          read: false,
        })

        // 2. Dispatch push notification using existing send-push standard
        // CRITICAL PROJECT RULE:
        // Photo of the actor in the `icon` field with fallback to /icon-192.png.
        // NEVER use `image` field (large banner rejected by user).
        const pushPayload = {
          userId: athleteId,
          actorId: accessorId,
          avatarUrl: accessorAvatar,
          title: "Novo Desbloqueio Profissional!",
          body: `${accessorName} realizou o desbloqueio profissional do seu perfil.`,
          url: `/profile/${accessorId}`,
          tag: `pro-unlock-${accessorId}-${Date.now()}`,
          icon: accessorAvatar || "/icon-192-v3.png",
          badge: "/notification-badge-v3.png",
          type: "pro_unlock_paid",
        }

        // Call internal send-push function via local fetch
        fetch(`${supabaseUrl}/functions/v1/send-push`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(pushPayload),
        }).catch((pushErr) => {
          console.warn(
            "[mercadopago-webhook] Push notification call failed:",
            pushErr,
          )
        })
      } catch (notifErr) {
        console.warn(
          "[mercadopago-webhook] Falha não impeditiva ao emitir notificação para o atleta:",
          notifErr,
        )
      }

      return new Response(
        JSON.stringify({
          received: true,
          action: "payment_confirmed_and_unlock_activated",
          payment_id: paymentRecordId,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    } else if (
      mpStatus === "rejected" ||
      mpStatus === "cancelled" ||
      mpStatus === "refunded" ||
      mpStatus === "charged_back"
    ) {
      // Determine target status
      const isRefund = mpStatus === "refunded" || mpStatus === "charged_back"
      const targetStatus = isRefund ? "refunded" : "failed"

      if (currentStatus === targetStatus) {
        return new Response(
          JSON.stringify({
            received: true,
            idempotent: true,
            status: `already_${targetStatus}`,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }

      // Update unlock_payments status
      await adminDb
        .from("unlock_payments")
        .update({
          status: targetStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", paymentRecordId)

      console.log(
        `[mercadopago-webhook] Pagamento ${paymentRecordId} atualizado para status '${targetStatus}' (MP status: ${mpStatus}).`,
      )

      return new Response(
        JSON.stringify({
          received: true,
          action: `marked_${targetStatus}`,
          payment_id: paymentRecordId,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Other statuses (e.g. pending, in_process)
    return new Response(
      JSON.stringify({
        received: true,
        action: "pending_retained",
        mp_status: mpStatus,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[mercadopago-webhook] Exceção não tratada:", err)
    return new Response(
      JSON.stringify({
        error: err?.message || "Internal webhook error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
