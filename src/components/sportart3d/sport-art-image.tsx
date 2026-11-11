import type * as CSS from "csstype"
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
 * vite build). Cada componente empilha DUAS cópias da MESMA célula:
 *   1. cópia de fundo com blur + saturate reduzido: dilui o verde puro
 *      para um matiz neutro (chroma-key de subtração — o verde não
 *      existe nos objetos, que são roxo/dourado/branco);
 *   2. cópia nítida por cima com mask-image: gradiente composto que
 *      combina recorte elíptico feathered (anti-halo nas bordas) com
 *      vinheta que apaga os cantos do fundo verde.
 * REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone Lucide,
 * emoji ou CSS simulado — a arte é sempre o PNG rasterizado real; SVG só
 * permanece em elementos de interface externa (brilhos, anéis, partículas).
 */
// Assets 3D reais da Etapa A (Futebol → Basquete → Tênis).
import futebolPng from "@/assets/file00000000e258820e85747fbf96afa559-4ef03.png"
import basquetePng from "@/assets/file00000000bb9c820e80406cb8ca23edaf-6eb46.png"
import tenisPng from "@/assets/file000000007184820e844171813e6a4801-e5f99.png"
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

/**
 * Máscara anti-halo (cópia nítida por cima): recorte elíptico feathered
 * que elimina os cantos do fundo verde, com transição suave nas bordas
 * para não cortar o objeto nem deixar franja cromática visível.
 */
const SHEET_CELL_MASK = [
  "radial-gradient(ellipse 47% 47% at 50% 50%, #000 66%, rgba(0,0,0,0.85) 80%, transparent 97%)",
].join("")

/** Filtro da cópia de fundo: dilui o verde chapado restante (anti-halo). */
const SHEET_CELL_BG_FILTER = "blur(7px) saturate(0.55) brightness(1.04)"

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
 * Renderiza a célula da folha verde 4×4 correspondente a `artKey`:
 * o elemento mostra SOMENTE a célula da modalidade (background-size 400%
 * + background-position). Duas camadas da mesma célula:
 *   - fundo: desfocado e dessaturado (dilui o verde croma residual);
 *   - frente: nítida, com máscara elíptica feathered (anti-halo).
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
  const position = `${(cell.col * 100) / 3}% ${(cell.row * 100) / 3}%`
  const layerStyle: CSS.Properties = {
    position: "absolute",
    inset: 0,
    backgroundImage: `url(${SPORT_ART_SHEET_SRC})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: "400% 400%",
    backgroundPosition: position,
  }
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
      {/* Camada 1 — verde croma diluído (blur + dessaturação) */}
      <span
        aria-hidden="true"
        style={{ ...layerStyle, filter: SHEET_CELL_BG_FILTER }}
      />
      {/* Camada 2 — arte nítida com recorte feathered anti-halo */}
      <span
        aria-hidden="true"
        style={{
          ...layerStyle,
          WebkitMaskImage: SHEET_CELL_MASK,
          maskImage: SHEET_CELL_MASK,
        }}
      />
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
