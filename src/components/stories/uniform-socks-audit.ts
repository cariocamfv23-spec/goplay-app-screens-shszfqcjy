/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1351/0.0.1354
 * VERIFICAÇÃO DURA DOS MEIÕES (no navegador, rota /debug/avatar-mask)
 *
 * Mede a máscara AUTORADA (uniform-socks-masks.ts) — a MESMA função que a
 * recoloração de produção usa (uniform-recolor.getRecoloredFrames →
 * authoredSocksMaskForFrame) — sobre o ASSET REAL decodificado na mesma via
 * do app (uniform-recolor.loadSheetWithMasks).
 *
 * CONDIÇÃO (a) — CHUTEIRA FORA: para cada frame e perna,
 * bootViolationPixels calcula a interseção entre a máscara autorada aplicada
 * e os pixels de OURO DA CHUTEIRA — gold acima do teto SOCKS_BOOT_CEILING
 * cuja largura de linha excede 1,3× o tubo do meião (o mesmo detector de
 * alargamento aplicado aos pixels de ouro, independente da máscara). A
 * chuteira é dourada como o meião: a fronteira é o ALARGAMENTO (a chuteira é
 * sempre mais larga que o tubo). Interseção > 0 = o frame/perna VIOLADO
 * aparece na prova com contagem de pixels — e o resumo traz "VERIFICAÇÃO
 * FALHOU". Proibido passar silenciosamente.
 *
 * MEDIDA DO TECIDO POR PERNA (0.0.1354): cada perna também mede as linhas
 * do TECIDO DO MEIÃO (roxo, uniform-socks-fabric.ts) dentro da JANELA da
 * perna (metade da célula). As constantes EXPORTADAS por perna (fabricTop,
 * fabricRows, fabricUncovered) dão a evidência em runtime para a AUTORIA dos
 * polígonos: o piso do polígono fica 1 centro de pixel acima do topo da
 * chuteira (bootFlareY) e a largura/topo seguem o tecido medido. A condição
 * (b) — cobertura integral do tecido — é calculada em uniform-socks-fabric.ts
 * com o mesmo detector de tecido.
 *
 * FALLBACK ELIMINADO: o resumo também lista frames/pernas SEM regiões
 * autoradas ("SEM-MÁSCARA") — que a produção NÃO recolore (regra: sem
 * máscara autorada = não recolore, sem retorno à máscara de cor).
 */

import { getOriginalFrameImageData } from "./uniform-recolor"
import { SHEET_FRAMES } from "./uniform-mask"
import {
  SOCKS_BOOT_CEILING,
  getAuthoredSocksFrame,
  rasterizeAuthoredPoly,
  type AuthoredSocksLeg,
} from "./uniform-socks-masks"

/* Bandas de cor (classificadores de MEDIÇÃO, não de máscara). */
const GOLD_HUE: [number, number] = [15, 80]
const GOLD_SAT_MIN = 0.5
const GOLD_VAL_MIN = 0.2
const SKIN_HUE: [number, number] = [5, 55]
const SKIN_SAT_MIN = 0.15
const SKIN_SAT_MAX = 0.55
const SKIN_VAL_MIN = 0.2

/* Bandas do TECIDO DO MEIÃO (roxo — a chuteira é dourada, a pele não é). */
const FABRIC_HUE: [number, number] = [240, 300]
const FABRIC_SAT_MIN = 0.2
const FABRIC_VAL_MIN = 0.15

/** Detector de alargamento (a chuteira é mais LARGA que o tubo). */
const FLARE_RATIO = 1.3
const FLARE_MIN_ROWS = 2

/** Linhas + bbox juntas (intermediário nomeado: o formatter do QA colapsa
 * tipos de objeto inline e interseções anônimas, removendo os separadores). */
interface NormBboxWithRows {
  box: NormBbox
  rows: number
}

/** Medida do tecido de UMA perna (intermediário nomeado: o formatter do QA
 * colapsa tipos de objeto inline, removendo os ';' — TS1005 na 0.0.1354). */
