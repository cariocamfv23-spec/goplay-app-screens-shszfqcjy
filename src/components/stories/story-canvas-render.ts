/**
 * GoPlay Stories — renderização da postagem em canvas 9:16 PADRÃO.
 *
 * A saída publicada de um story com foto é SEMPRE um canvas 1080×1920
 * (proporção exata 9:16), independente da proporção da foto original —
 * o padrão de rede social (Instagram/WhatsApp). Composição idêntica ao
 * editor (WYSIWYG):
 * 1. fundo desfocado da própria foto cobrindo 100% do canvas (técnica do
 *    editor: desenho "cover" EXPANDIDO para fora do quadro, para o degradê
 *    do blur não deixar borda sem pintura — nunca faixa preta);
 * 2. foto nítida completa (contain) sobre o fundo, com a transformação
 *    persistida do elemento (x/y do centro, escala, rotação);
 * 3. compressão final do canvas em JPEG de qualidade alta.
 *
 * Nenhum gesto, avatar ou uniforme é tocado aqui — apenas o caminho de
 * pixels da IMAGEM publicada.
 */

import type { PhotoTransform } from "./StoryPhotoLayer"
import { DEFAULT_PHOTO_TRANSFORM } from "./StoryPhotoLayer"

/** Canvas de saída padrão de story (9:16), igual Instagram/WhatsApp. */
export const STORY_CANVAS_WIDTH = 1080
export const STORY_CANVAS_HEIGHT = 1920

/** Expansão do fundo blur fora do quadro, em px do canvas (≈64px do editor). */
const BLUR_BLEED_FRACTION = 0.06
/** Blur do fundo em px do canvas (equivalente visual ao blur(28px) do editor). */
const BLUR_PX = 64

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

export interface StoryCanvasInput {
  /** URL carregável da foto (data/object/https URL). */
  src: string
  /** Transformação persistida da foto (elemento type="photo"). */
  transform?: PhotoTransform | null
  /** Largura do canvas de saída (padrão 1080). */
  width?: number
  /** Altura do canvas de saída (padrão 1920). */
  height?: number
  /** Qualidade JPEG final (0..1, padrão 0.85). */
  quality?: number
  /** Tipo de saída (padrão image/jpeg). */
  mime?: string
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("Falha ao carregar a imagem."))
    img.src = src
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.size > 0) {
          resolve(blob)
        } else {
          reject(new Error("Falha ao comprimir o canvas do story."))
        }
      },
      mime,
      quality,
    )
  })
}

/**
 * Desenha o FUNDO desfocado cobrindo o canvas INTEIRO, pela mesma técnica do
 * editor (StoryPhotoLayer): desenho "cover" EXPANDIDO para fora do quadro
 * (bleed), de modo que o degradê do filtro de blur aconteça FORA da área
 * visível — o canvas nunca fica com borda/faixa sem pintura.
 */
function drawBlurredCoverBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
): void {
  // Base sólida primeiro: se o blur falhar em algum raster, não há transparente.
  ctx.save()
  ctx.fillStyle = "#101013"
  ctx.fillRect(0, 0, width, height)

  const bleed = Math.round(Math.min(width, height) * BLUR_BLEED_FRACTION)
  const boxW = width + bleed * 2
  const boxH = height + bleed * 2

  // Escala "cover" da caixa expandida (cobre 100%, corta o excedente).
  const scale = Math.max(boxW / img.width, boxH / img.height)
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = (width - dw) / 2
  const dy = (height - dh) / 2

  ctx.filter = `blur(${BLUR_PX}px) brightness(0.65) saturate(1.15)`
  try {
    ctx.drawImage(img, dx - bleed, dy - bleed, dw + bleed * 2, dh + bleed * 2)
  } catch {
    /* canvas já está pintado com a base sólida */
  }
  ctx.filter = "none"
  ctx.restore()
}

/**
 * Desenha a FOTO NÍTIDA completa (contain) sobre o fundo, aplicando a
 * transformação persistida do editor — a MESMA matemática do StoryPhotoLayer
 * (x/y do centro normalizados ao frame, scale e rotação em graus).
 */
export function drawStoryPhotoFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  transform?: PhotoTransform | null,
): void {
  const t = transform ?? DEFAULT_PHOTO_TRANSFORM

  // "contain" da foto dentro do quadro (igual object-contain do editor).
  const fit = Math.min(width / img.width, height / img.height)
  const baseW = img.width * fit
  const baseH = img.height * fit

  // Centro da foto: x/y normalizados 0..1 relativos ao frame (idêntico ao
  // transform do editor: translate(calc(-50% + (x-0.5)*100%))).
  const cx = clamp(t.x, -0.2, 1.2) * width
  const cy = clamp(t.y, -0.2, 1.2) * height

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((t.rotationDeg * Math.PI) / 180)
  ctx.scale(t.scale, t.scale)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH)
  ctx.restore()
}

/**
 * Compõe o story completo: canvas 9:16 com fundo blur total + foto contain.
 * Retorna o JPEG pronto para publicar (SEMPRE width×height solicitado).
 */
export async function renderStoryImageBlob(
  input: StoryCanvasInput,
): Promise<Blob> {
  const {
    src,
    transform,
    width = STORY_CANVAS_WIDTH,
    height = STORY_CANVAS_HEIGHT,
    quality = 0.85,
    mime = "image/jpeg",
  } = input

  const img = await loadImage(src)

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D indisponível neste dispositivo.")

  drawBlurredCoverBackground(ctx, img, width, height)
  drawStoryPhotoFrame(ctx, img, width, height, transform)

  return canvasToBlob(canvas, mime, quality)
}

/**
 * Miniatura do story: MESMO enquadramento 9:16 do canvas principal, só
 * menor (largura 360). Garante que o rail mostre o mesmo enquadramento
 * publicado (sem recorte divergente).
 */
export async function renderStoryThumbBlob(
  input: StoryCanvasInput,
): Promise<Blob> {
  const width = 360
  const height = Math.round((width * STORY_CANVAS_HEIGHT) / STORY_CANVAS_WIDTH)
  return renderStoryImageBlob({ ...input, width, height, quality: 0.72 })
}
