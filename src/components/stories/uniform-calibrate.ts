/**
 * GoPlay Motion Avatar — Etapa 2A (máscaras corrigidas)
 *
 * CAUSA RAIZ DO VAZAMENTO (auditoria da 2A anterior): a máscara antiga aceitava
 * QUALQUER pixel com matiz dentro da janela de cor da peça em qualquer posição
 * do frame. A cor Dourado Soft dos meiões compartilha matiz (30°–70°) com
 * tons de PELE (sombras do rosto, braços, mãos e pernas expostas), então a
 * janela de matiz sozinha não separa tecido de pele. A nova máscara adiciona
 * TRÊS barreiras que a antiga não tinha:
 *
 * 1. JANELA ESTREITA DE MATIZ POR PEÇA + PISO DE SATURAÇÃO — pele tem
 *    saturação baixa (≤ 0,45) e matiz em torno de 20°–50°; tecido roxo tem
 *    matiz ≥ 200°. A janela do dourado é restrita a pixels com saturação
 *    muito acima da pele (o tecido do meião é saturado, a pele não).
 * 2. ANCORAGEM POR REGIÃO (REGION GROWING) — a peça só é aceita se estiver
 *    CONECTADA por preenchimento (flood fill 4-conectado) a uma âncora
 *    calculada no CENTRO GEOMÉTRICO da peça no frame: camisa no tronco, calção
 *    no quadril, meiões nas canelas. Pixels de pele com matiz semelhante, mas
 *    desconectados da âncora do tecido (rosto, braços, bola), ficam fora.
 * 3. EXCLUSÕES DURAS — bola (núcleo branco + contorno escuro, região alta do
 *    frame), chuteiras (região baixa), sombras projetadas (alfa baixo + V
 *    baixo) e fundo (alfa = 0) são descartados por posição Y e por
 *    luminosidade, ANTES do flood fill.
 *
 * A reconstrução preserva textura/dobras/iluminação: a recoloração troca APENAS
 * o matiz (H), mantém a saturação original do pixel (S) e preserva a
 * luminosidade relativa (V) — ver uniform-recolor.ts. Nada fora da máscara é
 * tocado: os pixels não-marcados são copiados byte a byte do original.
 */

/** Chave de uma peça do uniforme. */
export type UniformPieceKey = "shirt" | "shorts" | "socks"

/** Frame do sheet: 4 colunas × 4 linhas. */
export const SHEET_COLS = 4
export const SHEET_ROWS = 4
export const SHEET_FRAMES = 16

/* ------------------------------------------------------------------ */
/* Âncoras (fração da célula): centro geométrico de cada peça no       */
/* futebolista em corrida com bola, medido no frame 0 do asset real.   */
/* ------------------------------------------------------------------ */
interface PieceAnchor {
  x: number
  y: number
}
const PIECE_ANCHORS: Record<UniformPieceKey, PieceAnchor> = {
  shirt: { x: 0.5, y: 0.38 },
  shorts: { x: 0.5, y: 0.52 },
  socks: { x: 0.5, y: 0.72 },
}

/**
 * Janela de cor por peça, medida no histograma do frame 0 do asset real
 * (Roxo Serenity + Dourado Soft). A janela de cada peça é APENAS para o
 * flood fill: o pixel só entra na máscara se estiver conectado à âncora
 * AND dentro da janela.
 */
interface PieceWindow {
  hue: [number, number]
  satMin: number
  valMin: number
}
const PIECE_WINDOW: Record<UniformPieceKey, PieceWindow> = {
  // Roxo Serenity: matiz ≈ 250°–300° (HSL), S alto no tecido.
  shirt: { hue: [220, 330], satMin: 0.18, valMin: 0.12 },
  // Dourado Soft: matiz ≈ 40°–60°, MAS com piso de saturação acima da pele
  // (pele do personagem tem S ≤ 0,45; o tecido do meião tem S ≥ 0,55).
  socks: { hue: [25, 75], satMin: 0.5, valMin: 0.15 },
  // Calção: mesmo tecido roxo da camisa (mesma janela, outra âncora).
  shorts: { hue: [220, 330], satMin: 0.18, valMin: 0.12 },
}

