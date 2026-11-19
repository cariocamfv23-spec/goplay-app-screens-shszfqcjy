/**
 * GoPlay Motion Avatar — Etapa 2A (recoloração corrigida)
 *
 * Consome as máscaras reconstruídas de uniform-calibrate.ts (âncora por peça +
 * flood fill 4-conectado + janela de cor estreita com piso de saturação +
 * exclusões duras de bola/chuteiras/sombras). A recoloração mantém o brilho
 * (V) e a saturação RELATIVA do pixel — dobras, costuras, sombras, volumes e
 * textura do tecido permanecem idênticos. Pixels fora da máscara são copiados
 * byte a byte: nada externo às peças é tocado.
 *
 * O sheet é decodificado UMA VEZ por sessão; máscaras das 16 células são
 * pré-computadas na carga; o recolor de cada combinação de cores roda sobre
 * cópias dos buffers e o resultado (canvas por frame) é cacheado (LRU).
 */

import {
  getUniformCalibration,
  getSheetMasks,
  getFrameImageData,
  SHEET_COLS,
  SHEET_FRAMES,
  SHEET_ROWS,
  type CalibrationEvidence,
  type UniformPieceKey,
} from "./uniform-calibrate"
import { rgbToHsv } from "./uniform-mask"
import {
  buildSocksProductionLayers,
  SOCKS_MASK_VERSION,
} from "./uniform-socks-produce"

export { SHEET_COLS, SHEET_ROWS, SHEET_FRAMES } from "./uniform-calibrate"
export type { UniformPieceKey } from "./uniform-calibrate"
export { getUniformCalibration }

/** Matiz alvo padrão (vermelho vivo) para detecção de vazamento na prova. */
export const PROOF_TARGET = "#e02020"

/** Sentinela "use a cor original" nos slots do seletor. */
export const ORIGINAL_SLOT = "original"

/* ------------------------------------------------------------------ */
/* Recolor (preserva brilho/luminosidade por pixel)                    */
/* ------------------------------------------------------------------ */

/** Saturação de referência do tecido (Roxo Serenity ≈ 0,45 medido). */
const REF_SAT = 0.45

function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace("#", "")
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ]
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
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
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

/**
 * Recolore os pixels marcados na máscara para o tom alvo PRESERVANDO o brilho
 * (V) exato do pixel original — dobras, costuras, sombras, volumes e textura
 * permanecem. A saturação do alvo é modulada pela saturação relativa do pixel
 * (REF_SAT). Alfa e pixels fora da máscara: intocados.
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
    const sRel = Math.min(1.6, sOrig / REF_SAT)
    const newS = Math.min(1, ts * sRel)
    const [nr, ng, nb] = hsvToRgb(th, newS, vOrig)
    data[p] = nr
    data[p + 1] = ng
    data[p + 2] = nb
  }
}

/* ------------------------------------------------------------------ */
/* Carga do sheet + máscaras pré-computadas + cache de recolor          */
/* ------------------------------------------------------------------ */

interface SheetData {
  width: number
  height: number
  cellW: number
  cellH: number
  mode: CalibrationEvidence["mode"]
  /** imageData por frame (original, com alfa). */
  frames: ImageData[]
  /** mask[piece][frame] */
  masks: Record<UniformPieceKey, Uint8Array[]>
  /** seed[piece][frame] — sementes antes do flood fill (prova visual). */
  seeds: Record<UniformPieceKey, Uint8Array[]>
}

let sheetCache: Promise<SheetData> | null = null

/**
 * Instrumentação da prova visual (painel CAMINHO REAL): registra a ÚLTIMA
 * recoloração de produção — qual função de máscara cada peça invocou e
 * quantos pixels cada máscara marcou. Encerra qualquer dúvida prova↔produção:
 * o painel de /debug/avatar-mask lê isto e mostra o que o app REAL usou.
 */
export interface LastRecolorInvocation {
  at: string
  shirt: string
  shorts: string
  socks: string
  // Fonte declarada da máscara de cada peça (alias nomeado — o formatador do
  // QA colapsa objetos de tipo inline e quebra o TS1005).
  source: LastRecolorSources
  // Pixels marcados por peça na última recoloração (0 = não recoloriu).
  maskPixels: LastRecolorMaskPixels
}

type LastRecolorSources = {
  shirt: string
  shorts: string
  socks: string
}

