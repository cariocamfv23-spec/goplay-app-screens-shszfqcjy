type Json = string | number | boolean | null | { [k: string]: Json } | Json[]

const jsonHeaders = { "Content-Type": "application/json" }

function json(status: number, body: Json) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders })
}

/** 401 para qualquer requisição sem sessão válida (comportamento observado
 * na rota ao vivo). Nunca loga o JWT nem o payload do usuário. */
function unauthorized(code: string, message: string) {
  return json(401, { code, error: message })
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: { ...jsonHeaders, "Access-Control-Allow-Origin": "*" },
    })
  }

  // 1) Autenticação vem ANTES do método: qualquer requisição sem sessão
  //    responde 401 (comportamento observado na rota ao vivo).
  const authHeader = req.headers.get("Authorization") ?? ""
  if (!authHeader.startsWith("Bearer ")) {
    return unauthorized(
      "UNAUTHORIZED_NO_HEADER",
      "Faça login no Goplay para usar o assistente do Criar Flyer.",
    )
  }
  const token = authHeader.replace(/^Bearer\s+/i, "").trim()
  if (token === "anon") {
    return unauthorized(
      "UNAUTHORIZED_ANON",
      "Faça login no Goplay para usar o assistente do Criar Flyer.",
    )
  }
  try {
    const { data, error } = await getAuthUser(token)
    if (error || !data?.user) {
      return unauthorized(
        "UNAUTHORIZED",
        "Sessão inválida. Faça login novamente no Goplay.",
      )
    }
  } catch {
    return unauthorized(
      "UNAUTHORIZED",
      "Sessão inválida. Faça login novamente no Goplay.",
    )
  }

  // 2) Payload: tamanho e tipo, sem logar conteúdo
  let payload: { kind?: string prompt?: string }
  try {
    payload = await req.json()
  } catch {
    return json(400, { code: "BAD_JSON", error: "Payload inválido." })
  }
  if (
    payload &&
    typeof payload === "object" &&
    typeof payload.prompt === "string"
  ) {
    if (payload.prompt.length > 2_000) {
      return json(400, { code: "PROMPT_TOO_LONG", error: "Texto muito longo." })
    }
  }

  // 3) POST válido: geração desativada nesta rodada (nenhum fetch pago).
  //    Quando a flag/secret existirem, o caminho do provedor entra aqui.
  if (req.method !== "POST") {
    return json(405, { code: "METHOD_NOT_ALLOWED", error: "Use POST." })
  }
  return json(503, {
    code: "PROVIDER_NOT_CONFIGURED",
    error: "Assistente de IA ainda não configurado.",
  })
})

async function getAuthUser(token: string) {
  const url = `${Deno.env.get("SUPABASE_URL")}/auth/v1/user`
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    },
  })
  if (!res.ok) return { data: { user: null }, error: new Error("auth") }
  return { data: await res.json(), error: null }
}
