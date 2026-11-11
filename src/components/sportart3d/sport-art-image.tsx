import type { ArtComponent3D } from "./sport-art-3d-base"
import { cn } from "@/lib/utils"

/**
 * VISUAL LIBRARY 4.0 — fonte única das artes centrais rasterizadas.
 *
 * Etapa A: Futebol/Basquete/Tênis — PNGs individuais reais (geração 3D
 * externa, com transparência), salvos em src/assets/ com os nomes originais
 * de upload.
 *
 * Etapa B: as 15 modalidades/conquistas restantes vêm da FOLHA ÚNICA
 * (sprite sheet 4×4) aprovada pelo usuário ("Apta com ressalvas"). A folha é
 * fatiada EM RENDER TIME (fora do build — pré-requisito do projeto: nada de
 * processamento de imagem dentro do vite build): cada arte usa
 * background-position para exibir EXATAMENTE a sua célula (nenhuma célula
 * vizinha aparece) e uma máscara elíptica com feathering suaviza as bordas,
 * eliminando os cantos do fundo violeta sólido e minimizando o halo.
 * REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone Lucide,
 * emoji ou CSS simulado — a arte é sempre o PNG rasterizado real; SVG só
 * permanece em elementos de interface externa (brilhos, anéis, partículas).
 */
// Assets 3D reais da Etapa A (Futebol → Basquete → Tênis).
import futebolPng from "@/assets/file00000000e258820e85747fbf96afa559-4ef03.png"
import basquetePng from "@/assets/file00000000bb9c820e80406cb8ca23edaf-6eb46.png"
import tenisPng from "@/assets/file000000007184820e844171813e6a4801-e5f99.png"
// Folha única 4×4 da Etapa B (versão COM linhas de grade, recomendada e
// reenviada pelo usuário) — arquivo original de upload.
import sportartSheetPng from "@/assets/file00000000e108820eba472b0385e42b02-af92a.png"

/** Metadados dos assets rasterizados (usados no diálogo de comparação). */
export const SPORT_ART_IMAGE_SRC = {
  Futebol: futebolPng,
  Basquete: basquetePng,
  Tênis: tenisPng,
} as const

export type SportArtImageKey = keyof typeof SPORT_ART_IMAGE_SRC

/** URL da folha única 4×4 (Etapa B). */
export const SPORT_ART_SHEET_SRC = sportartSheetPng

/**
 * Mapeamento das 15 artes da folha 4×4 (linha por linha). A célula
 * [linha 2, coluna 4] = Futebol duplicado é TRATADA COMO VAGA — nenhum key
 * aponta para ela e nenhum asset é gerado dela.
 */
export const SPORT_ART_SHEET_CELLS = {
  // Linha 1
  Vôlei: { row: 0, col: 0 },
  Natação: { row: 0, col: 1 },
  Corrida: { row: 0, col: 2 },
  Ciclismo: { row: 0, col: 3 },
  // Linha 2 (célula 8 pulada: Futebol duplicado)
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

/** Máscara elíptica com feathering (recorte suave anti-halo violeta). */
const SHEET_CELL_MASK =
  "radial-gradient(ellipse 46% 46% at 50% 50%, #000 72%, transparent 96%)"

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
 * Renderiza a célula da folha 4×4 correspondente a `artKey` (Etapa B):
 * o elemento mostra SOMENTE a célula da modalidade (background-size 400%
 * + background-position), com recorte elíptico feathered por mask-image.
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
  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      title={title}
      draggable={false}
      className={cn("block select-none", className)}
      style={{
        width: px,
        height: px,
        display: "inline-block",
        backgroundImage: `url(${SPORT_ART_SHEET_SRC})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: "400% 400%",
        backgroundPosition: `${(cell.col * 100) / 3}% ${(cell.row * 100) / 3}%`,
        WebkitMaskImage: SHEET_CELL_MASK,
        maskImage: SHEET_CELL_MASK,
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

/** Fábrica (Etapa B): cria um ArtComponent3D a partir da célula da folha. */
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
