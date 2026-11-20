/**
 * GoPlay Stories — componentes de fundo pré-desfocado (fim do CSS blur).
 *
 * O fundo "cover" desfocado da foto de um story é SEMPRE a imagem gerada em
 * canvas (blurred-photo-bg.ts), desenhada cobrindo 100% do quadro por
 * construção — sem `filter: blur`, sem bleed/expansão: NADA vaza para fora do
 * quadro e não existe cor de fundo aparecendo (faixa preta do A54).
 *
 * Usado por: editor (StoryPhotoLayer) e visualizador (StoryViewerModal).
 * A exportação (story-canvas-render.ts) usa a MESMA data-URL via helper de
 * desenho abaixo — WYSIWYG total.
 */

import { useEffect, useState } from "react"
import { getBlurredPhotoBg, peekBlurredPhotoBg } from "./blurred-photo-bg"

interface BlurredPhotoBgProps {
  /** URL da foto original. */
  src: string
  /** z-index opcional (o fundo fica atrás da foto nítida). */
  className?: string
}

/**
 * Fundo pré-desfocado cobrindo o contêiner pai (posicionar o pai como
 * relative/absolute). Renderiza <img> absoluta inset-0 com object-cover —
 * pintura nativa, sem filtro CSS em runtime.
 */
export function BlurredPhotoBg({ src, className }: BlurredPhotoBgProps) {
  const [bgUrl, setBgUrl] = useState<string | null>(() =>
    peekBlurredPhotoBg(src),
  )

  useEffect(() => {
    let alive = true
    setBgUrl(peekBlurredPhotoBg(src))
    getBlurredPhotoBg(src)
      .then((url) => {
        if (alive) setBgUrl(url)
      })
      .catch(() => {
        /* sem fundo pré-desfocado: o quadro fica com a cor sólida de base */
      })
    return () => {
      alive = false
    }
  }, [src])

  if (!bgUrl) {
    // Base sólida enquanto o canvas é calculado (1 frame em geral): nunca
    // transparente, nunca faixa — e o quadro já está pintado de escura.
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 select-none bg-[#101013] ${className ?? ""}`}
      />
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      aria-hidden="true"
      alt=""
      draggable={false}
      src={bgUrl}
      className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover ${className ?? ""}`}
    />
  )
}

/**
 * Desenha o fundo pré-desfocado em um canvas de exportação (story-canvas-
 * render.ts): mesma imagem do editor/visualizador, "cover" no canvas inteiro.
 * `bgImage` é a imagem JÁ CARREGADA da data-URL (getBlurredPhotoBg + loadImage).
 */
export function drawBlurredPhotoBackground(
  ctx: CanvasRenderingContext2D,
  bgImage: HTMLImageElement,
  width: number,
  height: number,
): void {
  // Base sólida primeiro (defesa: mesmo se o drawImage falhar, há pintura).
  ctx.save()
  ctx.fillStyle = "#101013"
  ctx.fillRect(0, 0, width, height)

  const scale = Math.max(width / bgImage.width, height / bgImage.height)
  const dw = bgImage.width * scale
  const dh = bgImage.height * scale
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bgImage, (width - dw) / 2, (height - dh) / 2, dw, dh)
  ctx.restore()
}
