// GOPLAY FLYER AI — ETAPA B: gateway seguro de IA (Supabase Edge Function).
//
// ÚNICO caminho entre o Criar Flyer e o provedor de IA (Google Gemini).
// A chave de API vive SOMENTE aqui, como segredo do ambiente
// (Deno.env.get("GEMINI_API_KEY")) — nunca no bundle frontend.
//
// Contrato (POST application/json):
//   { kind: "interpret" | "generate_background" | "edit_image",
//     prompt: string, ...campos extras por kind (ver validação abaixo) }
//   Header: Authorization: Bearer <jwt do usuário autenticado>
//
// Comportamento desta etapa (flag flyer_ai_enabled = 0):
//   - autenticação, validação de payload e controle de uso funcionam de fato;
//   - NENHUMA chamada paga é feita: "generate_background" e "edit_image"
//     devolvem 503 AI_GENERATION_DISABLED enquanto a flag estiver em 0;
//   - "interpret" responde com o resultado do interpretador local (Etapa A)
//     quando o frontend o envia — o gateway registra o uso e devolve
//     local=true, preparando o caminho para a IA real na Etapa C.
//
// Registro de uso: toda solicitação autenticada é registrada em
// public.flyer_ai_requests (service role). Limites diários por usuário vêm de
// public.app_configs (flyer_ai_daily_limit_interpret / _generate).

import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

const MAX_PROMPT_LENGTH = 2000
const MAX_PAYLOAD_BYTES = 64 * 1024 // 64 KB — payload de texto, não de imagem

const KINDS = new Set(["interpret", "generate_background", "edit_image"])

const DAILY_LIMIT_KEYS: Record<string, string> = {
  interpret: "flyer_ai_daily_limit_interpret",
  generate_background: "flyer_ai_daily_limit_generate",
  edit_image: "flyer_ai_daily_limit_generate",
}

interface GatewayRequest {
  kind?: unknown
  prompt?: unknown
  localResult?: unknown
}

interface FlyerAiRequestRow {
  user_id: string
  kind: string
  status: string
  prompt_length: number | null
  rejected_reason: string | null
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  })
}

/** Lê uma chave de configuração (int) de app_configs; null = sem valor. */
async function readConfigInt(
  admin: ReturnType<typeof createClient>,
  key: string,
): Promise<number | null> {
  const { data } = await admin
    .from("app_configs")
    .select("value_int")
    .eq("key", key)
    .maybeSingle()
  if (!data || typeof data.value_int !== "number") return null
  return data.value_int
}

/** Conta solicitações do usuário nas últimas 24h para o kind dado. */
async function countRecentUsage(
  admin: ReturnType<typeof createClient>,
  userId: string,
  kind: string,
): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count } = await admin
    .from("flyer_ai_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("created_at", since)
  return count ?? 0
}

/** Registra a solicitação no histórico de uso. Falha de log NUNCA derruba a
 * resposta — mas é impressa no log do servidor (sem conteúdo do usuário). */