/**
 * Faixas Y (fração da célula) que CADA peça pode ocupar — complementa a
 * âncora: a camisa não desce abaixo do quadril, o meião não sobe acima do
 * joelho etc. Bloqueia vazamento por desconexão da âncora (frame com pose
 * muito diferente) e bloqueia bola/chuteiras/sombras por posição.
 */
const PIECE_Y_RANGE: Record<UniformPieceKey, [number, number]> = {
  shirt: [0.2, 0.5],
  shorts: [0.44, 0.62],
  socks: [0.6, 0.92],
}

/**
 * Exclusões duras por posição (fração da célula): a bola é carregada na mão
 * levantada (região alta, x > 0,62) e as chuteiras ocupam o piso (y > 0,8).
 * Essas regiões JAMAIS entram em qualquer máscara.
 */
const HARD_EXCLUSIONS = [
  // Bola: círculo alto à direita do peito (x 0,6–0,92, y 0,12–0,4).
  { x: [0.6, 0.95] as const, y: [0.08, 0.42] as const },
  // Chuteiras/pés: base do frame.
  { x: [0, 1] as const, y: [0.84, 1] as const },
]

function inRange(v: number, [a, b]: readonly [number, number]) {
  return v >= a && v <= b
}

function inAnyHardExclusion(xf: number, yf: number): boolean {
  for (const e of HARD_EXCLUSIONS) {
    if (inRange(xf, e.x) && inRange(yf, e.y)) return true
  }
  return false
}

/* ------------------------------------------------------------------ */
/* Conversões de cor                                                   */
/* ------------------------------------------------------------------ */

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
    if (max === rr) h = ((gg - bb) / d) % 6
    else if (max === gg) h = (bb - rr) / d + 2
    else h = (rr - gg) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, max === 0 ? 0 : d / max, max]
}

/* ------------------------------------------------------------------ */
/* Calibração (evidência numérica para a prova visual)                 */
/* ------------------------------------------------------------------ */

export interface CalibrationEvidence {
  /** Pixels marcados por peça no frame 0. */
  pieces: CalibrationPieceEvidence[]
  /** Total de pixels opacos no frame 0. */
  opaquePixels: number
  /** Modo efetivo: as 3 âncoras encontraram tecido? */
  mode: "separated" | "partial" | "whole"
}

let calibrationCache: CalibrationEvidence | null = null

interface CalibrationPieceEvidence {
  piece: UniformPieceKey
  pixels: number
  pctOfOpaque: number
}

/**
 * Carrega o sheet real e calcula a evidência de calibração (frame 0).
 * Em cache no módulo: a auditoria roda uma única vez por sessão.
 */
export async function getUniformCalibration(): Promise<CalibrationEvidence> {
  if (calibrationCache) return calibrationCache
  const sheet = await loadImageFromModule()
  const { w, h } = cellSize(sheet)
  const frame = frameImageData(sheet, 0, w, h)
  const opaque = countOpaque(frame)
  const pieces = (["shirt", "shorts", "socks"] as UniformPieceKey[]).map(
    (piece) => {
      const { mask } = computePieceMask(frame, w, h, piece)
      let pixels = 0
      for (let i = 0; i < mask.length; i++) if (mask[i]) pixels++
      return {
        piece,
        pixels,
        pctOfOpaque: opaque > 0 ? pixels / opaque : 0,
      }
    },
  )
  const anchorsFound = pieces.filter((p) => p.pixels > 30).length
  calibrationCache = {
    pieces,
    opaquePixels: opaque,
    mode:
      anchorsFound === 3
        ? "separated"
        : anchorsFound >= 2
          ? "partial"
          : "whole",
  }
  return calibrationCache
}

