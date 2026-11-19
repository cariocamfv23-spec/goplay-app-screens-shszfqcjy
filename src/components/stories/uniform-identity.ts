/**
 * GoPlay Motion Avatar — 0.0.1362: PROVA DE IDENTIDADE (requisito 3 do
 * fechamento da subetapa 2A)
 *
 * Compara BIT A BIT, por frame:
 *   • CAMINHO DE PRODUÇÃO REAL — getRecoloredFrames(ORIGINAL, ORIGINAL,
 *     PROOF_TARGET): a MESMA função que o editor, o seletor e a animação
 *     (StoryAvatarUniformSprite) usam, com o Caminho B (camada overlay).
 *   • CAMINHO DE VERIFICAÇÃO — máscara da construção única aplicada
 *     diretamente sobre o buffer original do frame (o que o painel sempre
 *     mostrou como "máscara autorada").
 *
 * Se os dois caminhos divergirem em UM pixel que seja, o flag único
 * "IDENTIDADE FALHOU" acende e o frame divergente fica vermelho — o painel
 * deixa de poder aprovar algo que a produção não executa.
 */

import {
  PROOF_TARGET,
  ORIGINAL_SLOT,
  SHEET_FRAMES,
  getOriginalFrameImageData,
  getRecoloredFrames,
  recolorWithMask,
} from "./uniform-recolor"
import { buildSocksProductionLayers } from "./uniform-socks-produce"

/** Resultado da identidade de UM frame (alias nomeado à prova de formatter). */
export type SocksIdentityFrame = {
  // formatter-proof
  /** Índice do frame (0–15, row-major na grade 4×4). */
  frame: number
  /** Verificação: original com a máscara da construção única recolorida. */
  verification: HTMLCanvasElement
  /** Produção: o canvas REAL que o editor/animação/render usam. */
  production: HTMLCanvasElement
  /** Pixels divergentes entre os dois caminhos (0 = idênticos). */
  diffPixels: number
}

/** Resultado completo da prova de identidade (alias nomeado). */
export type SocksIdentityProof = {
  // formatter-proof
  /** true se TODOS os 16 frames são bit a bit idênticos. */
  ok: boolean
  /** Frames com divergência (>0 px). */
  totalDiffFrames: number
  /** Soma de pixels divergentes em todos os frames. */
  totalDiffPixels: number
  frames: SocksIdentityFrame[]
}

function imageDataToCanvas(img: ImageData): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = img.width
  c.height = img.height
  c.getContext("2d")!.putImageData(img, 0, 0)
  return c
}

function canvasToImageData(c: HTMLCanvasElement): ImageData {
  return c.getContext("2d")!.getImageData(0, 0, c.width, c.height)
}

/**
 * Roda a prova completa (async: decodifica o sheet e usa a função de
 * produção real). Lança erro se a produção não recolorir em modo separated —
 * falha explícita, sem aprovar silenciosamente.
 */
export async function proveSocksIdentity(): Promise<SocksIdentityProof> {
  // CAMINHO DE PRODUÇÃO REAL: a mesma função consumida pelo editor, seletor
  // e animação (cache LRU incluso). Meião em PROOF_TARGET (vermelho vivo).
  const productionFrames = await getRecoloredFrames(
    ORIGINAL_SLOT,
    ORIGINAL_SLOT,
    PROOF_TARGET,
  )

  const frames: SocksIdentityFrame[] = []
  for (let f = 0; f < SHEET_FRAMES; f++) {
    // CAMINHO DE VERIFICAÇÃO: buffer original + máscara da construção única
    // (uniform-socks-produce) recolorida IN PLACE — o jeito clássico da prova.
    const base = await getOriginalFrameImageData(f)
    const layers = buildSocksProductionLayers(
      f,
      base.width,
      base.height,
      base.data,
    )
    recolorWithMask(base.data, layers.mask, PROOF_TARGET)
    const verification = imageDataToCanvas(base)

    const prodCanvas = productionFrames[f]
    const a = canvasToImageData(verification)
    const b = canvasToImageData(prodCanvas)
    let diffPixels = 0
    if (a.width !== b.width || a.height !== b.height) {
      diffPixels = a.width * a.height
    } else {
      for (let i = 0; i < a.data.length; i++) {
        if (a.data[i] !== b.data[i]) diffPixels++
      }
    }
    frames.push({ frame: f, verification, production: prodCanvas, diffPixels })
  }

  const totalDiffFrames = frames.filter((fr) => fr.diffPixels > 0).length
  const totalDiffPixels = frames.reduce((a, fr) => a + fr.diffPixels, 0)
  return { ok: totalDiffPixels === 0, totalDiffFrames, totalDiffPixels, frames }
}
