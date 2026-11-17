/**
 * GoPlay Motion Avatar — Etapa 2A (fecho)
 * INSPEÇÃO REAL DO ASSET em runtime: decodifica a folha 4×4 REAL do projeto
 * (src/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png) via
 * canvas (o mesmo ambiente onde as máscaras rodam) e extrai as janelas HSV
 * REAIS de camisa, calção e meiões — sem imagem de referência genérica.
 *
 * Método (data-driven, com evidências numéricas):
 *  1. Histograma de matiz dos pixels cromáticos (S ≥ 0.28, V ≥ 0.12) de todos
 *     os 16 frames → cluster dominante = matiz real do uniforme;
 *  2. Perfil vertical de cobertura (48 bandas por célula, agregado dos 16
 *     frames) dos pixels do uniforme → runs = torso / quadril / pernas;
 *  3. Segmentação: 3 runs distintos → "separated" (SHIRT/SHORTS/SOCKS com
 *     bandas e janelas próprias). 2 runs → o bloco inferior (calção+meiões)
 *     é subdividido em perfil FINO (96 sub-bandas, vale mais profundo entre
 *     dois picos com massa balanceada): sucesso → "separated" com a divisão
 *     calção/meiões; fracasso → "partial" (calção e meiões compartilham
 *     janela — o seletor sincroniza as duas cores). 1 run ou menos → "whole"
 *     (peças indistinguíveis — o seletor BLOQUEIA a personalização);
 *  4. Refino por frame: cada fronteira desliza ±3 bandas seguindo o vale do
 *     perfil daquele frame (acompanha a oscilação da corrida).
 *
 * REGRA DO USUÁRIO: camisa, calção e meiões têm MÁSCARAS SEPARADAS (janela
 * HSV própria + banda vertical própria + exclusões de pele/cabelo/chuteira/
 * bola). A máscara de uma peça NUNCA é a mesma da outra — em modo "partial"
 * (não separável) o par calção/meiões é recolorido JUNTO e o seletor impede
 * cores diferentes para o par; em "whole" nada é recolorido.
 *
 * A saturação de referência do tecido (refSaturation) é a mediana REAL dos
 * pixels do uniforme — o recolor usa o brilho V por pixel e esta referência.
 */

import spriteUrl from "@/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"

export const SHEET_COLS = 4
export const SHEET_ROWS = 4
export const SHEET_FRAMES = SHEET_COLS * SHEET_ROWS

const BANDS = 48
/** Resolução fina para subdividir o bloco inferior (calção vs meiões). */
const FINE_BANDS = 96

export type UniformMode = "separated" | "partial" | "whole"
export type UniformPiece = "shirt" | "shorts" | "socks"

/** Janela HSV de uma peça (matiz com wrap em 360°) + banda vertical. */
export interface PieceMaskSpec {
  hMin: number
  hMax: number
  sMin: number
  sMax: number
  vMin: number
  vMax: number
  /** Banda vertical global, em frações da altura da célula (0 = topo). */
  yTop: number
  yBottom: number
}

export interface PieceEvidence {
  piece: UniformPiece
  pixels: number
  pctOfGarment: number
  hueMean: number
  hueStd: number
  sP5: number
  sP95: number
  vP5: number
  vP95: number
}

export interface BandRun {
  /** Início/fim em frações da altura da célula. */
  start: number
  end: number
  pixels: number
}

export interface CalibrationEvidence {
  sheetW: number
  sheetH: number
  cellW: number
  cellH: number
  opaquePixels: number
  garmentPixels: number
  garmentPctOfOpaque: number
  /** Matiz dominante do uniforme (circular) e desvio, em graus. */
  hueMean: number
  hueStd: number
  /** Histograma de matiz (72 bins de 5°) dos pixels cromáticos. */
  hueBins: number[]
  satMedian: number
  runs: BandRun[]
  pieces: PieceEvidence[]
}

/** Fronteiras verticais refinadas POR FRAME (frações da altura da célula). */
export interface FrameBoundaries {
  /** Base do torso (camisa) = topo do bloco inferior. */
  b1: number
  /** Divisão calção/meiões — null quando as peças não são separáveis. */
  b2: number | null
}

