/**
 * GoPlay Motion Avatar — Etapa 2A (calibração + carga do sheet)
 *
 * Responsabilidades deste módulo (o ALGORITMO de máscara vive em
 * uniform-mask.ts — 3ª geração: multi-âncoras + janela relaxada + ponte +
 * reabsorção + bolsões; ver o cabeçalho lá para as causas raiz dos sintomas
 * 1 e 2 relatados pelo usuário):
 * - carregar o sheet real (import estático + cache buster ?v= do projeto);
 * - extrair ImageData por frame;
 * - calcular a EVIDÊNCIA de calibração (px marcados por peça no frame 0) e o
 *   modo efetivo (separated / partial / whole);
 * - pré-computar máscaras/sementes das 16 frames (cache por sessão).
 */

import {
  SHEET_COLS,
  SHEET_FRAMES,
  SHEET_ROWS,
  computePieceMask,
  type UniformPieceKey,
} from "./uniform-mask"

export {
  SHEET_COLS,
  SHEET_ROWS,
  SHEET_FRAMES,
  rgbToHsv,
  type PieceMask,
  type UniformPieceKey,
} from "./uniform-mask"

/* ------------------------------------------------------------------ */
/* Calibração (evidência numérica para a prova visual)                 */
/* ------------------------------------------------------------------ */

export interface CalibrationEvidence {
  /** Pixels marcados por peça no frame 0. */
  pieces: CalibrationPieceEvidence[]
  /** Total de pixels opacos no frame 0. */
  opaquePixels: number
  /** Modo efetivo: as 3 peças encontraram tecido em suas âncoras? */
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