async function logUsage(
  admin: ReturnType<typeof createClient>,
  row: FlyerAiRequestRow,
): Promise<void> {
  const { error } = await admin.from("flyer_ai_requests").insert(row)
  if (error) {
    console.error(
      `[flyer-ai-gateway] falha ao registrar uso: ${error.code} (user ${row.user_id.slice(0, 8)}…, kind ${row.kind}, status ${row.status})`,
    )
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("[flyer-ai-gateway] env de servidor ausente")
    return json(500, {
      error: "Configuração interna do servidor incompleta.",
      code: "SERVER_CONFIG_ERROR",
    })
  }

  // ---------- 1. Autenticação (nunca anon) ----------
  const authHeader =
    req.headers.get("Authorization") || req.headers.get("authorization")
  if (!authHeader) {
    return json(401, {
      error: "Autenticação obrigatória.",
      code: "UNAUTHORIZED_NO_HEADER",
    })
  }

  const token = authHeader.replace(/^Bearer\s+/i, "").trim()
  const authClient = createClient(supabaseUrl, supabaseAnonKey || "")
  const {
    data: { user: caller },
    error: authError,
  } = await authClient.auth.getUser(token)

  if (authError || !caller) {
    return json(401, {
      error: "Sessão inválida ou expirada.",
      code: "AUTH_INVALID_TOKEN",
    })
  }
  const userId = caller.id

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  })

  // ---------- 2. Payload: tamanho e JSON ----------
  const contentLength = Number(req.headers.get("content-length") ?? "0")
  if (contentLength > MAX_PAYLOAD_BYTES) {
    await logUsage(admin, {
      user_id: userId,
      kind: "unknown",
      status: "rejected",
      prompt_length: null,
      rejected_reason: "payload_too_large",
    })
    return json(413, {
      error: "Solicitação grande demais.",
      code: "PAYLOAD_TOO_LARGE",
    })
  }

  let body: GatewayRequest
  try {
    const raw = await req.text()
    if (raw.length > MAX_PAYLOAD_BYTES) {
      await logUsage(admin, {
        user_id: userId,
        kind: "unknown",
        status: "rejected",
        prompt_length: null,
        rejected_reason: "payload_too_large",
      })
      return json(413, {
        error: "Solicitação grande demais.",
        code: "PAYLOAD_TOO_LARGE",
      })
    }
    body = (JSON.parse(raw) as GatewayRequest)
  } catch {
    return json(400, {
      error: "Corpo da requisição JSON inválido.",
      code: "INVALID_JSON_BODY",
    })
  }

  // ---------- 3. Campos obrigatórios ----------
  const kind = typeof body.kind === "string" ? body.kind : ""
  if (!KINDS.has(kind)) {
    return json(400, {
      error:
        'Campo "kind" é obrigatório e deve ser interpret, generate_background ou edit_image.',
      code: "INVALID_KIND",
    })
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : ""
  if (prompt.length === 0) {
    return json(400, {
      error: 'Campo "prompt" é obrigatório.',
      code: "MISSING_PROMPT",
    })
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    await logUsage(admin, {
      user_id: userId,
      kind,
      status: "rejected",
      prompt_length: prompt.length,
      rejected_reason: "prompt_too_long",
    })
    return json(400, {
      error: `Comando muito longo (máximo ${MAX_PROMPT_LENGTH} caracteres).`,
      code: "PROMPT_TOO_LONG",
    })
  }

  // ---------- 4. Flag global: geração desativada nesta etapa ----------
  const enabled = (await readConfigInt(admin, "flyer_ai_enabled")) ?? 0
  if (enabled !== 1 && kind !== "interpret") {
    await logUsage(admin, {
      user_id: userId,
      kind,
      status: "disabled",
      prompt_length: prompt.length,
      rejected_reason: "generation_disabled",
    })
    return json(503, {
      error:
        "Geração de imagens por IA ainda não está disponível neste app. A criação local da arte continua funcionando normalmente.",
      code: "AI_GENERATION_DISABLED",
    })
  }

  // ---------- 5. Limite de uso por usuário (server-side) ----------
  const limitKey = DAILY_LIMIT_KEYS[kind]
  const limit = limitKey ? await readConfigInt(admin, limitKey) : null
  if (limit !== null && limit <= 0 && kind !== "interpret") {
    return json(429, {
      error: "Uso diário esgotado para este recurso.",
      code: "DAILY_LIMIT_ZERO",
    })
  }
  if (limit !== null && limit > 0) {
    const used = await countRecentUsage(admin, userId, kind)
    if (used >= limit) {
      await logUsage(admin, {
        user_id: userId,
        kind,
        status: "rate_limited",
        prompt_length: prompt.length,
        rejected_reason: "daily_limit",
      })
      return json(429, {
        error: "Você atingiu o limite de uso por hoje. Tente novamente amanhã.",
        code: "DAILY_LIMIT_REACHED",
      })
    }
  }

  // ---------- 6. Caminho do provedor (Etapa C) ----------
  // A chamada ao Gemini só acontece com flyer_ai_enabled = 1 E a chave
  // cadastrada. Nesta etapa NADA sai do servidor — zero chamadas pagas.
  if (enabled === 1 && kind !== "interpret") {
    const geminiKey = Deno.env.get("GEMINI_API_KEY")
    if (!geminiKey) {
      console.error(
        "[flyer-ai-gateway] GEMINI_API_KEY não cadastrada — chamada recusada",
      )
      return json(503, {
        error:
          "Serviço de IA temporariamente indisponível. Tente novamente mais tarde.",
        code: "PROVIDER_NOT_CONFIGURED",
      })
    }
    // Etapa C: chamada real ao provedor entra aqui (fetch com timeout,
    // tratamento de falha e log sem conteúdo do usuário).
    return json(503, {
      error: "Geração de imagens ainda não implementada nesta etapa do app.",
      code: "PROVIDER_NOT_IMPLEMENTED",
    })
  }

  // ---------- 7. Registrado e respondido ----------
  await logUsage(admin, {
    user_id: userId,
    kind,
    status: "registered",
    prompt_length: prompt.length,
    rejected_reason: null,
  })

  // "interpret": o interpretador determinístico PT-BR (Etapa A) roda no
  // cliente; o gateway devolve o mesmo resultado para o frontend registrar
  // a conversa. Quando a IA real entrar (Etapa C), este ramo passa a
  // interpretar no servidor — o contrato do payload não muda.
  if (kind === "interpret") {
    return json(200, {
      ok: true,
      local: true,
      code: "REGISTERED_LOCAL_INTERPRET",
    })
  }

  return json(200, { ok: true, code: "REGISTERED" })
})
