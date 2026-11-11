import React from "react"
import { cn } from "@/lib/utils"

/**
 * GOPLAY SPORTS VISUAL LIBRARY 3.0 — AMOSTRA (Futebol, Basquete, Tênis)
 * Base comum das artes 3D volumétricas.
 *
 * Objetivo: objetos esportivos com PROFUNDIDADE REAL — gradientes radiais
 * múltiplos por volume, oclusão ambiente, luz de rim dourada, reflexos
 * especulares e sombra projetada em piso — sob iluminação de estúdio
 * violeta (Roxo Serenity predominante, Dourado Soft em detalhes).
 * Fundo transparente, sem textos, sem moldura retangular.
 *
 * AMOSTRA: não substitui a família ring-sport-art* (volume 1/2) — apenas
 * as 3 modalidades de amostra usam esta base, até aprovação do usuário.
 */

export interface SportArt3DProps {
  /** Tamanho em pixels (largura e altura). */
  size?: number
  className?: string
  /** Título acessível (renderizado como <title> no SVG). */
  title?: string
}

export type ArtComponent3D = React.FC<SportArt3DProps>

/* Paleta oficial GoPlay (mesma identidade) */
const GOLD_SOFT = "#fde68a"
const GOLD_MAIN = "#fbbf24"
const GOLD_DEEP = "#b45309"
const SERENITY_SOFT = "#c084fc"
const SERENITY_DEEP = "#7e22ce"
const VIOLET_INK = "#2e1065"

/**
 * Moldura comum: defs exclusivas por arte (prefixadas por uid) + iluminação
 * de estúdio. O hero object é padronizado: esfera r=44 centrada em (60,56)
 * num viewBox 120×120 — os gradientes em userSpaceOnUse assumem isso.
 */
export function SportArt3DSvg({
  uid,
  size = 48,
  className,
  title,
  children,
}: {
  uid: string
  size?: number
  className?: string
  title?: string
  children: React.ReactNode
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("select-none", className)}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        {/* Iluminação de estúdio violeta (glow suave atrás do objeto) */}
        <radialGradient id={`${uid}-studio`} cx="50%" cy="44%" r="58%">
          <stop offset="0%" stopColor={SERENITY_SOFT} stopOpacity="0.34" />
          <stop offset="45%" stopColor="#a855f7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>

        {/* Corpo volumétrico: luz principal vinda do alto-esquerda */}
        <radialGradient
          id={`${uid}-body`}
          cx="46"
          cy="36"
          r="66"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f5efff" />
          <stop offset="26%" stopColor={SERENITY_SOFT} />
          <stop offset="58%" stopColor="#9333ea" />
          <stop offset="84%" stopColor={SERENITY_DEEP} />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>

        {/* Painel interno mais escuro (gomos/costuras em relevo) */}
        <linearGradient
          id={`${uid}-panel`}
          x1="50"
          y1="42"
          x2="72"
          y2="76"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>

        {/* Oclusão ambiente: escurece a borda inferior-direita do volume */}
        <radialGradient
          id={`${uid}-occ`}
          cx="52"
          cy="46"
          r="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={VIOLET_INK} stopOpacity="0" />
          <stop offset="62%" stopColor={VIOLET_INK} stopOpacity="0" />
          <stop offset="86%" stopColor={VIOLET_INK} stopOpacity="0.34" />
          <stop offset="100%" stopColor={VIOLET_INK} stopOpacity="0.62" />
        </radialGradient>

        {/* Luz de rim dourada (contraluz de estúdio, baixo-direita) */}
        <linearGradient
          id={`${uid}-rim`}
          x1="104"
          y1="104"
          x2="30"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={GOLD_SOFT} stopOpacity="0.95" />
          <stop offset="38%" stopColor={GOLD_MAIN} stopOpacity="0.4" />
          <stop offset="70%" stopColor={GOLD_MAIN} stopOpacity="0" />
        </linearGradient>

        {/* Reflexo especular branco-quente */}
        <radialGradient id={`${uid}-spec`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#fffbeb" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fffbeb" stopOpacity="0" />
        </radialGradient>

        {/* Sombra projetada no piso (contato suave) */}
        <radialGradient id={`${uid}-ground`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={VIOLET_INK} stopOpacity="0.5" />
          <stop offset="60%" stopColor={VIOLET_INK} stopOpacity="0.22" />
          <stop offset="100%" stopColor={VIOLET_INK} stopOpacity="0" />
        </radialGradient>

        <filter
          id={`${uid}-blur1`}
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <filter
          id={`${uid}-blur3`}
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
        >
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={`${uid}-drop`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx="0"
            dy="2.2"
            stdDeviation="2.6"
            floodColor="#1f0f38"
            floodOpacity="0.5"
          />
        </filter>
      </defs>

      {/* Iluminação de estúdio (transparente fora do círculo de luz) */}
      <circle cx="60" cy="54" r="57" fill={`url(#${uid}-studio)`} />
      {children}
    </svg>
  )
}

/** Sombra de contato no piso, sob o objeto. */
export function GroundShadow3D({
  uid,
  cx = 60,
  cy = 107,
  rx = 27,
  ry = 6.5,
}: {
  uid: string
  cx?: number
  cy?: number
  rx?: number
  ry?: number
}) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      fill={`url(#${uid}-ground)`}
      transform={`translate(0 ${ry * 0.35})`}
    />
  )
}

/** Luz de rim: aro dourado desfocado na borda do volume (contraluz). */
export function RimLight3D({
  uid,
  cx = 60,
  cy = 56,
  r = 42,
}: {
  uid: string
  cx?: number
  cy?: number
  r?: number
}) {
  return (
    <g filter={`url(#${uid}-blur1)`} opacity="0.9">
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={`url(#${uid}-rim)`}
        strokeWidth="3.2"
      />
    </g>
  )
}

/** Reflexo especular principal (janela de estúdio refletida). */
export function Specular3D({
  uid,
  cx,
  cy,
  rx,
  ry,
  rotate = 0,
  opacity = 1,
}: {
  uid: string
  cx: number
  cy: number
  rx: number
  ry: number
  rotate?: number
  opacity?: number
}) {
  return (
    <g
      transform={`rotate(${rotate} ${cx} ${cy})`}
      filter={`url(#${uid}-blur1)`}
      opacity={opacity}
    >
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${uid}-spec)`} />
    </g>
  )
}

/** Oclusão ambiente sobre o volume (sempre por cima dos painéis). */
export function AmbientOcclusion3D({ uid }: { uid: string }) {
  return <circle cx="60" cy="56" r="44" fill={`url(#${uid}-occ)`} />
}
