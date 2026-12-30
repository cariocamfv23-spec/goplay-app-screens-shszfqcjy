// GOPLAY FLYER AI — ETAPA B + C: cliente do gateway de IA (frontend).
//
// ÚNICO ponto do frontend que fala com a edge function flyer-ai-gateway.
// A chave do provedor (GEMINI_API_KEY) vive SOMENTE no servidor, como segredo
// da edge function — nada de chave no bundle (este arquivo não contém e não
// lê nenhuma VITE_* de provedor de IA).
//
// CAMINHO PREPARADO, DESATIVADO: FLYER_AI_GATEWAY_ENABLED = false. Enquanto
// estiver em false, NENHUMA chamada de rede parte daqui e o chat do Flyer
// segue 100% local e determinístico (Etapa A, comportamento intacto). Quando
// a rodada de ativação ligar o caminho (flag aqui E flyer_ai_enabled = 1 no
// servidor, com GEMINI_API_KEY cadastrada), geração e edição passam a fluir —
// sem simular resultado e sem apresentar geração de IA como ativa.
//
// O serviço NUNCA lança: devolve um resultado estruturado {ok, code, error}
// para o chamador decidir (falha de rede/permissão nunca derruba o chat).

import { z } from "zod"
import { supabase } from "@/lib/supabase/client"

/** Interruptor do caminho do gateway no frontend. false = zero rede. */
export const FLYER_AI_GATEWAY_ENABLED = false

export type FlyerAiGatewayKind = "interpret" | "generate_background" | "edit_image"

export interface FlyerAiGatewayResult {
  ok: boolean
  /** Código estável devolvido pelo gateway (ou do próprio cliente). */
  code?: string
  /** Mensagem pronta para exibição, em PT-BR, honesta sobre o estado. */
  error?: string
}

const GATEWAY_TIMEOUT_MS = 15_000
const MAX_PROMPT_LENGTH = 2_000
/** ETAPA C: limite do anexo de referência (base64) para edição de imagem —
 * coerente com o limite do editor local (5MB). */
const MAX_REFERENCE_B64_LENGTH = 6_800_000

/** Resposta ok do gateway para geração/edição de imagem. Validada com zod
 * (dados do gateway nunca são confiáveis: sempre safeParse). */
const GatewayImageBodySchema = z.object({
  code: z.string().optional(),
  kind: z.string().optional(),
  image: z
    .object({
      mimeType: z.string().regex(/^image\/(png|jpeg|webp)$/),
      base64: z.string().min(1),
    })
    .optional(),
  usage: z
    .object({
      generatedToday: z.number().int().nonnegative().optional(),
      dailyLimit: z.number().int().nonnegative().optional(),
    })
    .optional(),
})

/** Resultado de geração/edição de fundo — imagem em data URL pronta para o
 * renderizador (designData.customImage), uso para feedback de limite. */
export interface FlyerAiBackgroundResult {
  ok: boolean
  code?: string
  imageDataUrl?: string
  usage?: {
    generatedToday?: number
    dailyLimit?: number
  }
  error?: string
}

/** Descrição do comando de fundo montada no painel do chat, enviada ao
 * gateway. Interface nomeada (convenção: formatter achata inline). */
export interface FlyerBackgroundRequest {
  /** PT-BR: atmosfera, cenário, iluminação pedidas pela pessoa. */
  prompt: string
  /** Referência opcional anexada (data URL ≤5MB) para edição. */
  referenceDataUrl?: string | null
}

/** Corpo de erro do gateway (interface nomeada: o formatter achata bloco
 * inline de tipo e quebra o arquivo — convenção do projeto). */
interface GatewayErrorBody {
  code?: string
  error?: string
}

/** Chama a edge function com a sessão Supabase do usuário (JWT no header).
 * `referenceBase64` (opcional) vai só em edit_image — imagem a editar. */
