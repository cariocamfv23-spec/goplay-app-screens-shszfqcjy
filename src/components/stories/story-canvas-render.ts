/**
 * GoPlay Stories — renderização da postagem em canvas 9:16 PADRÃO.
 *
 * A saída publicada de um story com foto é SEMPRE um canvas 1080×1920
 * (proporção exata 9:16), independente da proporção da foto original —
 * o padrão de rede social (Instagram/WhatsApp). Composição idêntica ao
 * editor (WYSIWYG):
 * 1. fundo PRÉ-DESFOCADO EM CANVAS da própria foto cobrindo 100% do canvas
 *    (a MESMA data-URL do editor/visualizador — sem ctx.filter/blur, sem
 *    bleed/expansão: pinta o quadro inteiro por construção, nunca faixa
 *    preta e nada vaza para fora);
 * 2. foto nítida completa (contain) sobre o fundo, com a transformação
 *    persistida do elemento (x/y do centro, escala, rotação);
 * 3. compressão final do canvas em JPEG de qualidade alta.
 *
 * Nenhum gesto, avatar ou uniforme é tocado aqui — apenas o caminho de
 * pixels da IMAGEM publicada.
 */

import type { PhotoTransform } from "./StoryPhotoLayer"
import { DEFAULT_PHOTO_TRANSFORM } from "./StoryPhotoLayer"
import { getBlurredPhotoBg } from "./blurred-photo-bg"
import { drawBlurredPhotoBackground } from "./BlurredPhotoBg"

/** Canvas de saída padrão de story (9:16), igual Instagram/WhatsApp. */
export const STORY_CANVAS_WIDTH = 1080
export const STORY_CANVAS_HEIGHT = 1920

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
  // Fundo pré-desfocado: a MESMA imagem (data-URL em cache) do editor e do
  // visualizador — WYSIWYG total e determinístico em qualquer aparelho.
  const bgUrl = await getBlurredPhotoBg(src)
  const bgImage = await loadImage(bgUrl)

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D indisponível neste dispositivo.")

  drawBlurredPhotoBackground(ctx, bgImage, width, height)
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
