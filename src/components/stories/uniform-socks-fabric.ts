/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1354
 * CONDIÇÃO 2 DA VERIFICAÇÃO DURA: COBERTURA INTEGRAL DO TECIDO DO MEIÃO
 *
 * O tecido REAL do meião é ROXO (Roxo Serenity) e a chuteira é DOURADA —
 * então a classe de cor separa as duas peças com precisão. Aqui medimos,
 * por frame E POR PERNA (metade da célula), quantos pixels de tecido roxo
 * ficam DENTRO da máscara autorada (uniform-socks-masks.ts) — e, decisivo
 * para o relato da 0.0.1353 ("só metade do meião muda de cor"), quantos px
 * de tecido ficam DESCUBERTOS (furos no miolo: bordas laterais e o fundo
 * do tecido, junto à chuteira).
 *
 * Por que medir o DESCOBERTO no MIÓLO: a linha de topo do tecido e a linha
 * de base (junto à chuteira) são anti-aliased contra pele/chuteira — o
 * classificador de roxo marca nelas pixels que são borda, não tecido, e o
 * desempate do projeto manda deixá-los FORA da máscara (recorte curto de 1
 * px é aceitável; chuteira pintada não). O interior do tecido NÃO tem essa
 * ambiguidade: tecido roxo descoberto no miolo = metade do meião sem cor =
 * FALHA.
 *
 * MEDIÇÃO, não máscara: nada aqui entra no caminho de produção (o recolor
 * usa exclusivamente authoredSocksMaskForFrame). UniformMaskProof exibe o
 * veredito (verde/vermelho) por célula do grid 4×4.
 */

import { getOriginalFrameImageData } from "./uniform-recolor"
import { SHEET_FRAMES } from "./uniform-mask"
import { rgbToHsv } from "./uniform-mask"
import {
  authoredSocksMaskForFrame,
  getAuthoredSocksFrame,
} from "./uniform-socks-masks"

/** Bandas de cor do tecido ROXO (medição; uniforme = Roxo Serenity). */
const PURPLE_HUE: [number, number] = [240, 300]
const PURPLE_SAT_MIN = 0.2
const PURPLE_VAL_MIN = 0.15

/** Janela de cada perna (fração da célula) — a MESMA divisão da auditoria
 * dura de chuteira (uniform-socks-audit.ts): E = x∈[0.2,0.5), D = x∈[0.5,0.8). */
const LEG_HALVES: Array<[number, number]> = [
  [0.2, 0.5],
  [0.5, 0.8],
]

/** Tecido do meião começa abaixo da barra do calção (teto estrutural). */
const FABRIC_SEARCH_TOP = 0.68

function isPurple(h: number, s: number, v: number): boolean {
  return (
    v >= PURPLE_VAL_MIN &&
    h >= PURPLE_HUE[0] &&
    h <= PURPLE_HUE[1] &&
    s >= PURPLE_SAT_MIN
  )
}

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

/** Mede a cobertura do tecido roxo pela máscara autorada em UM frame. */
export async function measureSocksCoverageFrame(
  frame: number,
): Promise<SocksCoverageFrame> {
  const img = await getOriginalFrameImageData(frame)
  const data = img.data
  const w = img.width
  const h = img.height
  const mask = authoredSocksMaskForFrame(frame, w, h, data)
  const hasRegions = getAuthoredSocksFrame(frame) !== null

  const legs: SocksCoverageLeg[] = LEG_HALVES.map(([nx0, nx1], li) => {
    const side: "esquerda" | "direita" = li === 0 ? "esquerda" : "direita"
    const x0 = Math.floor(nx0 * w)
    const x1 = Math.floor(nx1 * w)
    // Tecido roxo por linha na janela da perna.
    const perRow: number[] = []
    for (let y = Math.floor(FABRIC_SEARCH_TOP * h); y < h; y++) {
      let cnt = 0
      for (let x = x0; x < x1; x++) {
        const p = (y * w + x) * 4
        if (data[p + 3] <= 24) continue
        const [hu, sa, va] = rgbToHsv(data[p], data[p + 1], data[p + 2])
        if (isPurple(hu, sa, va)) cnt++
      }
      perRow.push(cnt)
    }
    const firstRow = perRow.findIndex((c) => c > 0)
    const lastRow = perRow.reduce((a, c, i) => (c > 0 ? i : a), -1)
    if (firstRow < 0 || lastRow < firstRow) {
      return {
        side,
        fabricBandRows: 0,
        fabricTop: null,
        fabricBottom: null,
        fabricRows: 0,
        covered: 0,
        uncovered: 0,
        coveredPct: null,
        passed: true,
      }
    }
    const yStart = Math.floor(FABRIC_SEARCH_TOP * h)
    let fabricRows = 0
    let covered = 0
    let uncovered = 0
    for (let ri = 0; ri < perRow.length; ri++) {
      if (perRow[ri] === 0) continue
      fabricRows += perRow[ri]
      // Miólo: pula a PRIMEIRA e a ÚLTIMA linha da banda de tecido (bordas
      // anti-aliased — recorte curto de 1 px é a regra do desempate).
      const interior = ri > firstRow && ri < lastRow
      const y = yStart + ri
      for (let x = x0; x < x1; x++) {
        const p = (y * w + x) * 4
        if (data[p + 3] <= 24) continue
        const [hu, sa, va] = rgbToHsv(data[p], data[p + 1], data[p + 2])
        if (!isPurple(hu, sa, va)) continue
        const inMask = hasRegions && mask[y * w + x] === 1
        if (inMask) covered++
        else if (interior) uncovered++
      }
    }
    const coveredPct = fabricRows > 0 ? covered / fabricRows : null
    return {
      side,
      fabricBandRows: lastRow - firstRow + 1,
      fabricTop: (yStart + firstRow) / h,
      fabricBottom: (yStart + lastRow + 1) / h,
      fabricRows,
      covered,
      uncovered,
      coveredPct,
      passed: uncovered === 0,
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
  for (let f = 0; f < SHEET_FRAMES; f++)
    frames.push(await measureSocksCoverageFrame(f))

  const totalUncovered = frames.reduce(
    (a, fr) => a + fr.legs.reduce((b, lg) => b + lg.uncovered, 0),
    0,
  )
  const coveragePassed = totalUncovered === 0

  const lines: string[] = []
  lines.push(
    `COBERTURA DO TECIDO DO MEIÃO (condição b): ${
      coveragePassed
        ? `PASSOU — 0 px de tecido roxo descoberto no miolo em ${SHEET_FRAMES * 2} verificações (16 frames × 2 pernas).`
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
