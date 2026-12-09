// Arena Go 3.9 (0.0.1459) — camada de exibição de imagem das notícias.
//
// CAUSAS RAIZ provadas na rodada 0.0.1459 (prints do A54 + banco + testes do
// proxy deployado):
//  1. DISTORÇÃO: a ingestão gravava a MINIATURA do feed como image_url —
//     Blogger `.../s72-c/...` (72px) e YouTube `.../default.jpg` (120×90).
//     Esticadas para aspect-[16/8] de largura total, viram aquele borrão
//     pixelado do print. A UI não tinha como saber que era miniatura.
//  2. PROXY 400: o media-proxy era rejeitado pelo googleusercontent/blogger
//     (User-Agent de bot). Corrigido no proxy (UA de navegador + Referer).
//  3. HOST FORA DA ALLOWLIST: LINFA gravava i.ytimg.com/.../default.jpg
//     (fora da lista) → caía direto no fallback sem nem tentar.
//  4. LUF e UOL-Palmeiras: image_url NULL no banco (fallback correto, mas
//     imagem existe na página — backfill-images resolve, fora do escopo UI).
//
// Regras desta camada (inegociáveis):
//  - http:// vira https:// (nada de mixed content);
//  - MINIATURA conhecida (s72/s160/w320-h180 do Blogger, default.jpg/
//    mqdefault do YouTube) é promovida para tamanho grande ANTES de ir para
//    a rede — a origem do Blogger/YouTube serve o tamanho grande na mesma
//    URL trocando o segmento de tamanho;
//  - hosts conhecidos por bloquear hotlink vão pelo media-proxy; outros
//    hosts carregam direto; qualquer falha cai no placeholder premium;
//  - cascata: proxy → direto (sem proxy) → fallback premium. Nunca fallback
//    silencioso quando a URL existe: primeiro esgota as duas vias.

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { Newspaper, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  arenaSportImagePublicUrl,
  hasArenaSportFallback,
  resolveArenaSportFallback,
} from "./arena-sport-fallback"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

