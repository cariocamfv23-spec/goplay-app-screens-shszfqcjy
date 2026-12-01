// Arena Go 3.9: camada de exibição de imagem das notícias da Arena Go.
//
// Regra do projeto: a imagem do usuário NUNCA fica quebrada. Aqui:
//  (a) http:// é reescrito para https:// (nada de mixed content);
//  (b) URLs de origens conhecidas por bloquear hotlink passam pelo edge
//      function media-proxy (servida do próprio Supabase, cacheada);
//  (c) qualquer falha de carregamento cai no placeholder premium Goplay
//      (Roxo Serenity/Dourado Soft), nunca num ícone de imagem quebrada;
//  (d) artigos sem image_url na fonte mostram o MESMO placeholder premium.

import { useCallback, useState, type ReactNode } from "react"
import { Newspaper, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

// CDNs que bloqueiam carregamento embutido (hotlink/referrer de terceiros).
// Esses hosts são buscados via media-proxy; os demais carregam direto.
const PROXY_HOST_SUFFIXES = [
  "uol.com.br",
  "imguol.com.br",
  "glbimg.com",
  "espncdn.com",
  "365dm.com",
  "cbde.org.br",
  "googleusercontent.com",
  "linfamotor.com.br",
]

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

// Garante https e, quando a origem bloqueia hotlink, roteia pelo proxy.
export function resolveNewsImageUrl(raw?: string | null): string | null {
  if (!raw) return null
  let u = raw.trim()
  if (!u) return null
  if (isHttpUrl(u)) u = "https://" + u.slice(7)
  if (!/^https?:\/\//i.test(u)) return null
  if (isProxyableUrl(u) && SUPABASE_URL) {
    const sep = SUPABASE_URL.endsWith("/")
    const base = sep ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL
    return `${base}/functions/v1/media-proxy?url=${encodeURIComponent(u)}`
  }
  return u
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
   * Fallback visual específico do contexto (ex.: placeholder com o ícone da
   * modalidade). Quando fornecido, é renderizado no lugar da imagem em caso
   * de falha ou ausência de URL; sem ele, usa o placeholder premium padrão.
   * Deve preencher o próprio container (o pai é position:relative).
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
  fallback,
}: NewsArticleImageProps) {
  const resolved = resolveNewsImageUrl(imageUrl)
  const [failed, setFailed] = useState(false)
  const showFallback = !resolved || failed

  const handleError = useCallback(() => setFailed(true), [])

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
    <img
      src={resolved}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
      className={cn("w-full h-full object-cover", imgClassName, className)}
    />
  )
}