export interface Calibration {
  mode: UniformMode
  cellW: number
  cellH: number
  boundariesPerFrame: FrameBoundaries[]
  shirt: PieceMaskSpec
  shorts: PieceMaskSpec
  socks: PieceMaskSpec
  refSaturation: number
  evidence: CalibrationEvidence
}

/* ------------------------------------------------------------------ */
/* Conversões de cor (fonte única — reexportadas pelo uniform-recolor) */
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

/** Matiz dentro de janela com wrap em 360°. */
export function hueIn(h: number, hMin: number, hMax: number): boolean {
  return hMin <= hMax ? h >= hMin && h <= hMax : h >= hMin || h <= hMax
}

function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360
}

interface CircularStatsResult {
  mean: number
  std: number
}

function circularStats(hues: number[]): CircularStatsResult {
  const n = hues.length || 1
  let sinSum = 0
  let cosSum = 0
  for (const h of hues) {
    const rad = (h * Math.PI) / 180
    sinSum += Math.sin(rad)
    cosSum += Math.cos(rad)
  }
  const mean = norm360((Math.atan2(sinSum / n, cosSum / n) * 180) / Math.PI)
  const r = Math.hypot(sinSum / n, cosSum / n)
  const std = Math.sqrt(Math.max(0, -2 * Math.log(Math.max(r, 1e-9)))) * 57.2958
  return { mean, std }
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.round((sorted.length - 1) * p)
  return sorted[Math.min(sorted.length - 1, Math.max(0, idx))]
}

/* ------------------------------------------------------------------ */
/* Zonas excluídas (pele / cabelo / chuteira dourada / bola acromática) */
/* ------------------------------------------------------------------ */

/** O pixel pertence a uma zona protegida? (subtraído de toda máscara) */
export function inExclusion(h: number, s: number, v: number): boolean {
  if (v <= 0.14) return true // contornos quase pretos
  if (s <= 0.16) return true // bola/acessórios acromáticos
  if (hueIn(h, 5, 60) && s <= 0.55 && v >= 0.32) return true // pele
  if (hueIn(h, 30, 55) && s >= 0.4 && v >= 0.25) return true // chuteira dourada
  return false
}

/* ------------------------------------------------------------------ */
/* Carga do asset real                                                 */
/* ------------------------------------------------------------------ */

let imgEl: HTMLImageElement | null = null
let imgPromise: Promise<HTMLImageElement> | null = null

/** Carrega o sprite sheet real UMA vez por sessão. */
export function loadSheetImage(): Promise<HTMLImageElement> {
  if (imgEl) return Promise.resolve(imgEl)
  if (imgPromise) return imgPromise
  imgPromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      imgEl = img
      resolve(img)
    }
    img.onerror = () => reject(new Error("falha ao carregar sprite sheet real"))
    img.src = spriteUrl
  })
  return imgPromise
}

/* ------------------------------------------------------------------ */
/* Análise                                                             */
/* ------------------------------------------------------------------ */

interface GarmentSample {
  frame: number
  band: number
  h: number
  s: number
  v: number
}

function detectRuns(profile: number[]): number[][] {
  const maxCov = Math.max(...profile, 0)
  if (maxCov <= 0) return []
  const thr = Math.max(0.02, maxCov * 0.28)
  const runs: number[][] = []
  let start = -1
  for (let i = 0; i < BANDS; i++) {
    if (profile[i] >= thr) {
      if (start < 0) start = i
    } else if (start >= 0) {
      runs.push([start, i - 1])
      start = -1
    }
  }
  if (start >= 0) runs.push([start, BANDS - 1])
  // Mescla runs separados por 1 banda apenas (ruído de contorno).
  const merged: number[][] = []
  for (const r of runs) {
    const prev = merged[merged.length - 1]
    if (prev && r[0] - prev[1] <= 1) prev[1] = r[1]
    else merged.push([...r])
  }
  return merged.filter((r) => r[1] - r[0] >= 1)
}

