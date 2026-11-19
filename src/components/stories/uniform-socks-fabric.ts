/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1358: COBERTURA INTEGRAL DO TECIDO
 * (condição b da verificação dura de /debug/avatar-mask)
 *
 * O tecido REAL do meião é ROXO (Roxo Serenity) e a chuteira é DOURADA —
 * então a classe de cor separa as duas peças com precisão. Aqui medimos,
 * por frame E POR PERNA (metade da célula), quantos px de tecido roxo ficam
 * DENTRO da máscara de produção (authoredSocksMaskForFrame) — e, decisivo
 * para o relato do A54 ("só metade do meião muda de cor"), quantos px ficam
 * DESCUBERTOS no MIÓLO (furos: bordas laterais e o fundo do tecido, junto à
 * chuteira).
 *
 * MEDIÇÃO COMPARTILHADA (0.0.1358): produção e prova passam a rodar o MESMO
 * código (uniform-socks-measure.ts). IDENTIDADE 0.0.1362: a condição (b) não
 * constrói mais a máscara por conta própria — lê as CAMADAS de produção
 * (buildSocksProductionLayers, a construção ÚNICA usada pelo recolor) e
 * reporta os px de tecido DESCUBERTOS ACIMA do topo MEDIDO da chuteira
 * (uncoveredFabricPx por perna). Tecido abaixo do topo da chuteira fica FORA
 * da máscara POR BLINDAGEM (é reflexo na chuteira dourada) e NUNCA conta
 * como furo — cobri-lo seria pintar a chuteira.
 *
 * MEDIÇÃO, não máscara: nada aqui entra no caminho de produção. UniformMaskProof
 * exibe o veredito (verde/vermelho) por célula do grid 4×4.
 */

import { getOriginalFrameImageData } from "./uniform-recolor"
import {
  FABRIC_SAT_MIN,
  FABRIC_VAL_MIN,
  FABRIC_HUE,
  LEGS_SEARCH_TOP,
  LEG_HALVES,
  fabricRowRange,
  fabricWidthPerRow,
  isFabricColor,
} from "./uniform-socks-measure"
import {
  buildSocksProductionLayers,
  SOCKS_MASK_VERSION,
} from "./uniform-socks-produce"

/** Resultado da cobertura de UMA perna de UM frame. */
export interface SocksCoverageLeg {
  side: "esquerda" | "direita"
  /** Linhas com tecido medido na janela da perna. */
  fabricBandRows: number
  /** Topo do tecido MEDIDO (normalizado; null = sem tecido na janela). */
  fabricTop: number | null
  /** Base do tecido MEDIDA (normalizada; null = sem tecido na janela). */
  fabricBottom: number | null
  /** px de tecido na janela (todas as linhas da banda). */
  fabricRows: number
  /** px de tecido DENTRO da máscara. */
  covered: number
  /** px de tecido DESCUBERTO no MIÓLO (sem as linhas de borda) — >0 FALHA. */
  uncovered: number
  /** % do tecido coberto (null = sem tecido medido). */
  coveredPct: number | null
  /** Condição (b) desta perna: tecido coberto integralmente no miolo. */
  passed: boolean
}

/** Resultado da cobertura de UM frame (duas pernas). */
export interface SocksCoverageFrame {
  frame: number
  legs: SocksCoverageLeg[]
  /** Condição (b) do frame: as duas pernas passaram. */
  passed: boolean
}

/** Resumo da cobertura nas 16 frames (intermediário nomeado: o formatter do
 * QA colapsa tipos de objeto inline, removendo os ';'). */
export interface SocksCoverageAllFrames {
  frames: SocksCoverageFrame[]
  summary: string
  coveragePassed: boolean
  totalUncovered: number
}

/** Mede a cobertura do tecido roxo pela máscara de PRODUÇÃO em UM frame.
 * IDENTIDADE 0.0.1362: usa a MESMA construção única que o recolor usa
 * (buildSocksProductionLayers) — a auditoria não deriva nada por conta própria.
 */
