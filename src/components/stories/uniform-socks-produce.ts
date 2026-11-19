/**
 * GoPlay Motion Avatar — 0.0.1362: CONSTRUÇÃO ÚNICA da máscara de meiões
 * (identidade produção↔prova + BLINDAGEM DA CHUTEIRA)
 *
 * AUDITORIA DE IDENTIDADE (10ª reprovação do usuário no A54): o painel
 * /debug/avatar-mask validava um objeto DIFERENTE do que a produção pinta:
 *   (i)   a condição (a) auditava o raster do POLÍGONO (∩ alfa ∩ teto), mas a
 *         produção pinta polígono ∪ TECIDO MEDIDO na banda×janela — qualquer
 *         px classificado como "tecido" FORA do polígono (reflexos roxos sobre
 *         a chuteira dourada — iluminação ambiente Roxo Serenity do render 3D)
 *         nunca foi auditado, e a condição (b) FORÇAVA esses px a serem
 *         pintados. Os dados medidos do próprio projeto provam px "roxo"
 *         abaixo do topo da chuteira (f1E: tecido até 0.8326, flare da
 *         chuteira em 0.8273).
 *   (ii)  a produção computava a máscara sobre o buffer JÁ RECOLORIDO de
 *         camisa/calção (uniform-recolor mutava img.data antes de chamar
 *         authoredSocksMaskForFrame); a prova media sobre o buffer ORIGINAL.
 *   (iii) o cache de frames recoloridos não chaveava a versão da máscara.
 *
 * ESTE MÓDULO é a ÚNICA construção da máscara de meiões: produção
 * (uniform-recolor.getRecoloredFrames), auditoria (uniform-socks-audit.ts) e
 * cobertura (uniform-socks-fabric.ts) chamam buildSocksProductionLayers.
 * NENHUM consumidor pode derivar a máscara por outro caminho.
 *
 * BLINDAGEM DA CHUTEIRA (determinística, por geometria + cor):
 * 1. GEOGRAFIA: dentro da banda autorada e da janela da perna, px de "tecido"
 *    (roxo medido) ABAIXO do topo MEDIDO da chuteira (bootRow, o mesmo
 *    detector de alargamento do painel) só entram se pertencerem à componente
 *    4-conectada que toca o polígono autorado — reflexo/sombra roxa isolada
 *    sobre a chuteira fica FORA por construção.
 * 2. COR: NENHUM px OURO abaixo de bootRow entra na máscara, venha de onde
 *    vier (polígono, tecido ou qualquer expansão futura) — a chuteira é ouro
 *    e o meião acima dela; px de dúvida fica FORA (regra do projeto: recorte
 *    curto de 1 px é aceitável; chuteira pintada NÃO).
 * Condição (b) passa a medir SOMENTE o tecido ACIMA de bootRow (furo real);
 * px de tecido abaixo de bootRow ficando fora são BLINDADOS (contados à parte,
 * nunca contados como furo — cobri-los seria pintar a chuteira).
 */

import {
  getAuthoredSocksFrame,
  rasterizeAuthoredPoly,
  SOCKS_BOOT_CEILING,
} from "./uniform-socks-masks"
import {
  LEG_HALVES,
  fillMeasuredFabricRows,
  goldWidthPerRow,
  bootFirstRow,
  isGoldColor,
} from "./uniform-socks-measure"

/** Versão da construção da máscara — parte da chave do cache de frames. */
export const SOCKS_MASK_VERSION = "mv-socks-2a-tecido-integral"

/** Camadas de UMA perna de UM frame (alias nomeado à prova de formatter). */
export type SocksProductionLegLayers = {
  // formatter-proof
  /** Identificador da perna ("a" = metade esquerda, "b" = direita). */
  side: "a" | "b"
  /** Máscara de PRODUÇÃO desta perna — o que o recolor efetivamente pinta. */
  mask: Uint8Array
  /** Primeira linha ABSOLUTA da chuteira (pixel; null = chuteira não
   *  detectada na janela). Fonte da blindagem geográfica. */
  bootRow: number | null
  /** px de tecido medido abaixo de bootRow mantidos FORA pela blindagem
   *  (não são do meião — reflexo na chuteira). Nunca contam como furo. */
  shieldedFabricPx: number
  /** px de tecido medido DESCUBERTOS no miolo ACIMA de bootRow — furo REAL
   *  do meião; >0 FALHA a condição (b). */
  uncoveredFabricPx: number
}

