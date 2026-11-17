/**
 * GoPlay Motion Avatar — Etapa 2A
 * Recoloração por camadas do futebolista: camisa, calção e meiões com
 * MÁSCARAS SEPARADAS derivadas da calibração do asset real
 * (uniform-calibrate.ts: histograma de matiz + perfil vertical + Otsu/vales).
 *
 * TÉCNICA (auditada e autorizada pelo usuário):
 * Cada peça tem uma janela HSV PRÓPRIA + BANDA VERTICAL PRÓPRIA por frame
 * (pieceBandsForFrame), mais exclusões globais de pele/cabelo/chuteira
 * dourada/bola acromática (inExclusion). A máscara de uma peça nunca é a
 * mesma da outra; em modo "partial" (calção/meiões indistinguíveis) as duas
 * peças são recoloridas JUNTAS com a cor do calção (o seletor sincroniza);
 * em "whole" NADA é recolorido.
 *
 * O recolor preserva o BRILHO (V) por pixel — dobras, costuras, sombras,
 * volumes e textura do tecido permanecem idênticos; só matiz/saturação mudam,
 * modulados pela saturação relativa ao tecido real (refSaturation da
 * calibração). O canal alfa é intocado. Nada de filtro global de matiz.
 *
 * Performance: o sheet é decodificado UMA VEZ por sessão; máscaras e ImageData
 * de cada uma das 16 células são extraídos uma única vez na carga. O recolor
 * de uma combinação de cores roda sobre cópias desses buffers e o resultado
 * (canvas por frame) é cacheado (LRU) — a animação nunca é refeita e não há
 * processamento por frame de exibição.
 */

import spriteUrl from "@/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"
import {
  analyzeUniformSheet,
  hueIn,
  inExclusion,
  loadSheetImage,
  pieceBandsForFrame,
  rgbToHsv,
  hexToRgb,
  hsvToRgb,
  SHEET_COLS,
  SHEET_FRAMES,
  SHEET_ROWS,
  type Calibration,
} from "./uniform-calibrate"

export { SHEET_COLS, SHEET_ROWS, SHEET_FRAMES } from "./uniform-calibrate"

/** Atalho: calibração do asset real (memoizada em uniform-calibrate). */
export function getUniformCalibration(): Promise<Calibration> {
  return analyzeUniformSheet()
}

/** Janela HSV de uma peça (mantida para compatibilidade de import). */
export interface PieceHsvRange {
  hMin: number
  hMax: number
  sMin: number
  sMax: number
  vMin: number
  vMax: number
}

/** Matiz alvo padrão (vermelho vivo) para detecção de vazamento na prova. */
export const PROOF_TARGET = "#e02020"

/** Resultado de getPieceMask (máscara de uma peça em um frame). */
export interface PieceMaskResult {
  mask: Uint8Array
  w: number
  h: number
}

/** Sentinela "use a cor original" nos slots do seletor. */
export const ORIGINAL_SLOT = "original"

export type UniformPieceKey = "shirt" | "shorts" | "socks"

/* ------------------------------------------------------------------ */
/* Máscaras por peça (janela calibrada + banda vertical + exclusões)   */
/* ------------------------------------------------------------------ */

/**
 * Máscara da peça para UM frame (célula): Uint8Array (1 = pixel da peça).
 * Exige matiz/sat/val dentro da janela calibrada DA PEÇA, y dentro da banda
 * vertical DA PEÇA naquele frame, e fora das zonas protegidas. Alfa baixo =
 * fora. Nenhuma peça compartilha máscara: os parâmetros vêm da calibração.
 */
export function buildPieceMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  spec: {
    hMin: number
    hMax: number
    sMin: number
    sMax: number
    vMin: number
    vMax: number
  },
  yTop: number,
  yBottom: number,
): Uint8Array {
  const mask = new Uint8Array(width * height)
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (data[p + 3] < 24) continue // fora do personagem
    const [h, s, v] = rgbToHsv(data[p], data[p + 1], data[p + 2])
    if (!hueIn(h, spec.hMin, spec.hMax)) continue
    if (s < spec.sMin || s > spec.sMax) continue
    if (v < spec.vMin || v > spec.vMax) continue
    if (inExclusion(h, s, v)) continue // pele/cabelo/chuteira/bola
    const y = Math.floor(i / width) / height
    if (y < yTop || y >= yBottom) continue // banda vertical da peça
    mask[i] = 1
  }
  return mask
}