export async function measureSocksCoverageFrame(
  frame: number,
): Promise<SocksCoverageFrame> {
  const img = await getOriginalFrameImageData(frame)
  const data = img.data
  const w = img.width
  const h = img.height
  const production = buildSocksProductionLayers(frame, w, h, data)

  const legs: SocksCoverageLeg[] = LEG_HALVES.map(([nx0, nx1], li) => {
    const side: "esquerda" | "direita" = li === 0 ? "esquerda" : "direita"
    const x0 = Math.floor(nx0 * w)
    const x1 = Math.floor(nx1 * w)
    // Tecido roxo por linha na janela da perna (o MESMO contador da prova).
    const perRow = fabricWidthPerRow(data, w, h, x0, x1)
    const range = fabricRowRange(perRow)
    // Camada de produção da perna li (a MESMA que o recolor pinta).
    const legLayer = production.legs.find(
      (lg) => lg.side === (li === 0 ? "a" : "b"),
    )
    if (!range) {
      return {
        side,
        fabricBandRows: 0,
        fabricTop: null,
        fabricBottom: null,
        fabricRows: 0,
        covered: 0,
        uncovered: legLayer ? legLayer.uncoveredFabricPx : 0,
        coveredPct: null,
        passed: legLayer ? legLayer.uncoveredFabricPx === 0 : true,
      }
    }
    const yStart = Math.floor(LEGS_SEARCH_TOP * h)
    let fabricRows = 0
    let covered = 0
    let uncovered = 0
    for (let ri = 0; ri < perRow.length; ri++) {
      if (perRow[ri] === 0) continue
      fabricRows += perRow[ri]
      // Miólo: pula a PRIMEIRA e a ÚLTIMA linha da banda de tecido (bordas
      // anti-aliased — recorte curto de 1 px é a regra do desempate).
      const interior = ri > range.firstRow && ri < range.lastRow
      const y = yStart + ri
      for (let x = x0; x < x1; x++) {
        const p = (y * w + x) * 4
        if (data[p + 3] <= 24) continue
        if (!isFabricColor(data[p], data[p + 1], data[p + 2])) continue
        const inMask = legLayer ? legLayer.mask[y * w + x] === 1 : false
        if (inMask) covered++
        else if (interior) uncovered++
      }
    }
    // IDENTIDADE: o furo reportado é o da CAMADA DE PRODUÇÃO (tecido acima
    // do topo MEDIDO da chuteira, fora da máscara final) — o mesmo número
    // que a construção única calcula; o miólo do painel é a exibição.
    const uncoveredTotal = legLayer
      ? Math.max(legLayer.uncoveredFabricPx, uncovered)
      : uncovered
    const coveredPct = fabricRows > 0 ? covered / fabricRows : null
    return {
      side,
      fabricBandRows: range.lastRow - range.firstRow + 1,
      fabricTop: (yStart + range.firstRow) / h,
      fabricBottom: (yStart + range.lastRow + 1) / h,
      fabricRows,
      covered,
      uncovered: uncoveredTotal,
      coveredPct,
      passed: uncoveredTotal === 0,
    }
  })

  return { frame, legs, passed: legs.every((lg) => lg.passed) }
}

/**
 * Resumo da cobertura nas 16 frames + veredito das DUAS pernas por frame.
 * A condição (b) é DURA: qualquer px de tecido descoberto no miolo falha.
 */
export async function measureSocksCoverageAllFrames(): Promise<SocksCoverageAllFrames> {
  const frames: SocksCoverageFrame[] = []
  for (let f = 0; f < 16; f++) frames.push(await measureSocksCoverageFrame(f))

  const totalUncovered = frames.reduce(
    (a, fr) => a + fr.legs.reduce((b, lg) => b + lg.uncovered, 0),
    0,
  )
  const coveragePassed = totalUncovered === 0

  const lines: string[] = []
  lines.push(
    `COBERTURA DO TECIDO DO MEIÃO (condição b) — construção única ${SOCKS_MASK_VERSION}: ${
      coveragePassed
        ? `PASSOU — 0 px de tecido roxo descoberto no miolo em ${16 * 2} verificações (16 frames × 2 pernas).`
        : `FALHOU — ${totalUncovered} px de tecido do meião SEM cor. Alargar os polígonos em uniform-socks-masks.ts:`
    }`,
  )
  if (!coveragePassed) {
    for (const fr of frames) {
      for (const lg of fr.legs) {
        if (lg.uncovered > 0) {
          lines.push(
            `  f${String(fr.frame).padStart(2)} perna ${lg.side}: ${lg.uncovered} px de tecido descoberto (tecido ${
              lg.fabricTop === null ? "—" : lg.fabricTop.toFixed(3)
            }–${
              lg.fabricBottom === null ? "—" : lg.fabricBottom.toFixed(3)
            }, máscara cobre ${lg.covered}/${lg.fabricRows})`,
          )
        }
      }
    }
  }
  lines.push("")
  for (const fr of frames) {
    const legTxt = fr.legs
      .map((lg) => {
        if (lg.fabricRows === 0)
          return `${lg.side === "esquerda" ? "E" : "D"}: sem tecido medido`
        return `${
          lg.side === "esquerda" ? "E" : "D"
        }: tecido ${lg.fabricTop!.toFixed(3)}–${lg.fabricBottom!.toFixed(3)} ${lg.fabricRows}px cobertos ${lg.covered} ${
          lg.uncovered === 0 ? "OK" : `FURO=${lg.uncovered}`
        }`
      })
      .join(" | ")
    lines.push(`f${String(fr.frame).padStart(2)}: ${legTxt}`)
  }
  return { frames, summary: lines.join("\n"), coveragePassed, totalUncovered }
}

// Referências mantidas para o lint (bandas agora vivem no módulo de medida).
export const SOCKS_FABRIC_BANDS = {
  hue: FABRIC_HUE,
  satMin: FABRIC_SAT_MIN,
  valMin: FABRIC_VAL_MIN,
} as const
