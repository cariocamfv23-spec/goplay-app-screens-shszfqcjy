/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1352
 * COBERTURA DO TECIDO DO MEIÃO (critério "2.1% é pouco"): mede, por frame,
 * quantos pixels ROXOS do sprite caem DENTRO da máscara autorada de meiões —
 * o tecido REAL do meião é roxo (Roxo Serenity), então a cobertura da máscara
 * sobre esses pixels é a prova objetiva de que o meião está coberto (e não só
 * recorte curtinho/pele/chuteira).
 *
 * MEDIÇÃO, não máscara: nada aqui entra no caminho de produção (o recolor usa
 * exclusivamente authoredSocksMaskForFrame). UniformMaskProof exibe o resumo
 * para a validação humana no aparelho.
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

function isPurple(h: number, s: number, v: number): boolean {
  return (
    v >= PURPLE_VAL_MIN &&
    h >= PURPLE_HUE[0] &&
    h <= PURPLE_HUE[1] &&
    s >= PURPLE_SAT_MIN
  )
}

export interface SocksCoverageFrame {
  frame: number
  /** Pixels roxos do meião dentro da máscara autorada (cobertura real). */
  coveredPurple: number
  /** Pixels roxos TOTAIS na célula (frame inteiro, inclui camisa/calção). */
  totalPurple: number
}

/**
 * Mede a cobertura do tecido roxo pela máscara autorada em UM frame.
 */
export async function measureSocksCoverageFrame(
  frame: number,
): Promise<SocksCoverageFrame> {
  const img = await getOriginalFrameImageData(frame)
  const data = img.data
  const w = img.width
  const h = img.height
  const mask = authoredSocksMaskForFrame(frame, w, h, data)
  const hasRegions = getAuthoredSocksFrame(frame) !== null
  let coveredPurple = 0
  let totalPurple = 0
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (data[p + 3] <= 24) continue
    const [hu, sa, va] = rgbToHsv(data[p], data[p + 1], data[p + 2])
    if (!isPurple(hu, sa, va)) continue
    totalPurple++
    if (hasRegions && mask[i]) coveredPurple++
  }
  return { frame, coveredPurple, totalPurple }
}

/**
 * Resumo da cobertura de tecido nas 16 frames (texto da prova visual):
 * cobertura de meiões = px roxos do meião cobertos / px roxos totais não é
 * direto (camisa e calção também são roxos) — a métrica exibida é o CONTAGEM
 * absoluta de px roxos dentro da máscara de meiões por frame (era 371 no
 * frame 0 na 0.0.1351; deve subir substancialmente com os polígonos novos).
 */
export async function measureSocksCoverageAllFrames(): Promise<string> {
  const lines: string[] = []
  let min = Infinity
  let max = -Infinity
  const perFrame: string[] = []
  for (let f = 0; f < SHEET_FRAMES; f++) {
    const m = await measureSocksCoverageFrame(f)
    min = Math.min(min, m.coveredPurple)
    max = Math.max(max, m.coveredPurple)
    perFrame.push(
      `f${String(f).padStart(2)}: ${m.coveredPurple} px de tecido roxo dentro da máscara de meiões`,
    )
  }
  lines.push(
    `COBERTURA DO TECIDO DO MEIÃO (px roxos dentro da máscara autorada, 16 frames): min ${min} / max ${max}`,
  )
  lines.push(
    "anterior (0.0.1351, frame 0): 371 px — alvo: cobrir a barra do calção até o topo da chuteira medida.",
  )
  lines.push(...perFrame)
  return lines.join("\n")
}
