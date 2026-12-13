import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"
import { classifyEditorial } from "../_shared/editorial-classify.ts"
import { classifyFoodArticle } from "../_shared/food-classify.ts"
import {
  isGenericLogoUrl,
  resolveSocialImage,
} from "../_shared/social-image.ts"

interface RssItem {
  title: string
  link: string
  description: string
  pubDate: string | null
  guid: string | null
  imageUrl: string | null
  author: string | null
}

interface SourceCatMeta {
  cats: string[]
  region: string | null
}

interface SportCategoryClassification {
  sport: ValidSport | "Outros"
  category: ValidCategory | "Geral"
  isRegional: boolean
  regionalScope: string | null
}

interface IngestResult {
  sourceId: string
  sourceName: string
  feedUrl: string
  status: "success" | "error"
  error?: string
  totalParsed: number
  inserted: number
  published: number
  drafted: number
  duplicates: number
  // 3.6.1: erros de INSERT que não são violação de dedupe antes eram só
  // console.warn (invisíveis na resposta). Agora voltam na resposta por fonte
  // para diagnóstico sem precisar de logs.
  insertErrors?: string[]
  // 3.6.1: amostra das linhas que casaram como duplicado (id/fonte/status/data)
  // — torna o dedupe auditável na resposta sem acesso direto ao banco.
  matchedExisting?: Array<{
    id: string
    source_name: string
    status: string
    published_at: string | null
  }>
}

// Modalidades e Categorias suportadas pelo banco
type ValidSport = "Futebol" | "Basquete" | "Vôlei" | "Tênis" | "MMA" | "Lutas" | "Natação" | "Atletismo" | "Judô" | "Automobilismo" | "Ciclismo" | "Skate" | "Surfe" | "Paralímpico" | "Ginástica" | "Handebol" | "eSports" | "Corrida" | "Amador/Várzea" | "Escolar/Universitário" | "Outros"

type ValidCategory = "Futebol" | "Basquete" | "Vôlei" | "Tênis" | "MMA" | "Lutas" | "Natação" | "Atletismo" | "Judô" | "Automobilismo" | "Ciclismo" | "Skate" | "Surfe" | "Paralímpico" | "eSports" | "Corrida" | "Amador/Várzea" | "Escolar/Universitário" | "Geral" | "Outros"

// Arena Go 3.6.4: entidades HTML nomeadas mais comuns nos feeds brasileiros
// (UOL/Folha publicam acentos como &ccedil;&atilde; etc.).
interface HtmlEntityMap {
  [entity: string]: string
}

const HTML_ENTITIES: HtmlEntityMap = {
  aacute: "á",
  Aacute: "Á",
  agrave: "à",
  Agrave: "À",
  acirc: "â",
  Acirc: "Â",
  atilde: "ã",
  Atilde: "Ã",
  aring: "å",
  auml: "ä",
  Auml: "Ä",
  ccedil: "ç",
  Ccedil: "Ç",
  eacute: "é",
  Eacute: "É",
  egrave: "è",
  Egrave: "È",
  ecirc: "ê",
  Ecirc: "Ê",
  euml: "ë",
  iacute: "í",
  Iacute: "Í",
  igrave: "ì",
  icirc: "î",
  oacute: "ó",
  Oacute: "Ó",
  ograve: "ò",
  ocirc: "ô",
  Ocirc: "Ô",
  otilde: "õ",
  Otilde: "Õ",
  ouml: "ö",
  Ouml: "Ö",
  uacute: "ú",
  Uacute: "Ú",
  uuml: "ü",
  Uuml: "Ü",
  ntilde: "ñ",
  Ntilde: "Ñ",
  ordf: "ª",
  ordm: "º",
  szlig: "ß",
  laquo: "«",
  raquo: "»",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  sbquo: "‚",
  bdquo: "„",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  bull: "•",
  middot: "·",
  deg: "°",
  plusmn: "±",
  times: "×",
  divide: "÷",
  copy: "©",
  reg: "®",
  trade: "™",
  euro: "€",
  pound: "£",
  yen: "¥",
  cent: "¢",
  sect: "§",
  para: "¶",
}

function decodeHtmlEntities(input: string): string {
  if (!input) return ""
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ""
    })
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = parseInt(dec, 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ""
    })
    .replace(/&([A-Za-z][A-Za-z0-9]*);/g, (m, name: string) => {
      return HTML_ENTITIES[name] ?? m
    })
}

