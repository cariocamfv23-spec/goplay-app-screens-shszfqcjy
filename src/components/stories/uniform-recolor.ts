/**
 * GoPlay Motion Avatar — Etapa 2A
 * Recoloração por camadas do futebolista: camisa, calção e meiões.
 *
 * TÉCNICA (auditada e autorizada pelo usuário):
 * O sprite sheet é um PNG achatado. Os pixels do uniforme são isolados por
 * MÁSCARA DE COR em espaço HSV — os tons do uniforme (bordô/dourado) são
 * chaves distintivas de pele, bola, chuteiras, cabelo e sombras:
 *   - Pele: bege/tan (matiz 8–58°, saturação baixa ≤ 0.30, brilho alto);
 *   - Bola: branco/preto/cinza (saturação < 0.35) e reflexos claros;
 *   - Chuteiras: dourado/laranja (matiz 30–55°, S ≥ 0.40);
 *   - Cabelo: castanho escuro (matiz 10–40°, V < 0.32);
 *   - Uniforme bordô: matiz 330–25° (wrap em 360°) com S ≥ 0.30.
 *
 * O recolor preserva o BRILHO (V) por pixel — dobras, costuras, sombras,
 * volumes e textura do tecido permanecem idênticos; só matiz/saturação mudam,
 * modulados pela saturação relativa do pixel. O canal alfa é intocado. Nada
 * de filtro global de matiz.
 *
 * Performance: o sheet é decodificado UMA VEZ por sessão; máscaras e ImageData
 * de cada uma das 16 células são extraídos uma única vez na carga. O recolor
 * de uma combinação de cores roda sobre cópias desses buffers e o resultado
 * (canvas por frame) é cacheado (LRU) — a animação nunca é refeita e não há
 * processamento por frame de exibição.
 */

import spriteUrl from "@/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"

/* ------------------------------------------------------------------ */
/* Configuração das peças (HSV, matiz em graus)                        */
/* ------------------------------------------------------------------ */

/** Janela HSV de uma peça: matiz com wrap-around em 360°. */
export interface PieceHsvRange {
  hMin: number
  hMax: number
  sMin: number
  sMax: number
  vMin: number
  vMax: number
}

/**
 * Janela HSV calibrada para o uniforme bordô do futebolista. Bordô: matiz
 * ~330–25° (wrap) com S ≥ 0.30 — separa de pele (S ≤ 0.30 em H 8–58, mas
 * com V alto e S baixa), de bola (S < 0.35) e de dourado (H 30–55, S ≥ 0.40,
 * excluído explicitamente).
 */
export const SHIRT_RANGE: PieceHsvRange = {
  hMin: 330,
  hMax: 25,
  sMin: 0.3,
  sMax: 1,
  vMin: 0.08,
  vMax: 0.94,
}
export const SHORTS_RANGE: PieceHsvRange = SHIRT_RANGE
export const SOCKS_RANGE: PieceHsvRange = SHIRT_RANGE

/**
 * Zonas EXCLUÍDAS (subtraídas da máscara) — protegem pele, cabelo, chuteiras
 * e bola mesmo dentro da janela de matiz do uniforme.
 */
const SKIN_RANGE: PieceHsvRange = {
  hMin: 8,
  hMax: 58,
  sMin: 0,
  sMax: 0.3,
  vMin: 0.3,
  vMax: 1,
}
const HAIR_RANGE: PieceHsvRange = {
  hMin: 10,
  hMax: 40,
  sMin: 0,
  sMax: 0.65,
  vMin: 0,
  vMax: 0.32,
}
const GOLD_RANGE: PieceHsvRange = {
  hMin: 30,
  hMax: 55,
  sMin: 0.4,
  sMax: 1,
  vMin: 0.25,
  vMax: 1,
}

/** Matiz alvo padrão (vermelho vivo) para detecção de vazamento na prova. */
export const PROOF_TARGET = "#e02020"

/**
 * Saturação de referência do tecido do uniforme original (bordô). A saturação
 * final do pixel recolorido é a saturação do alvo escalada pela saturação do
 * pixel original relativa a essa referência — sombras ficam dessaturadas e
 * realces saturados, como no tecido original.
 */
export const GARMENT_REF_SATURATION = 0.55

/** Grade do sprite sheet (def do motion-avatars.ts, futebolista 4×4). */
export const SHEET_COLS = 4
export const SHEET_ROWS = 4
export const SHEET_FRAMES = SHEET_COLS * SHEET_ROWS
/** Sentinela "use a cor original" nos slots do seletor. */
export const ORIGINAL_SLOT = "original"

/* ------------------------------------------------------------------ */
/* Conversões de cor                                                   */
/* ------------------------------------------------------------------ */

/** rgb 0–255 → hsv (h 0–360, s/v 0–1). */
export function rgbToHsv(
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d + 6) % 6
    else if (max === gg) h = (bb - rr) / d + 2
    else h = (rr - gg) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : d / max
  return [h, s, max]
}

