import type { ArtComponent3D } from "./sport-art-3d-base"

/**
 * VISUAL LIBRARY 4.0 — Etapa A (arte 3D REAL).
 * Fonte única das artes centrais rasterizadas (PNG real, alta resolução,
 * com transparência) produzidas em geração 3D externa e aprovadas pelo
 * usuário. REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone
 * Lucide, emoji, CSS simulado ou componente vetorial — SVG só permanece
 * em elementos de interface externa (brilhos, anéis, partículas).
 * Demais modalidades continuam na família vetorial 3.0 até a expansão.
 */
import futebolPng from "@/assets/sportart3d/football.png"
import basquetePng from "@/assets/sportart3d/basketball.png"
import tenisPng from "@/assets/sportart3d/tennis.png"

/** Metadados do asset rasterizado (usados no diálogo de comparação). */
export const SPORT_ART_IMAGE_SRC = {
  Futebol: futebolPng,
  Basquete: basquetePng,
  Tênis: tenisPng,
} as const

export type SportArtImageKey = keyof typeof SPORT_ART_IMAGE_SRC

/**
 * Renderiza o objeto central como <img> rasterizada real — sem nenhum
 * SVG no objeto. Mantém o mesmo contrato (size/className/title) da
 * família vetorial, para ser intercambiável em todos os consumidores
 * (figurinhas, separadores, ring flip, diálogo de comparação).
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

/** Fábrica: cria um ArtComponent3D a partir de um asset rasterizado. */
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
