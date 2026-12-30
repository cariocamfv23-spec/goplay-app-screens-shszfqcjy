import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"

// ============================================================================
// flyer-ai-gateway — GOPLAY FLYER AI (Etapa B + preparação da Etapa C)
//
// Responsabilidades (preservadas da Etapa B, comportamento idêntico ao vivo):
//   1. Autenticação OBRIGATÓRIA: 401 para qualquer requisição sem sessão
//      válida (UNAUTHORIZED_NO_HEADER / UNAUTHORIZED_ANON / UNAUTHORIZED).
//   2. Validação de payload (JSON, texto ≤ 2000 chars, kind conhecido).
//   3. Fail-closed: geração DESATIVADA enquanto flyer_ai_enabled = 0 nos
//      app_configs — responde 503 GENERATION_DISABLED, sem NENHUMA chamada
//      paga. Sem GEMINI_API_KEY nos segredos, 503 PROVIDER_NOT_CONFIGURED.
//
// Preparado nesta rodada (Etapa C — PREPARAÇÃO, nada ativado):
//   - Registro de uso server-side em public.flyer_ai_requests (service role).
//   - Limites diários por usuário (flyer_ai_daily_limit_interpret/generate)
//     e teto TOTAL do piloto (flyer_ai_pilot_max_images) — leitura dos
//     app_configs, sem tabela nova.
//   - Contrato distinto por kind:
//       interpret           → registro de uso (Etapa A continua LOCAL e
//                             determinística; o gateway NUNCA interpreta);
//       generate_background → geração de FUNDO artístico por IA (só o fundo:
//                             estádios, atmosferas, luz, textura por
//                             modalidade). Escudos, logos, fotos, textos,
//                             data/hora/local seguem EXCLUSIVIDADE do
//                             renderizador canvas do Goplay (camadas).
//                             Restando DESATIVADO até decisão da usuária.
//       edit_image          → edição de imagem JÁ gerada (rota/contrato
//                             preparado, também desativado).
//   - Caminho Gemini escrito e atrás da flag: prompt de sistema restrito a
//     fundo artístico, generateContent com responseModalities ["IMAGE"],
//     imageConfig { aspectRatio: "2:3" } (canvas final 1080×1440 composto
//     pelo renderizador). Modelo lido de app_configs (flyer_ai_model,
//     gemini-nano-banana-2.1 — documentação atual do Google).
//
// NUNCA: logar JWT, payload do usuário ou valor de segredo.
// ============================================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? ""
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""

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

const KINDS = new Set(["interpret", "generate_background", "edit_image"])
const MAX_PROMPT_LENGTH = 2_000

/** Chaves de configuração lidas dos app_configs (todas com default seguro). */
interface FlyerAiConfig {
  enabled: boolean
  dailyLimitInterpret: number
  dailyLimitGenerate: number
  pilotMaxImages: number
  model: string
  imageRatio: string
  imageSize: 1 | 2 | 4
}

async function loadConfig(
  admin: ReturnType<typeof createClient>,
): Promise<FlyerAiConfig> {
  const cfg: FlyerAiConfig = {
    enabled: false,
    dailyLimitInterpret: 60,
    dailyLimitGenerate: 0,
    pilotMaxImages: 0,
    model: "gemini-nano-banana-2.1",
    imageRatio: "2:3",
    imageSize: 1,
  }
  try {
    const { data } = await admin
      .from("app_configs")
      .select("key, value_int, value_text")
      .in("key", [
        "flyer_ai_enabled",
        "flyer_ai_daily_limit_interpret",
        "flyer_ai_daily_limit_generate",
        "flyer_ai_pilot_max_images",
        "flyer_ai_model",
        "flyer_ai_image_ratio",
        "flyer_ai_image_size",
      ])
    for (const row of (data ?? []) as {
      key: string
      value_int: number | null
      value_text: string | null
    }[]) {
      if (row.key === "flyer_ai_enabled") cfg.enabled = row.value_int === 1
      else if (row.key === "flyer_ai_daily_limit_interpret")
        cfg.dailyLimitInterpret = row.value_int ?? cfg.dailyLimitInterpret
      else if (row.key === "flyer_ai_daily_limit_generate")
        cfg.dailyLimitGenerate = row.value_int ?? cfg.dailyLimitGenerate
      else if (row.key === "flyer_ai_pilot_max_images")
        cfg.pilotMaxImages = row.value_int ?? cfg.pilotMaxImages
      else if (row.key === "flyer_ai_model" && row.value_text)
        cfg.model = row.value_text
      else if (row.key === "flyer_ai_image_ratio" && row.value_text)
        cfg.imageRatio = row.value_text
      else if (row.key === "flyer_ai_image_size" && row.value_int)
        cfg.imageSize = (row.value_int as 1 | 2 | 4)
    }
  } catch {
    // config indisponível → defaults seguros: TUDO desativado
    cfg.enabled = false
  }
  return cfg
}

