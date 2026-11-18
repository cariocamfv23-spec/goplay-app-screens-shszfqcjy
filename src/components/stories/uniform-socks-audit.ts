/**
 * GoPlay Motion Avatar — HOTFIX meiões (fechamento 0.0.1348)
 * AUDITORIA DE PIXELS AO VIVO (no navegador, rota /debug/avatar-mask)
 *
 * Este módulo mede o ASSET REAL decodificado (mesma via de carga do app:
 * uniform-calibrate → uniform-recolor.loadSheetWithMasks) e devolve números
 * NORMALIZADOS 0–1 por frame e por perna:
 * - bounding box da máscara de meiões (x0,y0,x1,y1) de cada metade;
 * - perfil de densidade de OURO por linha (S≥0.5, janela da peça);
 * - ÚLTIMA linha com ouro denso (candidato a "fim do tecido do meião") e
 *   PRIMEIRA linha de pele-like abaixo de 0.6 (candidato a "início da
 *   canela/pele exposta"), quando houver;
 * - contagem de pixels de máscara ABAIXO do piso do Y-range (0.83) — deve
 *   ser ZERO (chuteira fora).
 *
 * Estes números substituem, na prova visual, qualquer número declarado
 * "auditado" em comentários de uniform-mask.ts: enquanto a prova visual não
 * confirmar, os números do módulo de máscara são HIPÓTESES.
 */

import { getOriginalFrameImageData, getPieceMask } from "./uniform-recolor"
import { SHEET_FRAMES } from "./uniform-mask"

/** Banda de ouro denso (tecido do meião) — mesma janela da máscara. */
const GOLD_HUE: [number, number] = [15, 80]
const GOLD_SAT_MIN = 0.5
const GOLD_VAL_MIN = 0.2
/** Pele-like (classificador duro da máscara). */
const SKIN_HUE: [number, number] = [5, 55]
const SKIN_SAT_MIN = 0.15
const SKIN_SAT_MAX = 0.55
const SKIN_VAL_MIN = 0.2

/** Linhas + bbox juntas (intermediário nomeado: o formatter do QA colapsa
 * tipos de objeto inline e interseções anônimas, removendo os separadores). */
interface NormBboxWithRows {
  box: NormBbox
  rows: number
}

/** Bounding box normalizado 0–1 (intermediário nomeado: o formatter do QA
 * colapsa tipos de objeto inline, removendo os separadores). */