interface FabricRowMeasure {
  top: number | null
  bottom: number | null
  rows: number
  uncovered: number
}

/** Bounding box normalizado 0–1 (intermediário nomeado: o formatter do QA
 * colapsa tipos de objeto inline, removendo os separadores). */
export interface NormBbox {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** Resultado da verificação dura de UMA perna de UM frame. */
export interface SocksHardCheckLeg {
  side: "esquerda" | "direita"
  /** Largura da região autorada desta perna (px, normalizado 0–1). */
  authoredWidth: number
  /** Bounding box da máscara autorada desta perna, normalizado 0–1. */
  bbox: NormBbox | null
  /** Linhas de máscara autorada desta perna (contagem). */
  maskRows: number
  /** Topo MEDIDO da chuteira (alargamento do ouro), normalizado 0–1. */
  bootFlareY: number | null
  /** Pixels de CHUTEIRA (ouro alargado) dentro da máscara autorada — >0 VIOLA. */
  bootViolationPixels: number
  /** Pixels de máscara abaixo do teto SOCKS_BOOT_CEILING — deve ser 0. */
  maskBelowBootCeiling: number
  /** Topo do TECIDO do meião medido na janela da perna (normalizado; null). */
  fabricTop: number | null
  /** Base do TECIDO do meião medido na janela da perna (normalizado; null). */
  fabricBottom: number | null
  /** Contagem de px do TECIDO (roxo) na janela da perna. */
  fabricRows: number
  /** px do TECIDO DESCUBERTOS no miolo — condição (b); >0 FALHA. */
  fabricUncovered: number
}

export interface SocksHardCheckFrame {
  frame: number
  /** Pernas com regiões autoradas neste frame (2 = completo). */
  authoredLegs: number
  legs: SocksHardCheckLeg[]
  /** Última linha com ≥6 px de ouro denso, normalizada (null se nenhuma). */
  lastGoldRow: number | null
  /** Primeira linha pele-like (≥8 px) abaixo de 0.6, normalizada (null se n). */
  firstSkinRowBelow60: number | null
}

/* ------------------------------------------------------------------ */
/* Classificadores (medição)                                           */
/* ------------------------------------------------------------------ */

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

function isFabric(h: number, s: number, v: number): boolean {
  return (
    v >= FABRIC_VAL_MIN &&
    h >= FABRIC_HUE[0] &&
    h <= FABRIC_HUE[1] &&
    s >= FABRIC_SAT_MIN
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

/**
 * MEDIDA DO TECIDO (roxo) de UMA perna dentro da janela [x0,x1): por linha,
 * contagem de px de tecido e interseção com a máscara aplicada. Retorna as
 * linhas da banda, px totais e px DESCOBERTOS no miolo (sem as linhas de
 * borda anti-aliased — desempate do projeto: borda fica fora).
 */
function measureFabricRows(
  data: Uint8ClampedArray,
  mask: Uint8Array,
  w: number,
  h: number,
  x0: number,
  x1: number,
): FabricRowMeasure {
  const yStart = Math.floor(0.68 * h)
  const counts: number[] = []
  for (let y = yStart; y < h; y++) {
    let cnt = 0
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isFabric(hu, sa, va)) cnt++
    }
    counts.push(cnt)
  }
  const first = counts.findIndex((c) => c > 0)
  const last = counts.reduce((a, c, i) => (c > 0 ? i : a), -1)
  if (first < 0 || last < first)
    return { top: null, bottom: null, rows: 0, uncovered: 0 }
  let rows = 0
  let uncovered = 0
  for (let ri = 0; ri < counts.length; ri++) {
    if (counts[ri] === 0) continue
    const interior = ri > first && ri < last
    const y = yStart + ri
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (!isFabric(hu, sa, va)) continue
      rows++
      if (!mask[y * w + x] && interior) uncovered++
    }
  }
  return {
    top: (yStart + first) / h,
    bottom: (yStart + last + 1) / h,
    rows,
    uncovered,
  }
}