/** Camadas de produção de UM frame (alias nomeado à prova de formatter). */
export type SocksProductionLayers = {
  // formatter-proof
  /** Máscara de PRODUÇÃO (união das pernas) — o que o recolor pinta. */
  mask: Uint8Array
  /** px de tecido medido dentro da máscara final (visibilidade). */
  sockFabric: Uint8Array
  /** Total blindado no frame (soma das pernas). */
  shieldedFabricPx: number
  /** Camadas por perna (0, 1 ou 2 — conforme a autoria do frame). */
  legs: SocksProductionLegLayers[]
}

/**
 * Mantém em `mask` somente as componentes 4-conectadas que tocam o polígono
 * autorado (`poly`). In-place.
 */
function keepPolyConnected(
  mask: Uint8Array,
  poly: Uint8Array,
  w: number,
  h: number,
): void {
  const kept = new Uint8Array(w * h)
  const stack: number[] = []
  for (let i = 0; i < poly.length; i++) {
    if (poly[i] && mask[i] && !kept[i]) {
      kept[i] = 1
      stack.push(i)
    }
  }
  while (stack.length > 0) {
    const i = stack.pop()!
    const x = i % w
    const y = (i / w) | 0
    if (x > 0 && mask[i - 1] && !kept[i - 1]) {
      kept[i - 1] = 1
      stack.push(i - 1)
    }
    if (x < w - 1 && mask[i + 1] && !kept[i + 1]) {
      kept[i + 1] = 1
      stack.push(i + 1)
    }
    if (y > 0 && mask[i - w] && !kept[i - w]) {
      kept[i - w] = 1
      stack.push(i - w)
    }
    if (y < h - 1 && mask[i + w] && !kept[i + w]) {
      kept[i + w] = 1
      stack.push(i + w)
    }
  }
  for (let i = 0; i < mask.length; i++) if (mask[i] && !kept[i]) mask[i] = 0
}

/**
 * TECIDO MEDIDO linha a linha do frame INTEIRO (o MESMO detector do painel —
 * isFabricColor, roxo 240°–300°, S≥0.2, V≥0.15, alfa>24; miólo da banda sem
 * as linhas de borda anti-aliased).
 */