/** Invalida o cache (para trocar o asset em dev — não usado em produção). */
export function resetUniformCalibration(): void {
  calibrationCache = null
}

function countOpaque(img: ImageData): number {
  let n = 0
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 24) n++
  return n
}

/* ------------------------------------------------------------------ */
/* Carregamento do sheet                                               */
/* ------------------------------------------------------------------ */

let sheetImageCache: HTMLImageElement | null = null
let sheetImagePromise: Promise<HTMLImageElement> | null = null

async function loadImageFromModule(): Promise<HTMLImageElement> {
  if (sheetImageCache) return sheetImageCache
  if (sheetImagePromise) return sheetImagePromise
  sheetImagePromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = "async"
    img.onload = () => {
      sheetImageCache = img
      sheetImagePromise = null
      resolve(img)
    }
    img.onerror = () => {
      sheetImagePromise = null
      reject(new Error("Falha ao carregar o sprite sheet do Motion Avatar"))
    }
    img.src = getSheetSrc()
  })
  return sheetImagePromise
}

/**
 * URL do sheet real (mesma import do componente). Import estático do asset:
 * o bundler resolve o hash e o cache buster ?v= segue o padrão do projeto.
 */
import sheetUrl from "../../assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"
import { MOTION_AVATAR_SHEET_BUSTER } from "./motion-avatars"

function getSheetSrc(): string {
  return `${sheetUrl}?v=${MOTION_AVATAR_SHEET_BUSTER}`
}

interface CellDims {
  w: number
  h: number
}
function cellSize(img: HTMLImageElement): CellDims {
  return {
    w: Math.floor(img.naturalWidth / SHEET_COLS),
    h: Math.floor(img.naturalHeight / SHEET_ROWS),
  }
}

function frameImageData(
  img: HTMLImageElement,
  frame: number,
  w: number,
  h: number,
): ImageData {
  const col = frame % SHEET_COLS
  const row = Math.floor(frame / SHEET_COLS)
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.drawImage(img, col * w, row * h, w, h, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h)
}

/* ------------------------------------------------------------------ */
/* Máscara por peça                                                    */
/* ------------------------------------------------------------------ */

export interface PieceMask {
  mask: Uint8Array
  w: number
  h: number
}

interface PieceMaskSeed {
  mask: Uint8Array
  seed: Uint8Array
}

/**
 * Calcula a máscara da peça em UM frame:
 * 1. descarta pixels em regiões de exclusão dura (bola, chuteiras);
 * 2. descarta pixels fora da faixa Y da peça, fora da janela de cor ou com
 *    alfa muito baixo (sombras);
 * 3. a partir da âncora da peça, faz flood fill 4-conectado aceitando apenas
 *    pixels que passaram no teste 2 (a peça é um blob CONECTADO de tecido;
 *    pele/bola/chuteiras de mesma matiz ficam desconectadas da âncora).
 *
 * Retorna também a imagem de sementes (pixels que passaram no teste 2) para a
 * prova visual mostrar onde o critério de cor atinge — e o que o flood fill
 * excluiu.
 */