export async function callFlyerAiGateway(
  kind: FlyerAiGatewayKind,
  prompt: string,
  referenceBase64?: string,
): Promise<FlyerAiGatewayResult> {
  const trimmed = prompt.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_PROMPT_LENGTH) {
    return {
      ok: false,
      code: "INVALID_PROMPT",
      error: "Comando vazio ou longo demais para o assistente.",
    }
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()
  const token = session?.access_token
  if (!token) {
    return {
      ok: false,
      code: "NO_SESSION",
      error: "Entre na sua conta para usar os recursos do assistente.",
    }
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS)
  try {
    const body: Record<string, string> = { kind, prompt: trimmed }
    if (kind === "edit_image" && referenceBase64) {
      body.reference_base64 = referenceBase64
    }
    const res = await fetch(
      `${supabase.supabaseUrl}/functions/v1/flyer-ai-gateway`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: supabase.supabaseKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    )

    if (!res.ok) {
      let errorBody: GatewayErrorBody = {}
      try {
        errorBody = ((await res.json()) as GatewayErrorBody)
      } catch {
        // corpo não-JSON: cai no mapeamento por status abaixo
      }
      return {
        ok: false,
        code: errorBody.code ?? `HTTP_${res.status}`,
        error:
          errorBody.error ??
          "O assistente não pôde registrar este comando agora. A criação local continua funcionando.",
      }
    }

    if (kind === "interpret") {
      return { ok: true }
    }

    // generate_background / edit_image: resposta com imagem validada por zod.
    const parsed = GatewayImageBodySchema.safeParse(await res.json())
    if (!parsed.success || !parsed.data.image) {
      return {
        ok: false,
        code: "BAD_RESPONSE",
        error:
          "O assistente devolveu uma resposta inesperada. A criação local continua funcionando.",
      }
    }
    return {
      ok: true,
      code: parsed.data.code,
      image: parsed.data.image,
      usage: parsed.data.usage,
    }
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === "AbortError"
    return {
      ok: false,
      code: aborted ? "TIMEOUT" : "NETWORK_ERROR",
      error: aborted
        ? "O assistente demorou demais para responder. Tente de novo."
        : "Sem conexão com o assistente. A criação local continua funcionando.",
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

/** Registro fire-and-forget de uso ("interpret" já resolvido localmente).
 * Falha é silenciosa e nunca afeta o chat — o gateway também nunca derruba
 * a resposta por causa de log. */
export function registerFlyerAiLocalInterpret(prompt: string): void {
  void callFlyerAiGateway("interpret", prompt).catch(() => {
    // silencioso por construção: log de uso é best-effort
  })
}

// --- ETAPA C: geração de fundo artístico e edição de imagem -------------------
//
// ARQUITETURA: a IA gera SOMENTE o fundo (estádio, atmosfera, iluminação,
// textura). Escudos, logos, textos, data/hora/local, patrocinadores e a
// composição final continuam no renderizador canvas do Goplay
// (src/lib/flyer-render.ts) em camadas independentes — a IA NUNCA redesenha
// escudo/logo oficial. A edição determinística da Etapa A permanece para
// tudo que não exige imagem nova.
//
// Enquanto FLYER_AI_GATEWAY_ENABLED = false, estas funções nem saem daqui:
// devolvem AI_DISABLED e a UI NUNCA apresenta um resultado fake (o chat diz,
// honestamente, que o recurso está desativado).

function base64ToDataUrl(mimeType: string, base64: string): string {
  return `data:${mimeType};base64,${base64}`
}

function disabledResult(): FlyerAiBackgroundResult {
  return {
    ok: false,
    code: "AI_DISABLED",
    error:
      "A geração de fundo por IA ainda não está ativa neste app. O assistente de criação local continua funcionando normalmente.",
  }
}

/** Gera um fundo artístico por IA (kind=generate_background). SEM referência.
 * Requer flag ligada no cliente E no gateway (flyer_ai_enabled=1 + segredo). */
export async function generateFlyerBackground(
  request: FlyerBackgroundRequest,
): Promise<FlyerAiBackgroundResult> {
  if (!FLYER_AI_GATEWAY_ENABLED) return disabledResult()
  const trimmed = request.prompt.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_PROMPT_LENGTH) {
    return {
      ok: false,
      code: "INVALID_PROMPT",
      error: "Descreva o fundo em até 2.000 caracteres.",
    }
  }
  const result = await callFlyerAiGateway("generate_background", trimmed)
  return mapImageResult(result)
}

/** Edita um fundo já gerado por conversa (kind=edit_image), levando a imagem
 * base gerada antes (nunca escudo/logo oficial — esses ficam no canvas). */
export async function editFlyerBackground(
  request: FlyerBackgroundRequest,
): Promise<FlyerAiBackgroundResult> {
  if (!FLYER_AI_GATEWAY_ENABLED) return disabledResult()
  const trimmed = request.prompt.trim()
  const reference = request.referenceDataUrl?.trim() ?? ""
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_PROMPT_LENGTH ||
    reference.length === 0 ||
    reference.length > MAX_REFERENCE_B64_LENGTH
  ) {
    return {
      ok: false,
      code: "INVALID_PROMPT",
      error:
        "Para editar, descreva a alteração e anexe a imagem gerada (até 5MB).",
    }
  }
  const result = await callFlyerAiGateway("edit_image", trimmed, reference)
  return mapImageResult(result)
}

function mapImageResult(result: FlyerAiGatewayResult): FlyerAiBackgroundResult {
  if (!result.ok) {
    return { ok: false, code: result.code, error: result.error }
  }
  if (!result.image) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      error: "O assistente não devolveu imagem. A criação local continua.",
    }
  }
  return {
    ok: true,
    code: result.code,
    imageDataUrl: base64ToDataUrl(result.image.mimeType, result.image.base64),
    usage: result.usage,
  }
}
