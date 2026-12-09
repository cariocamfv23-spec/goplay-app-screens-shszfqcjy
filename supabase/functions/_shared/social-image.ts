// Arena Go 3.10.2 — fix definitivo do enriquecimento de imagens (og:image).
//
// Estado antes desta rodada (comprovado por db_query):
//   - 701 artigos published; 19 SEM image_url (18 ESPN + 1 Sky Sports);
//   - backfill-images anterior rodou (scanned 84, imagesFound 44) mas os 19
//     published ficaram — dois motivos provados no código:
//     (a) o select do backfill só pega image_url IS NULL, e os 19 estão com
//         STRING VAZIA (não NULL) — invisíveis para o backfill;
//     (b) fetchArticleHtmlDetailed (novo, 3.10.1) estava sem o bloco que lê
//         o body (return vazio no fim do try) e fetchOgImage ainda chamava a
//         função ANTIGA — og:image nunca era extraído.
//   - o arquivo chegou a esta rodada com blocos residuais de "=======" de
//     patches anteriores — reescrito por inteiro (seção social-image).
//
// Regras mantidas (convenções do projeto):
//   - interfaces nomeadas multilinha (formatter-proof);
//   - nunca baixar/rehospedar a imagem — só gravar a URL e servir via proxy;
//   - falha tolerada: se a página não responder, gravar sem imagem
//     (fallback premium do NewsArticleImage continua existindo).
//
// O resto do ingest-news (ingestão, dedupe, classificação editorial, modos
// reclassify/stats) fica no index.ts — este módulo só tem o pipeline de
// descoberta de imagem social.

// Tamanho máximo de HTML lido da página do artigo — as meta tags ficam no
// <head>; ESPN/UOL têm <head> pesado e og:image pode ficar além dos 64KB.
const MAX_HTML_BYTES = 262144

// Tamanho mínimo de imagem válida — evita gravar pixel de rastreamento.
export const MIN_IMAGE_BYTES = 10 * 1024

interface PageFetchResult {
  html: string | null
  status: number
}

export interface SocialImageLookupResult {
  imageUrl: string | null
  pageStatus: number
  reason: "sem-source-url" | "pagina-indisponivel" | "og-image-ausente" | "logo-descartada" | "validacao-falhou" | "ok"
}

// Arena Go 3.11 — heurística anti-logo: URLs que são logo genérica da fonte /
// placeholder de compartilhamento, não foto editorial. Caso real comprovado no
// banco: conteudo.imguol.com.br/c/_layout/v3/logo-30-anos/share-30-anos.png
// (22 artigos UOL), ge.globo preview-share-min.png (25) e
// logo-folha-facebook.jpg (1) — todas limpas via migration
// 20261205200000_arena_purge_logo_images. Falsos positivos avaliados e
// PRESERVADOS: path Drupal "/default/files/" (Agência Brasil) e
// hqdefault.jpg (thumbnail real do YouTube, LINFA) — por isso NÃO existe
// padrão bare "default" nem "share-" genérico aqui.
const LOGO_URL_PATTERNS: RegExp[] = [
  /\/_layout\//i, // pastas de layout da fonte (logos, sprites)
  /logo[-_.]/i, // logo-30-anos, logo-folha-facebook.jpg
  /[-_.]logo\./i, // foo-logo.png
  /placeholder/i,
  /preview-share-/i, // ge.globo preview-share-min.png
  /share-logo/i,
]

export function isGenericLogoUrl(url: string | null | undefined): boolean {
  if (!url) return false
  return LOGO_URL_PATTERNS.some((re) => re.test(url))
}

/** Baixa o começo do HTML da página do artigo com UA de navegador real
 * (alguns CDNs recusam UA de bot) e timeout curto. */
export async function fetchArticleHtmlDetailed(
  pageUrl: string,
): Promise<PageFetchResult> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    })
    clearTimeout(timeoutId)
    if (!res.ok) return { html: null, status: res.status }
    const reader = res.body?.getReader()
    if (!reader) return { html: null, status: res.status }
    const decoder = new TextDecoder()
    let html = ""
    let received = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      received += value?.length || 0
      html += decoder.decode(value, { stream: true })
      if (received > MAX_HTML_BYTES) break
    }
    reader.cancel().catch(() => {})
    return { html, status: res.status }
  } catch {
    return { html: null, status: 0 }
  }
}

/** Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
 * twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl. */