type LastRecolorMaskPixels = {
  shirt: number
  shorts: number
  socks: number
}

let lastRecolor: LastRecolorInvocation | null = null

export function getLastRecolorInvocation(): LastRecolorInvocation | null {
  return lastRecolor
}

/**
 * Carga do sheet + cálculo das máscaras das 16 células — UMA única vez por
 * sessão. Falhas propagam para o chamador exibir fallback.
 */
export function loadSheetWithMasks(): Promise<SheetData> {
  if (sheetCache) return sheetCache
  sheetCache = (async () => {
    const masks = await getSheetMasks()
    const frames: ImageData[] = []
    for (let f = 0; f < SHEET_FRAMES; f++) {
      const img = await getFrameImageData(f)
      frames.push(img)
    }
    return {
      width: masks.w * SHEET_COLS,
      height: masks.h * SHEET_ROWS,
      cellW: masks.w,
      cellH: masks.h,
      mode: (await getUniformCalibration()).mode,
      frames,
      masks: masks.masks,
      seeds: masks.seeds,
    }
  })()
  return sheetCache
}

/** Versão do cache de frames recoloridos — MUDA A CADA MUDANÇA DE MÁSCARA.
 * PWA instalada no A54: sem este buster, um bundle antigo sobreviveria servindo
 * frames recoloridos com máscaras antigas. */
const RECOLOR_CACHE_VERSION = "rc-1-identidade"

/** Cache de frames recoloridos: "versão-máscara|versão-cache|cores" → canvas.
 * IDENTIDADE 0.0.1362: a chave inclui SOCKS_MASK_VERSION — nenhum frame
 * computado com máscara antiga sobrevive quando a construção muda. */
const recolorCache = new Map<string, HTMLCanvasElement[]>()
const CACHE_MAX = 12

function cacheKey(shirt: string, shorts: string, socks: string): string {
  return `v3|${SOCKS_MASK_VERSION}|${RECOLOR_CACHE_VERSION}|${shirt}|${shorts}|${socks}`
}

/**
 * Retorna os 16 frames recoloridos (canvas por célula) para a combinação de
 * cores — construídos UMA VEZ por combinação e servidos do cache depois.
 * O frame 0 chega junto do lote (prévia imediata no primeiro paint do
 * seletor). Somente o modo "separated" recolore (o seletor bloqueia os
 * modos "partial" e "whole").
 */