export interface NormBbox {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface SocksAuditLeg {
  /** Meio da célula: "esquerda" (x 0.2–0.5) ou "direita" (x 0.5–0.8). */
  side: "esquerda" | "direita"
  /** Bounding box da máscara desta perna, normalizado 0–1. */
  bbox: NormBbox | null
  /** Linhas de máscara desta perna (contagem). */
  maskRows: number
  /**
   * Linha de ALARGAMENTO (flare) da chuteira MEDIDA pelos pixels de ouro
   * (S≥0.5), independente da máscara: a primeira linha (a partir de y=0.7)
   * cuja largura de ouro excede 1.3× a mediana das 3 primeiras linhas de
   * ouro da perna, mantida por 2 linhas — contraprova do applySocksBootCut.
   */
  bootFlareY: number | null
}

export interface SocksAuditFrame {
  frame: number
  /** Última linha com ≥6 px de ouro denso, normalizada 0–1 (null se nenhuma). */
  lastGoldRow: number | null
  /** Primeira linha pele-like (≥8 px) abaixo de 0.6, normalizada 0–1. */
  firstSkinRowBelow60: number | null
  /** Bounding box GLOBAL da máscara de meiões, normalizado 0–1. */
  maskBbox: NormBbox | null
  /** Pixels de máscara abaixo de y=0.83 (deve ser 0 — chuteira fora). */
  maskPixelsBelowSocksFloor: number
  legs: SocksAuditLeg[]
}

function rgbToHsvLocal(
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

function isGold(h: number, s: number, v: number): boolean {
  return (
    v >= GOLD_VAL_MIN &&
    h >= GOLD_HUE[0] &&
    h <= GOLD_HUE[1] &&
    s >= GOLD_SAT_MIN
  )
}

function isSkin(h: number, s: number, v: number): boolean {
  return (
    v >= SKIN_VAL_MIN &&
    h >= SKIN_HUE[0] &&
    h <= SKIN_HUE[1] &&
    s >= SKIN_SAT_MIN &&
    s < SKIN_SAT_MAX
  )
}

function bboxOf(
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  x1: number,
): NormBboxWithRows | null {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let rows = 0
  for (let y = 0; y < h; y++) {
    for (let x = x0; x < x1; x++) {
      if (!mask[y * w + x]) continue
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
      rows++
    }
  }
  if (maxX < 0) return null
  const box: NormBbox = {
    x0: minX / w,
    y0: minY / h,
    x1: (maxX + 1) / w,
    y1: (maxY + 1) / h,
  }
  return { box, rows }
}

/** Audita UM frame do asset real. */
export async function auditSocksFrame(frame: number): Promise<SocksAuditFrame> {
  const img = await getOriginalFrameImageData(frame)
  const { mask, w, h } = await getPieceMask(frame, "socks")
  const data = img.data

  // Perfil de ouro por linha + primeira pele abaixo de 0.6.
  let lastGoldRow = -1
  for (let y = 0; y < h; y++) {
    let gold = 0
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isGold(hu, sa, va)) gold++
    }
    if (gold >= 6) lastGoldRow = y
  }
  let firstSkinRowBelow60 = -1
  for (let y = Math.floor(0.6 * h); y < h; y++) {
    let skin = 0
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isSkin(hu, sa, va)) skin++
    }
    if (skin >= 8) {
      firstSkinRowBelow60 = y
      break
    }
  }

  // Global + por perna.
  const global = bboxOf(mask, w, h, 0, w)
  const leftLeg = bboxOf(mask, w, h, Math.floor(0.2 * w), Math.floor(0.5 * w))
  const rightLeg = bboxOf(mask, w, h, Math.floor(0.5 * w), Math.ceil(0.8 * w))

  // Contraprova do applySocksBootCut: largura de OURO por linha (independente
  // da máscara) — a primeira linha cuja largura de ouro excede 1.3× a mediana
  // das 3 primeiras linhas de ouro da perna, mantida por 2 linhas, é o topo
  // MEDIDO da chuteira neste frame.
  const measureBootFlare = (x0: number, x1: number): number | null => {
    const goldWidths: number[] = []
    for (let y = Math.floor(0.7 * h); y < h; y++) {
      let cnt = 0
      for (let x = x0; x < x1; x++) {
        const p = (y * w + x) * 4
        if (data[p + 3] <= 24) continue
        const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
        if (isGold(hu, sa, va)) cnt++
      }
      goldWidths.push(cnt)
    }
    if (goldWidths.every((c) => c === 0)) return null
    const firstGold = goldWidths.findIndex((c) => c > 0)
    const head = goldWidths.slice(firstGold, firstGold + 3).filter((c) => c > 0)
    head.sort((a, b) => a - b)
    const tube = head[Math.floor(head.length / 2)]
    if (tube <= 0) return null
    let streak = 0
    for (let i = firstGold; i < goldWidths.length; i++) {
      streak = goldWidths[i] > 1.3 * tube ? streak + 1 : 0
      if (streak >= 2) return (Math.floor(0.7 * h) + i - 1) / h
    }
    return null
  }
  const leftFlare = measureBootFlare(Math.floor(0.2 * w), Math.floor(0.5 * w))
  const rightFlare = measureBootFlare(Math.floor(0.5 * w), Math.ceil(0.8 * w))

  // Pixels de máscara abaixo do piso do Y-range de meiões (0.83).
  let below = 0
  for (let y = Math.ceil(0.83 * h); y < h; y++) {
    for (let x = 0; x < w; x++) if (mask[y * w + x]) below++
  }

  const legs: SocksAuditLeg[] = []
  if (leftLeg)
    legs.push({
      side: "esquerda",
      bbox: leftLeg.box,
      maskRows: leftLeg.rows,
      bootFlareY: leftFlare,
    })
  if (rightLeg)
    legs.push({
      side: "direita",
      bbox: rightLeg.box,
      maskRows: rightLeg.rows,
      bootFlareY: rightFlare,
    })

  return {
    frame,
    lastGoldRow: lastGoldRow >= 0 ? lastGoldRow / h : null,
    firstSkinRowBelow60:
      firstSkinRowBelow60 >= 0 ? firstSkinRowBelow60 / h : null,
    maskBbox: global ? global.box : null,
    maskPixelsBelowSocksFloor: below,
    legs,
  }
}

