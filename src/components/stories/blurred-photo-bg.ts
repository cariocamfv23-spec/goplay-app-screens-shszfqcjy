/**
 * GoPlay Stories — fundo pré-desfocado da foto em CANVAS.
 *
 * CAUSA RAIZ da faixa preta (falhou em 0.0.1367/1368/1369): a div de fundo
 * usava CSS `filter: blur(...)` numa caixa expandida (bleed). No rasterizador
 * do Samsung A54 (Android/WebView) o filtro é amostrado de forma inconsistente
 * — o degradê do blur morre antes de cobrir o quadro e o backgroundColor
 * escuro aparece no topo — e o bleed vaza o desfoque PARA FORA do quadro
 * ("tela ao fundo da postagem").
 *
 * CORREÇÃO DEFINITIVA: ABANDONO do CSS filter. A foto é pré-desfocada UMA vez
 * em um <canvas> pequeno (downsampling bilinear de verdade, ~24px de largura)
 * e reescalada para cobrir o quadro inteiro via drawImage/elemento <img> —
 * pintura por construção, idêntica em qualquer aparelho, sem filter, sem
 * bleed, sem expansão. Resultado é uma data-URL cacheada por src.
 *
 * Editor (StoryPhotoLayer), visualizador (StoryViewerModal) e exportação
 * (story-canvas-render.ts) usam ESTA mesma fonte — WYSIWYG total.
 */

/** Largura-alvo do canvas de downsample (px). Altura sai da proporção. */
export const BLUR_BG_WIDTH_PX = 24

/** Brilho/saturação aplicados ao fundo (iguais ao visual antigo de blur). */
export const BLUR_BG_BRIGHTNESS = 0.65
export const BLUR_BG_SATURATE = 1.15

/** Cache por src: 1 cálculo por foto, reutilizado por editor/viewer/export. */
const blurBgCache = new Map<string, string>()

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("Falha ao carregar a imagem."))
    img.src = src
  })
}

/**
 * Gera (uma vez por foto) a versão pré-desfocada: desenho bilinear em canvas
 * pequeno e reescala suave — o "desfoque" real vem do downsampling, resultado
 * determinístico em qualquer rasterizador.
 */
export async function getBlurredPhotoBg(src: string): Promise<string> {
  const cached = blurBgCache.get(src)
  if (cached) return cached

  const img = await loadImage(src)
  const w = Math.max(1, Math.round(BLUR_BG_WIDTH_PX))
  const h = Math.max(
    1,
    Math.round((BLUR_BG_WIDTH_PX * img.height) / Math.max(1, img.width)),
  )

  // 1ª passada: downsample bilinear real (o browser interpola ao reduzir).
  const small = document.createElement("canvas")
  small.width = w
  small.height = h
  const sctx = small.getContext("2d")
  if (!sctx) throw new Error("Canvas 2D indisponível neste dispositivo.")
  sctx.imageSmoothingEnabled = true
  sctx.imageSmoothingQuality = "high"
  sctx.drawImage(img, 0, 0, w, h)

  // 2ª passada: reescala o pequeno para um canvas médio (suaviza de novo,
  // ampliando o "blur" sem custo) e aplica brilho/saturação.
  const midW = 128
  const midH = Math.max(1, Math.round((midW * h) / w))
  const mid = document.createElement("canvas")
  mid.width = midW
  mid.height = midH
  const mctx = mid.getContext("2d")
  if (!mctx) throw new Error("Canvas 2D indisponível neste dispositivo.")
  mctx.imageSmoothingEnabled = true
  mctx.imageSmoothingQuality = "high"
  mctx.filter = `brightness(${BLUR_BG_BRIGHTNESS}) saturate(${BLUR_BG_SATURATE})`
  try {
    mctx.drawImage(small, 0, 0, midW, midH)
  } catch {
    /* sem filtro: ainda assim o fundo cobre (só menos ajuste de tom) */
  }

  const url = mid.toDataURL("image/jpeg", 0.85)
  blurBgCache.set(src, url)
  return url
}

/** Limpa o cache (usado ao trocar/remover a foto no editor). */
export function clearBlurredPhotoBg(src?: string): void {
  if (src) blurBgCache.delete(src)
  else blurBgCache.clear()
}

/** Versão síncrona do cache (para render de canvas de exportação). */
export function peekBlurredPhotoBg(src: string): string | null {
  return blurBgCache.get(src) ?? null
}