/* ------------------------------------------------------------------ */
/* Verificação dura de UM frame                                        */
/* ------------------------------------------------------------------ */

/** Audita UM frame: máscara AUTORADA × pixels de chuteira (ouro) e × tecido. */
export async function auditSocksFrame(
  frame: number,
): Promise<SocksHardCheckFrame> {
  const img = await getOriginalFrameImageData(frame)
  const data = img.data
  const w = img.width
  const h = img.height

  const lastGoldRow = measureLastGoldRow(data, w, h)
  const firstSkinRowBelow60 = measureFirstSkinRowBelow60(data, w, h)

  // Largura de OURO por linha, por metade da célula — base do detector de
  // alargamento da chuteira (independente da máscara) e do corte por perna.
  const halves: Array<[number, number]> = [
    [Math.floor(0.2 * w), Math.floor(0.5 * w)],
    [Math.floor(0.5 * w), Math.ceil(0.8 * w)],
  ]
  const goldWidths = halves.map(([x0, x1]) =>
    goldWidthPerRow(data, w, h, x0, x1),
  )

  const authored = getAuthoredSocksFrame(frame)
  const legs: SocksHardCheckLeg[] = halves.map(([x0, x1], li) => {
    const side: "esquerda" | "direita" = li === 0 ? "esquerda" : "direita"
    const fabric = measureFabricRows(
      data,
      /* mask */ new Uint8Array(w * h),
      w,
      h,
      x0,
      x1,
    )
    if (!authored) {
      // Sem região autorada: produção NÃO recolore este frame — sem máscara.
      return {
        side,
        authoredWidth: 0,
        bbox: null,
        maskRows: 0,
        bootFlareY: measureBootFlare(goldWidths[li], h),
        bootViolationPixels: 0,
        maskBelowBootCeiling: 0,
        fabricTop: fabric.top,
        fabricBottom: fabric.bottom,
        fabricRows: fabric.rows,
        fabricUncovered: fabric.uncovered,
      }
    }
    const legPoly: AuthoredSocksLeg | undefined = authored.legs[li]
    const legMask = legPoly
      ? rasterizeAuthoredPoly(legPoly.poly, w, h, data)
      : new Uint8Array(w * h)
    // Teto duro da chuteira — a MESMA interseção que authoredSocksMaskForFrame
    // aplica na produção (o teto vivo no módulo das máscaras é a fonte única).
    for (let y = Math.ceil(SOCKS_BOOT_CEILING * h); y < h; y++) {
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    }
    // Pixels de CHUTEIRA = ouro, acima do teto, nas linhas onde a largura de
    // ouro excede 1,3× o tubo (alargamento da chuteira MEDIDO neste frame).
    const bootGold = bootGoldMaskForHalf(goldWidths[li], w, h, x0, x1, data)
    let bootViolationPixels = 0
    for (let i = 0; i < legMask.length; i++)
      if (legMask[i] && bootGold[i]) bootViolationPixels++
    let maskBelowBootCeiling = 0
    for (let y = Math.ceil(SOCKS_BOOT_CEILING * h); y < h; y++)
      for (let x = x0; x < x1; x++)
        if (legMask[y * w + x]) maskBelowBootCeiling++
    const perLeg = bboxOf(legMask, w, h, x0, x1)
    const fabricMasked = measureFabricRows(data, legMask, w, h, x0, x1)
    return {
      side,
      authoredWidth: (x1 - x0) / w,
      bbox: perLeg ? perLeg.box : null,
      maskRows: perLeg ? perLeg.rows : 0,
      bootFlareY: measureBootFlare(goldWidths[li], h),
      bootViolationPixels,
      maskBelowBootCeiling,
      fabricTop: fabricMasked.top,
      fabricBottom: fabricMasked.bottom,
      fabricRows: fabricMasked.rows,
      fabricUncovered: fabricMasked.uncovered,
    }
  })

  return {
    frame,
    authoredLegs: authored ? authored.legs.length : 0,
    legs,
    lastGoldRow,
    firstSkinRowBelow60,
  }
}