/** hex "#rgb"/"#rrggbb" → rgb 0–255. */
export function hexToRgb(hex: string): [number, number, number] {
  const s = hex.replace("#", "")
  const full =
    s.length === 3
      ? s
          .split("")
          .map((c) => c + c)
          .join("")
      : s
  const n = parseInt(full.slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** hsv → rgb 0–255. */
export function hsvToRgb(
  h: number,
  s: number,
  v: number,
): [number, number, number] {
  const c = v * s
  const hp = h / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0
  let g = 0
  let b = 0
  if (hp < 1) [r, g, b] = [c, x, 0]
  else if (hp < 2) [r, g, b] = [x, c, 0]
  else if (hp < 3) [r, g, b] = [0, c, x]
  else if (hp < 4) [r, g, b] = [0, x, c]
  else if (hp < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = v - c
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ]
}

/* ------------------------------------------------------------------ */
/* Máscaras                                                            */
/* ------------------------------------------------------------------ */

function inRange(h: number, s: number, v: number, r: PieceHsvRange): boolean {
  const inHue =
    r.hMin <= r.hMax ? h >= r.hMin && h <= r.hMax : h >= r.hMin || h <= r.hMax // wrap em 360°
  return inHue && s >= r.sMin && s <= r.sMax && v >= r.vMin && v <= r.vMax
}

/** O pixel pertence a alguma zona EXCLUÍDA (pele/cabelo/dourado)? */
export function inExclusion(h: number, s: number, v: number): boolean {
  return (
    inRange(h, s, v, SKIN_RANGE) ||
    inRange(h, s, v, HAIR_RANGE) ||
    inRange(h, s, v, GOLD_RANGE)
  )
}

/**
 * Máscara da peça para UM frame (célula): Uint8Array (1 = pixel do uniforme).
 * Janela HSV da peça + exclusões de pele/cabelo/dourado. Alfa baixo = fora.
 */
export function buildPieceMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  range: PieceHsvRange,
): Uint8Array {
  const mask = new Uint8Array(width * height)
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (data[p + 3] < 24) continue // fora do personagem
    const [h, s, v] = rgbToHsv(data[p], data[p + 1], data[p + 2])
    if (inRange(h, s, v, range) && !inExclusion(h, s, v)) mask[i] = 1
  }
  return mask
}

/* ------------------------------------------------------------------ */
/* Recolor (preserva brilho/luminosidade por pixel)                    */
/* ------------------------------------------------------------------ */

/**
 * Recolore os pixels marcados na máscara para o tom alvo PRESERVANDO o brilho
 * (V) exato do pixel original — dobras, costuras, sombras, volumes e textura
 * permanecem. A saturação do alvo é modulada pela saturação relativa do pixel
 * (GARMENT_REF_SATURATION). Alfa e pixels fora da máscara: intocados.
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
    const sRel = Math.min(1.6, sOrig / GARMENT_REF_SATURATION)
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
  /** Máscara por peça para esta célula, construída uma vez. */
  shirtMask: Uint8Array
  shortsMask: Uint8Array
  socksMask: Uint8Array
}

interface SheetData {
  width: number
  height: number
  cellW: number
  cellH: number
  cells: CellData[]
}

let sheetCache: SheetData | null = null
let sheetLoadPromise: Promise<SheetData> | null = null

function extractCell(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  cw: number,
  ch: number,
  range: PieceHsvRange,
): CellData {
  const c = document.createElement("canvas")
  c.width = cw
  c.height = ch
  const cctx = c.getContext("2d", { willReadFrequently: true })!
  cctx.drawImage(ctx.canvas, sx, sy, cw, ch, 0, 0, cw, ch)
  const imageData = cctx.getImageData(0, 0, cw, ch)
  return {
    imageData,
    shirtMask: buildPieceMask(imageData.data, cw, ch, range),
    shortsMask: buildPieceMask(imageData.data, cw, ch, range),
    socksMask: buildPieceMask(imageData.data, cw, ch, range),
  }
}

/**
 * Carga do sheet + recorte das 16 células + máscaras por peça — TUDO uma
 * única vez por sessão. Falhas propagam para o chamador exibir fallback.
 */
export function loadSheetWithMasks(): Promise<SheetData> {
  if (sheetCache) return Promise.resolve(sheetCache)
  if (sheetLoadPromise) return sheetLoadPromise
  sheetLoadPromise = new Promise<SheetData>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) {
          reject(new Error("canvas 2d indisponível"))
          return
        }
        ctx.drawImage(img, 0, 0)
        const cellW = Math.floor(canvas.width / SHEET_COLS)
        const cellH = Math.floor(canvas.height / SHEET_ROWS)
        const cells: CellData[] = []
        for (let f = 0; f < SHEET_FRAMES; f++) {
          const col = f % SHEET_COLS
          const row = Math.floor(f / SHEET_COLS)
          cells.push(
            extractCell(
              ctx,
              col * cellW,
              row * cellH,
              cellW,
              cellH,
              SHIRT_RANGE,
            ),
          )
        }
        sheetCache = {
          width: canvas.width,
          height: canvas.height,
          cellW,
          cellH,
          cells,
        }
        resolve(sheetCache)
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = () => reject(new Error("falha ao carregar sprite sheet"))
    img.src = spriteUrl
  })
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
 * 16 células de ~120px são leves inclusive no Galaxy A54; o frame 0 chega
 * junto do lote (prévia imediata no primeiro paint do seletor).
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
    if (shirt !== ORIGINAL_SLOT)
      recolorWithMask(img.data, cell.shirtMask, shirt)
    if (shorts !== ORIGINAL_SLOT)
      recolorWithMask(img.data, cell.shortsMask, shorts)
    if (socks !== ORIGINAL_SLOT)
      recolorWithMask(img.data, cell.socksMask, socks)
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
  piece: "shirt" | "shorts" | "socks",
): Promise<{ mask: Uint8Array w: number h: number }> {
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
