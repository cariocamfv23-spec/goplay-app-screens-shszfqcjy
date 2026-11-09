import React from "react"
import { MagicGlow } from "./MagicGlow"
import { cn } from "@/lib/utils"
import { getGoplayIconInnerSvg } from "@/lib/icon-svg"

/**
 * FAMÍLIA NOVA DE ÍCONES DE MODALIDADE — EXCLUSIVA DOS SEPARADORES ENTRE OS
 * STORIES (SportSeparator3D, no rail da Home). NÃO compartilhada com o chip
 * pós-"Olá, Carioca" (HomeSportSpinningIcons), com resolveSportIcon nem com
 * GoplayPlanetIcon — e também NÃO aparece na moldura AO REDOR dos Stories
 * (MotionRings permanece no visual aprovado).
 *
 * Idioma visual GoPlay:
 * - Traço premium em Dourado Soft (#fbbf24 / #fde68a) com luz especular #fffbeb;
 * - Detalhes de assinatura em Roxo Serenity (#a855f7 / #7e22ce);
 * - Estilo linha (stroke), elegante e coerente com as órbitas dos anéis;
 * - Refinamento de REALISMO (pedido do usuário): dupla passada de traço
 *   (contorno profundo + traço dourado vivo), sombra projetada suave,
 *   preenchimento de corpo translúcido, luz especular em dois níveis e
 *   micro-brilhos (sparkles) — mais profundidade, brilho e vida, mantendo
 *   o estilo linha premium (sem CDN, sem emoji);
 * - MAGIA (pedido do usuário — "algo realmente fantástico"): glow dourado
 *   em camadas ao redor do motivo (MagicGlow, filtro `-magic` nas defs
 *   abaixo) — a arte "emana luz" em Dourado Soft + Roxo Serenity.
 *
 * IMPORTANTE: nenhum id de gradiente é compartilhado entre as artes — cada
 * uma constrói os seus com um prefixo único, para nunca colidirem no DOM
 * (múltiplos anéis renderizados na mesma tela).
 */

export interface RingSportArtProps {
  /** Tamanho em pixels (largura e altura). */
  size?: number
  className?: string
  /** Título acessível (renderizado como <title> no SVG). */
  title?: string
}

export type ArtComponent = React.FC<RingSportArtProps>

/* ------------------------------------------------------------------ */
/* Paleta oficial GoPlay                                               */
/* ------------------------------------------------------------------ */

export const RING_GOLD_MAIN = "#fbbf24"
export const RING_GOLD_SOFT = "#fde68a"
export const RING_GOLD_SPEC = "#fffbeb"
export const RING_GOLD_DEEP = "#d97706"
export const RING_SERENITY = "#a855f7"
export const RING_SERENITY_SOFT = "#c084fc"
export const RING_SERENITY_DEEP = "#7e22ce"

/* ------------------------------------------------------------------ */
/* Moldura comum: defs exclusivas por arte + halo Serenity de fundo    */
/* ------------------------------------------------------------------ */