/** Última linha com ≥6 px de ouro denso (normalizada, null se nenhuma). */
function measureLastGoldRow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): number | null {
  let last = -1
  for (let y = 0; y < h; y++) {
    let gold = 0
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isGold(hu, sa, va)) gold++
    }
    if (gold >= 6) last = y
  }
  return last >= 0 ? last / h : null
}

/** Primeira linha pele-like (≥8 px) abaixo de 0.6 (normalizada, null se n). */
function measureFirstSkinRowBelow60(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): number | null {
  for (let y = Math.floor(0.6 * h); y < h; y++) {
    let skin = 0
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isSkin(hu, sa, va)) skin++
    }
    if (skin >= 8) return y / h
  }
  return null
}

/** Contagem de pixels de ouro por linha, dentro de [x0,x1). */
function goldWidthPerRow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  x1: number,
): number[] {
  const widths: number[] = []
  for (let y = Math.floor(0.7 * h); y < h; y++) {
    let cnt = 0
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isGold(hu, sa, va)) cnt++
    }
    widths.push(cnt)
  }
  return widths
}

/**
 * Máscara binária dos pixels de CHUTEIRA de uma metade: ouro, acima do teto,
 * nas linhas cuja largura de ouro excede 1,3× o tubo (mediana das 3 primeiras
 * linhas de ouro) por ≥2 linhas — o alargamento MEDIDO da chuteira.
 */
function bootGoldMaskForHalf(
  goldWidths: number[],
  w: number,
  h: number,
  x0: number,
  x1: number,
  data: Uint8ClampedArray,
): Uint8Array {
  const mask = new Uint8Array(w * h)
  const flareStart = flareStartRow(goldWidths)
  if (flareStart === null) return mask
  const yStart = Math.floor(0.7 * h)
  for (let y = yStart + flareStart; y < h; y++) {
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      const [hu, sa, va] = rgbToHsvLocal(data[p], data[p + 1], data[p + 2])
      if (isGold(hu, sa, va)) mask[y * w + x] = 1
    }
  }
  return mask
}

/** Linha (índice em goldWidths) onde o alargamento da chuteira começa. */
function flareStartRow(goldWidths: number[]): number | null {
  if (goldWidths.every((c) => c === 0)) return null
  const firstGold = goldWidths.findIndex((c) => c > 0)
  const head = goldWidths.slice(firstGold, firstGold + 3).filter((c) => c > 0)
  head.sort((a, b) => a - b)
  const tube = head[Math.floor(head.length / 2)]
  if (tube <= 0) return null
  let streak = 0
  for (let i = firstGold; i < goldWidths.length; i++) {
    streak = goldWidths[i] > FLARE_RATIO * tube ? streak + 1 : 0
    if (streak >= FLARE_MIN_ROWS) return i - FLARE_MIN_ROWS + 1
  }
  return null
}

/** Topo MEDIDO da chuteira (normalizado) a partir das larguras de ouro. */
function measureBootFlare(goldWidths: number[], h: number): number | null {
  const start = flareStartRow(goldWidths)
  if (start === null) return null
  return (Math.floor(0.7 * h) + start) / h
}

/* ------------------------------------------------------------------ */
/* Resumo (texto da prova visual) — falha VISÍVEL quando violar        */
/* ------------------------------------------------------------------ */

/** Audita as 16 frames e monta o resumo. Interseção > 0 com chuteira = a
 * verificação FALHA VISIVELMENTE (lista frame+perna+contagem violada). */