/** Registro de uso (fire-and-forget): nunca derruba a resposta. */
async function logUsage(
  admin: ReturnType<typeof createClient>,
  userId: string,
  kind: string,
  status: string,
  promptLength: number,
  rejectedReason?: string,
): Promise<void> {
  try {
    await admin.from("flyer_ai_requests").insert({
      user_id: userId,
      kind,
      status,
      prompt_length: promptLength,
      rejected_reason: rejectedReason ?? null,
    })
  } catch {
    // best-effort por construção
  }
}

async function getAuthUser(token: string) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    },
  })
  if (!res.ok) return { data: { user: null }, error: new Error("auth") }
  return { data: await res.json(), error: null }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })

  // ---- 1) Autenticação vem ANTES do método: 401 sem sessão válida ----
  const authHeader = req.headers.get("Authorization") ?? ""
  if (!authHeader.startsWith("Bearer ")) {
    return json(
      {
        code: "UNAUTHORIZED_NO_HEADER",
        error: "Faça login no Goplay para usar o assistente do Criar Flyer.",
      },
      401,
    )
  }
  const token = authHeader.replace(/^Bearer\s+/i, "").trim()
  if (token === "anon") {
    return json(
      {
        code: "UNAUTHORIZED_ANON",
        error: "Faça login no Goplay para usar o assistente do Criar Flyer.",
      },
      401,
    )
  }

  let userId: string
  try {
    const { data, error } = await getAuthUser(token)
    if (error || !data?.user) {
      return json(
        {
          code: "UNAUTHORIZED",
          error: "Sessão inválida. Faça login novamente no Goplay.",
        },
        401,
      )
    }
    userId = (data.user.id as string)
  } catch {
    return json(
      {
        code: "UNAUTHORIZED",
        error: "Sessão inválida. Faça login novamente no Goplay.",
      },
      401,
    )
  }

  // ---- 2) Método e payload: tamanho e tipo, sem logar conteúdo ----
  if (req.method !== "POST") {
    return json({ code: "METHOD_NOT_ALLOWED", error: "Use POST." }, 405)
  }

  let payload: { kind?: string prompt?: string image_base64?: unknown }
  try {
    payload = await req.json()
  } catch {
    return json({ code: "BAD_JSON", error: "Payload inválido." }, 400)
  }
  const kind =
    payload && typeof payload.kind === "string" && KINDS.has(payload.kind)
      ? payload.kind
      : null
  if (!kind) {
    return json(
      {
        code: "INVALID_KIND",
        error:
          "Tipo de solicitação desconhecido para o assistente do Criar Flyer.",
      },
      400,
    )
  }
  const prompt =
    payload && typeof payload.prompt === "string" ? payload.prompt.trim() : ""
  if (prompt.length === 0) {
    return json({ code: "EMPTY_PROMPT", error: "Comando vazio." }, 400)
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return json({ code: "PROMPT_TOO_LONG", error: "Texto muito longo." }, 400)
  }
  // Contrato de edição: exige a imagem base (base64, ≤ 6 MB decodificado)
  // — é a imagem JÁ GERADA, nunca arte de terceiros nem escudo oficial.
  let editImageBase64: string | null = null
  if (kind === "edit_image") {
    const b64 =
      typeof payload.image_base64 === "string" ? payload.image_base64 : ""
    if (b64.length === 0) {
      return json(
        {
          code: "EDIT_IMAGE_REQUIRED",
          error: "Edição precisa da imagem gerada anteriormente.",
        },
        400,
      )
    }
    if (b64.length > 8_000_000) {
      return json(
        {
          code: "EDIT_IMAGE_TOO_LARGE",
          error: "Imagem muito grande para editar.",
        },
        400,
      )
    }
    editImageBase64 = b64
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })

  // ---- 3) Config do piloto (app_configs da Etapa B/C) ----
  const cfg = await loadConfig(admin)

  // Geração/edição de imagem: geração DESATIVADA = erro claro e inofensivo.
  if (kind !== "interpret" && !cfg.enabled) {
    await logUsage(
      admin,
      userId,
      kind,
      "disabled",
      prompt.length,
      cfg.enabled ? null : "flyer_ai_enabled=0",
    )
    return json(
      {
        code: "GENERATION_DISABLED",
        error:
          "A criação de fundo por IA está desativada nesta etapa. Continue criando com o assistente local — a arte atualiza na hora.",
      },
      503,
    )
  }

  // ---- 4) Limites de uso (infra da Etapa B, sem tabela nova) ----
  const limit =
    kind === "interpret" ? cfg.dailyLimitInterpret : cfg.dailyLimitGenerate
  if (limit <= 0 && kind !== "interpret") {
    await logUsage(
      admin,
      userId,
      kind,
      "disabled",
      prompt.length,
      "daily_limit=0",
    )
    return json(
      {
        code: "GENERATION_DISABLED",
        error:
          "A criação de fundo por IA está desativada nesta etapa. Continue criando com o assistente local — a arte atualiza na hora.",
      },
      503,
    )
  }
  if (limit > 0) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count, error: countErr } = await admin
      .from("flyer_ai_requests")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("kind", kind)
      .eq("status", "registered")
      .gte("created_at", since)
    if (countErr) {
      return json(
        {
          code: "USAGE_CHECK_FAILED",
          error:
            "Não foi possível validar o limite de uso agora. Tente novamente.",
        },
        500,
      )
    }
    if ((count ?? 0) >= limit) {
      await logUsage(
        admin,
        userId,
        kind,
        "rate_limited",
        prompt.length,
        `limit=${limit}`,
      )
      return json(
        {
          code: "RATE_LIMITED",
          error: `Você atingiu o limite de ${limit} solicitações em 24 horas. Tente novamente mais tarde.`,
        },
        429,
      )
    }
  }

  // Teto TOTAL do piloto (controle financeiro global) — só para geração paga.
  if (kind !== "interpret" && cfg.pilotMaxImages > 0) {
    const { count: pilotCount, error: pilotErr } = await admin
      .from("flyer_ai_requests")
      .select("id", { count: "exact", head: true })
      .in("kind", ["generate_background", "edit_image"])
      .eq("status", "registered")
    if (pilotErr) {
      return json(
        {
          code: "USAGE_CHECK_FAILED",
          error:
            "Não foi possível validar o limite do piloto agora. Tente novamente.",
        },
        500,
      )
    }
    if ((pilotCount ?? 0) >= cfg.pilotMaxImages) {
      await logUsage(
        admin,
        userId,
        kind,
        "rate_limited",
        prompt.length,
        "pilot_cap_reached",
      )
      return json(
        {
          code: "PILOT_CAP_REACHED",
          error:
            "O limite total do piloto de fundos por IA foi atingido. Fale com o time Goplay.",
        },
        429,
      )
    }
  }

  // ---- 5) Caminho por kind ----
  if (kind === "interpret") {
    // Etapa A: interpretação permanece 100% LOCAL e determinística no
    // frontend — o gateway só registra o uso autenticado.
    await logUsage(admin, userId, "interpret", "registered", prompt.length)
    return json({ code: "REGISTERED", error: null, kind, local: true }, 200)
  }

  // generate_background | edit_image — caminho do provedor (Gemini).
  const apiKey = Deno.env.get("GEMINI_API_KEY") ?? ""
  if (!apiKey) {
    await logUsage(
      admin,
      userId,
      kind,
      "error",
      prompt.length,
      "PROVIDER_NOT_CONFIGURED",
    )
    return json(
      {
        code: "PROVIDER_NOT_CONFIGURED",
        error: "Assistente de IA ainda não configurado.",
      },
      503,
    )
  }

  // PONTO ÚNICO DE CHAMADA PAGA — só executa com flyer_ai_enabled = 1,
  // limite diário > 0 e piloto aberto. Enquanto a Etapa C é preparação,
  // este ponto é INALCANÇÁVEL (a usuária decide a ativação).
  const generated = await generateBackgroundWithGemini(
    apiKey,
    cfg,
    prompt,
    editImageBase64,
  )
  if (!generated.ok) {
    await logUsage(admin, userId, kind, "error", prompt.length, generated.code)
    return json(
      { code: generated.code, error: generated.error },
      generated.retryable ? 502 : 500,
    )
  }

  await logUsage(admin, userId, kind, "registered", prompt.length)
  return json(
    {
      code: "GENERATED",
      kind,
      mime_type: generated.mime,
      // bytes da imagem em base64 — o frontend compõe com o renderizador.
      image_base64: generated.base64,
    },
    200,
  )
})

