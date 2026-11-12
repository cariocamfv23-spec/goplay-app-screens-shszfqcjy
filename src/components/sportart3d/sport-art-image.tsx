import React from "react"
import type { ArtComponent3D } from "./sport-art-3d-base"
import { cn } from "@/lib/utils"

/**
 * VISUAL LIBRARY 4.0 — fonte única das artes centrais rasterizadas.
 *
 * Etapa A: Futebol/Basquete/Tênis — PNGs individuais reais (geração 3D
 * externa, com transparência), salvos em src/assets/ com o nome original
 * de upload. Essas TRÊS permanecem em uso (a folha verde não substitui
 * as artes individuais — o Futebol da folha é duplicado da Etapa A).
 *
 * "FOLHA VERDE" (folha 4×4 aprovada com fundo verde croma #00FF00
 * chapado): a folha é fatiada EM RENDER TIME (fora do build —
 * pré-requisito do projeto: nada de processamento de imagem dentro do
 * vite build) com CHROMA-KEY REAL por pixel em <canvas>:
 *   1. cada célula é desenhada isolada e o alpha de CADA PIXEL é
 *      recalculado pela "verdeza" (g dominando r e b) — o fundo verde
 *      vira transparente de verdade, sem retângulo e sem halo;
 *   2. DESPILL nas bordas: a contaminação verde do objeto (franja)
 *      é neutralizada empurrando g para max(r, b);
 *   3. feathering: pixels de transição recebem alpha parcial (borda
 *      suave, idêntica em comportamento a um PNG recortado);
 *   4. recorte da caixa do objeto (trim) e centralização — o resultado
 *      comporta-se como os PNGs individuais da Etapa A (objeto isolado
 *      flutuando sobre o fundo do card, object-fit contain).
 * REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone Lucide,
 * emoji ou CSS simulado — a arte é sempre o PNG rasterizado real; SVG só
 * permanece em elementos de interface externa (brilhos, anéis, partículas).
 */
// Assets 3D reais da Etapa A (Futebol → Basquete → Tênis).
// BUG 0.0.1318 corrigido: os dois primeiros PNGs estavam TROCADOS — o arquivo
// "e258...4ef03" contém a RAQUETE de tênis e o "7184...e5f99" contém a BOLA
// de futebol (evidência: print do usuário). A atribuição abaixo é a correta.
import futebolPng from "@/assets/file000000007184820e844171813e6a4801-e5f99.png"
import basquetePng from "@/assets/file00000000bb9c820e80406cb8ca23edaf-6eb46.png"
import tenisPng from "@/assets/file00000000e258820e85747fbf96afa559-4ef03.png"
// FOLHA VERDE 4×4 (sprite sheet com fundo verde croma #00FF00 chapado) —
// arquivo original de upload, sem reencodar (o browser fatia em render time).
import sportartSheetPng from "@/assets/51631db86e95f4999053ad8367c63952cdd113407ff2e3e10e715380aca91ee9-d30b9.png"

/** Metadados dos assets rasterizados (usados no diálogo de comparação). */
export const SPORT_ART_IMAGE_SRC = {
  Futebol: futebolPng,
  Basquete: basquetePng,
  Tênis: tenisPng,
} as const

export type SportArtImageKey = keyof typeof SPORT_ART_IMAGE_SRC

/** URL da folha verde 4×4. */
export const SPORT_ART_SHEET_SRC = sportartSheetPng

/**
 * Mapeamento das 15 artes da folha verde 4×4 (linha por linha, 0-indexed).
 * A célula {1,3} = Futebol duplicado é TRATADA COMO VAGA — nenhum key
 * aponta para ela (vaga de Handebol, pendente de arte exclusiva).
 */
export const SPORT_ART_SHEET_CELLS = {
  // 15 ARTES (célula 8 = {1,3} VAGA — Futebol duplicado → Handebol pendente)
  // Linha 1
  Vôlei: { row: 0, col: 0 },
  Natação: { row: 0, col: 1 },
  Corrida: { row: 0, col: 2 },
  Ciclismo: { row: 0, col: 3 },
  // Linha 2 — Futebol/Basquete/Tênis ficam nos PNGs individuais da Etapa A;
  // a célula {1,3} da folha (Futebol duplicado) permanece VAGA (Handebol).
  Judô: { row: 1, col: 0 },
  Boxe: { row: 1, col: 1 },
  Musculação: { row: 1, col: 2 },
  // Linha 3
  Rugby: { row: 2, col: 0 },
  Arco: { row: 2, col: 1 },
  Atletismo: { row: 2, col: 2 },
  Crossfit: { row: 2, col: 3 },
  // Linha 4 — conquistas
  Troféu: { row: 3, col: 0 },
  Medalha: { row: 3, col: 1 },
  Performance: { row: 3, col: 2 },
  Liderança: { row: 3, col: 3 },
} as const