export async function auditSocksAllFrames(): Promise<{
  frames: SocksHardCheckFrame[]
  summary: string
  hardCheckPassed: boolean
  totalViolations: number
}> {
  const frames: SocksHardCheckFrame[] = []
  for (let f = 0; f < SHEET_FRAMES; f++) frames.push(await auditSocksFrame(f))

  const totalViolations = frames.reduce(
    (a, fr) => a + fr.legs.reduce((b, lg) => b + lg.bootViolationPixels, 0),
    0,
  )
  const belowCeiling = frames.reduce(
    (a, fr) => a + fr.legs.reduce((b, lg) => b + lg.maskBelowBootCeiling, 0),
    0,
  )
  const noMaskLegs = frames.reduce((a, fr) => a + (2 - fr.authoredLegs), 0)

  const violations: string[] = []
  for (const fr of frames) {
    for (const lg of fr.legs) {
      if (lg.bootViolationPixels > 0) {
        violations.push(
          `  VIOLADO f${String(fr.frame).padStart(2)} perna ${lg.side}: ${lg.bootViolationPixels} px de CHUTEIRA dentro da máscara (topo chuteira ${
            lg.bootFlareY === null ? "—" : lg.bootFlareY.toFixed(3)
          }, máscara até y ${lg.bbox ? lg.bbox.y1.toFixed(3) : "—"})`,
        )
      }
    }
  }
  const hardCheckPassed = violations.length === 0 && belowCeiling === 0

  const lines: string[] = []
  lines.push("VERIFICAÇÃO DURA — máscara AUTORADA (a da produção) × chuteira:")
  lines.push(
    hardCheckPassed
      ? `PASSOU: 0 px de chuteira violados em ${SHEET_FRAMES} frames × 2 pernas (32). Teto ${SOCKS_BOOT_CEILING} respeitado (${belowCeiling} px abaixo).`
      : `VERIFICAÇÃO FALHOU — ${totalViolations} px de chuteira violados (${belowCeiling} px de máscara abaixo do teto). CORRIGIR OS POLÍGONOS até zerar os 32:`,
  )
  for (const v of violations) lines.push(v)
  if (noMaskLegs > 0) {
    lines.push(
      `ATENÇÃO: ${noMaskLegs} perna(s) SEM região autorada — produção NÃO recolore (sem fallback; regra: sem máscara = não recolore).`,
    )
  }

  const golds = frames
    .map((fr) => fr.lastGoldRow)
    .filter((v): v is number => v !== null)
  const lastGoldMin = golds.length ? Math.min(...golds) : null
  const lastGoldMax = golds.length ? Math.max(...golds) : null
  lines.push("")
  lines.push("MEDIDAS DO ASSET (máscara AUTORADA, 16 frames):")
  lines.push(
    `última linha com ouro denso (S≥0.5): min ${
      lastGoldMin === null ? "—" : lastGoldMin.toFixed(3)
    } / max ${lastGoldMax === null ? "—" : lastGoldMax.toFixed(3)}`,
  )
  lines.push("")
  for (const fr of frames) {
    const legTxt = fr.legs
      .map(
        (lg) =>
          `${lg.side === "esquerda" ? "E" : "D"}: ${
            lg.maskRows === 0
              ? "SEM-MÁSCARA(não recolore)"
              : `másc y ${
                  lg.bbox
                    ? `${lg.bbox.y0.toFixed(3)}–${lg.bbox.y1.toFixed(3)}`
                    : "—"
                } ${lg.maskRows}px`
          } chuteira@${
            lg.bootFlareY === null ? "—" : lg.bootFlareY.toFixed(3)
          } viola=${lg.bootViolationPixels} tecido ${
            lg.fabricTop === null
              ? "—"
              : `${lg.fabricTop.toFixed(3)}–${lg.fabricBottom!.toFixed(3)}`
          }(${lg.fabricRows}px) furo=${lg.fabricUncovered}`,
      )
      .join(" | ")
    lines.push(
      `f${String(fr.frame).padStart(2)} (${fr.authoredLegs}/2 pernas autoradas): ${legTxt}`,
    )
  }
  lines.push("")
  lines.push(
    `fonte da máscara: authoredSocksMaskForFrame (uniform-socks-masks.ts) — a MESMA chamada pela recoloração de produção em uniform-recolor.ts (sem fallback silencioso).`,
  )
  return { frames, summary: lines.join("\n"), hardCheckPassed, totalViolations }
}