// CDNs que bloqueiam carregamento embutido (hotlink/referrer de terceiros) ou
// que recusam User-Agent de bot. Esses hosts são buscados via media-proxy;
// os demais carregam direto.
const PROXY_HOST_SUFFIXES = [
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

/**
 * Promove miniaturas conhecidas para o maior tamanho que a própria origem
 * serve na mesma URL. Blogger: /s72-c/, /s320/, /w640-h480-c/ → /s1600/.
 * YouTube: default.jpg (120×90) / mqdefault (320) → maxresdefault com queda
 * controlada (hqdefault sempre existe p/ vídeos antigos).
 * Retorna null quando não há upgrade possível — a URL original é usada.
 */
export function upgradeThumbnailUrl(raw: string): string {
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()

    // Blogger/Google Photos: segmento de tamanho no pathname (s72-c, s320,
    // w510-h640-c, s1600 etc.)
    if (
      host.endsWith("googleusercontent.com") ||
      host.endsWith("blogspot.com") ||
      host.endsWith("ggpht.com")
    ) {
      // Só promove se for um tamanho pequeno conhecido (nunca mexe em s1600+)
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
      // Formato novo do Blogger/Google Photos (img/a/AVvX...): o tamanho vem
      // APÓS "=" no FIM da URL — ex. ...o0SgXWo=s72-w640-h640-c (o -w640-h640
      // é a caixa do recorte, o s72 é a escala real: 72px). Caso LINFA do
      // print do A54 (0.0.1474): a regex de pathname não pegava e a miniatura
      // de 72px ia crua para o card grande. A origem serve a imagem grande na
      // MESMA URL trocando o sufixo por "=s1600" (medido nesta rodada).
      const suffix = raw.match(/=(s\d{1,4}(?:-[a-z0-9]+)*)$/i)
      if (suffix) {
        const size = parseInt(suffix[1].replace(/[^\d]/g, ""), 10)
        if (size < 1600) return raw.replace(/=[^=]+$/i, "=s1600")
      }
      return raw
    }

    // YouTube: default.jpg → hqdefault.jpg (hqdefault sempre existe;
    // maxresdefault só existe para vídeos em alta resolução — usar hq primeiro)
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

function isHttpUrl(u: string): boolean {
  return /^http:\/\//i.test(u)
}

function isProxyableUrl(u: string): boolean {
  try {
    const url = new URL(u)
    if (url.protocol !== "https:" && url.protocol !== "http:") return false
    const host = url.hostname.toLowerCase()
    return PROXY_HOST_SUFFIXES.some((s) => host === s || host.endsWith("." + s))
  } catch {
    return false
  }
}

function proxiedUrl(u: string): string | null {
  if (!SUPABASE_URL) return null
  const sep = SUPABASE_URL.endsWith("/")
  const base = sep ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL
  return `${base}/functions/v1/media-proxy?url=${encodeURIComponent(u)}`
}

interface NewsImageCandidate {
  src: string
  viaProxy: boolean
}

/**
 * Ordem de tentativa para uma image_url crua:
 *  1. miniatura promovida + proxy (origem bloqueia hotlink/bot);
 *  2. miniatura promovida direto (sem proxy);
 *  3. URL original + proxy;
 *  4. URL original direto;
 *  5. (nenhuma) → fallback premium.
 * Cada entrada é uma tentativa real do <img>; a próxima só é usada onError.
 */
export function buildNewsImageCandidates(
  raw?: string | null,
): NewsImageCandidate[] {
  if (!raw) return []
  let u = raw.trim()
  if (!u) return []
  if (isHttpUrl(u)) u = "https://" + u.slice(7)
  if (!/^https:\/\//i.test(u)) return []

  const upgraded = upgradeThumbnailUrl(u)
  const candidates: NewsImageCandidate[] = []
  const push = (src: string, viaProxy: boolean) => {
    if (!candidates.some((c) => c.src === src))
      candidates.push({ src, viaProxy })
  }

  if (upgraded !== u) {
    // upgraded sempre https (u já é https)
    const p = proxiedUrl(upgraded)
    if (p && isProxyableUrl(upgraded)) push(p, true)
    push(upgraded, false)
  }

  const proxyOriginal = isProxyableUrl(u) ? proxiedUrl(u) : null
  if (proxyOriginal) push(proxyOriginal, true)
  push(u, false)

  return candidates
}

interface NewsArticleImageProps {
  imageUrl?: string | null
  alt: string
  /** Texto curto da modalidade/tópico exibido no placeholder premium */
  caption?: string | null
  className?: string
  imgClassName?: string
  width?: number
  height?: number
  loading?: "lazy" | "eager"
  icon?: "newspaper" | "trophy"
  /**
   * Modalidade do artigo (classificador editorial). Com ela, o componente
   * busca a FOTO DO ACERVO da modalidade antes de cair no gradiente+ícone.
   */
  sport?: string | null
  /**
   * Fallback visual específico do contexto (ex.: placeholder com o ícone da
   * modalidade). Quando fornecido, é renderizado no lugar da imagem em caso
   * de falha de TODAS as tentativas ou ausência de URL; sem ele, usa o
   * placeholder premium padrão. Deve preencher o próprio container
   * (o pai é position:relative). Com `sport`, a foto do acervo é tentada
   * ANTES deste fallback (selo "Ilustração" incluído).
   */
  fallback?: ReactNode
}

export function NewsArticleImage({
  imageUrl,
  alt,
  caption,
  className,
  imgClassName,
  width,
  height,
  loading = "lazy",
  icon = "newspaper",
  sport,
  fallback,
}: NewsArticleImageProps) {
  const candidates = buildNewsImageCandidates(imageUrl)
  // Acervo da modalidade: foto ilustrativa hospedada no Storage do projeto,
  // tentada quando a matéria não tem image_url (ou ela falha) e ANTES do
  // gradiente+ícone (último recurso, conforme direção de produto 3.11).
  const hasCollection = hasArenaSportFallback(sport)
  const [collectionSrc, setCollectionSrc] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    if (!hasCollection) {
      setCollectionSrc(null)
      return
    }
    resolveArenaSportFallback(sport).then((hit) => {
      if (alive) {
        setCollectionSrc(hit ? arenaSportImagePublicUrl(hit.slug) : null)
      }
    })
    return () => {
      alive = false
    }
  }, [sport, hasCollection])

  // Índice da tentativa atual; cresce a cada onError até esgotar a cascata.
  const [idx, setIdx] = useState(0)
  // Reset quando o artigo do card muda (scroll/reciclagem de lista).
  const key = candidates[0]?.src ?? ""
  const [lastKey, setLastKey] = useState(key)
  if (key !== lastKey) {
    setLastKey(key)
    setIdx(0)
  }

  const libraryCandidates: NewsImageCandidate[] = collectionSrc
    ? [{ src: collectionSrc, viaProxy: false }]
    : []
  const allCandidates = [...candidates, ...libraryCandidates]
  const totalAttempts = allCandidates.length
  // 'exhausted' = esgotou a cascata da fonte E do acervo.
  const exhausted = idx >= totalAttempts
  const showFallback = exhausted
  const current = showFallback ? null : allCandidates[idx]
  // A tentativa atual é a foto do acervo (para desenhar o selo "Ilustração").
  const isCollectionImage =
    !!current && libraryCandidates.some((c) => c.src === current.src)

  const handleError = useCallback(() => setIdx((i) => i + 1), [])

  if (showFallback) {
    if (fallback) return <>{fallback}</>
    const Icon = icon === "trophy" ? Trophy : Newspaper
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "relative w-full h-full overflow-hidden bg-gradient-to-br from-purple-950/90 via-zinc-900 to-zinc-950",
          "flex flex-col items-center justify-center text-center p-4 gap-2",
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.22),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(251,191,36,0.12),transparent_50%)]"
        />
        <Icon
          aria-hidden="true"
          className="relative w-9 h-9 text-amber-300/70 shrink-0"
        />
        {caption && (
          <p className="relative text-[10px] font-bold text-amber-200/80 uppercase tracking-widest line-clamp-1 px-2">
            {caption}
          </p>
        )}
        <p className="relative text-xs font-medium text-zinc-100/90 line-clamp-3 px-3">
          {alt}
        </p>
      </div>
    )
  }

  return (
    <span className={cn("relative block w-full h-full", className)}>
      <img
        key={current!.src}
        src={current!.src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={handleError}
        className={cn("w-full h-full object-cover", imgClassName)}
      />
      {isCollectionImage && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 rounded-full bg-zinc-950/55 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-100/90 backdrop-blur-[2px] motion-reduce:backdrop-blur-none"
        >
          Ilustração
        </span>
      )}
    </span>
  )
}
