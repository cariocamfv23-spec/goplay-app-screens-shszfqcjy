// ============================================================================
// Flyer AI Gateway — Etapa D ("modo preparado, ativação futura por escala").
//
// NENHUMA chamada paga acontece aqui enquanto flyer_ai_enabled = 0 no
// app_configs (ou FLYER_AI_GATEWAY_ENABLED = false no frontend): a function
// responde 503 com motivo honesto e NÃO consome cota do provedor.
//
// Garantias desta etapa:
//  - 401 sem sessão (service role não é exposto ao cliente);
//  - 503 "ai_disabled" com a flag desligada — resposta honesta, sem simular;
//  - BLOQUEIO ATÔMICO: a concessão de slot passa pelo RPC
//    public.flyer_ai_claim_slot (pg_advisory_xact_lock), então N requisições
//    simultâneas no teto global não conseguem ultrapassá-lo;
//  - LIMITE POR USUÁRIO (24h), lido de app_configs.flyer_ai_user_daily_limit;
//  - TETO GLOBAL (custo), lido de app_configs.flyer_ai_daily_cap — hoje 0.
// ============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

interface GatewayRequestBody {
  action?: string
  kind?: string
  prompt?: string
}

interface AppConfigs {
  flyerAiEnabled: boolean
  model: string
  imageSize: number
  globalCap: number
  userDailyLimit: number
  costPerImageUsd: number
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  })
}

async function loadConfigs(
  admin: ReturnType<typeof createClient>,
): Promise<AppConfigs> {
  const { data } = await admin
    .from("app_configs")
    .select("key, value_text, value_int")
    .in("key", [
      "flyer_ai_enabled",
      "flyer_ai_model",
      "flyer_ai_image_size",
      "flyer_ai_daily_cap",
      "flyer_ai_user_daily_limit",
      "flyer_ai_cost_per_image",
    ])
  const map = new Map<string, string | number | null>()
  for (const row of data ?? []) {
    map.set(
      row.key,
      row.value_text !== null && row.value_text !== undefined
        ? row.value_text
        : row.value_int,
    )
  }
  const num = (key: string, fallback: number): number => {
    const raw = map.get(key)
    const parsed = typeof raw === "number" ? raw : Number(raw)
    return Number.isFinite(parsed) ? parsed : fallback
  }
  return {
    flyerAiEnabled: num("flyer_ai_enabled", 0) === 1,
    model: String(map.get("flyer_ai_model") ?? "gemini-3.1-flash-image"),
    imageSize: num("flyer_ai_image_size", 1),
    globalCap: num("flyer_ai_daily_cap", 0),
    userDailyLimit: num("flyer_ai_user_daily_limit", 3),
    costPerImageUsd: num("flyer_ai_cost_per_image", 0.067),
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS })
  }
  if (req.method !== "POST") {
    return json(405, { error: "method_not_allowed" })
  }

  const authHeader = req.headers.get("Authorization") ?? ""
  const token = authHeader.replace("Bearer ", "").trim()
  if (!token) {
    return json(401, { error: "unauthorized" })
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!supabaseUrl || !serviceKey) {
    return json(503, { error: "server_not_configured" })
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  })

  // Sessão obrigatória: quem chama precisa estar autenticado de verdade.
  const {
    data: { user },
    error: userError,
  } = await admin.auth.getUser(token)
  if (userError || !user) {
    return json(401, { error: "unauthorized" })
  }

  const configs = await loadConfigs(admin)

  let body: GatewayRequestBody = {}
  try {
    body = ((await req.json()) as GatewayRequestBody)
  } catch {
    return json(400, { error: "invalid_json" })
  }

  // Status honesto: o painel admin usa para exibir o estado real das flags.
  if (body.action === "status") {
    return json(200, {
      status: "ok",
      ai_enabled: configs.flyerAiEnabled,
      model: configs.model,
      image_size: configs.imageSize,
      global_cap: configs.globalCap,
      user_daily_limit: configs.userDailyLimit,
      cost_per_image_usd: configs.costPerImageUsd,
    })
  }

  // Flag DESLIGADA → 503 honesto, SEM consumir cota nem chamar o provedor.
  if (!configs.flyerAiEnabled) {
    return json(503, {
      error: "ai_disabled",
      message:
        "A geração de arte por IA está desativada neste app. Sua descrição é composta pelo motor de design do Goplay.",
    })
  }

  const kind = body.kind === "edit_image" ? "edit_image" : "generate_background"
  const promptLength = (body.prompt ?? "").length

  // BLOQUEIO ATÔMICO (global + por usuário) — RPC com advisory lock.
  const { data: claim, error: claimError } = await admin.rpc(
    "flyer_ai_claim_slot",
    {
      p_user_id: user.id,
      p_kind: kind,
      p_prompt_length: promptLength,
      p_user_limit: configs.userDailyLimit,
      p_global_cap: configs.globalCap,
    },
  )
  if (claimError) {
    console.error("flyer_ai_claim_slot failed", claimError)
    return json(503, { error: "quota_check_failed" })
  }

  const claimResult = claim as { status?: string id?: string } | null
  if (claimResult?.status === "rate_limited") {
    return json(429, {
      error: "rate_limited",
      reason: "user_daily_limit",
      message: "Limite diário de gerações por IA atingido para sua conta.",
    })
  }
  if (claimResult?.status === "global_cap_reached") {
    return json(429, {
      error: "global_cap_reached",
      message:
        "O teto global de gerações pagas do piloto foi atingido neste momento.",
    })
  }
  if (claimResult?.status !== "registered" || !claimResult.id) {
    return json(503, { error: "quota_check_failed" })
  }

  const requestId = claimResult.id

  // Teto global = 0 → nada é cobrado; encerra a reserva como recusada.
  if (configs.globalCap <= 0) {
    await admin
      .from("flyer_ai_requests")
      .update({ status: "rejected", rejected_reason: "global_cap_zero" })
      .eq("id", requestId)
    return json(503, {
      error: "ai_capped",
      message:
        "O teto de consumo pago do piloto de IA está em zero — nada é cobrado.",
    })
  }

  // A partir daqui só se chega com flag ligada E teto > 0 — ativação futura,
  // por decisão expressa do administrador. A chamada ao provedor (Gemini)
  // pertence a essa fase; hoje o caminho termina aqui de forma honesta.
  await admin
    .from("flyer_ai_requests")
    .update({ status: "rejected", rejected_reason: "provider_not_wired" })
    .eq("id", requestId)
  return json(503, {
    error: "provider_not_configured",
    message: "O provedor de imagens ainda não está configurado neste ambiente.",
  })
})