export type SportArtSheetKey = keyof typeof SPORT_ART_SHEET_CELLS

/* ------------------------------------------------------------------ */
/* CHROMA-KEY EM RENDER TIME (canvas)                                  */
/* ------------------------------------------------------------------ */

/** Lado da célula processada em px (headroom p/ telas 2x–3x). */
const CELL_RENDER_PX = 288

/** Margem do objeto dentro da célula final (como nos PNGs da Etapa A). */
const OBJECT_MARGIN = 0.94

/** Cache da imagem da folha decodificada (compartilhado entre as 15 artes). */
const sheetImageCache = new Map<string, Promise<HTMLImageElement>>()

/** Cache das células já recortadas: "row:col" → data URL transparente. */
const cellCache = new Map<string, string>()

/** Requisições em voo, para coalescer montagens simultâneas. */
const cellPending = new Map<string, Promise<string>>()

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = sheetImageCache.get(src)
  if (cached) return cached
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = "async"
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("folha verde: falha ao decodificar"))
    img.src = src
  })
  sheetImageCache.set(src, promise)
  return promise
}

/**
 * Chroma-key AGRESSIVO (regra do usuário: remover TODO o verde do fundo —
 * nada de retângulo nem halo persistindo).
 *
 * Fundo real da folha: verde croma saturado (≈ #22C55E/#00FF00). O objeto
 * é roxo/dourado/branco — canais G nunca dominam R e B nele, então um
 * limiar de DOMINÂNCIA com tolerância generosa remove 100% do fundo sem
 * corroer o objeto (roxo tem B > G; dourado tem R > G; branco/cinza tem
 * R ≈ G ≈ B ⇒ greenness ≈ 0).
 *
 * Faixas (greenness = g − max(r, b)):
 *   ≥ 18  → fundo/franja externa: alpha 0 (transparente de verdade);
 *   8–18  → feathering: alpha parcial proporcional + despill;
 *   > 0   → contaminação verde residual dentro do objeto: só despill.
 */