/* ------------------------------------------------------------------ */
/* Recolor (preserva brilho/luminosidade por pixel)                    */
/* ------------------------------------------------------------------ */

/** Saturação de referência do tecido (definida após a calibração). */
let REF_SAT = 0.55

/**
 * Recolore os pixels marcados na máscara para o tom alvo PRESERVANDO o brilho
 * (V) exato do pixel original — dobras, costuras, sombras, volumes e textura
 * permanecem. A saturação do alvo é modulada pela saturação relativa do pixel
 * (REF_SAT da calibração). Alfa e pixels fora da máscara: intocados.
 */
export function recolorWithMask(
  data: Uint8ClampedArray,
  mask: Uint8Array,
  targetHex: string,
): void {
  const [tr, tg, tb] = hexToRgb(targetHex)
  const [th, ts] = rgbToHsv(tr, tg, tb)
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (!mask[i]) continue
    const [, sOrig, vOrig] = rgbToHsv(data[p], data[p + 1], data[p + 2])
    const sRel = Math.min(1.6, sOrig / REF_SAT)
    const newS = Math.min(1, ts * sRel)
    const [nr, ng, nb] = hsvToRgb(th, newS, vOrig)
    data[p] = nr
    data[p + 1] = ng
    data[p + 2] = nb
  }
}

/* ------------------------------------------------------------------ */
/* Carga do sheet, máscaras por célula e cache de recolor              */
/* ------------------------------------------------------------------ */

interface CellData {
  /** Célula recortada do sheet original (com alfa), extraída uma vez. */
  imageData: ImageData
  /** Máscara POR PEÇA para esta célula (janelas/bandas separadas). */
  shirtMask: Uint8Array
  shortsMask: Uint8Array
  socksMask: Uint8Array
}

interface SheetData {
  width: number
  height: number
  cellW: number
  cellH: number
  mode: Calibration["mode"]
  cells: CellData[]
}

let sheetCache: SheetData | null = null
let sheetLoadPromise: Promise<SheetData> | null = null

/**
 * Carga do sheet + calibração + recorte das 16 células com máscaras POR PEÇA
 * (banda vertical refinada por frame) — TUDO uma única vez por sessão.
 * Falhas propagam para o chamador exibir fallback.
 */
export function loadSheetWithMasks(): Promise<SheetData> {
  if (sheetCache) return Promise.resolve(sheetCache)
  if (sheetLoadPromise) return sheetLoadPromise
  sheetLoadPromise = (async () => {
    const cal = await analyzeUniformSheet()
    const img = await loadSheetImage()
    const canvas = document.createElement("canvas")
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) throw new Error("canvas 2d indisponível")
    ctx.drawImage(img, 0, 0)
    const cellW = cal.cellW
    const cellH = cal.cellH
    REF_SAT = cal.refSaturation
    const cells: CellData[] = []
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const col = f % SHEET_COLS
      const row = Math.floor(f / SHEET_COLS)
      const c = document.createElement("canvas")
      c.width = cellW
      c.height = cellH
      const cctx = c.getContext("2d", { willReadFrequently: true })!
      cctx.drawImage(
        ctx.canvas,
        col * cellW,
        row * cellH,
        cellW,
        cellH,
        0,
        0,
        cellW,
        cellH,
      )
      const imageData = cctx.getImageData(0, 0, cellW, cellH)
      // Bandas separadas por peça neste frame (refinadas pela calibração).
      const [bShirt, bShorts, bSocks] = pieceBandsForFrame(cal, f)
      cells.push({
        imageData,
        shirtMask: buildPieceMask(
          imageData.data,
          cellW,
          cellH,
          cal.shirt,
          bShirt[0],
          bShirt[1],
        ),
        shortsMask: buildPieceMask(
          imageData.data,
          cellW,
          cellH,
          cal.shorts,
          bShorts[0],
          bShorts[1],
        ),
        socksMask: buildPieceMask(
          imageData.data,
          cellW,
          cellH,
          cal.socks,
          bSocks[0],
          bSocks[1],
        ),
      })
    }
    sheetCache = {
      width: canvas.width,
      height: canvas.height,
      cellW,
      cellH,
      mode: cal.mode,
      cells,
    }
    return sheetCache
  })()
  return sheetLoadPromise
}