export function computePieceMask(
  frame: ImageData,
  w: number,
  h: number,
  piece: UniformPieceKey,
): PieceMaskSeed {
  const mask = new Uint8Array(w * h)
  const seed = new Uint8Array(w * h)
  const win = PIECE_WINDOW[piece]
  const [yMin, yMax] = PIECE_Y_RANGE[piece]
  const anchor = PIECE_ANCHORS[piece]
  const data = frame.data

  // Passo 1+2: teste de cor + posição por pixel (sementes).
  for (let y = 0; y < h; y++) {
    const yf = y / h
    if (!inRange(yf, [yMin, yMax])) continue
    for (let x = 0; x < w; x++) {
      const xf = x / w
      if (inAnyHardExclusion(xf, yf)) continue
      const p = (y * w + x) * 4
      const a = data[p + 3]
      if (a <= 24) continue // fundo ou sombra com alfa baixo
      const [hue, sat, val] = rgbToHsv(data[p], data[p + 1], data[p + 2])
      if (val < win.valMin) continue // sombra projetada / contorno escuro
      if (sat < win.satMin) continue // PELE: saturação baixa
      let hueOk: boolean
      if (win.hue[0] <= win.hue[1]) {
        hueOk = hue >= win.hue[0] && hue <= win.hue[1]
      } else {
        hueOk = hue >= win.hue[0] || hue <= win.hue[1] // janela circular
      }
      if (!hueOk) continue
      seed[y * w + x] = 1
    }
  }

  // Passo 3: flood fill 4-conectado a partir da âncora.
  const ax = Math.min(w - 1, Math.max(0, Math.round(anchor.x * w)))
  const ay = Math.min(h - 1, Math.max(0, Math.round(anchor.y * h)))
  const stack: number[] = []
  // A âncora exata pode cair em um pixel escuro (costura/dobra): procurar a
  // semente válida mais próxima dentro de um raio de 8 px.
  const R = 8
  let startIdx = -1
  outer: for (let r = 0; r <= R; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
        const nx = ax + dx
        const ny = ay + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
        if (seed[ny * w + nx]) {
          startIdx = ny * w + nx
          break outer
        }
      }
    }
  }
  if (startIdx >= 0) {
    stack.push(startIdx)
    mask[startIdx] = 1
    while (stack.length > 0) {
      const idx = stack.pop()!
      const ix = idx % w
      const iy = (idx - ix) / w
      // 4-vizinhos
      if (ix > 0 && seed[idx - 1] && !mask[idx - 1]) {
        mask[idx - 1] = 1
        stack.push(idx - 1)
      }
      if (ix < w - 1 && seed[idx + 1] && !mask[idx + 1]) {
        mask[idx + 1] = 1
        stack.push(idx + 1)
      }
      if (iy > 0 && seed[idx - w] && !mask[idx - w]) {
        mask[idx - w] = 1
        stack.push(idx - w)
      }
      if (iy < h - 1 && seed[idx + w] && !mask[idx + w]) {
        mask[idx + w] = 1
        stack.push(idx + w)
      }
    }
  }
  return { mask, seed }
}

/* ------------------------------------------------------------------ */
/* Máscaras por frame (pré-computadas para os 16 frames)               */
/* ------------------------------------------------------------------ */

export interface SheetMasks {
  w: number
  h: number
  /** mask[piece][frame] */
  masks: Record<UniformPieceKey, Uint8Array[]>
  /** seed[piece][frame] — sementes ANTES do flood fill (prova visual). */
  seeds: Record<UniformPieceKey, Uint8Array[]>
}

let sheetMasksCache: Promise<SheetMasks> | null = null

export function getSheetMasks(): Promise<SheetMasks> {
  if (sheetMasksCache) return sheetMasksCache
  sheetMasksCache = (async () => {
    const sheet = await loadImageFromModule()
    const { w, h } = cellSize(sheet)
    const masks: Record<UniformPieceKey, Uint8Array[]> = {
      shirt: [],
      shorts: [],
      socks: [],
    }
    const seeds: Record<UniformPieceKey, Uint8Array[]> = {
      shirt: [],
      shorts: [],
      socks: [],
    }
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const frame = frameImageData(sheet, f, w, h)
      for (const piece of ["shirt", "shorts", "socks"] as UniformPieceKey[]) {
        const { mask, seed } = computePieceMask(frame, w, h, piece)
        masks[piece].push(mask)
        seeds[piece].push(seed)
      }
    }
    return { w, h, masks, seeds }
  })()
  return sheetMasksCache
}

/** Carrega um frame específico em resolução nativa (para a prova visual). */
export async function getFrameImageData(frame: number): Promise<ImageData> {
  const sheet = await loadImageFromModule()
  const { w, h } = cellSize(sheet)
  return frameImageData(sheet, frame, w, h)
}
