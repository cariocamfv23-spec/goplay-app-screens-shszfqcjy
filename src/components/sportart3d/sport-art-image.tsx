import React from "react"
import type { ArtComponent3D } from "./sport-art-3d-base"
import { cn } from "@/lib/utils"

/**
 * VISUAL LIBRARY 4.0 — fonte única das artes centrais rasterizadas.
 *
 * • Etapa A (0.0.1314): Futebol, Basquete e Tênis — PNGs individuais REAIS
 *   com transparência real, via import (objeto flutuando, object-fit
 *   contain). BUG 0.0.1318 corrigido: "e258...4ef03" é a RAQUETE de tênis
 *   e "7184...e5f99" é a BOLA de futebol.
 * • Etapa anti-verde (pipeline COMPROVADO da 0.0.1320): as 15 artes da
 *   FOLHA VERDE ÚNICA 4×4 (arquivo "51631db8...-d30b9.png", já presente em
 *   src/assets) são fatiadas EM RENDER TIME num <canvas> com chroma-key
 *   por pixel (greenness = g − max(r,b)), varredura anti-resíduo a partir
 *   das bordas (flood fill), despill/feathering e recorte do objeto.
 *   Célula 8 da folha = vaga (Futebol duplicado → vaga de Handebol).
 * • PADRONIZAÇÃO DE TAMANHO (0.0.1324): a ocupância do objeto nas 15
 *   células da folha (max(lado da caixa alfa)/lado da célula) passa a ser
 *   normalizada para a MESMA ocupância média medida nos 3 PNGs de
 *   referência da Etapa A — assim todas as 18 artes ficam com o mesmo
 *   tamanho visual na galeria, sem alterar mais nada.
 *
 * REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone Lucide,
 * emoji ou CSS simulado — a arte é sempre o PNG rasterizado real; SVG só
 * permanece em elementos de interface externa (brilhos, anéis, partículas).
 */
// Etapa A — PNGs individuais reais (Futebol → Basquete → Tênis), intocados.
import futebolPng from "@/assets/file000000007184820e844171813e6a4801-e5f99.png"
import basquetePng from "@/assets/file00000000bb9c820e80406cb8ca23edaf-6eb46.png"
import tenisPng from "@/assets/file00000000e258820e85747fbf96afa559-4ef03.png"
// Folha verde 4×4 única (fundo verde croma) — fatiada em render time.
import folhaVerdePng from "@/assets/51631db86e95f4999053ad8367c63952cdd113407ff2e3e10e715380aca91ee9-d30b9.png"

/** Metadados dos assets rasterizados (usados no diálogo de comparação). */
export const SPORT_ART_IMAGE_SRC = {
  Futebol: futebolPng,
  Basquete: basquetePng,
  Tênis: tenisPng,
} as const

export type SportArtImageKey = keyof typeof SPORT_ART_IMAGE_SRC

/** Chaves das 15 artes da folha verde (mesmos nomes consumidos pela galeria). */
export const SPORT_ART_FILE_SRC = {
  Vôlei: { r: 0, c: 0 },
  Natação: { r: 0, c: 1 },
  Corrida: { r: 0, c: 2 },
  Ciclismo: { r: 0, c: 3 },
  Judô: { r: 1, c: 0 },
  Boxe: { r: 1, c: 1 },
  Musculação: { r: 1, c: 2 },
  Rugby: { r: 2, c: 0 },
  Arco: { r: 2, c: 1 },
  Atletismo: { r: 2, c: 2 },
  Crossfit: { r: 2, c: 3 },
  Troféu: { r: 3, c: 0 },
  Medalha: { r: 3, c: 1 },
  Performance: { r: 3, c: 2 },
  Liderança: { r: 3, c: 3 },
} as const

export type SportArtFileKey = keyof typeof SPORT_ART_FILE_SRC

