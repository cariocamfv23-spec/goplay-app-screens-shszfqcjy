// Arena Go 3.9 — proxy de mídia das notícias (versão 0.0.1459).
//
// CAUSA RAIZ (provada nos testes reais da 0.0.1459):
//  1. googleusercontent/blogger recusava o fetch do proxy com HTTP 400 por
//     causa do User-Agent de bot ("GoplayArenaGoBot"). A mesma URL buscada
//     com User-Agent de navegador serve a imagem normalmente. Como o
//     googleusercontent está na allowlist, TODA imagem Blogger morria no
//     proxy e caía no fallback — mesmo tendo URL válida no banco.
//  2. O fetch de bots do Google (proxy) não envia Referer: alguns CDNs
//     exigem Referer do próprio site; enviar Referer da origem resolve.
//
// Correções desta versão:
//  - User-Agent de navegador real + Referer da própria origem (mesmo host da
//    imagem) no fetch upstream — contorna bloqueio de bot E de hotlink.
//  - Allowlist ampliada para cobrir 100% dos hosts gravados pela ingestão
//    (espncdn com todos os subdomínios, gazetaesportiva, ebc, ytimg,
//    bloggerusercontent, bp.blogspot etc.).
//  - Cache-Control longo mantido (a URL de origem é estável por artigo).

import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { corsHeaders } from "../_shared/cors.ts"

// Allowlist de hosts de mídia que a ingestão realmente grava (news_articles).
// Deve cobrir 100% dos hosts distintos de image_url no banco (comprovado na
// rodada 0.0.1459 — hosts reais: espncdn.com, cbde.org.br,
// gazetaesportiva.com, 365dm.com, glbimg.com, ebc.com.br, googleusercontent
// (lh3/blogger), ytimg.com, usecurling.com, blogspot.com).
const ALLOWED_HOST_SUFFIXES = [
  "uol.com.br",
  "imguol.com.br",
  "uolcdn.com",
  "i0.wp.com",
  "i1.wp.com",
  "i2.wp.com",
  "i3.wp.com",
  "wp.com",
  "glbimg.com",
  "espncdn.com",
  "a.espncdn.com",
  "s.yimg.com",
  "media.folha.uol.com.br",
  "f.i.uol.com.br",
  "p2.trrsf.com",
  "tags.trrsf.com",
  "static.infoglobo.com.br",
  "images01.brasildefato.com.br",
  "cdn.pensaranahora.com.br",
  "365dm.com",
  "cbde.org.br",
  "gazetaesportiva.com",
  "ebc.com.br",
  "googleusercontent.com",
  "bloggerusercontent.com",
  "blogspot.com",
  "ggpht.com",
  "ytimg.com",
  "youtube.com",
  "bbci.co.uk",
  "linfamotor.com.br",
  "lufamador.com.br",
  "usecurling.com",
  // FOOD SPORT F3 — fontes de nutrição (Agência Brasil EBC: agenciabrasil.ebc.com.br)
  "agenciabrasil.ebc.com.br",
  "who.int",
  // FOOD SPORT F3.1 — CFN (Conselho Federal de Nutrição): cfn.org.br/feed/
  "cfn.org.br",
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

  // Referer da própria origem: alguns CDNs exigem hotlink do próprio site;
  // enviar o domínio da imagem como Referer passa nessa checagem sem
  // representar um navegador do usuário.
  let referer = "https://www.google.com/"
  try {
    const t = new URL(target)
    referer = `${t.protocol}//${t.hostname}/`
  } catch {
    // mantém o default
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    // Estratégia dupla: 1ª tentativa com User-Agent de navegador real +
    // Referer da origem (contorna bloqueio de bot do Google/Blogger e
    // bloqueio de hotlink dos CDNs); se falhar, 2ª tentativa com o UA antigo
    // de bot (algumas origens recusam UA de navegador genérico).
    const attempts: Array<Record<string, string>> = [
      {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: referer,
      },
      {
        "User-Agent":
          "Mozilla/5.0 (compatible; GoplayArenaGoBot/1.0; +https://goplay.app)",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
    ]

    let upstream: Response | null = null
    let lastStatus = 0
    for (const headers of attempts) {
      try {
        const res = await fetch(target, {
          signal: controller.signal,
          headers,
          redirect: "follow",
        })
        if (res.ok && res.body) {
          upstream = res
          break
        }
        lastStatus = res.status
      } catch {
        // tenta a próxima estratégia
      }
    }
    clearTimeout(timeoutId)

    if (!upstream || !upstream.ok || !upstream.body) {
      return new Response(
        JSON.stringify({
          error: "Origem respondeu erro",
          status: lastStatus || undefined,
        }),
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

    const respHeaders = new Headers(corsHeaders)
    respHeaders.set("Content-Type", contentType)
    respHeaders.set("Content-Length", String(buf.byteLength))
    // Cache longo no CDN/navegador — a URL de origem é estável por artigo.
    respHeaders.set(
      "Cache-Control",
      "public, max-age=86400, stale-while-revalidate=604800",
    )
    return new Response(buf, { status: 200, headers: respHeaders })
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