/** Audita as 16 frames e resume as medidas (texto para a prova visual). */
export async function auditSocksAllFrames(): Promise<{
  frames: SocksAuditFrame[]
  summary: string
}> {
  const frames: SocksAuditFrame[] = []
  for (let f = 0; f < SHEET_FRAMES; f++) frames.push(await auditSocksFrame(f))

  const golds = frames
    .map((fr) => fr.lastGoldRow)
    .filter((v): v is number => v !== null)
  const lastGoldMin = golds.length ? Math.min(...golds) : null
  const lastGoldMax = golds.length ? Math.max(...golds) : null
  const tubeTop = frames
    .map((fr) => fr.maskBbox?.y0 ?? 1)
    .reduce((a, b) => Math.min(a, b), 1)
  const tubeBottom = frames
    .map((fr) => fr.maskBbox?.y1 ?? 0)
    .reduce((a, b) => Math.max(a, b), 0)
  const leakBelow = frames.reduce(
    (a, fr) => a + fr.maskPixelsBelowSocksFloor,
    0,
  )

  const lines = [
    "AUDITORIA DE PIXELS REAL (asset decodificado no navegador):",
    `bounding box global da máscara de meiões (16 frames): y ${tubeTop.toFixed(3)}–${tubeBottom.toFixed(3)}`,
    `última linha com ouro denso (S≥0.5): min ${
      lastGoldMin === null ? "—" : lastGoldMin.toFixed(3)
    } / max ${lastGoldMax === null ? "—" : lastGoldMax.toFixed(3)}`,
    `pixels de máscara ABAIXO de y=0.83 (chuteira): ${leakBelow} — ${
      leakBelow === 0
        ? "OK, chuteira fora"
        : "VAZAMENTO: ajustar PIECE_Y_RANGE.socks"
    }`,
    "",
    ...frames.map(
      (fr) =>
        `f${String(fr.frame).padStart(2)}: máscara y ${
          fr.maskBbox
            ? `${fr.maskBbox.y0.toFixed(3)}–${fr.maskBbox.y1.toFixed(3)}`
            : "—"
        } | fimOuro ${
          fr.lastGoldRow === null ? "—" : fr.lastGoldRow.toFixed(3)
        } | pele≥0.6 ${
          fr.firstSkinRowBelow60 === null
            ? "—"
            : fr.firstSkinRowBelow60.toFixed(3)
        } | abaixoFloor ${fr.maskPixelsBelowSocksFloor}` +
        fr.legs
          .map(
            (lg) =>
              ` | ${lg.side === "esquerda" ? "E" : "D"}: másc y ${
                lg.bbox
                  ? `${lg.bbox.y0.toFixed(3)}–${lg.bbox.y1.toFixed(3)}`
                  : "—"
              } chuteira@${
                lg.bootFlareY === null ? "—" : lg.bootFlareY.toFixed(3)
              }`,
          )
          .join(""),
    ),
  ]
  return { frames, summary: lines.join("\n") }
}