function stripHtml(input: string): string {
  if (!input) return ""
  // Arena Go 3.7.1: decodificar entidades ANTES de remover tags, em LOOP —
  // summaries que chegam escapados (&lt;div&gt;&lt;br /&gt;...) viram tags
  // reais depois da decodificação; sem a iteração, HTML escapado (simples ou
  // duplo) sobrevivia como texto literal e era gravado no banco.
  let text = input.replace(/<!\[CDATA\[(.*?)\]\]>/gis, "$1")
  for (let i = 0; i < 6; i++) {
    const next = decodeHtmlEntities(text)
      .replace(/&nbsp;/gi, " ")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/<[^>]*>/g, " ")
    if (next === text) break
    text = next
  }
  // Entidades desconhecidas (fora do mapa) não sobrevivem como lixo literal.
  return text
    .replace(/&[a-zA-Z][a-zA-Z0-9]*;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

// Arena Go 3.6.4: rede de segurança — U+FFFD (byte inválido) nunca chega ao
// banco nem à tela. Se após a decodificação correta sobrar algum, remove.
function stripReplacementChars(input: string): string {
  return input ? input.replace(/\uFFFD/g, "") : ""
}

// Arena Go 3.6.4: decodificação correta do feed. Muitas fontes brasileiras
// (UOL, Folha) publicam o XML em ISO-8859-1; decodificar como UTF-8 produz
// U+FFFD ("Cac�"). Lê os BYTES e respeita o encoding declarado no prólogo XML
// ou no header Content-Type; se o UTF-8 falhar (U+FFFD presente), tenta
// windows-1252 antes de desistir.
async function fetchFeedText(feedUrl: string): Promise<string> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 12000)
  let res: Response
  try {
    res = await fetch(feedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Goplay-ArenaGo-Aggregator/1.0 (+https://goplay.app)",
        Accept:
          "application/rss+xml, application/xml, text/xml, application/atom+xml, */*",
      },
    })
  } finally {
    clearTimeout(timeoutId)
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`)
  }
  const buf = await res.arrayBuffer()
  const headSample = new TextDecoder("utf-8", { fatal: false }).decode(
    buf.slice(0, 512),
  )
  const declared = headSample
    .match(/encoding=["']([\w.-]+)["']/i)?.[1]
    ?.toLowerCase()
  const fromHeader = (res.headers.get("content-type") || "")
    .match(/charset=["']?([\w.-]+)/i)?.[1]
    ?.toLowerCase()
  const enc = declared || fromHeader || ""
  if (enc && !/^utf-?8$/.test(enc)) {
    try {
      return new TextDecoder(enc).decode(buf)
    } catch {
      // codec indisponível no runtime: cai no caminho utf-8 abaixo
    }
  }
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buf)
  if (utf8.includes("\uFFFD")) {
    try {
      return new TextDecoder("windows-1252").decode(buf)
    } catch {
      return utf8
    }
  }
  return utf8
}

// Normalização para casar artigo salvo com item do feed (sem acento/pontuação)
function normalizeForMatch(title: string): string {
  return (title || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

// Arena Go 3.9 (0.0.1459): promoção de MINIATURA para tamanho grande.
// A ingestão gravava a thumbnail do feed como image_url — Blogger
// `.../s72-c/...` (72px, causa da distorção do print 3 no A54) e YouTube
// `.../default.jpg` (120×90, fora da allowlist). A própria origem serve o
// tamanho grande na MESMA URL trocando o segmento de tamanho — promover na
// ingestão corrige novos artigos e o backfill; a UI (NewsArticleImage)
// promove os antigos em runtime.
function upgradeFeedThumbnail(raw: string | null): string | null {
  if (!raw) return raw
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()
    if (
      host.endsWith("googleusercontent.com") ||
      host.endsWith("blogspot.com") ||
      host.endsWith("ggpht.com")
    ) {
      const m = url.pathname.match(
        /\/(s\d{1,4}(-\w+)*|w\d{1,4}-h\d{1,4}(-\w+)*)\//,
      )
      if (m) {
        const size = parseInt(m[1].replace(/[^\d]/g, ""), 10)
        if (size < 1600) {
          url.pathname = url.pathname.replace(m[0], "/s1600/")
          return url.toString()
        }
      }
      // Formato novo do Blogger/Google Photos (img/a/AVvX...): tamanho APÓS
      // "=" no FIM da URL — ...=s72-w640-h640-c (s72 = escala real de 72px;
      // -w640-h640 = caixa do recorte). Caso LINFA 0.0.1475: a regex de
      // pathname não pegava e a miniatura de 72px era gravada como image_url.
      const suffix = raw.match(/=(s\d{1,4}(?:-[a-z0-9]+)*)$/i)
      if (suffix) {
        const size = parseInt(suffix[1].replace(/[^\d]/g, ""), 10)
        if (size < 1600) return raw.replace(/=[^=]+$/i, "=s1600")
      }
      return raw
    }
    if (host.endsWith("ytimg.com") || host.endsWith("youtube.com")) {
      if (/\/default\.jpg$/i.test(url.pathname)) {
        url.pathname = url.pathname.replace(
          /\/default\.jpg$/i,
          "/hqdefault.jpg",
        )
        return url.toString()
      }
      return raw
    }
    return raw
  } catch {
    return raw
  }
}

// Arena Go 3.9 (0.0.1459): markup "mastigado" — o LINFA gravou resumo
// começando em `div class="page...">` (SEM o `<`: o strip antigo removeu o
// colchete mas deixou o fragmento). Nenhuma passada de strip de tags remove
// isso depois. Detectar e descartar: o card exibe o texto padrão.
function looksLikeChewedMarkup(text: string): boolean {
  if (!text) return false
  return (
    /^[a-z]+[0-9]?\s+[a-z-]+\s*=\s*["']/i.test(text) ||
    /\b(div|span|p|img|br|a)\b\s+[a-z-]+\s*=\s*["'][^"']*["']\s*>/i.test(text)
  )
}

function cleanCanonicalUrl(rawUrl: string): string {
  if (!rawUrl) return ""
  try {
    const parsed = new URL(rawUrl.trim())
    // Remover parâmetros de rastreamento comuns
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
      "cmpid",
    ]
    for (const p of trackingParams) {
      parsed.searchParams.delete(p)
    }
    // Normalizar pathname
    return parsed.toString().replace(/\/+$/, "")
  } catch {
    return rawUrl.trim()
  }
}

// F7.1: variantes de barra final de uma canonical_url para o dedupe.
// Preserva protocolo/domínio/caminho/parâmetros; adiciona/remove apenas a
// barra final do caminho. Retorna 1 variante quando não há caminho além da
// raiz (a raiz "/" não ganha variante sem barra) — evita falsos positivos
// entre artigos diferentes.
function canonicalUrlVariants(url: string): string[] {
  const base = url.trim()
  if (!base) return []
  const without = base.endsWith("/") ? base.slice(0, -1) : base
  const withSlash = base.endsWith("/") ? base : `${base}/`
  const variants = [without, withSlash]
  try {
    const parsed = new URL(base)
    if (parsed.pathname === "/" && base.endsWith("/")) {
      return [base]
    }
  } catch {
    // URL não parseável: mantém as duas variantes textuais (comportamento
    // conservador do casamento textual anterior).
  }
  return Array.from(new Set(variants))
}

// F7.1: gravação determinística — canonical_url SEM barra final (mesma
// normalização do cleanCanonicalUrl para o pathname). Não toca em nada além
// da barra final.
function stripTrailingSlash(url: string): string {
  try {
    const parsed = new URL(url.trim())
    if (parsed.pathname === "/") return parsed.toString()
    return url.trim().replace(/\/+$/, "")
  } catch {
    return url.trim()
  }
}

async function computeDedupeHash(
  canonicalUrl: string,
  title: string,
  sourceName: string,
): Promise<string> {
  // F7.1: normaliza a barra final ANTES do hash — /29284-2 e /29284-2/
  // produzem a MESMA chave de dedupe nas comparações futuras. Hashes já
  // gravados no banco NÃO são reescritos (compatibilidade preservada);
  // os gêmeos históricos continuam casando pela checagem de variantes
  // de canonical_url (canonicalUrlVariants) que roda antes do insert.
  const normalizedUrl = canonicalUrl ? stripTrailingSlash(canonicalUrl) : ""
  const base = normalizedUrl
    ? normalizedUrl.toLowerCase()
    : `${sourceName.toLowerCase()}|${title.toLowerCase().trim()}`
  const data = new TextEncoder().encode(base)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32)
}

// FOOD SPORT F3.1: fórmula do dedupe em SQL (mesma da edge: SHA-256 dos
// primeiros 16 bytes em hex) — usada pela migration que conserta
// source_url/canonical_url relativos dos rascunhos CFN já ingeridos, sem
// violar a constraint única de dedupe_hash.

function classifySportAndCategory(
  title: string,
  summary: string,
): SportCategoryClassification {
  // Arena Go 3.6.4: a decisão de esporte/categoria usa SÓ o texto do artigo.
  // As categorias da FONTE (sport_categories) contaminavam tudo: uma fonte
  // generalista que declara "MMA" fazia até NASCAR sair com selo de MMA.
  const text = `${title} ${summary}`.toLowerCase()

  // Amador e Regional
  const regionalKeywords = [
    "várzea",
    "varzea",
    "amador",
    "amadora",
    "futebol amador",
    "campeonato amador",
    "torneio regional",
    "regional",
    "liga de bairro",
    "clube de bairro",
    "campeonato municipal",
    "municipal",
    "torneio comunitário",
    "comunitario",
    "comunitário",
    "intercolegial",
    "interescolar",
    "escolar",
    "escolinha",
    "universitário",
    "universitario",
    "copa de bairro",
    "futebol 7",
    "fut7",
    "society",
    "soçaite",
    "veteranos",
    "suburbano",
    "pé de cadeira",
    "chuteira de grama",
  ]
  const isRegional = regionalKeywords.some((k) => text.includes(k))
  let regionalScope: string | null = null
  if (isRegional) {
    if (text.includes("várzea") || text.includes("varzea"))
      regionalScope = "Várzea"
    else if (
      text.includes("universitário") ||
      text.includes("universitario") ||
      text.includes("intercolegial") ||
      text.includes("interescolar") ||
      text.includes("escolar") ||
      text.includes("escolinha")
    )
      regionalScope = "Escolar/Universitário"
    else regionalScope = "Esporte Comunitário/Regional"
  }

  // Mapeamento por palavras-chave especializadas
  if (
    text.includes("paralímp") ||
    text.includes("paralimp") ||
    text.includes("paradesporto") ||
    text.includes("cpb ")
  ) {
    return {
      sport: "Paralímpico",
      category: "Paralímpico",
      isRegional,
      regionalScope,
    }
  }

  if (
    text.includes("fórmula 1") ||
    text.includes("formula 1") ||
    text.includes(" f1 ") ||
    text.includes("f1:") ||
    text.includes("stock car") ||
    text.includes("motogp") ||
    text.includes("kart") ||
    text.includes("nascar") ||
    text.includes("autódromo") ||
    text.includes("autodromo") ||
    text.includes("interlagos") ||
    text.includes("grande prêmio") ||
    text.includes("grande premio") ||
    text.includes("porsche cup") ||
    text.includes("automobilismo")
  ) {
    return {
      sport: "Automobilismo",
      category: "Automobilismo",
      isRegional,
      regionalScope,
    }
  }

  if (
    text.includes("ufc") ||
    text.includes("mma") ||
    text.includes("bellator") ||
    text.includes("combate") ||
    text.includes("poatan") ||
    text.includes("octógono") ||
    text.includes("octogono")
  ) {
    return { sport: "MMA", category: "MMA", isRegional, regionalScope }
  }

  if (
    text.includes("judô") ||
    text.includes("judo") ||
    text.includes("jiu-jitsu") ||
    text.includes("boxe") ||
    text.includes("karatê") ||
    text.includes("taekwondo") ||
    text.includes("tatame")
  ) {
    return { sport: "Judô", category: "Judô", isRegional, regionalScope }
  }

  if (
    text.includes("basquete") ||
    text.includes("nba") ||
    text.includes("nbb") ||
    text.includes("lebron") ||
    text.includes("curry") ||
    text.includes("celtics") ||
    text.includes("lakers") ||
    text.includes("euroleague")
  ) {
    return {
      sport: "Basquete",
      category: "Basquete",
      isRegional,
      regionalScope,
    }
  }

  if (
    text.includes("vôlei") ||
    text.includes("volei") ||
    text.includes("superliga") ||
    text.includes("voleibol") ||
    (text.includes("praia") && text.includes("vôlei"))
  ) {
    return { sport: "Vôlei", category: "Vôlei", isRegional, regionalScope }
  }

  if (
    text.includes("tênis") ||
    text.includes("tenis") ||
    text.includes("wimbledon") ||
    text.includes("roland garros") ||
    text.includes("atp") ||
    text.includes("wta") ||
    text.includes("alcaraz") ||
    text.includes("djokovic") ||
    text.includes("sinner") ||
    text.includes("nadal")
  ) {
    return { sport: "Tênis", category: "Tênis", isRegional, regionalScope }
  }

  if (
    text.includes("surfe") ||
    text.includes("surf") ||
    text.includes("wsl") ||
    text.includes("medina") ||
    text.includes("italo ferreira") ||
    text.includes("ondas")
  ) {
    return { sport: "Surfe", category: "Surfe", isRegional, regionalScope }
  }

  if (
    text.includes("skate") ||
    text.includes("street league") ||
    text.includes("rayssa leal")
  ) {
    return { sport: "Skate", category: "Skate", isRegional, regionalScope }
  }

  if (
    text.includes("natação") ||
    text.includes("natacao") ||
    text.includes("piscina") ||
    text.includes("nado")
  ) {
    return { sport: "Natação", category: "Natação", isRegional, regionalScope }
  }

  if (
    text.includes("atletismo") ||
    text.includes("maratona") ||
    text.includes("salto em altura") ||
    text.includes("meia maratona") ||
    text.includes("corrida de rua")
  ) {
    return {
      sport: "Atletismo",
      category: "Atletismo",
      isRegional,
      regionalScope,
    }
  }

  if (
    text.includes("ciclismo") ||
    text.includes("bicicleta") ||
    text.includes("tour de france") ||
    text.includes("mountain bike")
  ) {
    return {
      sport: "Ciclismo",
      category: "Ciclismo",
      isRegional,
      regionalScope,
    }
  }

  if (
    text.includes("esports") ||
    text.includes("e-sports") ||
    text.includes("cblol") ||
    text.includes("cs:go") ||
    text.includes("counter-strike") ||
    text.includes("valorant") ||
    text.includes("dota") ||
    text.includes("league of legends")
  ) {
    return { sport: "eSports", category: "eSports", isRegional, regionalScope }
  }

  if (
    text.includes("futebol") ||
    text.includes("brasileirão") ||
    text.includes("brasileirao") ||
    text.includes("libertadores") ||
    text.includes("copa do brasil") ||
    text.includes("champions") ||
    text.includes("premier league") ||
    text.includes("flamengo") ||
    text.includes("palmeiras") ||
    text.includes("corinthians") ||
    text.includes("santos") ||
    text.includes("são paulo") ||
    text.includes("vasco") ||
    text.includes("grêmio") ||
    text.includes("internacional") ||
    text.includes("cruzeiro") ||
    text.includes("atlético-mg") ||
    text.includes("botafogo") ||
    text.includes("fluminense") ||
    text.includes("gol") ||
    text.includes("zagueiro") ||
    text.includes("lateral") ||
    text.includes("atacante") ||
    text.includes("técnico") ||
    text.includes("treinador")
  ) {
    return {
      sport: isRegional ? "Amador/Várzea" : "Futebol",
      category: isRegional ? "Amador/Várzea" : "Futebol",
      isRegional,
      regionalScope,
    }
  }

  // Fallback F3: texto sem nenhuma palavra-chave esportiva (ex.: feeds de
  // nutrição/saúde). Antes a função retornava undefined e a fonte INTEIRA
  // morria com "Cannot read properties of undefined (reading 'category')"
  // — era o motivo de Agência Brasil — Saúde e OMS nunca ingerirem.
  return {
    sport: "Outros",
    category: "Geral",
    isRegional,
    regionalScope,
  }
}

/* Arena Go 3.10.2: bloco residual de patches anteriores DESATIVADO — os
   helpers de og:image vivem agora em _shared/social-image.ts. Mantido como
   comentário para preservar o histórico; nada daqui é compilado.
// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
export function extractSocialImageFromHtml(
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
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
  if (!ogMatch) return null
  const raw = ogMatch[1].trim().replace(/&amp;/g, "&")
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

async function fetchOgImage(pageUrl: string): Promise<string | null> {
  const html = await fetchArticleHtml(pageUrl)
  if (!html) return null
  return extractSocialImageFromHtml(html, pageUrl)
}

// Arena Go 3.10: validação da imagem antes de gravar em image_url —
// content-type image/* e pelo menos MIN_IMAGE_BYTES (10KB). Evita gravar
// placeholders, pixels de rastreamento e páginas HTML servidas como imagem.
const MIN_IMAGE_BYTES = 10 * 1024

async function validateImageUrl(url: string): Promise<boolean> {
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// 3.10.2: helpers de og:image movidos para supabase/functions/_shared/social-image.ts
// (fonte única; importados no topo deste arquivo).

function parseXmlFeed(xmlText: string): RssItem[] {
=======
  } catch {
    return { html: null, status: 0 }
  }
}

function parseXmlFeed(xmlText: string): RssItem[] {
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
export function extractSocialImageFromHtml(
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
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
  if (!ogMatch) return null
  const raw = ogMatch[1].trim().replace(/&amp;/g, "&")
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

async function fetchOgImage(pageUrl: string): Promise<string | null> {
  const html = await fetchArticleHtml(pageUrl)
  if (!html) return null
  return extractSocialImageFromHtml(html, pageUrl)
}

// Arena Go 3.10: validação da imagem antes de gravar em image_url —
// content-type image/* e pelo menos MIN_IMAGE_BYTES (10KB). Evita gravar
// placeholders, pixels de rastreamento e páginas HTML servidas como imagem.
const MIN_IMAGE_BYTES = 10 * 1024

async function validateImageUrl(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
      return false
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    let res: Response
    try {
      // HEAD primeiro (barato); CDNs que recusam HEAD caem no GET range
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
      // Sem content-length (chunked): aceita — o proxy revalida na exibição
      if (!contentLength || contentLength >= MIN_IMAGE_BYTES) return true
      return false
    }
    if (res.status === 405 || res.status === 501) {
      // HEAD não suportado: GET range de 1 byte só para checar content-type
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

function parseXmlFeed(xmlText: string): RssItem[] {
=======
  } catch {
    return { html: null, status: 0 }
  }
}

function parseXmlFeed(xmlText: string): RssItem[] {
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
export function extractSocialImageFromHtml(
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
export function extractSocialImageFromHtml(
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
=======
  } catch {
    return { html: null, status: 0 }
  }
}

// Extrai a PRIMEIRA imagem social válida
=======

// Extrai a PRIMEIRA imagem social válida (og:image → og:image:secure_url →
// twitter:image) do HTML do artigo. Resolve URLs relativas contra pageUrl.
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
  if (!ogMatch) return null
  const raw = ogMatch[1].trim().replace(/&amp;/g, "&")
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

async function fetchOgImage(pageUrl: string): Promise<string | null> {
  const html = await fetchArticleHtml(pageUrl)
  if (!html) return null
  return extractSocialImageFromHtml(html, pageUrl)
}

// Arena Go 3.10: validação da imagem antes de gravar em image_url —
// content-type image/* e pelo menos MIN_IMAGE_BYTES (10KB). Evita gravar
// placeholders, pixels de rastreamento e páginas HTML servidas como imagem.
const MIN_IMAGE_BYTES = 10 * 1024

async function validateImageUrl(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
      return false
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    let res: Response
    try {
      // HEAD primeiro (barato); CDNs que recusam HEAD caem no GET range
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
      // Sem content-length (chunked): aceita — o proxy revalida na exibição
      if (!contentLength || contentLength >= MIN_IMAGE_BYTES) return true
      return false
    }
    if (res.status === 405 || res.status === 501) {
      // HEAD não suportado: GET range de 1 byte só para checar content-type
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

   fim do bloco residual desativado — o parseXmlFeed real está abaixo. */

// FOOD SPORT F3.1: feeds de fonte institucional (CFN) podem emitir <link>
// RELATIVO (/slug/). Absolutizar contra a URL do feed — sem isso o artigo é
// gravado com source_url/canonical_url relativos: o "Ver fonte original"
// quebra na UI e o resolveSocialImage nunca acha a página (URL inválida).
// Idempotente para feeds que já emitem link absoluto.
function absolutizeLink(link: string, feedUrl: string): string {
  const trimmed = (link || "").trim()
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed
  try {
    return new URL(trimmed, feedUrl).toString()
  } catch {
    return trimmed
  }
}

function parseXmlFeed(xmlText: string, feedUrl?: string): RssItem[] {
  const items: RssItem[] = []

  // Suporte a RSS 2.0 (<item>) e Atom (<entry>)
  const isAtom = xmlText.includes("<feed") && xmlText.includes("<entry")
  const resolveLink = (l: string) => (feedUrl ? absolutizeLink(l, feedUrl) : l)
  const blockRegex = isAtom
    ? /<entry\b[^>]*>(.*?)<\/entry>/gis
    : /<item\b[^>]*>(.*?)<\/item>/gis

  let match: RegExpExecArray | null
  while ((match = blockRegex.exec(xmlText)) !== null) {
    const block = match[1]

    // Title
    const titleMatch = block.match(/<title\b[^>]*>(.*?)<\/title>/is)
    const rawTitle = titleMatch ? titleMatch[1] : ""
    const title = stripHtml(rawTitle)
    if (!title) continue

    // Link
    // Arena Go 3.6.1: em Atom/Blogger, o primeiro <link> de um <entry> pode ser
    // o link de comentários (rel="self"/"replies"). A URL canônica do artigo é
    // o link rel="alternate" (ou sem rel). Sem isso, o LINFA gravava artigos
    // apontando para /feeds/.../comments/default.
    let link = ""
    if (isAtom) {
      const allLinks = block.match(/<link\b[^>]*>/gi) || []
      for (const tag of allLinks) {
        const href = tag.match(/href=["']([^"']+)["']/i)?.[1]
        if (!href) continue
        const rel = tag.match(/rel=["']([^"']+)["']/i)?.[1]?.toLowerCase()
        if (!rel || rel === "alternate") {
          link = href
          break
        }
      }
      // Fallback: primeiro link com href (comportamento antigo)
      if (!link) {
        const atomLink = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i)
        if (atomLink) link = atomLink[1]
      }
    }
    if (!link) {
      const linkMatch = block.match(/<link\b[^>]*>(.*?)<\/link>/is)
      if (linkMatch) link = stripHtml(linkMatch[1])
    }
    // F3.1: absolutizar o link contra a URL do feed (CFN emite link relativo)
    link = resolveLink(link)

    // Description / Summary / Content
    const descMatch =
      block.match(/<description\b[^>]*>(.*?)<\/description>/is) ||
      block.match(/<summary\b[^>]*>(.*?)<\/summary>/is) ||
      block.match(/<content\b[^>]*>(.*?)<\/content>/is)
    const rawDesc = descMatch ? descMatch[1] : ""
    let description = stripHtml(rawDesc)
    // Alguns feeds (ex.: ESPN) publicam <description> com a string literal
    // "null"/"undefined" — tratar como ausente (nunca gravar a string no banco).
    if (/^(null|undefined)$/i.test(description)) {
      description = ""
    }

    // Arena Go 3.9 (0.0.1459): markup mastigado (LINFA: `div class="pag…` sem
    // `<`) — descartar o resumo inteiro (nunca gravar fragmento de tag).
    if (looksLikeChewedMarkup(description)) {
      description = ""
    }

    // Limpar resumos muito longos para modelo agregador ético (máx ~300 chars)
    if (description.length > 320) {
      description = description.slice(0, 317).trim() + "..."
    }

    // PubDate
    const dateMatch =
      block.match(/<pubDate\b[^>]*>(.*?)<\/pubDate>/is) ||
      block.match(/<published\b[^>]*>(.*?)<\/published>/is) ||
      block.match(/<updated\b[^>]*>(.*?)<\/updated>/is) ||
      block.match(/<dc:date\b[^>]*>(.*?)<\/dc:date>/is)
    const pubDate = dateMatch ? stripHtml(dateMatch[1]) : null

    // GUID / ID
    const guidMatch =
      block.match(/<guid\b[^>]*>(.*?)<\/guid>/is) ||
      block.match(/<id\b[^>]*>(.*?)<\/id>/is)
    const guid = guidMatch ? stripHtml(guidMatch[1]) : null

    // Author
    const authorMatch =
      block.match(/<dc:creator\b[^>]*>(.*?)<\/dc:creator>/is) ||
      block.match(/<author\b[^>]*>(.*?)<\/author>/is)
    const author = authorMatch ? stripHtml(authorMatch[1]) : null

    // Imagem: mídia declarada no próprio feed (<enclosure>, <media:content>,
    // <media:thumbnail>, link rel="enclosure" em Atom) OU, na falta dela,
    // a primeira <img> do conteúdo cru do item (FOOD SPORT F3.1: o feed do
    // WordPress do CFN não emite enclosure/media — a imagem ilustrativa oficial
    // da notícia vem como <img> dentro do content:encoded).
    let imageUrl: string | null = null
    const enclosureMatch =
      block.match(
        /<enclosure\b[^>]*url=["']([^"']+)["'][^>]*type=["']image\/[^"']+["']/i,
      ) ||
      block.match(
        /<enclosure\b[^>]*type=["']image\/[^"']+["'][^>]*url=["']([^"']+)["']/i,
      )
    if (enclosureMatch) {
      imageUrl = enclosureMatch[1]
    } else {
      const mediaMatch =
        block.match(/<media:content\b[^>]*url=["']([^"']+)["'][^>]*>/i) ||
        block.match(/<media:thumbnail\b[^>]*url=["']([^"']+)["'][^>]*>/i)
      if (mediaMatch) {
        // Arena Go 3.9: media:thumbnail costuma ser a MENOR variante
        // (ytimg default.jpg 120×90). Preferir a MAIOR thumbnail declarada
        // no item (multiple media:thumbnail por item é o padrão do YouTube).
        const thumbMatches = Array.from(
          block.matchAll(
            /<(?:media:thumbnail|media:content)\b[^>]*url=["']([^"']+)["'][^>]*>/gi,
          ),
        ).map((m) => m[1])
        const best = thumbMatches
          .map((u) => {
            const w = u.match(/[?&]width=(\d+)/i)?.[1]
            const size =
              w ??
              u.match(
                /\/(mqdefault|hqdefault|sddefault|maxresdefault)\.jpg/i,
              )?.[1]
            const rank =
              w != null
                ? parseInt(w, 10)
                : ({
                    mqdefault: 320,
                    hqdefault: 480,
                    sddefault: 640,
                    maxresdefault: 1280,
                  }[(size || "").toLowerCase()] ?? 0)
            return { u, rank }
          })
          .sort((a, b) => b.rank - a.rank)[0]
        // Promover miniatura (default.jpg/s72) para tamanho grande na origem
        imageUrl = upgradeFeedThumbnail(best?.u || mediaMatch[1])
      }
    }
    if (!imageUrl && isAtom) {
      const atomEnclosure =
        block.match(
          /<link\b[^>]*rel=["']enclosure["'][^>]*type=["']image\/[^"']*["'][^>]*href=["']([^"']+)["']/i,
        ) ||
        block.match(
          /<link\b[^>]*rel=["']enclosure["'][^>]*href=["']([^"']+)["'][^>]*type=["']image\/[^"']*["']/i,
        )
      if (atomEnclosure) imageUrl = upgradeFeedThumbnail(atomEnclosure[1])
    }
    // FOOD SPORT F3.1: sem enclosure/media no feed → primeira <img> do bloco
    // cru (content:encoded). Extrai do HTML ORIGINAL (antes do strip), pula
    // lixo conhecido (gravatar/emoji/favicon) e absolutiza contra o feed —
    // o CFN emite caminhos relativos tanto no <link> quanto nas imagens.
    if (!imageUrl) {
      const imgMatch = block.match(/<img\b[^>]*src=["']([^"']+)["']/i)
      if (imgMatch) {
        const rawImg = imgMatch[1].trim().replace(/&amp;/g, "&")
        const junk =
          /^(data|blob|javascript):/i.test(rawImg) ||
          /gravatar|\/emoji\/|smilies|favicon/i.test(rawImg)
        if (rawImg && !junk) {
          const absImg = resolveLink(rawImg)
          if (absImg && !isGenericLogoUrl(absImg)) {
            imageUrl = absImg
          }
        }
      }
    }
    // Arena Go 3.9: qualquer imageUrl vinda de feed também passa pela promoção
    // (Blogger s72 do LINFA) — idempotente para URLs já grandes.
    if (imageUrl) imageUrl = upgradeFeedThumbnail(imageUrl)
    // Arena Go 3.11: logo genérica/placeholder de compartilhamento vindo do
    // feed é descartada — artigo nasce sem imagem e cai no acervo por
    // modalidade (mesma heurística do social-image.ts).
    if (imageUrl && isGenericLogoUrl(imageUrl)) imageUrl = null

    items.push({
      title,
      link: cleanCanonicalUrl(link),
      description,
      pubDate,
      guid,
      imageUrl,
      author,
    })
  }

  return items
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    if (req.method !== "POST" && req.method !== "GET") {
      return new Response(
        JSON.stringify({
          error: "Method not allowed",
          code: "method_not_allowed",
        }),
        {
          status: 405,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({
          error: "Supabase não configurado.",
          code: "env_missing",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Autenticação: aceita service_role_key direto OU token de admin autenticado OU chamada cron
    let triggeredBy = "cron"
    const authHeader =
      req.headers.get("Authorization") || req.headers.get("authorization")

    if (authHeader) {
      const token = authHeader.replace(/^Bearer\s+/i, "").trim()
      // Se for a própria service role key
      if (token === serviceRoleKey) {
        triggeredBy = "service_role"
      } else {
        // Verificar se usuário é admin
        const authClient = createClient(supabaseUrl, anonKey || serviceRoleKey)
        const {
          data: { user },
        } = await authClient.auth.getUser(token)
        if (user) {
          const adminCheck = createClient(supabaseUrl, serviceRoleKey)
          const { data: isAdmin } = await adminCheck.rpc(
            "is_current_user_admin",
          )
          // Também checar diretamente tabela admin_users
          const { data: adminRow } = await adminCheck
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle()

          const { data: profileRow } = await adminCheck
            .from("profiles")
            .select("is_admin")
            .eq("id", user.id)
            .maybeSingle()

          if (!isAdmin && !adminRow && !profileRow?.is_admin) {
            return new Response(
              JSON.stringify({
                error: "Acesso restrito a administradores.",
                code: "forbidden",
              }),
              {
                status: 403,
                headers: { "Content-Type": "application/json", ...corsHeaders },
              },
            )
          }
          triggeredBy = `manual:${user.id}`
        }
      }
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    // Arena Go 3.5-C: modo reclassify — reclassifica em lote os artigos existentes
    // (área/gênero/nível/etc.) com o classificador editorial, sem tocar no conteúdo.
    let reclassify = false
    // mode via query string (permite disparo por GET/cron) ou corpo JSON
    let modeParam: string | null = null
    try {
      modeParam = new URL(req.url).searchParams.get("mode")
    } catch {
      modeParam = null
    }
    try {
      const body = (await req.json()) as { mode?: string } | null
      if (body && body.mode === "reclassify") reclassify = true
    } catch {
      // corpo vazio/inválido = ingestão normal
    }
    if (modeParam === "reclassify") reclassify = true
    const statsMode = modeParam === "stats"

    // Modo stats: apenas contagens agregadas de classificação/ingestão (diagnóstico,
    // sem escrita). Usado pelo painel admin e pela auditoria da rodada 0.0.1403.
    if (statsMode) {
      // 3.6.4: stats estendido — além de byArea, retorna byLevel, contagem de
      // artigos sem imagem e busca opcional ?q= (título/resumo) com até 10
      // resultados por artigo { title, source_name, area, level, sem_imagem }.
      // Somente leitura; usado para comprovar reclassify/backfill sem acesso
      // direto ao banco.
      const qParam =
        new URL(req.url).searchParams.get("q")?.trim().toLowerCase() || null
      const {
        data: statRows,
        count: totalCount,
        error: totalErr,
      } = await adminClient
        .from("news_articles")
        .select("id, title, summary, source_name, area, level, image_url", {
          count: "exact",
          head: false,
        })
      if (totalErr) {
        return new Response(
          JSON.stringify({ success: false, error: totalErr.message }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }
      const areaTally = new Map<string, number>()
      const levelTally = new Map<string, number>()
      // Interface nomeada multilinha — o formatador da plataforma remove ';' de
      // tipos inline de 1 linha (padrão do projeto: nunca ';' inline).
      interface SourceTallyEntry {
        total: number
        semImagem: number
      }
      const sourceTally = new Map<string, SourceTallyEntry>()
      let semImagem = 0
      const matches: Array<{
        title: string
        source_name: string
        area: string | null
        level: string | null
        sem_imagem: boolean
      }> = []
      for (const row of statRows || []) {
        const areaKey = row.area || "A classificar"
        areaTally.set(areaKey, (areaTally.get(areaKey) || 0) + 1)
        const levelKey = row.level || "Não informado"
        levelTally.set(levelKey, (levelTally.get(levelKey) || 0) + 1)
        if (!row.image_url) semImagem++
        const srcKey = row.source_name || "Sem fonte"
        const srcStat = sourceTally.get(srcKey) || { total: 0, semImagem: 0 }
        srcStat.total++
        if (!row.image_url) srcStat.semImagem++
        sourceTally.set(srcKey, srcStat)
        if (qParam) {
          const haystack =
            `${row.title || ""} ${row.summary || ""}`.toLowerCase()
          if (haystack.includes(qParam) && matches.length < 10) {
            matches.push({
              title: row.title || "",
              source_name: row.source_name || "",
              area: row.area ?? null,
              level: row.level ?? null,
              sem_imagem: !row.image_url,
            })
          }
        }
      }
      return new Response(
        JSON.stringify({
          success: true,
          mode: "stats",
          total: totalCount ?? (statRows || []).length,
          byArea: Object.fromEntries(areaTally),
          byLevel: Object.fromEntries(levelTally),
          semImagem,
          bySource: Object.fromEntries(sourceTally),
          matches: qParam ? matches : undefined,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Arena Go 3.6.1: modo backfill-images — preenche image_url de artigos já
    // importados que ficaram sem imagem. Idempotente: só atinge artigos com
    // image_url nula e NUNCA inventa imagem — usa exclusivamente o que a fonte
    // publica (feed RSS: media:content/media:thumbnail/enclosure; página do
    // artigo: og:image/twitter:image via meta tags). Fontes que não fornecem
    // imagem em lugar nenhum (ex.: ESPN RSS) permanecem sem imagem.
    // Arena Go 3.6.4: modo repair-encoding — UOL/Folha publicam em ISO-8859-1 e
    // versões antigas do ingest decodificaram como UTF-8, gravando U+FFFD
    // irrecuperável. Deleta os artigos corrompidos e reingere as fontes
    // afetadas com o parser corrigido (o dedupe por hash/canonical_url evita
    // reimportar o que está íntegro).
    if (modeParam === "repair-encoding") {
      const re = /\uFFFD/
      const { data: bad, error: badErr } = await adminClient
        .from("news_articles")
        .select("id, title, summary, source_name")
        .or(`title.like.%\uFFFD%,summary.like.%\uFFFD%`)
      if (badErr) {
        return new Response(
          JSON.stringify({ success: false, error: badErr.message }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }
      const badIds = (bad || []).map((r) => r.id)
      const affectedSources = Array.from(
        new Set((bad || []).map((r) => r.source_name)),
      )
      if (badIds.length > 0) {
        await adminClient.from("news_articles").delete().in("id", badIds)
      }
      const reingest: IngestResult[] = []
      for (const name of affectedSources) {
        const { data: src } = await adminClient
          .from("news_sources")
          .select(
            "id, name, feed_url, auto_publish, sport_categories, coverage_region",
          )
          .eq("name", name)
          .maybeSingle()
        if (!src?.feed_url) continue
        try {
          const parsedItems = parseXmlFeed(
            await fetchFeedText(src.feed_url),
            src.feed_url,
          )
          for (const item of parsedItems) {
            const safeTitle = stripReplacementChars(item.title).trim()
            if (!safeTitle) continue
            const description = stripReplacementChars(item.description)
            const dedupeHash = await computeDedupeHash(
              item.link,
              safeTitle,
              name,
            )
            const { count: dup } = await adminClient
              .from("news_articles")
              .select("id", { count: "exact", head: true })
              .eq("dedupe_hash", dedupeHash)
            if ((dup ?? 0) > 0) continue
            // F7.1: mesma rede de variantes de barra final da inserção nova
            // (o re-hash usa a URL já normalizada, então o guard extra cobre
            // os registros históricos gravados COM a barra final).
            if (item.link) {
              const variants = canonicalUrlVariants(item.link)
              const { data: existingByVariant } = await adminClient
                .from("news_articles")
                .select("id")
                .in("canonical_url", variants)
                .maybeSingle()
              if (existingByVariant) continue
            }
            const classification = classifySportAndCategory(
              safeTitle,
              description,
            )
            const editorial = classifyEditorial(safeTitle, description, [], {
              sportCategories: src.sport_categories || [],
              coverageRegion: src.coverage_region ?? null,
            })
            const publishedAt = item.pubDate
              ? new Date(item.pubDate)
              : new Date()
            const { error: insErr } = await adminClient
              .from("news_articles")
              .insert({
                title: safeTitle,
                summary:
                  description ||
                  "Consulte a matéria completa na fonte original.",
                content: description,
                image_url: item.imageUrl || null,
                category: classification.category,
                sport: classification.sport,
                source_name: name,
                source_url: item.link || null,
                // F7.1: mesma normalização de barra final da inserção nova.
                canonical_url: item.link ? stripTrailingSlash(item.link) : null,
                dedupe_hash: dedupeHash,
                raw_guid: item.guid,
                author: item.author || name,
                status: src.auto_publish === true ? "published" : "draft",
                is_featured: false,
                is_regional: classification.isRegional,
                regional_scope: classification.regionalScope,
                source_id: src.id,
                published_at:
                  src.auto_publish === true && !isNaN(publishedAt.getTime())
                    ? publishedAt.toISOString()
                    : null,
                area: editorial.area,
                age_category: editorial.age_category,
                gender: editorial.gender,
                level: editorial.level,
                division: editorial.division,
                country: editorial.country,
                state: editorial.state,
                city: editorial.city,
                region: editorial.region,
                competition: editorial.competition,
                team_name: editorial.team_name,
                content_type: editorial.content_type,
              })
            if (insErr) {
              console.warn(
                `[repair-encoding] falha ao reinserir de ${name}:`,
                insErr.message,
              )
            }
          }
          reingest.push({
            sourceId: src.id,
            sourceName: name,
            feedUrl: src.feed_url,
            status: "success",
            totalParsed: parsedItems.length,
            inserted: 0,
            published: 0,
            drafted: 0,
            duplicates: 0,
          })
        } catch (e) {
          console.warn(`[repair-encoding] falha na fonte ${name}:`, e)
        }
      }
      // Verificação final
      const { count: remainingBad } = await adminClient
        .from("news_articles")
        .select("id", { count: "exact", head: true })
        .like("title", "%\uFFFD%")
      return new Response(
        JSON.stringify({
          success: true,
          mode: "repair-encoding",
          deleted: badIds.length,
          affectedSources,
          reingestedSources: reingest.length,
          remainingCorrupted: remainingBad ?? 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    if (modeParam === "backfill-images") {
      // FOOD SPORT F3.1: ?hub=food_sport restringe o backfill ao hub editorial
      // correspondente — roda dirigido (poucos artigos), sem tocar em Arena Go
      // e sem estourar o tempo do request. Sem o parâmetro, comportamento
      // original (todos os hubs).
      const hubParam = new URL(req.url).searchParams.get("hub")
      const hubFilter = hubParam === "food_sport" ? "food_sport" : null
      const sourcesQuery = adminClient
        .from("news_sources")
        .select("id, name, feed_url")
        .eq("is_active", true)
        .eq("approval_status", "approved")
      const articlesQuery = adminClient
        .from("news_articles")
        .select("id, title, source_name, source_url, canonical_url")
        .or("image_url.is.null,image_url.eq.")
        .order("published_at", { ascending: false })
        .limit(300)
      if (hubFilter) {
        sourcesQuery.eq(
          "name",
          hubFilter === "food_sport"
            ? "CFN — Conselho Federal de Nutrição"
            : "",
        )
        articlesQuery.eq("editorial_hub", hubFilter)
      }
      const { data: sourcesForImages } = await sourcesQuery
      const sourceFeeds = new Map<string, string>()
      for (const s of sourcesForImages || []) {
        if (s.feed_url && s.feed_url.trim())
          sourceFeeds.set(s.name, s.feed_url.trim())
      }

      // Arena Go 3.10.2: pegar TAMBÉM image_url = '' (string vazia) —
      // comprovado no banco: os 19 published sem imagem estavam assim
      // (invisíveis para o filtro .is("image_url", null) antigo).
      // FOOD SPORT F3.1: com hubFilter, o select já veio filtrado por
      // editorial_hub acima (articlesQuery).
      const { data: articles, error: articlesErr } = hubFilter
        ? await articlesQuery
        : await adminClient
            .from("news_articles")
            .select("id, title, source_name, source_url, canonical_url")
            .or("image_url.is.null,image_url.eq.")
            .order("published_at", { ascending: false })
            .limit(300)

      if (articlesErr) {
        return new Response(
          JSON.stringify({ success: false, error: articlesErr.message }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }

      const feedCache = new Map<string, RssItem[]>()
      let imagesFound = 0
      let scanned = 0
      const statusRefByArticle = new Map<string, { status?: number }>()
      // Arena Go 3.10.2: diagnóstico por artigo na resposta — sem isso, uma
      // falha silenciosa (ex.: 403 da origem) é invisível para quem roda o
      // backfill via URL (não há acesso aos logs pela UI).
      interface BackfillOutcome {
        id: string
        source: string
        outcome: "ok" | string
        status?: number
      }
      const outcomes: BackfillOutcome[] = []

      // Arena Go 3.10: resolução da imagem de UM artigo (feed da fonte →
      // og:image na página original → validação). Extraída para permitir
      // execução em paralelo controlado abaixo.
      interface BackfillArticleRow {
        id: string
        title: string
        source_name: string
        source_url: string | null
        canonical_url: string | null
      }
      const resolveForArticle = async (
        article: BackfillArticleRow,
      ): Promise<string | null> => {
        let imageUrl: string | null = null
        const statusRef: { status?: number } = {}
        statusRefByArticle.set(article.id, statusRef)

        // 1) Imagem no feed da própria fonte (caso o feed a forneça hoje)
        const feedUrl = sourceFeeds.get(article.source_name)
        if (feedUrl) {
          let items = feedCache.get(feedUrl)
          if (!items) {
            try {
              // Arena Go 3.6.4: fetchFeedText respeita o encoding do feed
              // (ISO-8859-1 etc.) — res.text() corrompia os títulos usados
              // no casamento por link/canonical_url.
              items = parseXmlFeed(await fetchFeedText(feedUrl), feedUrl)
            } catch {
              items = undefined
            }
            if (items) feedCache.set(feedUrl, items)
          }
          const candidates = (items || []).filter(
            (it) =>
              it.imageUrl &&
              (it.link === article.canonical_url ||
                it.link === article.source_url),
          )
          if (candidates.length > 0 && candidates[0].imageUrl) {
            imageUrl = candidates[0].imageUrl
          }
        }

        // 2) og:image / twitter:image na página do artigo (só fontes públicas)
        if (!imageUrl && article.source_url) {
          const social = await resolveSocialImage(article.source_url)
          if (social.imageUrl) {
            imageUrl = social.imageUrl
          } else {
            statusRef.status = social.pageStatus
          }
        }

        // (validação já feita dentro de resolveSocialImage)
        return imageUrl
      }

      // Paralelismo controlado (chunks de 8): o backfill sequencial de 65
      // artigos estourava o timeout do request (8s por página × 65 = 520s).
      // O chunk aguarda TUDO terminar antes do próximo — sem estourar o
      // limite de conexões do runtime.
      const CHUNK = 8
      for (let i = 0; i < (articles || []).length; i += CHUNK) {
        const chunk = (articles || []).slice(i, i + CHUNK)
        const settled = await Promise.allSettled(
          chunk.map(async (article) => {
            scanned++
            const url = await resolveForArticle(article)
            if (!url) {
              outcomes.push({
                id: article.id,
                source: article.source_name,
                outcome: "sem-imagem",
                status: statusRefByArticle.get(article.id)?.status,
              })
              return false
            }
            const { error: updErr } = await adminClient
              .from("news_articles")
              .update({ image_url: url })
              .eq("id", article.id)
              // 3.10.2: casar com o MESMO predicado do select (null OU
              // string vazia) — o .is antigo deixava passar update sobre
              // row com '' sem efeito.
              .or("image_url.is.null,image_url.eq.")
            if (updErr) {
              outcomes.push({
                id: article.id,
                source: article.source_name,
                outcome: "erro-update",
              })
              return false
            }
            return true
          }),
        )
        for (const r of settled) {
          if (r.status === "fulfilled" && r.value) imagesFound++
        }
      }

      // Higiene: limpar resumos gravados como string literal "null" por uma
      // versão antiga do ingest (idempotente — só atinge esse caso exato).
      const { error: nullFixErr } = await adminClient
        .from("news_articles")
        .update({ summary: null })
        // ATENÇÃO: no PostgREST, .eq(coluna, "null") é interpretado como
        // SQL NULL (IS NULL) — a string literal precisa de aspas duplas.
        .eq("summary", '"null"')
      const { error: undefFixErr } = await adminClient
        .from("news_articles")
        .update({ summary: null })
        .eq("summary", '"undefined"')
      if (nullFixErr || undefFixErr) {
        console.warn(
          "[ingest-news] backfill-images: falha ao limpar summaries 'null':",
          nullFixErr?.message || undefFixErr?.message,
        )
      }

      return new Response(
        JSON.stringify({
          success: true,
          mode: "backfill-images",
          scanned,
          imagesFound,
          semImagem: outcomes,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    if (reclassify) {
      const BATCH = 200
      let processed = 0
      let updated = 0
      for (;;) {
        // Mapa fonte -> categorias (para pistas de área pelo esporte da fonte)
        const { data: allSources } = await adminClient
          .from("news_sources")
          .select("id, name, sport_categories, coverage_region")

        const sourceCats = new Map<string, SourceCatMeta>()
        for (const s of allSources || []) {
          sourceCats.set(s.name, {
            cats: s.sport_categories as string[] || [],
            region:
              (s as { coverage_region?: string | null }).coverage_region ??
              null,
          })
        }

        const { data: batch, error: batchErr } = await adminClient
          .from("news_articles")
          .select(
            "id, title, summary, content, source_name, sport, category, area, gender, age_category, level",
          )
          // 3.6.5: escopo alargado — reclassifica artigos ainda sem área E os
          // que o classificador antigo mandou para Amateur/Base por pistas da
          // FONTE (caso Náutico: clube profissional do Nordeste marcado Amateur).
          // O valor REAL da coluna area no banco é 'Amateur' (em inglês) —
          // 'Amador' em português nunca existiu, então o filtro antigo não
          // reprocessava esses artigos.
          .or(
            "area.eq.A classificar,area.eq.Amateur,level.eq.Base,level.eq.Amador,sport.eq.Amador/Várzea",
          )
          .order("created_at", { ascending: false })
          .range(processed, processed + BATCH - 1)

        if (batchErr)
          throw new Error(`Erro ao ler artigos: ${batchErr.message}`)
        const rows = batch || []
        if (rows.length === 0) break

        // Updates em paralelo (chunks de 10) para concluir dentro do tempo do request
        const CHUNK = 10
        for (let i = 0; i < rows.length; i += CHUNK) {
          const chunk = rows.slice(i, i + CHUNK)
          const chunkResults = await Promise.allSettled(
            chunk.map(async (row) => {
              const meta = sourceCats.get(row.source_name)
              const sportHints = Array.from(
                new Set(
                  [row.sport, row.category, ...(meta?.cats || [])].filter(
                    Boolean,
                  ),
                ),
              )
              const editorial = classifyEditorial(
                row.title || "",
                [row.summary, row.content].filter(Boolean).join(" "),
                [],
                {
                  sportCategories: sportHints,
                  coverageRegion: meta?.region ?? null,
                },
              )
              // 3.6.6: reclassificação que corrige também sport/category quando
              // eles ficaram presos no valor legado "Amador/Várzea" (contaminação
              // de pistas da fonte na 3.5): Santos/Náutico na Amateur tinham
              // sport='Amador/Várzea'. Recalcula do TEXTO do artigo — nada inventado.
              const legacySport =
                row.sport === "Amador/Várzea" ||
                row.category === "Amador/Várzea"
              const classification = legacySport
                ? classifySportAndCategory(row.title || "", row.summary || "")
                : null
              const { error: updErr } = await adminClient
                .from("news_articles")
                .update({
                  area: editorial.area,
                  gender: editorial.gender,
                  level: editorial.level,
                  age_category: editorial.age_category,
                  division: editorial.division,
                  country: editorial.country,
                  state: editorial.state,
                  city: editorial.city,
                  region: editorial.region,
                  competition: editorial.competition,
                  content_type: editorial.content_type,
                  ...(legacySport && classification
                    ? {
                        sport: classification.sport,
                        category: classification.category,
                        is_regional: classification.isRegional,
                        regional_scope: classification.regionalScope,
                      }
                    : {}),
                })
                .eq("id", row.id)
              return !updErr
            }),
          )
          for (const r of chunkResults) {
            if (r.status === "fulfilled" && r.value) updated++
          }
          processed += chunk.length
        }
        if (rows.length < BATCH) break
      }

      return new Response(
        JSON.stringify({
          success: true,
          mode: "reclassify",
          processed,
          updated,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Obter parâmetros de configuração
    const { data: configs } = await adminClient
      .from("app_configs")
      .select("key, value_int")
      .in("key", [
        "news_ingestion_max_items_per_feed",
        "news_ingestion_max_age_days",
      ])

    let maxItemsPerFeed = 20
    let maxAgeDays = 7
    for (const c of configs || []) {
      if (c.key === "news_ingestion_max_items_per_feed" && c.value_int)
        maxItemsPerFeed = c.value_int
      if (c.key === "news_ingestion_max_age_days" && c.value_int)
        maxAgeDays = c.value_int
    }

    // Criar registro da execução (status running)
    const { data: runRecord, error: runCreateErr } = await adminClient
      .from("news_ingestion_runs")
      .insert({
        triggered_by: triggeredBy,
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select("id")
      .single()

    const runId = runRecord?.id

    // Buscar fontes: SOMENTE aprovadas e ativas
    // Arena Go 3.6.1: max_age_days é a janela de idade POR FONTE (default 7;
    // fontes amadoras/escolares/comunitárias podem usar 90–180 dias).
    const { data: sources, error: sourcesErr } = await adminClient
      .from("news_sources")
      .select(
        "id, name, source_type, feed_url, sport_categories, is_active, auto_publish, approval_status, coverage_region, max_age_days",
      )
      .eq("is_active", true)
      .eq("approval_status", "approved")

    if (sourcesErr) {
      throw new Error(`Erro ao buscar fontes: ${sourcesErr.message}`)
    }

    // Parâmetro opcional ?sources=Nome1,Nome2 — restringe a execução a essas fontes
    // (ex.: disparar só a ingestão internacional). Sem o parâmetro, roda todas as ativas.
    const sourcesParam = new URL(req.url).searchParams.get("sources")
    const requestedNames = sourcesParam
      ? sourcesParam.split(",").map((n) => n.trim())
      : null

    const activeSources = (sources || []).filter(
      (s) =>
        s.feed_url &&
        s.feed_url.trim().length > 0 &&
        (!requestedNames || requestedNames.includes(s.name)),
    )

    const results: IngestResult[] = []
    let totalItemsCollected = 0
    let totalItemsPublished = 0
    let totalItemsDrafted = 0
    let totalItemsDuplicated = 0
    let successfulSources = 0
    let failedSources = 0

    // Processamento sequencial e resiliente por fonte: uma falha NÃO derruba as demais
    for (const source of activeSources) {
      const feedUrl = source.feed_url!.trim()
      const sourceResult: IngestResult = {
        sourceId: source.id,
        sourceName: source.name,
        feedUrl,
        status: "success",
        totalParsed: 0,
        inserted: 0,
        published: 0,
        drafted: 0,
        duplicates: 0,
      }

      try {
        // Arena Go 3.6.1: janela de idade individual da fonte (max_age_days).
        // Fontes amadoras/escolares (CBDE, LINFA) publicam com pouca frequência
        // e recebem janelas de 90–180 dias; fontes profissionais mantêm 7.
        // A dedupe, a telemetria e o classificador editorial seguem intactos.
        const sourceMaxAgeDays =
          typeof (source as { max_age_days?: number | null }).max_age_days ===
            "number" &&
          (source as { max_age_days?: number | null }).max_age_days! > 0
            ? (source as { max_age_days?: number | null }).max_age_days!
            : maxAgeDays
        const cutoffDate = new Date(
          Date.now() - sourceMaxAgeDays * 24 * 60 * 60 * 1000,
        )

        // Arena Go 3.6.4: fetch único via fetchFeedText — lê os BYTES do feed,
        // respeita o encoding declarado (ISO-8859-1 do UOL/Folha) e aplica
        // timeout próprio. O fetch duplicado anterior desperdiçava a resposta.
        const xmlText = await fetchFeedText(feedUrl)
        const parsedItems = parseXmlFeed(xmlText, feedUrl)
        sourceResult.totalParsed = parsedItems.length

        const limitedItems = parsedItems.slice(0, maxItemsPerFeed)

        for (const item of limitedItems) {
          // Validar data se presente
          let publishedAt: string = new Date().toISOString()
          if (item.pubDate) {
            const parsedDate = new Date(item.pubDate)
            if (!isNaN(parsedDate.getTime())) {
              if (parsedDate < cutoffDate) {
                // Notícia anterior à janela configurada, ignorar
                continue
              }
              publishedAt = parsedDate.toISOString()
            }
          }

          // Dedupe Hash
          const dedupeHash = await computeDedupeHash(
            item.link,
            item.title,
            source.name,
          )

          // Checar se já existe no banco
          // Arena Go 3.6.1: backfill idempotente de data — rascunhos antigos
          // ficaram com published_at nulo; se o item ainda existe no feed,
          // recupera a data original (o dedupe NÃO é violado).
          const { data: existing } = await adminClient
            .from("news_articles")
            .select("id, published_at, status, source_name")
            .eq("dedupe_hash", dedupeHash)
            .maybeSingle()

          if (existing) {
            const backfillDate = new Date(publishedAt)
            if (!existing.published_at && !isNaN(backfillDate.getTime())) {
              await adminClient
                .from("news_articles")
                .update({ published_at: publishedAt })
                .eq("id", existing.id)
            }
            sourceResult.duplicates++
            totalItemsDuplicated++
            // 3.6.1: auditoria do dedupe — a rodada de execução viu 16
            // duplicados com 0 linhas visíveis de CBDE/LINFA; registrar QUEM
            // casou (id/fonte/status/data) na resposta resolve sem logs.
            if (!sourceResult.matchedExisting) sourceResult.matchedExisting = []
            if (sourceResult.matchedExisting.length < 5) {
              sourceResult.matchedExisting.push({
                id: existing.id,
                source_name: existing.source_name ?? null,
                status: existing.status ?? null,
                published_at: existing.published_at ?? null,
              })
            }
            continue
          }

          // Se tiver link canonical, checar também por canonical_url
          // F7.1: a mesma matéria chega no feed com a URL com E sem a barra
          // final (causa real dos 7 pares gêmeos CFN). Depois do casamento
          // exato, testar as DUAS variantes da barra final — sem tocar em
          // protocolo/domínio/caminho/parâmetros, sem falsos positivos entre
          // artigos diferentes e sem alterar registros históricos.
          if (item.link) {
            const variants = canonicalUrlVariants(item.link)
            const { data: existingByUrl } = await adminClient
              .from("news_articles")
              .select("id")
              .eq("canonical_url", item.link)
              .maybeSingle()

            if (existingByUrl) {
              sourceResult.duplicates++
              totalItemsDuplicated++
              continue
            }
            if (variants.length > 1) {
              const { data: existingByVariant } = await adminClient
                .from("news_articles")
                .select("id")
                .in("canonical_url", variants)
                .maybeSingle()
              if (existingByVariant) {
                sourceResult.duplicates++
                totalItemsDuplicated++
                continue
              }
            }
          }

          // Arena Go 3.6.4: rede de segurança de encoding antes de qualquer uso
          const safeTitle = stripReplacementChars(item.title).trim()
          if (!safeTitle) continue
          const safeDescription = stripReplacementChars(item.description)
          item.title = safeTitle
          item.description = safeDescription

          // Arena Go 3.10: item sem mídia no feed → buscar og:image/twitter:
          // image na PÁGINA ORIGINAL do artigo. Só aceita imagem validada
          // (content-type image/*, ≥10KB). Nunca inventa: sem imagem válida,
          // grava null e o card mantém o comportamento atual.
          if (!item.imageUrl && item.link) {
            const social = await resolveSocialImage(item.link)
            if (social.imageUrl) {
              item.imageUrl = social.imageUrl
            }
          }

          // Classificar esporte e categoria (só texto do artigo — sem pistas da fonte)
          const classification = classifySportAndCategory(
            item.title,
            item.description,
          )

          // Arena Go 3.5-C: classificação editorial (área/gênero/idade/nível/local)
          // somente com pistas explícitas da fonte — nada inventado.
          const editorial = classifyEditorial(
            item.title,
            item.description,
            source.sport_categories || [],
            {
              sportCategories: source.sport_categories || [],
              coverageRegion:
                (source as { coverage_region?: string | null })
                  .coverage_region ?? null,
            },
          )

          // FOOD SPORT F3: classificação editorial de nutrição (aditiva — a
          // classificação da Arena Go acima permanece intacta). Só marca o hub
          // food_sport quando o texto é essencialmente de nutrição (relevância
          // 'principal'); menção superficial fica relevance='mencao' e NUNCA
          // aparece no feed editorial da FOOD SPORT.
          const foodClassification = classifyFoodArticle(
            item.title,
            item.description,
            source.name,
          )
          const isFoodSportHub =
            foodClassification.food_relevance === "principal"

          // Regra de publicação: se fonte for auto_publish=true e dados válidos, publica automaticamente
          const shouldPublish = source.auto_publish === true
          const articleStatus = shouldPublish ? "published" : "draft"

          const payload = {
            title: item.title,
            summary:
              item.description ||
              "Consulte a matéria completa na fonte original.",
            content: item.description || "",
            image_url: item.imageUrl || null,
            category: classification.category,
            sport: classification.sport,
            source_name: source.name,
            source_url: item.link || null,
            // F7.1: grava a URL SEM barra final para que o dedupe das
            // próximas rodadas case as variantes de forma determinística.
            canonical_url: item.link ? stripTrailingSlash(item.link) : null,
            dedupe_hash: dedupeHash,
            raw_guid: item.guid,
            author: item.author || source.name,
            status: articleStatus,
            is_featured: false,
            is_regional: classification.isRegional,
            regional_scope: classification.regionalScope,
            source_id: source.id,
            // Arena Go 3.6.1: a data ORIGINAL do feed é sempre preservada
            // (mesmo em rascunho); o status controla a visibilidade.
            published_at: publishedAt,
            // 3.5-C: dimensões editoriais separadas (quando a fonte informou)
            area: editorial.area,
            age_category: editorial.age_category,
            gender: editorial.gender,
            level: editorial.level,
            division: editorial.division,
            country: editorial.country,
            state: editorial.state,
            city: editorial.city,
            region: editorial.region,
            competition: editorial.competition,
            team_name: editorial.team_name,
            content_type: editorial.content_type,
            // F3: identificação editorial FOOD SPORT (não mexe nas colunas
            // da Arena Go acima) — marca o hub e a taxonomia nutricional
            editorial_hub: isFoodSportHub ? "food_sport" : "arena_go",
            food_relevance: foodClassification.food_relevance,
            food_categories: foodClassification.food_categories,
            food_editorial_type: foodClassification.food_editorial_type,
            food_sports: foodClassification.food_sports,
          }

          const { error: insertErr } = await adminClient
            .from("news_articles")
            .insert(payload)

          if (insertErr) {
            // Se erro for violação de chave única de dedupe (race condition), conta como duplicado
            if (insertErr.code === "23505") {
              sourceResult.duplicates++
              totalItemsDuplicated++
            } else {
              console.warn(
                `[ingest-news] Erro ao inserir artigo de ${source.name}:`,
                insertErr.message,
              )
              // 3.6.1: erros silenciosos deixavam a run "bem-sucedida" sem
              // insert nenhum. Expor na resposta para diagnóstico imediato.
              if (!sourceResult.insertErrors) sourceResult.insertErrors = []
              if (sourceResult.insertErrors.length < 5) {
                sourceResult.insertErrors.push(
                  `${item.link || item.title} -> ${insertErr.code ?? "?"}: ${insertErr.message}`,
                )
              }
            }
          } else {
            sourceResult.inserted++
            totalItemsCollected++
            if (shouldPublish) {
              sourceResult.published++
              totalItemsPublished++
            } else {
              sourceResult.drafted++
              totalItemsDrafted++
            }
          }
        }

        // Atualizar telemetria da fonte (sucesso)
        await adminClient
          .from("news_sources")
          .update({
            last_fetched_at: new Date().toISOString(),
            last_status: "success",
            last_error: null,
            consecutive_errors: 0,
          })
          .eq("id", source.id)

        successfulSources++
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err)
        sourceResult.status = "error"
        sourceResult.error = errorMsg
        failedSources++

        // Atualizar telemetria da fonte com erro (incrementando consecutive_errors)
        const { data: prevSource } = await adminClient
          .from("news_sources")
          .select("consecutive_errors")
          .eq("id", source.id)
          .maybeSingle()
        await adminClient
          .from("news_sources")
          .update({
            last_fetched_at: new Date().toISOString(),
            last_status: "error",
            last_error: errorMsg,
            consecutive_errors: (prevSource?.consecutive_errors || 0) + 1,
          })
          .eq("id", source.id)
      }

      // Registrar histórico desta fonte (news_source_runs)
      await adminClient.from("news_source_runs").insert({
        run_id: runId ?? null,
        source_id: source.id,
        source_name: source.name,
        feed_url: feedUrl,
        fetched_at: new Date().toISOString(),
        status: sourceResult.status === "success" ? "success" : "error",
        items_found: sourceResult.totalParsed,
        items_imported: sourceResult.inserted,
        items_ignored_duplicates: sourceResult.duplicates,
        items_published: sourceResult.published,
        error: sourceResult.error ?? null,
        retry_attempts: 0,
      })

      results.push(sourceResult)
    }

    const durationMs = Date.now() - startTime
    const finalStatus =
      failedSources === 0
        ? "success"
        : successfulSources > 0
          ? "partial_error"
          : "failed"

    // Atualizar registro da run
    if (runId) {
      await adminClient
        .from("news_ingestion_runs")
        .update({
          status: finalStatus,
          total_sources: activeSources.length,
          successful_sources: successfulSources,
          failed_sources: failedSources,
          items_collected: totalItemsCollected,
          items_published: totalItemsPublished,
          items_drafted: totalItemsDrafted,
          items_duplicated: totalItemsDuplicated,
          errors_summary: results.filter((r) => r.status === "error"),
          duration_ms: durationMs,
          completed_at: new Date().toISOString(),
        })
        .eq("id", runId)
    }

    return new Response(
      JSON.stringify({
        success: true,
        runId,
        status: finalStatus,
        durationMs,
        summary: {
          totalSources: activeSources.length,
          successfulSources,
          failedSources,
          itemsCollected: totalItemsCollected,
          itemsPublished: totalItemsPublished,
          itemsDrafted: totalItemsDrafted,
          itemsDuplicated: totalItemsDuplicated,
        },
        results,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMsg,
        durationMs: Date.now() - startTime,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