export async function getRecoloredFrames(
  shirt: string,
  shorts: string,
  socks: string,
): Promise<HTMLCanvasElement[]> {
  const key = cacheKey(shirt, shorts, socks)
  const hit = recolorCache.get(key)
  if (hit) return hit
  // Causa raiz do sintoma 1 (0.0.1343/1344): em modo "partial" a cor do
  // calção era aplicada TAMBÉM aos meiões (effSocks = shorts) — mexer no
  // controle do meio pintava o quadril. Regra nova: SOMENTE o modo
  // "separated" recolore (o seletor bloqueia os outros modos); cada campo
  // recolore exclusivamente a sua própria máscara.
  const sheet = await loadSheetWithMasks()
  const customizable = sheet.mode === "separated"
  const anyCustom =
    customizable && [shirt, shorts, socks].some((c) => c !== ORIGINAL_SLOT)
  let socksMaskPixels = 0
  const frames: HTMLCanvasElement[] = sheet.frames.map((src, f) => {
    const c = document.createElement("canvas")
    c.width = sheet.cellW
    c.height = sheet.cellH
    const cctx = c.getContext("2d")!
    // Cópia do buffer original do frame — o original nunca é alterado.
    const img = new ImageData(
      new Uint8ClampedArray(src.data),
      sheet.cellW,
      sheet.cellH,
    )
    if (anyCustom) {
      if (shirt !== ORIGINAL_SLOT)
        recolorWithMask(img.data, sheet.masks.shirt[f], shirt)
      if (shorts !== ORIGINAL_SLOT)
        recolorWithMask(img.data, sheet.masks.shorts[f], shorts)
      if (socks !== ORIGINAL_SLOT) {
        // CAMINHO B (0.0.1362, autorizado pelo usuário): o meião é recolorido
        // como CAMADA (sprite-overlay) — extrai os px do meião do frame
        // ORIGINAL para um canvas overlay próprio, recolore SÓ a camada e
        // compõe por cima do sprite base. O sprite base NUNCA é pintado pelo
        // recolor de meiões: por construção, chuteira/joelho/pele do sprite
        // base permanecem intocados, mesmo se a máscara errar. A construção
        // ÚNICA (uniform-socks-produce.ts) opera sobre o buffer ORIGINAL —
        // JAMAIS sobre o buffer já recolorido de camisa/calção (bug (ii) da
        // auditoria: mudava os classificadores de cor e deslocava a máscara).
        // NÃO EXISTE FALLBACK: frame/perna sem região autorada → máscara
        // VAZIA → overlay transparente → nada é recolorido (regra 0.0.1352).
        const socksLayers = buildSocksProductionLayers(
          f,
          sheet.cellW,
          sheet.cellH,
          src.data,
        )
        for (let i = 0; i < socksLayers.mask.length; i++)
          if (socksLayers.mask[i]) socksMaskPixels++
        const layer = new ImageData(
          new Uint8ClampedArray(src.data),
          sheet.cellW,
          sheet.cellH,
        )
        // A camada mantém SOMENTE os px da máscara de meiões; o resto vira
        // transparente (a chuteira e a pele NÃO estão na camada — blindadas).
        for (let i = 0; i < socksLayers.mask.length; i++) {
          if (socksLayers.mask[i]) continue
          layer.data[i * 4] = 0
          layer.data[i * 4 + 1] = 0
          layer.data[i * 4 + 2] = 0
          layer.data[i * 4 + 3] = 0
        }
        recolorWithMask(layer.data, socksLayers.mask, socks)
        // Compõe a camada recolorida POR CIMA do sprite base — os px fora da
        // máscara permanecem byte a byte os do sprite original (Caminho B).
        cctx.putImageData(img, 0, 0)
        cctx.putImageData(layer, 0, 0)
        return c
      }
    }
    cctx.putImageData(img, 0, 0)
    return c
  })
  if (recolorCache.size >= CACHE_MAX) {
    const first = recolorCache.keys().next().value
    if (first !== undefined) recolorCache.delete(first)
  }
  recolorCache.set(key, frames)
  // Instrumentação (painel CAMINHO REAL da prova visual): a última recoloração
  // de PRODUÇÃO, com a fonte de máscara de cada peça e quantos pixels cada
  // máscara marcou. A prova nunca substitui esta variável — só lê.
  lastRecolor = {
    at: new Date().toISOString(),
    shirt,
    shorts,
    socks,
    source: {
      shirt: "uniform-mask.ts (computePieceMask — aprovada)",
      shorts: "uniform-mask.ts (computePieceMask — aprovada)",
      socks: `uniform-socks-produce.ts (CAMINHO B — buildSocksProductionLayers ${SOCKS_MASK_VERSION}, camada overlay sobre buffer original)`,
    },
    maskPixels: {
      shirt: -1,
      shorts: -1,
      socks: socksMaskPixels,
    },
  }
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
  const cell = sheet.frames[Math.max(0, Math.min(SHEET_FRAMES - 1, frame))]
  return new ImageData(
    new Uint8ClampedArray(cell.data),
    sheet.cellW,
    sheet.cellH,
  )
}

/** Máscara de UMA peça em UM frame, para a prova visual de vazamento. */
export interface PieceMaskResult {
  mask: Uint8Array
  w: number
  h: number
}

export async function getPieceMask(
  frame: number,
  piece: UniformPieceKey,
): Promise<PieceMaskResult> {
  const sheet = await loadSheetWithMasks()
  const f = Math.max(0, Math.min(SHEET_FRAMES - 1, frame))
  const m = sheet.masks[piece][f]
  return { mask: m, w: sheet.cellW, h: sheet.cellH }
}

/** Sementes (critério de cor ANTES do flood fill) de UMA peça em UM frame. */
export async function getPieceSeed(
  frame: number,
  piece: UniformPieceKey,
): Promise<PieceMaskResult> {
  const sheet = await loadSheetWithMasks()
  const f = Math.max(0, Math.min(SHEET_FRAMES - 1, frame))
  const s = sheet.seeds[piece][f]
  return { mask: s, w: sheet.cellW, h: sheet.cellH }
}

// A URL do sheet é exportada por uniform-calibrate via getSheetSrc (prova visual
// usa getOriginalFrameImageData/getPieceMask — não precisa da URL crua aqui).
