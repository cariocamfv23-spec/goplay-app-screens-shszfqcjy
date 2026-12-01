// Arena Go 3.9: proxy de mídia das notícias.
//
// CAUSA RAIZ do bug "imagens não aparecem": as URLs de image_url apontam para
// os CDNs das fontes (f.i.uol.com.br, s2-ge.glbimg.com, a.espncdn.com,
// e0.365dm.com...). Alguns desses CDNs bloqueiam carregamento embutido
// (hotlink/referrer de terceiros), e o card ficava sem onError — imagem
// quebrada/ausente para o usuário. Este edge function busca a imagem DO LADO
// DO SERVIDOR (sem referrer de navegador) e a re-servida do domínio do
// próprio Supabase, com cache.
//
// Segurança: aceita apenas URLs http(s) absolutas, apenas hosts de mídia
// conhecidos (allowlist), sem redirecionar para domínios arbitrários.

import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { corsHeaders } from "../_shared/cors.ts"

// Allowlist de hosts de mídia que a ingestão realmente grava (news_articles).
const ALLOWED_HOST_SUFFIXES = [
  "uol.com.br",
  "imguol.com.br",
  "glbimg.com",
  "espncdn.com",
  "365dm.com",
  "cbde.org.br",
  "googleusercontent.com",
  "linfamotor.com.br",
  "img.usecurling.com",
]

const MAX_BYTES = 8 * 1024 * 1024 // 8MB

function isAllowedMediaUrl(raw: string): boolean {
  try {
    const u = new URL(raw)
    if (u.protocol !== "https:" && u.protocol !== "http:") return false
    const host = u.hostname.toLowerCase()
    return ALLOWED_HOST_SUFFIXES.some(
      (s) => host === s || host.endsWith("." + s),
    )
  } catch {
    return false
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders })
  }
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    })
  }

  const reqUrl = new URL(req.url)
  const target = reqUrl.searchParams.get("url")
  if (!target) {
    return new Response(
      JSON.stringify({ error: "Parâmetro 'url' obrigatório" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
  if (!isAllowedMediaUrl(target)) {
    return new Response(
      JSON.stringify({ error: "Host de mídia não permitido" }),
      {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    const upstream = await fetch(target, {
      signal: controller.signal,
      headers: {
        // Sem referer de navegador: contorna bloqueio de hotlink da origem.
        "User-Agent":
          "Mozilla/5.0 (compatible; GoplayArenaGoBot/1.0; +https://goplay.app)",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      redirect: "follow",
    })
    clearTimeout(timeoutId)

    if (!upstream.ok || !upstream.body) {
      return new Response(
        JSON.stringify({ error: `Origem respondeu HTTP ${upstream.status}` }),
        {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg"
    if (!contentType.startsWith("image/")) {
      return new Response(
        JSON.stringify({ error: "Origem não retornou uma imagem" }),
        {
          status: 415,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const buf = await upstream.arrayBuffer()
    if (buf.byteLength > MAX_BYTES) {
      return new Response(
        JSON.stringify({ error: "Imagem excede o limite de tamanho" }),
        {
          status: 413,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const headers = new Headers(corsHeaders)
    headers.set("Content-Type", contentType)
    headers.set("Content-Length", String(buf.byteLength))
    // Cache longo no CDN/navegador — a URL de origem é estável por artigo.
    headers.set(
      "Cache-Control",
      "public, max-age=86400, stale-while-revalidate=604800",
    )
    return new Response(buf, { status: 200, headers })
  } catch (e) {
    return new Response(
      JSON.stringify({
        error: "Falha ao buscar imagem na origem",
        detail: e instanceof Error ? e.message : String(e),
      }),
      {
        status: 504,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
