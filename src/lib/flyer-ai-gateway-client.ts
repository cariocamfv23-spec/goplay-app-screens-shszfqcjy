// GOPLAY FLYER AI — ETAPA B: cliente do gateway de IA (frontend).
//
// ÚNICO ponto do frontend que fala com a edge function flyer-ai-gateway.
// A chave do provedor (GEMINI_API_KEY) vive SOMENTE no servidor, como segredo
// da edge function — nada de chave no bundle (este arquivo não contém e não
// lê nenhuma VITE_* de provedor de IA).
//
// CAMINHO PREPARADO, DESATIVADO: FLYER_AI_GATEWAY_ENABLED = false. Enquanto
// estiver em false, NENHUMA chamada de rede parte daqui e o chat do Flyer
// segue 100% local e determinístico (Etapa A, comportamento intacto). Quando
// a Etapa C ligar o caminho (flag aqui E flyer_ai_enabled = 1 no servidor),
// este cliente registra o uso autenticado no gateway — sem simular resultado
// e sem apresentar geração de IA como ativa.
//
// O serviço NUNCA lança: devolve um resultado estruturado {ok, code, error}
// para o chamador decidir (falha de rede/permissão nunca derruba o chat).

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

/** Corpo de erro do gateway (interface nomeada: o formatter achata bloco
 * inline de tipo e quebra o arquivo — convenção do projeto). */
interface GatewayErrorBody {
  code?: string
  error?: string
}

/** Chama a edge function com a sessão Supabase do usuário (JWT no header). */
export async function callFlyerAiGateway(
  kind: FlyerAiGatewayKind,
  prompt: string,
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
        body: JSON.stringify({ kind, prompt: trimmed }),
      },
    )

    let body: GatewayErrorBody = {}
    try {
      body = ((await res.json()) as GatewayErrorBody)
    } catch {
      // corpo não-JSON: cai no mapeamento por status abaixo
    }

    if (res.ok) {
      return { ok: true, code: body.code }
    }
    return {
      ok: false,
      code: body.code ?? `HTTP_${res.status}`,
      error:
        body.error ??
        "O assistente não pôde registrar este comando agora. A criação local continua funcionando.",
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