/** Cache de frames recoloridos: "shirt|shorts|socks" → canvas por frame. */
const recolorCache = new Map<string, HTMLCanvasElement[]>()
const CACHE_MAX = 12

function cacheKey(shirt: string, shorts: string, socks: string): string {
  return `${shirt}|${shorts}|${socks}`
}

/**
 * Retorna os 16 frames recoloridos (canvas por célula) para a combinação de
 * cores — construídos UMA VEZ por combinação e servidos do cache depois.
 * O frame 0 chega junto do lote (prévia imediata no primeiro paint do
 * seletor). Em modo "partial" os meiões seguem a cor do calção (recolor
 * conjunto); em "whole" nenhuma peça é recolorida (seletor bloqueia).
 */
export async function getRecoloredFrames(
  shirt: string,
  shorts: string,
  socks: string,
): Promise<HTMLCanvasElement[]> {
  const key = cacheKey(shirt, shorts, socks)
  const hit = recolorCache.get(key)
  if (hit) return hit
  const sheet = await loadSheetWithMasks()
  // Regra do modo: partial = calção e meiões juntos; whole = nada recolore.
  const effSocks = sheet.mode === "separated" ? socks : shorts
  const anyCustom =
    sheet.mode !== "whole" &&
    [shirt, shorts, effSocks].some((c) => c !== ORIGINAL_SLOT)
  const frames: HTMLCanvasElement[] = sheet.cells.map((cell) => {
    const c = document.createElement("canvas")
    c.width = sheet.cellW
    c.height = sheet.cellH
    const cctx = c.getContext("2d")!
    // Cópia do buffer original da célula — o original nunca é alterado.
    const img = new ImageData(
      new Uint8ClampedArray(cell.imageData.data),
      sheet.cellW,
      sheet.cellH,
    )
    if (anyCustom) {
      if (shirt !== ORIGINAL_SLOT)
        recolorWithMask(img.data, cell.shirtMask, shirt)
      if (shorts !== ORIGINAL_SLOT)
        recolorWithMask(img.data, cell.shortsMask, shorts)
      if (effSocks !== ORIGINAL_SLOT)
        recolorWithMask(img.data, cell.socksMask, effSocks)
    }
    cctx.putImageData(img, 0, 0)
    return c
  })
  if (recolorCache.size >= CACHE_MAX) {
    const first = recolorCache.keys().next().value
    if (first !== undefined) recolorCache.delete(first)
  }
  recolorCache.set(key, frames)
  return frames
}

/** Invalida o cache de frames (reprovação de máscara / testes). */
export function clearRecolorCache(): void {
  recolorCache.clear()
}

/** Extrai o ImageData de UM frame do sheet ORIGINAL (prova visual). */
export async function getOriginalFrameImageData(
  frame: number,
): Promise<ImageData> {
  const sheet = await loadSheetWithMasks()
  const cell = sheet.cells[Math.max(0, Math.min(SHEET_FRAMES - 1, frame))]
  return new ImageData(
    new Uint8ClampedArray(cell.imageData.data),
    sheet.cellW,
    sheet.cellH,
  )
}

/** Máscara de UMA peça em UM frame, para a prova visual de vazamento. */
export async function getPieceMask(
  frame: number,
  piece: UniformPieceKey,
): Promise<PieceMaskResult> {
  const sheet = await loadSheetWithMasks()
  const cell = sheet.cells[Math.max(0, Math.min(SHEET_FRAMES - 1, frame))]
  const m =
    piece === "shirt"
      ? cell.shirtMask
      : piece === "shorts"
        ? cell.shortsMask
        : cell.socksMask
  return { mask: m, w: sheet.cellW, h: sheet.cellH }
}

/** URL do sheet real (prova visual / fallback do painel de depuração). */
export { spriteUrl as PROOF_SPRITE_URL }