/* ------------------------------------------------------------------ */
/* PIPELINE ANTI-VERDE EM RENDER TIME (comprovado na 0.0.1320)         */
/*  1. chroma-key por pixel (greenness = g − max(r,b)) com limiar de   */
/*     dominância: fundo → alpha 0; franja → alpha parcial + despill;  */
/*     contaminação fraca dentro do objeto → só despill;               */
/*  2. varredura anti-resíduo a partir das bordas (flood fill) que     */
/*     zera qualquer verde remanescente conectado à borda da célula;   */
/*  3. recorte da caixa do objeto (trim), NORMALIZAÇÃO da escala para  */
/*     a ocupância das referências da Etapa A e centralização em       */
/*     512×512 — o mesmo tamanho visual dos PNGs da Etapa A.           */
/* ------------------------------------------------------------------ */

const CHROMA_SOLID = 18
const CHROMA_FEATHER = 8
const SWEEP_THRESHOLD = 8
const CELL_TARGET = 512
/**
 * Ocupância-alvo usada só se a medição das 3 referências falhar (asset
 * bloqueado/corrompido): fração do quadro ocupada pelo objeto central.
 */
const REFERENCE_OCCUPANCY_FALLBACK = 0.88
/** Teto de segurança contra upscale absurdo de uma caixa minúscula. */
const MAX_SCALE = 4

/**
 * Quebra de cache PWA (o projeto já sofreu cache agressivo): a URL da folha
 * recebe um sufixo ?v= novo a cada entrega visual, forçando o PWA do usuário
 * a baixar o asset fresco mesmo com SW/HTTP cache antigo. O bundle JS em si
 * já ganha hash novo do Vite a cada mudança de código.
 */
const FOLHA_CACHE_BUSTER = "vl4-runtime-1324"

const cellCache = new Map<SportArtFileKey, string>()
let sheetLoadPromise: Promise<void> | null = null

function applyChromaKey(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    const greenness = g - Math.max(r, b)
    if (greenness >= CHROMA_SOLID) {
      d[i + 3] = 0
    } else if (greenness > CHROMA_FEATHER) {
      // Franja de transição: alpha parcial (feathering) + despill.
      const t = (greenness - CHROMA_FEATHER) / (CHROMA_SOLID - CHROMA_FEATHER)
      d[i + 3] = Math.round(d[i + 3] * (1 - t))
      const m = Math.max(r, b)
      d[i + 1] = Math.min(g, m)
    } else if (greenness > 0) {
      // Contaminação verde fraca dentro do objeto: só despill.
      const m = Math.max(r, b)
      d[i + 1] = Math.min(g, m)
    }
  }
}

function sweepEdgeGreenResidue(d: Uint8ClampedArray, w: number, h: number) {
  const visited = new Uint8Array(w * h)
  const stack: number[] = []
  const pushIfGreen = (x: number, y: number) => {
    const p = y * w + x
    if (visited[p]) return
    visited[p] = 1
    const i = p * 4
    if (d[i + 3] === 0) return
    if (d[i + 1] - Math.max(d[i], d[i + 2]) >= SWEEP_THRESHOLD) stack.push(p)
  }
  for (let x = 0; x < w; x++) {
    pushIfGreen(x, 0)
    if (h > 1) pushIfGreen(x, h - 1)
  }
  for (let y = 0; y < h; y++) {
    pushIfGreen(0, y)
    if (w > 1) pushIfGreen(w - 1, y)
  }
  while (stack.length > 0) {
    const p = stack.pop() as number
    const i = p * 4
    d[i + 3] = 0
    const x = p % w
    const y = (p / w) | 0
    if (x > 0) pushIfGreen(x - 1, y)
    if (x < w - 1) pushIfGreen(x + 1, y)
    if (y > 0) pushIfGreen(x, y - 1)
    if (y < h - 1) pushIfGreen(x, y + 1)
  }
}

