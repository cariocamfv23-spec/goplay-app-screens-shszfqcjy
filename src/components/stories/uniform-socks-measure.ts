/**
 * GoPlay Motion Avatar — 0.0.1358: medição COMPARTILHADA de tecido e chuteira.
 *
 * Extração dos classificadores de cor e medidores que o painel
 * /debug/avatar-mask (uniform-socks-audit.ts — condição a, chuteira;
 * uniform-socks-fabric.ts — condição b, cobertura do tecido) JÁ usava para as
 * duas verificações duras. A partir desta versão a máscara de PRODUÇÃO
 * (authoredSocksMaskForFrame, em uniform-socks-masks.ts) usa o MESMO código —
 * a largura da máscara passa a ser exatamente a largura MEDIDA do tecido por
 * linha, nunca menor. Nenhum valor mudou nesta extração: as bandas de matiz,
 * as janelas de perna e o desempate de bordas são os mesmos das rodadas
 * anteriores (0.0.1352–0.0.1357).
 */

import { SHEET_FRAMES, rgbToHsv } from "./uniform-mask"

export { SHEET_FRAMES }

/* ------------------------------------------------------------------ */
/* Bandas de cor                                                       */
/* ------------------------------------------------------------------ */

/** Bandas do TECIDO do meião (roxo — a chuteira é dourada, a pele não é). */
export const FABRIC_HUE: [number, number] = [240, 300]
export const FABRIC_SAT_MIN = 0.2
export const FABRIC_VAL_MIN = 0.15

/** Bandas do OURO (chuteira e detalhes Dourado Soft do meião). */
export const GOLD_HUE: [number, number] = [15, 80]
export const GOLD_SAT_MIN = 0.5
export const GOLD_VAL_MIN = 0.2

/** O pixel é TECIDO do meião (roxo) — mesmo critério do painel de cobertura. */
export function isFabricColor(r: number, g: number, b: number): boolean {
  const [h, s, v] = rgbToHsv(r, g, b)
  return (
    v >= FABRIC_VAL_MIN &&
    h >= FABRIC_HUE[0] &&
    h <= FABRIC_HUE[1] &&
    s >= FABRIC_SAT_MIN
  )
}

/** O pixel é OURO (chuteira/detalhes) — mesmo critério da auditoria dura. */
export function isGoldColor(r: number, g: number, b: number): boolean {
  const [h, s, v] = rgbToHsv(r, g, b)
  return (
    v >= GOLD_VAL_MIN &&
    h >= GOLD_HUE[0] &&
    h <= GOLD_HUE[1] &&
    s >= GOLD_SAT_MIN
  )
}

/* ------------------------------------------------------------------ */
/* Janela das pernas (fração da célula)                                */
/* ------------------------------------------------------------------ */

/**
 * Janela de cada perna — a MESMA divisão da verificação dura de chuteira
 * (uniform-socks-audit.ts) e da medição de cobertura (uniform-socks-fabric.ts):
 * E = x∈[0.2,0.5), D = x∈[0.5,0.8).
 */
export const LEG_HALVES: Array<[number, number]> = [
  [0.2, 0.5],
  [0.5, 0.8],
]

/** Topo da busca por perna/chuteira (fração da célula, eixo Y desce). */
export const LEGS_SEARCH_TOP = 0.68

/** Linha onde a busca de OURO (chuteira) começa — igual à da auditoria. */
export const GOLD_SEARCH_TOP = 0.7

/* ------------------------------------------------------------------ */
/* Detector de alargamento da chuteira (o MESMO da auditoria dura)      */
/* ------------------------------------------------------------------ */

/** A chuteira é mais LARGA que o tubo do meião (parâmetro nomeado). */
export const FLARE_RATIO = 1.3
export const FLARE_MIN_ROWS = 2

/** Contagem de pixels de ouro por linha, dentro de [x0,x1). */
export function goldWidthPerRow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  x1: number,
): number[] {
  const widths: number[] = []
  for (let y = Math.floor(GOLD_SEARCH_TOP * h); y < h; y++) {
    let cnt = 0
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      if (isGoldColor(data[p], data[p + 1], data[p + 2])) cnt++
    }
    widths.push(cnt)
  }
  return widths
}

/** Linha (índice em goldWidths) onde o alargamento da chuteira começa. */
export function flareStartRow(goldWidths: number[]): number | null {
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

/**
 * PRIMEIRA linha ABSOLUTA da chuteira no frame (índice de pixel, null se a
 * chuteira não foi detectada na janela). Produção usa para ACERTAR o piso da
 * expansão medida; a auditoria usa a MESMA função para o topo normalizado.
 */
export function bootFirstRow(goldWidths: number[], h: number): number | null {
  const start = flareStartRow(goldWidths)
  if (start === null) return null
  return Math.floor(GOLD_SEARCH_TOP * h) + start
}

/** Topo MEDIDO da chuteira (normalizado 0–1; null se não detectada). */
export function bootTopY(goldWidths: number[], h: number): number | null {
  const row = bootFirstRow(goldWidths, h)
  return row === null ? null : row / h
}

/* ------------------------------------------------------------------ */
/* Medição linha a linha do TECIDO (condição b — produção e prova)      */
/* ------------------------------------------------------------------ */

/** Largura de TECIDO por linha (contador), dentro da janela de perna. */
export function fabricWidthPerRow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  x1: number,
): number[] {
  const widths: number[] = []
  for (let y = Math.floor(LEGS_SEARCH_TOP * h); y < h; y++) {
    let cnt = 0
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      if (isFabricColor(data[p], data[p + 1], data[p + 2])) cnt++
    }
    widths.push(cnt)
  }
  return widths
}

/**
 * Intervalo de linhas [firstRow, lastRow] (índices ABSOLUTOS de pixel) com
 * tecido medido na janela da perna; null quando não há tecido.
 * Alias nomeado à prova de formatter (não usar objeto de tipo inline).
 */
export type FabricRowRange = {
  // formatter-proof
  firstRow: number
  lastRow: number
}

export function fabricRowRange(fabricWidths: number[]): FabricRowRange | null {
  const firstRow = fabricWidths.findIndex((c) => c > 0)
  const lastRow = fabricWidths.reduce((a, c, i) => (c > 0 ? i : a), -1)
  if (firstRow < 0 || lastRow < firstRow) return null
  return { firstRow, lastRow }
}

/**
 * Preenche `target` (máscara) com o TECIDO MEDIDO linha a linha na janela
 * [x0,x1) — as MESMAS linhas que o painel mede (o miólo começa na linha
 * seguinte à primeira e termina na anterior à última: bordas anti-aliased
 * ficam fora pelo mesmo desempate da verificação). Chamada UMA vez por frame.
 */
export function fillMeasuredFabricRows(
  target: Uint8Array,
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  x1: number,
): void {
  const fabricWidths = fabricWidthPerRow(data, w, h, x0, x1)
  const range = fabricRowRange(fabricWidths)
  if (!range) return
  const yStart = Math.floor(LEGS_SEARCH_TOP * h)
  for (let ri = range.firstRow + 1; ri < range.lastRow; ri++) {
    if (fabricWidths[ri] === 0) continue
    const y = yStart + ri
    for (let x = x0; x < x1; x++) {
      const p = (y * w + x) * 4
      if (data[p + 3] <= 24) continue
      if (isFabricColor(data[p], data[p + 1], data[p + 2]))
        target[y * w + x] = 1
    }
  }
}
