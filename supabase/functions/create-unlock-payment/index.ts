import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

// Default placeholder price in BRL cents (e.g. R$ 49,90 = 4990)
// ATTENTION: Real price is NOT decided in E2; it will be configured in E3 by the project owner.
const DEFAULT_PLACEHOLDER_PRICE_CENTS = 4990

interface CreateUnlockPaymentRequest {
  athleteId: string
  paymentMethod?: "all" | "pix" | "credit_card"
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      })
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

    if (!supabaseUrl || !serviceRoleKey) {
      console.error(
        "[create-unlock-payment] Erro de configuração: SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes.",
      )
      return new Response(
        JSON.stringify({
          error: "Configuração interna do servidor incompleta.",
          code: "SERVER_CONFIG_ERROR",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 1. Authenticate caller (must be logged-in club or coach)
    const authHeader =
      req.headers.get("Authorization") || req.headers.get("authorization")
    if (!authHeader) {
      return new Response(
        JSON.stringify({
          error: "Autenticação obrigatória.",
          code: "UNAUTHORIZED_NO_HEADER",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const token = authHeader.replace(/^Bearer\s+/i, "").trim()
    const authClient = createClient(supabaseUrl, supabaseAnonKey || "")
    const {
      data: { user: callerUser },
      error: authError,
    } = await authClient.auth.getUser(token)

    if (authError || !callerUser) {
      return new Response(
        JSON.stringify({
          error: "Sessão inválida ou expirada.",
          code: "AUTH_INVALID_TOKEN",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const callerId = callerUser.id

    // Parse request body
    let body: CreateUnlockPaymentRequest
    try {
      body = await req.json()
    } catch {
      return new Response(
        JSON.stringify({
          error: "Corpo da requisição JSON inválido.",
          code: "INVALID_JSON_BODY",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const { athleteId } = body
    if (!athleteId || typeof athleteId !== "string") {
      return new Response(
        JSON.stringify({
          error: "athleteId é obrigatório.",
          code: "MISSING_ATHLETE_ID",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Safety: no self-unlock
    if (callerId === athleteId) {
      return new Response(
        JSON.stringify({
          error: "Não é permitido desbloquear o próprio perfil.",
          code: "SELF_UNLOCK_FORBIDDEN",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Admin database client with service-role (bypasses RLS for secure server verification)
    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    // 2. Validate caller account type: only 'club' or 'coach' can initiate paid unlock
    const { data: callerProfile, error: callerProfileErr } = await adminDb
      .from("profiles")
      .select("id, full_name, email, account_type, club_name")
      .eq("id", callerId)
      .maybeSingle()

    if (callerProfileErr || !callerProfile) {
      return new Response(
        JSON.stringify({
          error: "Perfil do comprador não encontrado.",
          code: "CALLER_PROFILE_NOT_FOUND",
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const callerType = callerProfile.account_type
    if (callerType !== "club" && callerType !== "coach") {
      return new Response(
        JSON.stringify({
          error:
            "Apenas clubes e treinadores autenticados podem realizar o Desbloqueio Profissional.",
          code: "UNAUTHORIZED_ACCOUNT_TYPE",
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 3. Validate target athlete: exists, pro_info_enabled, and under-18 protection
    const { data: athleteProfile, error: athleteProfileErr } = await adminDb
      .from("profiles")
      .select("id, full_name, birth_date, pro_info_enabled, account_type")
      .eq("id", athleteId)
      .maybeSingle()

    if (athleteProfileErr || !athleteProfile) {
      return new Response(
        JSON.stringify({
          error: "Atleta não encontrado.",
          code: "ATHLETE_NOT_FOUND",
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Safety rule: Legal minor protection. Paid unlock flows are strictly REFUSED for minors.
    // (Test mode remains available for evaluation without financial transaction).
    const birthDate = athleteProfile.birth_date
      ? new Date(athleteProfile.birth_date)
      : null
    if (birthDate && !isNaN(birthDate.getTime())) {
      const now = new Date()
      let age = now.getFullYear() - birthDate.getFullYear()
      const monthDiff = now.getMonth() - birthDate.getMonth()
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && now.getDate() < birthDate.getDate())
      ) {
        age--
      }
      if (age < 18) {
        return new Response(
          JSON.stringify({
            error:
              "Proteção de menor: o fluxo pago de Desbloqueio Profissional não é permitido para atletas menores de 18 anos.",
            code: "MINOR_PAID_UNLOCK_REFUSED",
            is_minor: true,
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }
    }

    // 4. Check user blocks between caller and athlete
    const { data: blockRecords } = await adminDb
      .from("user_blocks")
      .select("id")
      .or(
        `and(blocker_id.eq.${callerId},blocked_id.eq.${athleteId}),and(blocker_id.eq.${athleteId},blocked_id.eq.${callerId})`,
      )
      .limit(1)

    if (blockRecords && blockRecords.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Ação não permitida devido a bloqueio de usuário.",
          code: "USER_BLOCKED",
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 5. Anti-duplicate billing: if paid unlock is ALREADY active for this pair, return current state without charging again
    const { data: existingUnlock } = await adminDb
      .from("profile_unlocks")
      .select("id, mode, status, created_at, updated_at")
      .eq("accessor_id", callerId)
      .eq("athlete_id", athleteId)
      .maybeSingle()

    if (existingUnlock?.mode === "paid" && existingUnlock.status === "active") {
      return new Response(
        JSON.stringify({
          already_unlocked: true,
          mode: "paid",
          status: "active",
          unlock_id: existingUnlock.id,
          message:
            "O Desbloqueio Profissional pago já está ativo para este atleta.",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 6. Check existing pending payment created recently (< 15 minutes) for this exact pair
    const fifteenMinutesAgo = new Date(
      Date.now() - 15 * 60 * 1000,
    ).toISOString()
    const { data: existingPendingPayment } = await adminDb
      .from("unlock_payments")
      .select(
        "id, gateway_reference, amount_cents, currency, status, created_at",
      )
      .eq("accessor_id", callerId)
      .eq("athlete_id", athleteId)
      .eq("status", "pending")
      .gte("created_at", fifteenMinutesAgo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    // 7. Secure price resolution: SERVER CONFIGURATION ONLY, NEVER FROM CLIENT
    // Client has ZERO influence on amount_cents.
    const priceEnvRaw = Deno.env.get("UNLOCK_PRICE_CENTS")
    let amountCents = DEFAULT_PLACEHOLDER_PRICE_CENTS
    if (priceEnvRaw) {
      const parsed = parseInt(priceEnvRaw, 10)
      if (!isNaN(parsed) && parsed > 0) {
        amountCents = parsed
      }
    }

    // 8. Mercado Pago credentials validation
    const mpAccessToken = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN")

    if (!mpAccessToken) {
      // MANDATORY SAFETY REQUIREMENT:
      // If MERCADO_PAGO_ACCESS_TOKEN does not exist in server secrets:
      // FAIL WITH CLEAR LOGGED ERROR, WRITE NOTHING TO DATABASE, AND NEVER SILENTLY FALL BACK TO TEST MODE.
      console.error(
        "[create-unlock-payment] MERCADO_PAGO_ACCESS_TOKEN não configurado nos secrets do servidor. Cobrança recusada e nada foi gravado.",
      )
      return new Response(
        JSON.stringify({
          error:
            "Credenciais do gateway de pagamento (Mercado Pago) não configuradas no servidor.",
          code: "PAYMENT_GATEWAY_NOT_CONFIGURED",
          gateway_configured: false,
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // If an existing pending payment already has a gateway reference, return it (idempotency)
    if (existingPendingPayment) {
      return new Response(
        JSON.stringify({
          success: true,
          payment_id: existingPendingPayment.id,
          gateway_reference: existingPendingPayment.gateway_reference,
          amount_cents: existingPendingPayment.amount_cents,
          currency: existingPendingPayment.currency,
          status: "pending",
          is_existing_pending: true,
          message: "Cobrança pendente existente reutilizada.",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 9. Generate unique internal external_reference for Mercado Pago
    // Format: goplay-pro-${callerId.slice(0,8)}-${athleteId.slice(0,8)}-${Date.now()}
    const gatewayReference = `goplay_unlock_${callerId}_${athleteId}_${Date.now()}`

    const unitPriceReais = Number((amountCents / 100).toFixed(2))
    const athleteDisplayName = athleteProfile.full_name || "Atleta GoPlay"
    const buyerEmail =
      callerProfile.email || callerUser.email || "contato@goplay.app"
    const buyerName =
      callerProfile.full_name ||
      callerProfile.club_name ||
      "Clube / Treinador GoPlay"

    // Construct Mercado Pago Checkout Preference payload (supporting Pix, Cartão de Crédito e Boleto)
    const preferencePayload = {
      items: [
        {
          id: `pro-unlock-${athleteId}`,
          title: `Desbloqueio Profissional - ${athleteDisplayName}`,
          description: `Acesso aos dados profissionais e contato do atleta ${athleteDisplayName} na plataforma GoPlay.`,
          category_id: "services",
          quantity: 1,
          currency_id: "BRL",
          unit_price: unitPriceReais,
        },
      ],
      payer: {
        name: buyerName,
        email: buyerEmail,
      },
      external_reference: gatewayReference,
      metadata: {
        accessor_id: callerId,
        athlete_id: athleteId,
        amount_cents: amountCents,
        service: "pro_unlock",
      },
      payment_methods: {
        excluded_payment_types: [],
        installments: 12,
      },
      statement_descriptor: "GOPLAY PRO",
      back_urls: {
        success: `${req.headers.get("Origin") || "https://goplay.app"}/profile/${athleteId}?payment=success`,
        failure: `${req.headers.get("Origin") || "https://goplay.app"}/profile/${athleteId}?payment=failure`,
        pending: `${req.headers.get("Origin") || "https://goplay.app"}/profile/${athleteId}?payment=pending`,
      },
      auto_return: "approved",
    }

    console.log(
      `[create-unlock-payment] Criando preferência no Mercado Pago. Ref: ${gatewayReference}, Valor: R$ ${unitPriceReais}`,
    )

    // Call Mercado Pago API
    const mpResponse = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(preferencePayload),
      },
    )

    if (!mpResponse.ok) {
      const errText = await mpResponse.text()
      console.error(
        `[create-unlock-payment] Falha na API do Mercado Pago (${mpResponse.status}):`,
        errText,
      )
      return new Response(
        JSON.stringify({
          error:
            "Falha ao comunicar com o gateway de pagamento para gerar a cobrança.",
          code: "MERCADO_PAGO_API_ERROR",
          status: mpResponse.status,
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const mpData = await mpResponse.json()
    const preferenceId = mpData.id
    const initPoint = mpData.init_point
    const sandboxInitPoint = mpData.sandbox_init_point

    // 10. Record pending transaction in unlock_payments via service role
    const { data: insertedPayment, error: insertPaymentErr } = await adminDb
      .from("unlock_payments")
      .insert({
        athlete_id: athleteId,
        accessor_id: callerId,
        gateway: "mercadopago",
        gateway_reference: gatewayReference,
        amount_cents: amountCents,
        currency: "BRL",
        status: "pending",
      })
      .select(
        "id, gateway_reference, amount_cents, currency, status, created_at",
      )
      .single()

    if (insertPaymentErr || !insertedPayment) {
      console.error(
        "[create-unlock-payment] Falha ao registrar pagamento pendente no banco:",
        insertPaymentErr,
      )
      return new Response(
        JSON.stringify({
          error:
            "Cobrança gerada no gateway, mas falhou ao registrar internamente.",
          code: "DB_INSERT_PAYMENT_ERROR",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    console.log(
      `[create-unlock-payment] Sucesso: pagamento pendente ${insertedPayment.id} gravado para accessor ${callerId} e atleta ${athleteId}.`,
    )

    return new Response(
      JSON.stringify({
        success: true,
        payment_id: insertedPayment.id,
        gateway_reference: gatewayReference,
        preference_id: preferenceId,
        checkout_url: initPoint,
        sandbox_checkout_url: sandboxInitPoint,
        amount_cents: amountCents,
        currency: "BRL",
        status: "pending",
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[create-unlock-payment] Exceção não tratada:", err)
    return new Response(
      JSON.stringify({
        error:
          err?.message ||
          "Erro interno do servidor ao iniciar processo de pagamento.",
        code: "INTERNAL_EXCEPTION",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