function alphaBoundingBox(d: Uint8ClampedArray, w: number, h: number) {
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/**
 * PADRONIZAÇÃO DE TAMANHO (0.0.1324): mede, nos 3 PNGs de referência da
 * Etapa A (com transparência real), qual fração do quadro o objeto ocupa
 * quando exibido com object-fit contain — max(lado da caixa alfa)/lado da
 * imagem, média das três. Esse é o padrão de tamanho que as 15 artes da
 * folha verde passam a seguir. Retorna null se nenhuma referência for
 * legível (aí se usa REFERENCE_OCCUPANCY_FALLBACK).
 */
let referenceOccupancy: number | null = null
let referenceOccPromise: Promise<number | null> | null = null

function measureReferenceOccupancy(): Promise<number | null> {
  if (referenceOccPromise) return referenceOccPromise
  referenceOccPromise = new Promise<number | null>((resolve) => {
    const srcs = [futebolPng, basquetePng, tenisPng]
    const fractions: number[] = []
    let remaining = srcs.length
    const finish = () => {
      const avg = fractions.length
        ? fractions.reduce((a, b) => a + b, 0) / fractions.length
        : null
      referenceOccupancy = avg
      resolve(avg)
    }
    for (const src of srcs) {
      const img = new Image()
      img.onload = () => {
        try {
          const cv = document.createElement("canvas")
          cv.width = img.naturalWidth
          cv.height = img.naturalHeight
          const ctx = cv.getContext("2d", { willReadFrequently: true })
          if (ctx) {
            ctx.drawImage(img, 0, 0)
            const box = alphaBoundingBox(
              ctx.getImageData(0, 0, cv.width, cv.height).data,
              cv.width,
              cv.height,
            )
            if (box) {
              fractions.push(
                Math.max(box.w, box.h) / Math.max(cv.width, cv.height),
              )
            }
          }
        } catch {
          // Referência ilegível (CORS/canvas): ignora e usa as demais.
        }
        remaining -= 1
        if (remaining === 0) finish()
      }
      img.onerror = () => {
        remaining -= 1
        if (remaining === 0) finish()
      }
      img.src = src
    }
  })
  return referenceOccPromise
}

/** Fatia a folha 4×4, aplica o chroma-key e cachear cada arte como data URL. */
function loadFolhaVerdeCells(): Promise<void> {
  if (sheetLoadPromise) return sheetLoadPromise
  sheetLoadPromise = measureReferenceOccupancy()
    .catch(() => null)
    .then(
      () =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => {
            try {
              const cw = Math.floor(img.width / 4)
              const ch = Math.floor(img.height / 4)
              const cellCv = document.createElement("canvas")
              cellCv.width = cw
              cellCv.height = ch
              const cellCtx = cellCv.getContext("2d", {
                willReadFrequently: true,
              })
              if (!cellCtx) {
                resolve()
                return
              }
              const outCv = document.createElement("canvas")
              outCv.width = CELL_TARGET
              outCv.height = CELL_TARGET
              const outCtx = outCv.getContext("2d")
              if (!outCtx) {
                resolve()
                return
              }
              ;(Object.keys(SPORT_ART_FILE_SRC) as SportArtFileKey[]).forEach(
                (key) => {
                  if (cellCache.has(key)) return
                  const { r, c } = SPORT_ART_FILE_SRC[key]
                  cellCtx.clearRect(0, 0, cw, ch)
                  cellCtx.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch)
                  const imageData = cellCtx.getImageData(0, 0, cw, ch)
                  applyChromaKey(imageData.data)
                  sweepEdgeGreenResidue(imageData.data, cw, ch)
                  cellCtx.putImageData(imageData, 0, 0)

                  // 3. Trim do objeto + NORMALIZAÇÃO para a ocupância das
                  // referências (Futebol/Basquete/Tênis) + centralização.
                  const box = alphaBoundingBox(imageData.data, cw, ch)
                  outCtx.clearRect(0, 0, CELL_TARGET, CELL_TARGET)
                  if (box) {
                    const occ =
                      referenceOccupancy ?? REFERENCE_OCCUPANCY_FALLBACK
                    const fit = Math.min(
                      (occ * CELL_TARGET) / Math.max(box.w, box.h),
                      MAX_SCALE,
                    )
                    const dw = Math.max(1, Math.round(box.w * fit))
                    const dh = Math.max(1, Math.round(box.h * fit))
                    const dx = Math.floor((CELL_TARGET - dw) / 2)
                    const dy = Math.floor((CELL_TARGET - dh) / 2)
                    outCtx.drawImage(
                      cellCv,
                      box.x,
                      box.y,
                      box.w,
                      box.h,
                      dx,
                      dy,
                      dw,
                      dh,
                    )
                  } else {
                    outCtx.drawImage(
                      cellCv,
                      0,
                      0,
                      cw,
                      ch,
                      0,
                      0,
                      CELL_TARGET,
                      CELL_TARGET,
                    )
                  }
                  cellCache.set(key, outCv.toDataURL("image/png"))
                },
              )
            } catch {
              // Falha silenciosa: componentes renderizam sem a arte (nunca quebram).
            }
            resolve()
          }
          img.onerror = () => resolve()
          img.src = `${folhaVerdePng}?v=${FOLHA_CACHE_BUSTER}`
        }),
    )
  return sheetLoadPromise
}