/** Resultado da chamada ao provedor (interface nomeada — convenção). */
interface ProviderResult {
  ok: boolean
  code: string
  error: string
  retryable: boolean
  base64?: string
  mime?: string
}

function providerError(
  code: string,
  error: string,
  retryable: boolean,
): ProviderResult {
  return { ok: false, code, error, retryable }
}

/** Geração/edição de fundo artístico via Gemini (generateContent REST).
 * SOMENTE o fundo: o prompt de sistema proíbe escudos/logos/textos — a
 * composição final é do renderizador canvas do Goplay, em camadas. */
async function generateBackgroundWithGemini(
  apiKey: string,
  cfg: FlyerAiConfig,
  prompt: string,
  editImageBase64: string | null,
): Promise<ProviderResult> {
  const systemInstruction =
    "Você gera APENAS o fundo artístico de um flyer esportivo: estádio, " +
    "atmosfera, iluminação, texturas e cenário por modalidade. NUNCA desenhe " +
    "escudos, logos, marcas, fotografias de pessoas ou qualquer texto — " +
    "esses elementos entram depois, em camadas, pelo renderizador do app. " +
    "Responda com uma única imagem, sem molduras e sem marca d'água."

  const userText = editImageBase64
    ? `Edite esta imagem de fundo mantendo o estilo: ${prompt}`
    : `Fundo artístico para flyer esportivo: ${prompt}`

  interface RequestPart {
    text?: string
    inline_data?: { mime_type: string data: string }
  }
  const parts: RequestPart[] = []
  if (editImageBase64) {
    parts.push({
      inline_data: { mime_type: "image/png", data: editImageBase64 },
    })
  }
  parts.push({ text: systemInstruction })
  parts.push({ text: userText })

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["IMAGE"],
      imageConfig: {
        aspectRatio: cfg.imageRatio,
        imageSize:
          cfg.imageSize === 4 ? "4K" : cfg.imageSize === 2 ? "2K" : "1K",
      },
    },
  }

  let res: Response
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    )
  } catch {
    return providerError(
      "PROVIDER_NETWORK_ERROR",
      "Falha de rede ao contatar o provedor de imagem.",
      true,
    )
  }

  if (res.status === 429) {
    return providerError(
      "PROVIDER_RATE_LIMITED",
      "O provedor de imagem está saturado. Tente novamente em instantes.",
      true,
    )
  }
  if (res.status === 403 || res.status === 401) {
    // credencial rejeitada pelo provedor — NUNCA loga o valor da chave
    return providerError(
      "PROVIDER_CREDENTIAL_REJECTED",
      "Credencial do provedor rejeitada. Fale com o time Goplay.",
      false,
    )
  }
  if (!res.ok) {
    return providerError(
      "PROVIDER_ERROR",
      "O provedor de imagem não pôde gerar agora. Tente novamente.",
      true,
    )
  }

  interface GeminiPart {
    inlineData?: { mimeType?: string data?: string }
    inline_data?: { mime_type?: string data?: string }
  }
  interface GeminiResponse {
    candidates?: { content?: { parts?: GeminiPart[] } }[]
  }

  let parsed: GeminiResponse
  try {
    parsed = ((await res.json()) as GeminiResponse)
  } catch {
    return providerError(
      "PROVIDER_BAD_RESPONSE",
      "Resposta inesperada do provedor.",
      true,
    )
  }

  const candidateParts = parsed.candidates?.[0]?.content?.parts ?? []
  for (const p of candidateParts) {
    const inline = p.inlineData ?? p.inline_data
    const data = inline?.data
    if (data) {
      return {
        ok: true,
        code: "GENERATED",
        error: "",
        retryable: false,
        base64: data,
        mime: inline?.mimeType ?? inline?.mime_type ?? "image/png",
      }
    }
  }
  return providerError(
    "PROVIDER_NO_IMAGE",
    "O provedor não devolveu imagem. Reformule o pedido e tente de novo.",
    true,
  )
}
