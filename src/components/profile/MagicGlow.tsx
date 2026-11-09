import React from "react"

/**
 * MagicGlow — aura viva ao redor do motivo das artes dos anéis.
 *
 * Envolve o grupo de traços da modalidade com um glow dourado em camadas
 * (Dourado Soft + Roxo Serenity), fazendo a arte "emanar luz". Definido
 * em arquivo próprio para não inflar ring-sport-art.tsx; o FILTRO SVG
 * (`${uid}-magic`) vive nas <defs> de cada arte em ring-sport-art.tsx.
 *
 * Exclusivo da família dos SEPARADORES ENTRE os Stories — nada aqui
 * afeta a bola girante pós-"Olá, Carioca", o GoplayPlanetIcon nem a
 * moldura dos Stories (MotionRings).
 */
export function MagicGlow({
  uid,
  children,
}: {
  uid: string
  children: React.ReactNode
}) {
  return <g filter={`url(#${uid}-magic)`}>{children}</g>
}