function applyChromaKey(d: Uint8ClampedArray) {
  const SOLID = 18
  const FEATHER = 8
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    // "Verdeza": o quanto o canal G domina sobre R e B.
    const greenness = g - Math.max(r, b)
    if (greenness >= SOLID) {
      // Fundo croma (ou franja forte): transparente de verdade.
      d[i + 3] = 0
    } else if (greenness > FEATHER) {
      // Franja de transição: alpha parcial (feathering) + despill.
      const t = (greenness - FEATHER) / (SOLID - FEATHER)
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

/**
 * Pós-varredura ANTI-RESÍDUO: varre a partir das BORDAS do frame e zera,
 * em flood fill, toda mancha de verde residual (franja forte sobrevivente
 * ao limiar, ex. entre braços/pernas do objeto) — garantia de que NENHUM
 * pedaço do retângulo verde sobreviva, mesmo com o objeto tocando os
 * cantos da célula. Só remove o que é VERDE (mesma dominância de canais
 * do chroma-key); o objeto roxo/dourado/branco nunca é alcançado.
 */
function sweepEdgeGreenResidue(d: Uint8ClampedArray, w: number, h: number) {
  const visited = new Uint8Array(w * h)
  const stack: number[] = []
  const pushIfGreen = (x: number, y: number) => {
    const p = y * w + x
    if (visited[p]) return
    visited[p] = 1
    const i = p * 4
    if (d[i + 3] === 0) return
    if (d[i + 1] - Math.max(d[i], d[i + 2]) >= 8) stack.push(p)
  }
  // Sementes: todas as bordas do frame.
  for (let x = 0; x < w; x++) {
    pushIfGreen(x, 0)
    pushIfGreen(x, h - 1)
  }
  for (let y = 0; y < h; y++) {
    pushIfGreen(0, y)
    pushIfGreen(w - 1, y)
  }
  while (stack.length > 0) {
    const p = stack.pop() as number
    const i = p * 4
    // Zera o resíduo e propaga aos 4 vizinhos.
    d[i + 3] = 0
    const x = p % w
    const y = (p / w) | 0
    if (x > 0) pushIfGreen(x - 1, y)
    if (x < w - 1) pushIfGreen(x + 1, y)
    if (y > 0) pushIfGreen(x, y - 1)
    if (y < h - 1) pushIfGreen(x, y + 1)
  }
}

/** Caixa delimitadora do conteúdo opaco (para centralizar o objeto). */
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
 * Fatia UMA célula da folha, aplica o chroma-key e devolve um PNG
 * transparente (data URL) com o objeto isolado e centralizado —
 * visualmente equivalente aos PNGs individuais da Etapa A.
 * Resultados em cache: o trabalho pesado acontece uma única vez por célula.
 */
async function extractChromaKeyedCell(
  src: string,
  row: number,
  col: number,
): Promise<string> {
  const key = `${row}:${col}`
  const cached = cellCache.get(key)
  if (cached) return cached
  const pending = cellPending.get(key)
  if (pending) return pending

  const promise = (async () => {
    const sheet = await loadImage(src)
    const cellW = Math.floor(sheet.naturalWidth / 4)
    const cellH = Math.floor(sheet.naturalHeight / 4)
    const out = Math.min(CELL_RENDER_PX, Math.max(cellW, cellH))

    // 1. Célula crua em canvas de trabalho.
    const work = document.createElement("canvas")
    work.width = cellW
    work.height = cellH
    const wctx = work.getContext("2d", { willReadFrequently: true })
    if (!wctx) throw new Error("canvas 2d indisponível")
    wctx.drawImage(
      sheet,
      col * cellW,
      row * cellH,
      cellW,
      cellH,
      0,
      0,
      cellW,
      cellH,
    )
    const frame = wctx.getImageData(0, 0, cellW, cellH)

    // 2. Chroma-key por pixel (fundo verde → alpha 0) + despill/feather,
    //    seguido da varredura de borda que zera QUALQUER resíduo verde
    //    conectado às bordas da célula (anti-retângulo).
    applyChromaKey(frame.data)
    sweepEdgeGreenResidue(frame.data, cellW, cellH)

    // 3. Recorte do objeto e recentralização (comportamento "contain").
    const box = alphaBoundingBox(frame.data, cellW, cellH)
    const result = document.createElement("canvas")
    result.width = out
    result.height = out
    const rctx = result.getContext("2d")
    if (!rctx) throw new Error("canvas 2d indisponível")
    if (box) {
      const fit = Math.min(
        (out * OBJECT_MARGIN) / box.w,
        (out * OBJECT_MARGIN) / box.h,
        1,
      )
      const dw = box.w * fit
      const dh = box.h * fit
      rctx.drawImage(
        work,
        box.x,
        box.y,
        box.w,
        box.h,
        (out - dw) / 2,
        (out - dh) / 2,
        dw,
        dh,
      )
    }
    const url = result.toDataURL("image/png")
    cellCache.set(key, url)
    cellPending.delete(key)
    return url
  })()

  cellPending.set(key, promise)
  return promise
}

/**
 * Renderiza um objeto central como <img> rasterizada real (Etapa A).
 * Mantém o contrato (size/className/title) da família vetorial, para ser
 * intercambiável em todos os consumidores.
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
      className={className}
      style={{
        width: px,
        height: px,
        objectFit: "contain",
        objectPosition: "center",
      }}
    />
  )
}

/**
 * Renderiza a célula da folha verde 4×4 correspondente a `artKey` com o
 * objeto ISOLADO (chroma-key por pixel em canvas, cacheado por célula).
 * Apresentação idêntica aos PNGs da Etapa A: objeto flutuando sobre o
 * fundo do card — sem retângulo, sem halo, sem fundo verde.
 * Nenhum SVG no objeto central; nenhuma célula vizinha aparece.
 */
export function SportArtSheet3D({
  artKey,
  size,
  className,
  title,
}: {
  artKey: SportArtSheetKey
  size?: number
  className?: string
  title?: string
}) {
  const px = size ?? 120
  const cell = SPORT_ART_SHEET_CELLS[artKey]
  const [src, setSrc] = React.useState<string | null>(
    cellCache.get(`${cell.row}:${cell.col}`) ?? null,
  )

  React.useEffect(() => {
    let alive = true
    const cached = cellCache.get(`${cell.row}:${cell.col}`)
    if (cached) {
      setSrc(cached)
      return
    }
    setSrc(null)
    extractChromaKeyedCell(SPORT_ART_SHEET_SRC, cell.row, cell.col)
      .then((url) => {
        if (alive) setSrc(url)
      })
      .catch(() => {
        // Falha (ex.: canvas bloqueado): permanece vazio, sem quebrar a UI.
      })
    return () => {
      alive = false
    }
  }, [cell.row, cell.col])

  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      title={title}
      draggable={false}
      className={cn("relative block select-none", className)}
      style={{
        width: px,
        height: px,
        display: "inline-block",
        overflow: "hidden",
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "center",
          }}
        />
      ) : null}
    </span>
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

/** Fábrica (folha verde): cria um ArtComponent3D a partir da célula. */
export function makeSportArtSheetImage(key: SportArtSheetKey): ArtComponent3D {
  return (props) => (
    <SportArtSheet3D
      artKey={key}
      size={props.size}
      className={props.className}
      title={props.title}
    />
  )
}