function refineBoundary(frameProfile: number[], guessFrac: number): number {
  const g = Math.round(guessFrac * BANDS)
  const from = Math.max(1, g - 3)
  const to = Math.min(BANDS - 2, g + 3)
  let best = from
  let bestVal = Infinity
  for (let i = from; i <= to; i++) {
    if (frameProfile[i] < bestVal) {
      bestVal = frameProfile[i]
      best = i
    }
  }
  return (best + 0.5) / BANDS
}

function makeSpec(
  hues: number[],
  sats: number[],
  vals: number[],
  yTop: number,
  yBottom: number,
): PieceMaskSpec {
  const { mean, std } = circularStats(hues)
  const half = Math.min(40, Math.max(11, std * 2.5))
  const sSorted = [...sats].sort((a, b) => a - b)
  const vSorted = [...vals].sort((a, b) => a - b)
  return {
    hMin: norm360(mean - half),
    hMax: norm360(mean + half),
    sMin: Math.max(0.18, percentile(sSorted, 0.05) - 0.06),
    sMax: Math.min(1, percentile(sSorted, 0.95) + 0.06),
    vMin: Math.max(0.08, percentile(vSorted, 0.05) - 0.06),
    vMax: Math.min(0.97, percentile(vSorted, 0.95) + 0.06),
    yTop,
    yBottom,
  }
}

/** Bandas (frações y) das 3 peças para um frame, conforme o modo. */
export function pieceBandsForFrame(
  cal: Calibration,
  frame: number,
): [[number, number], [number, number], [number, number]] {
  const fb = cal.boundariesPerFrame[frame] ?? { b1: 0.5, b2: null }
  if (cal.mode === "separated") {
    const b1 = fb.b1
    const b2 = fb.b2 ?? (cal.shorts.yBottom + cal.socks.yTop) / 2
    return [
      [0, b1],
      [b1, b2],
      [b2, 1],
    ]
  }
  if (cal.mode === "partial") {
    return [
      [0, fb.b1],
      [fb.b1, 1],
      [fb.b1, 1],
    ]
  }
  return [
    [0, 1],
    [0, 1],
    [0, 1],
  ]
}

/**
 * Tenta subdividir o bloco inferior (calção+meiões indistinguíveis no perfil
 * grosso) em perfil FINO: procura o vale mais profundo entre dois picos com
 * massa balanceada. Retorna a divisão (fração global y) e as amostras de cada
 * lado, ou null quando não há vale confiável (peças realmente contínuas).
 */
interface BlockSplit {
  split: number
  upper: GarmentSample[]
  lower: GarmentSample[]
}

function trySubdivideBlock(
  samples: GarmentSample[],
  blockStart: number,
  blockEnd: number,
): BlockSplit | null {
  const inBlock = samples.filter(
    (x) => x.band / BANDS >= blockStart && x.band / BANDS < blockEnd,
  )
  if (inBlock.length < 300) return null
  const prof = new Array<number>(FINE_BANDS).fill(0)
  for (const smp of inBlock) {
    const rel = (smp.band / BANDS - blockStart) / (blockEnd - blockStart)
    const fi = Math.min(
      FINE_BANDS - 1,
      Math.max(0, Math.floor(rel * FINE_BANDS)),
    )
    prof[fi]++
  }
  // Suavização (janela 3) — mata ruído de contorno sem apagar vales reais.
  const sm = prof.map((_, i) => {
    const a = prof[Math.max(0, i - 1)]
    const c = prof[Math.min(FINE_BANDS - 1, i + 1)]
    return (a + prof[i] + c) / 3
  })
  let total = 0
  for (const v of sm) total += v
  if (total <= 0) return null
  // Prefixos: pico à esquerda e massa acumulada.
  const leftPeak = new Array<number>(FINE_BANDS).fill(0)
  const cum = new Array<number>(FINE_BANDS).fill(0)
  let acc = 0
  let lp = 0
  for (let i = 0; i < FINE_BANDS; i++) {
    lp = Math.max(lp, sm[i])
    leftPeak[i] = lp
    acc += sm[i]
    cum[i] = acc
  }
  let bestSplit = -1
  let bestScore = 0
  for (let i = 8; i < FINE_BANDS - 8; i++) {
    let rp = 0
    for (let j = i; j < FINE_BANDS; j++) rp = Math.max(rp, sm[j])
    if (rp <= 0 || leftPeak[i] <= 0) continue
    const ratio = sm[i] / Math.min(leftPeak[i], rp)
    const mass = cum[i]
    const balance = Math.min(mass, total - mass) / total
    if (ratio < 0.6 && balance > 0.18) {
      const score = (1 - ratio) * balance
      if (score > bestScore) {
        bestScore = score
        bestSplit = i
      }
    }
  }
  if (bestSplit < 0 || bestScore < 0.12) return null
  const gap = blockEnd - blockStart
  const splitFrac = blockStart + (bestSplit / FINE_BANDS) * gap
  const upper = inBlock.filter((x) => x.band / BANDS < splitFrac)
  const lower = inBlock.filter((x) => x.band / BANDS >= splitFrac)
  if (upper.length < 120 || lower.length < 120) return null
  return { split: splitFrac, upper, lower }
}