export function extractSocialImageFromHtml(
  html: string,
  pageUrl: string,
): string | null {
  const ogMatch =
    html.match(
      /<meta\b[^>]*property=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)["']/i,
    ) ||
    html.match(
      /<meta\b[^>]*content=["']([^"']+)["'][^>]*property=["']og:image(?::secure_url)?["']/i,
    ) ||
    html.match(
      /<meta\b[^>]*name=["']twitter:image(?::src)?["'][^>]*content=["']([^"']+)["']/i,
    ) ||
    html.match(
      /<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']twitter:image(?::src)?["']/i,
    )
  // FOOD SPORT F3.1: fallback WordPress — fontes cujas páginas não emitem
  // og:image/twitter:image (caso CFN) publicam a imagem ilustrativa oficial
  // como a primeira <img> em /wp-content/uploads/. Metadado padrão da própria
  // página publicada pela fonte, não scraping de conteúdo. Sem fallback
  // válido, devolve null (artigo gravado sem imagem, como hoje).
  const raw = (
    ogMatch
      ? ogMatch[1]
      : (html.match(
          /<img\b[^>]*src=["']([^"']*\/wp-content\/uploads\/[^"']+\.(?:jpe?g|png|webp|gif))["']/i,
        )?.[1] ?? "")
  )
    .trim()
    .replace(/&amp;/g, "&")
  if (!raw || /^(data|blob|javascript):/i.test(raw)) return null
  if (!/^https?:\/\//i.test(raw)) {
    try {
      return new URL(raw, pageUrl).toString()
    } catch {
      return null
    }
  }
  return raw
}

/** Valida a imagem antes de gravar em image_url: content-type image/* e
 * pelo menos MIN_IMAGE_BYTES. Evita placeholders e pixels de rastreamento. */
export async function validateImageUrl(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false
    }
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    let res: Response
    try {
      // HEAD primeiro (barato); CDNs que recusam HEAD caem no GET range.
      res = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
        },
        redirect: "follow",
      })
    } finally {
      clearTimeout(timeoutId)
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase()
    const contentLength = parseInt(res.headers.get("content-length") || "0", 10)
    if (res.ok && contentType.startsWith("image/")) {
      // Sem content-length (chunked): aceita — o proxy revalida na exibição.
      if (!contentLength || contentLength >= MIN_IMAGE_BYTES) return true
      return false
    }
    if (res.status === 405 || res.status === 501) {
      // HEAD não suportado: GET range só para checar content-type.
      const gController = new AbortController()
      const gTimeout = setTimeout(() => gController.abort(), 8000)
      try {
        const g = await fetch(url, {
          method: "GET",
          headers: { Range: "bytes=0-1023" },
          signal: gController.signal,
          redirect: "follow",
        })
        const gType = (g.headers.get("content-type") || "").toLowerCase()
        return g.ok && gType.startsWith("image/")
      } finally {
        clearTimeout(gTimeout)
      }
    }
    return false
  } catch {
    return false
  }
}

/**
 * Pipeline completo de UM artigo: página original → og:image/twitter:image →
 * validação. NÃO lança — devolve reason para o backfill reportar por artigo.
 */
export async function resolveSocialImage(
  sourceUrl: string | null,
): Promise<SocialImageLookupResult> {
  if (!sourceUrl || !sourceUrl.trim()) {
    return { imageUrl: null, pageStatus: 0, reason: "sem-source-url" }
  }
  const page = await fetchArticleHtmlDetailed(sourceUrl.trim())
  if (!page.html) {
    return {
      imageUrl: null,
      pageStatus: page.status,
      reason: "pagina-indisponivel",
    }
  }
  const imageUrl = extractSocialImageFromHtml(page.html, sourceUrl.trim())
  if (!imageUrl) {
    return {
      imageUrl: null,
      pageStatus: page.status,
      reason: "og-image-ausente",
    }
  }
  // Arena Go 3.11: og:image que na verdade é a logo de compartilhamento da
  // fonte é descartada — artigo nasce sem imagem e cai no acervo por
  // modalidade (NewsArticleImage), nunca mostra logo genérica no card.
  if (isGenericLogoUrl(imageUrl)) {
    return {
      imageUrl: null,
      pageStatus: page.status,
      reason: "logo-descartada",
    }
  }
  const ok = await validateImageUrl(imageUrl)
  if (!ok) {
    return {
      imageUrl: null,
      pageStatus: page.status,
      reason: "validacao-falhou",
    }
  }
  return { imageUrl, pageStatus: page.status, reason: "ok" }
}