function measuredFabricMask(
  opaque: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8Array {
  const fabric = new Uint8Array(w * h)
  for (const [nx0, nx1] of LEG_HALVES) {
    const x0 = Math.floor(nx0 * w)
    const x1 = Math.floor(nx1 * w)
    fillMeasuredFabricRows(fabric, opaque, w, h, x0, x1)
  }
  return fabric
}

/**
 * CONSTRUÇÃO ÚNICA da máscara de meiões de UM frame — a MESMA chamada pela
 * produção, pela auditoria e pela cobertura:
 *   por perna: (polígono autorado ∪ tecido medido na banda×janela)
 *              − px OURO abaixo do topo medido da chuteira
 *              − tecido abaixo do topo medido da chuteira desconectado do
 *                polígono autorado
 *              − tudo fora da banda vertical autorada e abaixo do teto duro.
 * Frame sem região autorada ou sem buffer RGBA = máscara VAZIA (não recolore
 * — falha explícita mantida desde 0.0.1352).
 */
export function buildSocksProductionLayers(
  frame: number,
  w: number,
  h: number,
  opaque?: Uint8ClampedArray,
): SocksProductionLayers {
  const mask = new Uint8Array(w * h)
  const sockFabric = new Uint8Array(w * h)
  const empty: SocksProductionLayers = {
    mask,
    sockFabric,
    shieldedFabricPx: 0,
    legs: [],
  }
  const authored = getAuthoredSocksFrame(frame)
  if (!authored) return empty
  if (!opaque) return empty
  const fabric = measuredFabricMask(opaque, w, h)
  const ceilingStart = Math.ceil(SOCKS_BOOT_CEILING * h)
  let shieldedTotal = 0
  const legs: SocksProductionLegLayers[] = []
  for (const leg of authored.legs) {
    const legWindow = LEG_HALVES[leg.leg === "a" ? 0 : 1]
    const winX0 = Math.floor(legWindow[0] * w)
    const winX1 = Math.floor(legWindow[1] * w)
    const polyMask = rasterizeAuthoredPoly(leg.poly, w, h, opaque)
    const legMask = new Uint8Array(polyMask)
    const polyTop = Math.min(...leg.poly.map(([, y]) => y))
    const polyBottom = Math.max(...leg.poly.map(([, y]) => y))
    const bandTop = Math.max(0, Math.floor(polyTop * h))
    const bandBottom = Math.min(h, Math.ceil(polyBottom * h))
    // CONDIÇÃO (b) — corte por LARGURA: dentro da banda autorada e da janela
    // da perna, o tecido medido entra na máscara (nunca mais estreito).
    for (let y = bandTop; y < bandBottom; y++) {
      for (let x = winX0; x < winX1; x++) {
        const i = y * w + x
        if (fabric[i]) legMask[i] = 1
      }
    }
    // FORA da banda vertical autorada a máscara NÃO existe.
    for (let y = 0; y < bandTop; y++)
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    for (let y = bandBottom; y < h; y++)
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    // Teto duro da chuteira — rede estrutural adicional.
    for (let y = ceilingStart; y < h; y++)
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    // Topo MEDIDO da chuteira desta perna (o MESMO detector do painel:
    // ouro → alargamento > 1,3× o tubo por ≥2 linhas).
    const goldWidths = goldWidthPerRow(opaque, w, h, winX0, winX1)
    const bootRow = bootFirstRow(goldWidths, h)
    let shielded = 0
    let uncovered = 0
    if (bootRow !== null) {
      // BLINDAGEM POR COR: NENHUM px OURO abaixo do topo da chuteira é do
      // meião — sai da máscara venha de onde vier.
      for (let y = bootRow; y < h; y++) {
        for (let x = winX0; x < winX1; x++) {
          const i = y * w + x
          if (!legMask[i]) continue
          const p = i * 4
          if (opaque[p + 3] <= 24) continue
          if (isGoldColor(opaque[p], opaque[p + 1], opaque[p + 2]))
            legMask[i] = 0
        }
      }
      // BLINDAGEM POR GEOGRAFIA: tecido abaixo do topo da chuteira só
      // permanece se pertencer à componente que toca o polígono autorado.
      const before = new Uint8Array(legMask)
      keepPolyConnected(legMask, polyMask, w, h)
      for (let y = bootRow; y < bandBottom; y++) {
        for (let x = winX0; x < winX1; x++) {
          const i = y * w + x
          if (before[i] && !legMask[i]) shielded++
        }
      }
      // Furo REAL do meião: tecido no miolo ACIMA do topo da chuteira que
      // ficou fora da máscara.
      for (let y = bandTop; y < bootRow; y++) {
        for (let x = winX0; x < winX1; x++) {
          const i = y * w + x
          if (fabric[i] && !legMask[i]) uncovered++
        }
      }
    } else {
      // Sem chuteira detectada na janela: o tecido medido é todo do meião.
      for (let y = bandTop; y < bandBottom; y++) {
        for (let x = winX0; x < winX1; x++) {
          const i = y * w + x
          if (fabric[i] && !legMask[i]) uncovered++
        }
      }
    }
    for (let i = 0; i < mask.length; i++) if (legMask[i]) mask[i] = 1
    shieldedTotal += shielded
    legs.push({
      side: leg.leg,
      mask: legMask,
      bootRow,
      shieldedFabricPx: shielded,
      uncoveredFabricPx: uncovered,
    })
  }
  // Tecido do MEIÃO = px de tecido dentro da máscara de produção final.
  for (let i = 0; i < mask.length; i++)
    if (mask[i] && fabric[i]) sockFabric[i] = 1
  return { mask, sockFabric, shieldedFabricPx: shieldedTotal, legs }
}

/**
 * Assinatura histórica (0.0.1351+) preservada: a máscara de PRODUÇÃO de UM
 * frame. Implementação delega à construção única (buildSocksProductionLayers).
 */
export function authoredSocksMaskForFrame(
  frame: number,
  w: number,
  h: number,
  opaque?: Uint8ClampedArray,
): Uint8Array {
  return buildSocksProductionLayers(frame, w, h, opaque).mask
}