/* ------------------------------------------------------------------ */
/* Análise principal (memoizada)                                       */
/* ------------------------------------------------------------------ */

let calCache: Calibration | null = null
let calPromise: Promise<Calibration> | null = null

/**
 * Analisa o asset REAL e retorna as janelas/bandas por peça + evidências.
 * Memoizado: roda uma única vez por sessão (~262k pixels, algumas dezenas
 * de ms no Galaxy A54).
 */
export function analyzeUniformSheet(): Promise<Calibration> {
  if (calCache) return Promise.resolve(calCache)
  if (calPromise) return calPromise
  calPromise = (async () => {
    const img = await loadSheetImage()
    const canvas = document.createElement("canvas")
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) throw new Error("canvas 2d indisponível")
    ctx.drawImage(img, 0, 0)
    const cellW = Math.floor(canvas.width / SHEET_COLS)
    const cellH = Math.floor(canvas.height / SHEET_ROWS)

    const cells: ImageData[] = []
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const col = f % SHEET_COLS
      const row = Math.floor(f / SHEET_COLS)
      cells.push(ctx.getImageData(col * cellW, row * cellH, cellW, cellH))
    }

    const opaqueBands: number[][] = Array.from({ length: SHEET_FRAMES }, () =>
      new Array<number>(BANDS).fill(0),
    )
    const hueBins = new Array<number>(72).fill(0)

    // Passada 1: histograma de matiz dos pixels cromáticos + bandas opacas.
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const data = cells[f].data
      const ob = opaqueBands[f]
      for (let p = 0; p < data.length; p += 4) {
        if (data[p + 3] < 24) continue
        const band = Math.min(
          BANDS - 1,
          Math.floor((p / 4 / cellW / cellH) * BANDS),
        )
        ob[band]++
        const [h, s, v] = rgbToHsv(data[p], data[p + 1], data[p + 2])
        if (s < 0.28 || v < 0.12) continue
        hueBins[Math.min(71, Math.floor(h / 5))]++
      }
    }

    // Cluster dominante de matiz = uniforme real.
    let peakIdx = 0
    for (let i = 1; i < 72; i++) if (hueBins[i] > hueBins[peakIdx]) peakIdx = i
    const peak = hueBins[peakIdx]
    let clusterBins: number[] = []
    if (peak > 0) {
      let lo = peakIdx
      let hi = peakIdx
      let grew = true
      while (grew) {
        grew = false
        const nextLo = (lo - 1 + 72) % 72
        const nextHi = (hi + 1) % 72
        const span = ((hi - lo + 72) % 72) + 1
        if (span < 72 && hueBins[nextLo] >= peak * 0.3) {
          lo = nextLo
          grew = true
        }
        const span2 = ((hi - lo + 72) % 72) + 1
        if (span2 < 72 && hueBins[nextHi] >= peak * 0.3) {
          hi = nextHi
          grew = true
        }
      }
      const span = ((hi - lo + 72) % 72) + 1
      for (let k = 0; k < span; k++) clusterBins.push((lo + k) % 72)
    }
    let hueMean = 263
    let hueStd = 12
    if (clusterBins.length > 0) {
      let sin = 0
      let cos = 0
      let total = 0
      for (const idx of clusterBins) {
        const deg = idx * 5 + 2.5
        const rad = (deg * Math.PI) / 180
        sin += Math.sin(rad) * hueBins[idx]
        cos += Math.cos(rad) * hueBins[idx]
        total += hueBins[idx]
      }
      if (total > 0) {
        hueMean = norm360(
          (Math.atan2(sin / total, cos / total) * 180) / Math.PI,
        )
        hueStd = 8
      }
    }
    const halfWidth = Math.min(45, Math.max(12, (clusterBins.length * 5) / 2))
    const gHMin = norm360(hueMean - halfWidth)
    const gHMax = norm360(hueMean + halfWidth)

    // Passada 2: pixels do uniforme (janela dominante) → perfil/bandas.
    const garmentBands: number[][] = Array.from({ length: SHEET_FRAMES }, () =>
      new Array<number>(BANDS).fill(0),
    )
    const samples: GarmentSample[] = []
    let opaquePixels = 0
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const data = cells[f].data
      const gb = garmentBands[f]
      const ob = opaqueBands[f]
      for (let i = 0, p = 0; i < cellW * cellH; i++, p += 4) {
        if (data[p + 3] < 24) continue
        opaquePixels++
        const band = Math.min(
          BANDS - 1,
          Math.floor((i / (cellW * cellH)) * BANDS),
        )
        const [h, s, v] = rgbToHsv(data[p], data[p + 1], data[p + 2])
        if (!hueIn(h, gHMin, gHMax)) continue
        if (s < 0.25 || v < 0.1) continue
        if (inExclusion(h, s, v)) continue
        gb[band]++
        samples.push({ frame: f, band, h, s, v })
      }
    }

    // Perfil global (média dos frames) e runs.
    const profile = new Array<number>(BANDS).fill(0)
    for (let b = 0; b < BANDS; b++) {
      let cov = 0
      for (let f = 0; f < SHEET_FRAMES; f++) {
        cov +=
          opaqueBands[f][b] > 0 ? garmentBands[f][b] / opaqueBands[f][b] : 0
      }
      profile[b] = cov / SHEET_FRAMES
    }
    const runList = detectRuns(profile)
    const runs: BandRun[] = runList.map(([a, b]) => ({
      start: a / BANDS,
      end: (b + 1) / BANDS,
      pixels: garmentBands.reduce(
        (acc2, gb) => acc2 + gb.slice(a, b + 1).reduce((x, y) => x + y, 0),
        0,
      ),
    }))

    let mode: UniformMode =
      runs.length >= 3 ? "separated" : runs.length === 2 ? "partial" : "whole"

    const garmentPixels = samples.length
    const sats = samples.map((x) => x.s).sort((a, b) => a - b)
    const satMedian = percentile(sats, 0.5)

    // Bandas das peças. Em "partial", tenta subdividir o bloco inferior em
    // perfil fino (vale calção/meiões); sucesso promove para "separated".
    let pieceBands: Array<[number, number]> =
      mode === "separated"
        ? [
            [runs[0].start, runs[0].end],
            [runs[1].start, runs[1].end],
            [runs[2].start, 1],
          ]
        : mode === "partial"
          ? [
              [runs[0].start, runs[0].end],
              [runs[1].start, 1],
              [runs[1].start, 1],
            ]
          : [
              [0, 1],
              [0, 1],
              [0, 1],
            ]

    let blockSplit: number | null = null
    if (mode === "partial" && runs.length === 2) {
      const sub = trySubdivideBlock(samples, runs[1].start, 1)
      if (sub) {
        blockSplit = sub.split
        mode = "separated"
        pieceBands = [
          [runs[0].start, runs[0].end],
          [runs[1].start, sub.split],
          [sub.split, 1],
        ]
      }
    }

    // Estatísticas por peça conforme as bandas finais.
    const pieces: PieceEvidence[] = (["shirt", "shorts", "socks"] as const).map(
      (piece, idx) => {
        const [y0, y1] = pieceBands[idx]
        const sel = samples.filter(
          (x) => x.band / BANDS >= y0 && x.band / BANDS < y1,
        )
        const hues = sel.map((x) => x.h)
        const ss = sel.map((x) => x.s).sort((a, b) => a - b)
        const vs = sel.map((x) => x.v).sort((a, b) => a - b)
        const st = circularStats(hues)
        return {
          piece,
          pixels: sel.length,
          pctOfGarment: garmentPixels ? sel.length / garmentPixels : 0,
          hueMean: st.mean,
          hueStd: st.std,
          sP5: percentile(ss, 0.05),
          sP95: percentile(ss, 0.95),
          vP5: percentile(vs, 0.05),
          vP95: percentile(vs, 0.95),
        }
      },
    )

    // Specs por peça: janela HSV da PRÓPRIA peça + banda vertical da peça.
    const specs: Record<UniformPiece, PieceMaskSpec> = {
      shirt: makeSpec(
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[0][0] &&
              x.band / BANDS < pieceBands[0][1],
          )
          .map((x) => x.h),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[0][0] &&
              x.band / BANDS < pieceBands[0][1],
          )
          .map((x) => x.s),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[0][0] &&
              x.band / BANDS < pieceBands[0][1],
          )
          .map((x) => x.v),
        pieceBands[0][0],
        pieceBands[0][1],
      ),
      shorts: makeSpec(
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[1][0] &&
              x.band / BANDS < pieceBands[1][1],
          )
          .map((x) => x.h),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[1][0] &&
              x.band / BANDS < pieceBands[1][1],
          )
          .map((x) => x.s),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[1][0] &&
              x.band / BANDS < pieceBands[1][1],
          )
          .map((x) => x.v),
        pieceBands[1][0],
        pieceBands[1][1],
      ),
      socks: makeSpec(
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[2][0] &&
              x.band / BANDS < pieceBands[2][1],
          )
          .map((x) => x.h),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[2][0] &&
              x.band / BANDS < pieceBands[2][1],
          )
          .map((x) => x.s),
        samples
          .filter(
            (x) =>
              x.band / BANDS >= pieceBands[2][0] &&
              x.band / BANDS < pieceBands[2][1],
          )
          .map((x) => x.v),
        pieceBands[2][0],
        pieceBands[2][1],
      ),
    }
    if (mode === "partial") {
      // Não separável: calção e meiões compartilham janela+banda (recolor
      // conjunto); a camisa continua com a própria máscara.
      specs.socks = { ...specs.shorts }
    }
    if (mode === "whole") {
      // Indistinguíveis: janela global do uniforme para todas (o seletor
      // bloqueia a personalização — nada é recolorido neste modo).
      const whole: PieceMaskSpec = {
        hMin: gHMin,
        hMax: gHMax,
        sMin: Math.max(0.2, percentile(sats, 0.05) - 0.06),
        sMax: 1,
        vMin: 0.1,
        vMax: 0.95,
        yTop: 0,
        yBottom: 1,
      }
      specs.shirt = whole
      specs.shorts = { ...whole }
      specs.socks = { ...whole }
    }

    // Fronteiras por frame (refino seguindo o vale do perfil do frame).
    const boundariesPerFrame: FrameBoundaries[] = []
    const g1 =
      runs.length >= 2
        ? (runs[0].end + runs[1].start) / 2
        : mode === "separated"
          ? 0.5
          : 0.45
    const g2 = blockSplit
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const fp = garmentBands[f].map((c, b) =>
        opaqueBands[f][b] > 0 ? c / opaqueBands[f][b] : 0,
      )
      const b1 = mode === "whole" ? 1 : refineBoundary(fp, g1)
      const b2 =
        mode === "separated" && g2 !== null ? refineBoundary(fp, g2) : null
      boundariesPerFrame.push({ b1, b2 })
    }

    const cal: Calibration = {
      mode,
      cellW,
      cellH,
      boundariesPerFrame,
      shirt: specs.shirt,
      shorts: specs.shorts,
      socks: specs.socks,
      refSaturation: Math.max(0.25, satMedian),
      evidence: {
        sheetW: canvas.width,
        sheetH: canvas.height,
        cellW,
        cellH,
        opaquePixels,
        garmentPixels,
        garmentPctOfOpaque: opaquePixels ? garmentPixels / opaquePixels : 0,
        hueMean,
        hueStd,
        hueBins,
        satMedian,
        runs,
        pieces,
      },
    }
    calCache = cal
    return cal
  })()
  return calPromise
}