export function SportArtSvg({
  size = 20,
  className,
  title,
  uid,
  children,
}: {
  size?: number
  className?: string
  title?: string
  uid: string
  children: React.ReactNode
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("select-none overflow-visible", className)}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient
          id={`${uid}-gold`}
          x1="6"
          y1="6"
          x2="42"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={RING_GOLD_SPEC} />
          <stop offset="35%" stopColor={RING_GOLD_SOFT} />
          <stop offset="70%" stopColor={RING_GOLD_MAIN} />
          <stop offset="100%" stopColor={RING_GOLD_DEEP} />
        </linearGradient>
        <linearGradient
          id={`${uid}-ser`}
          x1="8"
          y1="10"
          x2="40"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={RING_SERENITY_SOFT} />
          <stop offset="100%" stopColor={RING_SERENITY_DEEP} />
        </linearGradient>
        {/* Halo elevado (pedido de MAGIA): duplo núcleo dourado+Serenity,
           mais vivo e "mágico" que o halo anterior */}
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={RING_GOLD_SOFT} stopOpacity="0.3" />
          <stop offset="38%" stopColor={RING_SERENITY} stopOpacity="0.26" />
          <stop offset="68%" stopColor={RING_SERENITY} stopOpacity="0.09" />
          <stop offset="100%" stopColor={RING_SERENITY} stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={`${uid}-spec`}
          x1="10"
          y1="8"
          x2="30"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        {/* Brilho interno vivo, aprofundado (realismo + magia): núcleo
           especular mais quente e um anel dourado extra no meio */}
        <radialGradient id={`${uid}-glow`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor={RING_GOLD_SPEC} stopOpacity="0.55" />
          <stop offset="22%" stopColor={RING_GOLD_SOFT} stopOpacity="0.48" />
          <stop offset="52%" stopColor={RING_GOLD_MAIN} stopOpacity="0.24" />
          <stop offset="80%" stopColor={RING_SERENITY} stopOpacity="0.08" />
          <stop offset="100%" stopColor={RING_SERENITY} stopOpacity="0.02" />
        </radialGradient>
        <filter
          id={`${uid}-shadow`}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feDropShadow
            dx="0"
            dy="1.1"
            stdDeviation="1.1"
            floodColor="#1f0f38"
            floodOpacity="0.45"
          />
        </filter>
        {/* MAGIA: glow dourado externo (drop-shadow duplo dourado + Roxo
           Serenity) aplicado no grupo do motivo — a arte "emana" luz */}
        <filter
          id={`${uid}-magic`}
          x="-45%"
          y="-45%"
          width="190%"
          height="190%"
        >
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="1.4"
            floodColor="#fbbf24"
            floodOpacity="0.6"
          />
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="0.6"
            floodColor="#fde68a"
            floodOpacity="0.75"
          />
          <feDropShadow
            dx="0"
            dy="0.8"
            stdDeviation="0.5"
            floodColor="#a855f7"
            floodOpacity="0.35"
          />
        </filter>
      </defs>
      {/* Halo Serenity de fundo — assinatura orbital GoPlay */}
      <circle cx="24" cy="24" r="23" fill={`url(#${uid}-halo)`} />
      {children}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Helpers de realismo (internos desta família de artes)               */
/* ------------------------------------------------------------------ */

type InnerGlowProps = {
  uid: string
  r?: number
}

/** Brilho interno vivo: disco radial atrás do motivo — volume e vida. */
export function InnerGlow({ uid, r = 15.5 }: InnerGlowProps) {
  return <circle cx="24" cy="24" r={r} fill={`url(#${uid}-glow)`} />
}

/** Sombra projetada suave sob o motivo — profundidade sem perder leveza. */
export function ShadowGroup({
  uid,
  children,
}: {
  uid: string
  children: React.ReactNode
}) {
  return <g filter={`url(#${uid}-shadow)`}>{children}</g>
}

type SparkleProps = {
  x: number | string
  y: number | string
  s?: number
  o?: number
}

/** Micro-brilho (sparkle) estrelado — assinatura de vida das artes. */
export function Sparkle(props: SparkleProps) {
  const x = Number(props.x)
  const y = Number(props.y)
  const s = props.s ?? 1.6
  const o = props.o ?? 0.9
  return (
    <path
      d={`M ${x} ${y - s} C ${x + s * 0.18} ${y - s * 0.25} ${x + s * 0.25} ${y - s * 0.18} ${x + s} ${y} C ${x + s * 0.25} ${y + s * 0.18} ${x + s * 0.18} ${y + s * 0.25} ${x} ${y + s} C ${x - s * 0.18} ${y + s * 0.25} ${x - s * 0.25} ${y + s * 0.18} ${x - s} ${y} C ${x - s * 0.25} ${y - s * 0.18} ${x - s * 0.18} ${y - s * 0.25} ${x} ${y - s} Z`}
      fill="#fffbeb"
      opacity={o}
    />
  )
}

/* Deslocamento do contorno profundo (relevo sutil sob o traço dourado). */
export const RELIEF_DX = 0.5
export const RELIEF_DY = 0.55

/* ------------------------------------------------------------------ */
/* FUTEBOL                                                             */
/* ------------------------------------------------------------------ */

export const FutebolRingArt: ArtComponent = (props) => {
  const uid = "ring-futebol"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} />
      <ShadowGroup uid={uid}>
        <circle
          cx="24"
          cy="24"
          r="17"
          fill={`url(#${uid}-glow)`}
          opacity="0.55"
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.35"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <circle
          cx="24"
          cy="24"
          r="14.4"
          fill="none"
          stroke={RING_GOLD_SPEC}
          strokeWidth="0.6"
          strokeOpacity="0.4"
        />
        <polygon
          points="24,16.5 30.8,21.5 28.2,29.4 19.8,29.4 17.2,21.5"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.6"
          strokeOpacity="0.3"
          strokeLinejoin="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <polygon
          points="24,16.5 30.8,21.5 28.2,29.4 19.8,29.4 17.2,21.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line
          x1="24"
          y1="16.5"
          x2="24"
          y2="7"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="30.8"
          y1="21.5"
          x2="39.6"
          y2="18.8"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="28.2"
          y1="29.4"
          x2="33.4"
          y2="36.6"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="19.8"
          y1="29.4"
          x2="14.6"
          y2="36.6"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="17.2"
          y1="21.5"
          x2="8.4"
          y2="18.8"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <ellipse
          cx="17.5"
          cy="15.5"
          rx="5.2"
          ry="3"
          transform="rotate(-32 17.5 15.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.85"
        />
        <ellipse
          cx="29.5"
          cy="31"
          rx="2.8"
          ry="1.4"
          transform="rotate(35 29.5 31)"
          fill={RING_SERENITY_SOFT}
          opacity="0.35"
        />
        <Sparkle x="33.5" y="12" s={1.7} />
        <Sparkle x="13" y="30" s={1.1} o={0.65} />
      </ShadowGroup>
      <Sparkle x="33.5" y="12" s={1.3} o={0.95} />
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* BASQUETE                                                            */
/* ------------------------------------------------------------------ */

export const BasqueteRingArt: ArtComponent = (props) => {
  const uid = "ring-basquete"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} />
      <ShadowGroup uid={uid}>
        <circle
          cx="24"
          cy="24"
          r="17"
          fill={`url(#${uid}-glow)`}
          opacity="0.55"
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.35"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <line
          x1="7"
          y1="24"
          x2="41"
          y2="24"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="7"
          x2="24"
          y2="41"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 12.5 9.5 C 17.5 14 19.5 19 19.5 24 C 19.5 29 17.5 34 12.5 38.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 35.5 9.5 C 30.5 14 28.5 19 28.5 24 C 28.5 29 30.5 34 35.5 38.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <ellipse
          cx="17.5"
          cy="13.5"
          rx="4.6"
          ry="2.4"
          transform="rotate(-35 17.5 13.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="31" y="14.5" s={1.3} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* TÊNIS                                                               */
/* ------------------------------------------------------------------ */

export const TenisRingArt: ArtComponent = (props) => {
  const uid = "ring-tenis"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={12} />
      <ShadowGroup uid={uid}>
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.35"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 12 8.5 C 15.5 14.5 15.5 33.5 12 39.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 36 8.5 C 32.5 14.5 32.5 33.5 36 39.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="18"
          cy="14"
          rx="4.4"
          ry="2.4"
          transform="rotate(-35 18 14)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="24" y="24" s={1.4} />
        <Sparkle x="29" y="31" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* MUSCULAÇÃO                                                          */
/* ------------------------------------------------------------------ */

export const MusculacaoRingArt: ArtComponent = (props) => {
  const uid = "ring-musculacao"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={13} />
      <ShadowGroup uid={uid}>
        <line
          x1="11"
          y1="24"
          x2="37"
          y2="24"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="3.2"
          strokeOpacity="0.3"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <line
          x1="11"
          y1="24"
          x2="37"
          y2="24"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect
          x="8"
          y="13"
          width="6"
          height="22"
          rx="3"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.8"
          strokeOpacity="0.3"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <rect
          x="8"
          y="13"
          width="6"
          height="22"
          rx="3"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <rect
          x="34"
          y="13"
          width="6"
          height="22"
          rx="3"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.8"
          strokeOpacity="0.3"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <rect
          x="34"
          y="13"
          width="6"
          height="22"
          rx="3"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <line
          x1="4.5"
          y1="19"
          x2="4.5"
          y2="29"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="43.5"
          y1="19"
          x2="43.5"
          y2="29"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="12"
          cy="15"
          rx="2.6"
          ry="4"
          fill={`url(#${uid}-spec)`}
          opacity="0.6"
        />
        <Sparkle x="24" y="18" s={1.2} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CICLISMO                                                            */
/* ------------------------------------------------------------------ */

export const CiclismoRingArt: ArtComponent = (props) => {
  const uid = "ring-ciclismo"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={13} />
      <ShadowGroup uid={uid}>
        <circle
          cx="14.5"
          cy="30"
          r="9.5"
          fill={`url(#${uid}-glow)`}
          opacity="0.5"
        />
        <circle
          cx="14.5"
          cy="30"
          r="9.5"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="14.5"
          cy="30"
          r="9.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <circle
          cx="35"
          cy="30"
          r="9.5"
          fill={`url(#${uid}-glow)`}
          opacity="0.5"
        />
        <circle
          cx="35"
          cy="30"
          r="9.5"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="35"
          cy="30"
          r="9.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <line
          x1="14.5"
          y1="30"
          x2="14.5"
          y2="20.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="14.5"
          y1="30"
          x2="23"
          y2="34"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="14.5"
          y1="30"
          x2="6"
          y2="34"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="35"
          y1="30"
          x2="35"
          y2="20.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="35"
          y1="30"
          x2="26.5"
          y2="34"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="35"
          y1="30"
          x2="43.5"
          y2="34"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M 14.5 30 L 22 30 L 27 18 L 20.5 18 M 27 18 L 35 30 L 30 15 M 30 15 L 34 15 M 22 30 L 27 18"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.6"
          strokeOpacity="0.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 14.5 30 L 22 30 L 27 18 L 20.5 18 M 27 18 L 35 30 L 30 15 M 30 15 L 34 15 M 22 30 L 27 18"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 34 15 C 36.5 15 38 16.5 38 19"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="19"
          y1="16.5"
          x2="22.5"
          y2="16.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <Sparkle x="27" y="18" s={1.2} />
        <Sparkle x="10" y="15" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* NATAÇÃO                                                             */
/* ------------------------------------------------------------------ */

export const NatacaoRingArt: ArtComponent = (props) => {
  const uid = "ring-natacao"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        <circle
          cx="21"
          cy="15.5"
          r="3.6"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="21"
          cy="15.5"
          r="3.6"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.8"
          strokeOpacity="0.3"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="21"
          cy="15.5"
          r="3.6"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 17 20 C 22 19 27 19.5 31.5 22.5 C 34 24.2 35.5 25 37 25"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 6 30 C 10 26.5 14 33.5 18 30 C 22 26.5 26 33.5 30 30 C 34 26.5 38 33.5 42 30"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 8 36.5 C 12 33 16 40 20 36.5 C 24 33 28 40 32 36.5 C 35.5 33.4 39 39 41.5 36"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.75"
        />
        <ellipse
          cx="19"
          cy="12.5"
          rx="2.6"
          ry="1.6"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="34" y="18" s={1.3} />
        <Sparkle x="10" y="26" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CORRIDA                                                             */
/* ------------------------------------------------------------------ */

export const CorridaRingArt: ArtComponent = (props) => {
  const uid = "ring-corrida"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        <circle
          cx="29"
          cy="10.5"
          r="3.6"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="29"
          cy="10.5"
          r="3.6"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.8"
          strokeOpacity="0.3"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="29"
          cy="10.5"
          r="3.6"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 27.5 14.5 C 24 16.5 21.5 17.5 18.5 17.5 C 16.5 17.5 15 16.5 14 15"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 27 15 L 22.5 24 L 27.5 31 L 24.5 39"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="3"
          strokeOpacity="0.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 27 15 L 22.5 24 L 27.5 31 L 24.5 39"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 27.5 15 C 30.5 18.5 33.5 20 37 20.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 22.5 24 L 15.5 28.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 7 40 C 13 37.5 19 41.5 25 39 C 31 36.5 37 40.5 42 38.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <line
          x1="8"
          y1="18"
          x2="12"
          y2="18"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="6"
          y1="23"
          x2="11"
          y2="23"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <Sparkle x="35" y="26" s={1.3} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* JIU-JÍTSU / LUTA (kimono)                                           */
/* ------------------------------------------------------------------ */

export const JiujitsuRingArt: ArtComponent = (props) => {
  const uid = "ring-jiujitsu"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        <path
          d="M 24 8 C 20 8 17 10 15.5 13.5 L 11.5 21 L 15.5 23.5 L 18 19.5 L 18 38 L 30 38 L 30 19.5 L 32.5 23.5 L 36.5 21 L 32.5 13.5 C 31 10 28 8 24 8 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 24 8 C 20 8 17 10 15.5 13.5 L 11.5 21 L 15.5 23.5 L 18 19.5 L 18 38 L 30 38 L 30 19.5 L 32.5 23.5 L 36.5 21 L 32.5 13.5 C 31 10 28 8 24 8 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M 24 8 L 24 20 M 24 20 L 19.5 26 M 24 20 L 28.5 26"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect
          x="17"
          y="30"
          width="14"
          height="4.2"
          rx="2.1"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
        />
        <ellipse
          cx="20"
          cy="12.5"
          rx="3"
          ry="1.8"
          transform="rotate(-28 20 12.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="31" y="13" s={1.3} />
        <Sparkle x="16" y="33" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* BOXE                                                                */
/* ------------------------------------------------------------------ */

export const BoxeRingArt: ArtComponent = (props) => {
  const uid = "ring-boxe"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        <path
          d="M 17 26 C 15 26 13.5 24.5 13.5 22.5 L 13.5 17 C 13.5 12 17.5 8.5 23.5 8.5 C 29.5 8.5 33.5 12 33.5 17 L 33.5 26 C 33.5 30.5 30 34 25 34 L 23 34 C 19.5 34 17 31 17 27.5 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 17 26 C 15 26 13.5 24.5 13.5 22.5 L 13.5 17 C 13.5 12 17.5 8.5 23.5 8.5 C 29.5 8.5 33.5 12 33.5 17 L 33.5 26 C 33.5 30.5 30 34 25 34 L 23 34 C 19.5 34 17 31 17 27.5 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M 17 22 L 13 22"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 20 34 L 19 39.5 L 28 39.5 L 27.5 34"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 37 13 L 39.5 10.5 M 39 19 L 42.5 18 M 36.5 8 L 37.5 5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
        <ellipse
          cx="20"
          cy="13.5"
          rx="3.4"
          ry="2"
          transform="rotate(-25 20 13.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="35" y="25" s={1.3} />
        <Sparkle x="28" y="8" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CROSSFIT (chama)                                                    */
/* ------------------------------------------------------------------ */

export const CrossfitRingArt: ArtComponent = (props) => {
  const uid = "ring-crossfit"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={13} />
      <ShadowGroup uid={uid}>
        <path
          d="M 24 6 C 27.5 11 33 14 33 22 C 33 29.5 29 35 24 35 C 19 35 15 29.5 15 22 C 15 16.5 17.5 13.5 19 10.5 C 19.5 13 20.5 14.5 22 15.5 C 21 12.5 22 9 24 6 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 24 6 C 27.5 11 33 14 33 22 C 33 29.5 29 35 24 35 C 19 35 15 29.5 15 22 C 15 16.5 17.5 13.5 19 10.5 C 19.5 13 20.5 14.5 22 15.5 C 21 12.5 22 9 24 6 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M 24 20 C 26 22.5 27.5 24 27.5 27 C 27.5 29.8 26 32 24 32 C 22 32 20.5 29.8 20.5 27 C 20.5 24.5 22 22.5 24 20 Z"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <ellipse
          cx="20"
          cy="15"
          rx="2.4"
          ry="1.6"
          transform="rotate(-30 20 15)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="30" y="12" s={1.3} />
        <Sparkle x="17" y="27" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}