/** Hook: devolve a data URL da arte da folha quando pronta (null antes). */
function useFolhaVerdeCellSrc(key: SportArtFileKey): string | null {
  const [src, setSrc] = React.useState<string | null>(
    () => cellCache.get(key) ?? null,
  )
  React.useEffect(() => {
    let alive = true
    const cached = cellCache.get(key)
    if (cached) {
      setSrc(cached)
      return
    }
    setSrc(null)
    loadFolhaVerdeCells().then(() => {
      if (alive) setSrc(cellCache.get(key) ?? null)
    })
    return () => {
      alive = false
    }
  }, [key])
  return src
}

/**
 * Renderiza um objeto central como <img> rasterizada real (PNG individual
 * com transparência). Mantém o contrato (size/className/title) da família
 * vetorial, para ser intercambiável em todos os consumidores.
 */
export function SportArtImage3D({
  src,
  size,
  className,
  title,
}: {
  src: string
  size?: number
  className?: string
  title?: string
}) {
  const px = size ?? 120
  return (
    <img
      src={src}
      width={px}
      height={px}
      alt={title ?? ""}
      title={title}
      draggable={false}
      className={cn("select-none", className)}
      style={{
        width: px,
        height: px,
        objectFit: "contain",
        objectPosition: "center",
      }}
    />
  )
}

/** Fábrica (Etapa A): cria um ArtComponent3D a partir de um PNG individual. */
export function makeSportArtImage(key: SportArtImageKey): ArtComponent3D {
  const src = SPORT_ART_IMAGE_SRC[key]
  return (props) => (
    <SportArtImage3D
      src={src}
      size={props.size}
      className={props.className}
      title={props.title}
    />
  )
}

/**
 * Fábrica (folha verde): cria um ArtComponent3D que fatia a própria
 * célula da folha 4×4 em render time com chroma-key anti-verde — o MESMO
 * contrato das três da Etapa A. Enquanto a folha carrega, ocupa o espaço
 * com um span invisível (nunca um SVG/emoji no lugar da arte real).
 */
export function makeSportArtFileImage(key: SportArtFileKey): ArtComponent3D {
  return (props) => {
    const src = useFolhaVerdeCellSrc(key)
    const px = props.size ?? 120
    if (!src) {
      return (
        <span
          aria-hidden="true"
          className={cn("select-none inline-block", props.className)}
          style={{ width: px, height: px }}
        />
      )
    }
    return (
      <SportArtImage3D
        src={src}
        size={props.size}
        className={props.className}
        title={props.title}
      />
    )
  }
}
