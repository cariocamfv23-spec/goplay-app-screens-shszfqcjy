import React from "react"
import { MagicGlow } from "./MagicGlow"
import { cn } from "@/lib/utils"
import { getGoplayIconInnerSvg } from "@/lib/icon-svg"

/**
 * FAMÍLIA NOVA DE ÍCONES DE MODALIDADE — VOLUME 1 (2.0 premium).
 * Exclusiva dos SEPARADORES ENTRE os Stories (SportSeparator3D, no rail da
 * Home) e da GALERIA DE FIGURINHAS do editor criativo (Fase 2.4). NÃO
 * compartilhada com o chip pós-"Olá, Carioca" (HomeSportSpinningIcons), com
 * resolveSportIcon nem com GoplayPlanetIcon — e também NÃO aparece na
 * moldura AO REDOR dos Stories (MotionRings permanece no visual aprovado).
 *
 * BIBLIOTECA VISUAL 2.0 — refinamento premium: mantém INTEGRALMENTE a
 * iluminação GoPlay (halo Serenity de fundo, brilho interno vivo, sombra
 * projetada, relevo duplo, luz especular, sparkles, glow mágico em camadas
 * via MagicGlow) e troca APENAS o MOTIVO CENTRAL por ilustrações
 * esportivas detalhadas, originais e imediatamente reconhecíveis
 * (bola de futebol com gomos reais, cesta de basquete com rede, nadador em
 * braçada, ciclista na bike, atleta correndo, luvas de boxe etc.).
 *
 * Idioma visual GoPlay:
 * - Traço premium em Dourado Soft (#fbbf24 / #fde68a) com luz especular #fffbeb;
 * - Detalhes de assinatura em Roxo Serenity (#a855f7 / #7e22ce);
 * - Fundo transparente (nenhum disco opaco atrás do motivo).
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

/**
 * Traço duplo padrão 2.0: contorno profundo Roxo Serenity (relevo) + traço
 * Dourado Vivo por cima. `d` é o path do motivo; `sw` a espessura do traço.
 */
export function DuoStroke({
  uid,
  d,
  sw = 2,
  close = false,
  opacity = 1,
}: {
  uid: string
  d: string
  sw?: number
  close?: boolean
  opacity?: number
}) {
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={RING_SERENITY_DEEP}
        strokeWidth={sw + 0.9}
        strokeOpacity="0.32"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
      />
      <path
        d={d}
        fill="none"
        stroke={`url(#${uid}-gold)`}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* FUTEBOL — bola com pentágono central + gomos hexagonais reais       */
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
        {/* corpo da bola (relevo + traço dourado + preenchimento sutil) */}
        <circle
          cx="24"
          cy="24"
          r="16"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="24"
          r="16"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        {/* gomos (costuras) da bola */}
        <path
          d="M 24 17.5 C 27 20 28 22 27.5 24.5 C 27 27 25.5 28.5 24 28.5 C 22.5 28.5 21 27 20.5 24.5 C 20 22 21 20 24 17.5 Z"
          fill={`url(#${uid}-ser)`}
          fillOpacity="0.45"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M 24 17.5 L 24 9 M 27.5 24.5 L 35.5 26.5 M 20.5 24.5 L 12.5 26.5 M 25.5 28.3 L 29 35.5 M 22.5 28.3 L 19 35.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 13 14.5 C 17 16 19 18.5 20.5 24 M 35 14.5 C 31 16 29 18.5 27.5 24 M 29 35.5 C 27.5 31.5 26 30 24 28.5 M 19 35.5 C 20.5 31.5 22 30 24 28.5 M 12.5 26.5 C 16 26 19 25 20.5 24.5 M 35.5 26.5 C 32 26 29 25 27.5 24.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* luz especular */}
        <ellipse
          cx="17.5"
          cy="15.5"
          rx="4.8"
          ry="2.6"
          transform="rotate(-32 17.5 15.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.85"
        />
        <Sparkle x="34.5" y="12" s={1.5} />
        <Sparkle x="12.5" y="31" s={1} o={0.6} />
      </ShadowGroup>
      <Sparkle x="34.5" y="12" s={1.1} o={0.9} />
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* BASQUETE — bola característica + cesta com rede                      */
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
        {/* cesta (aro + rede) atrás, à esquerda */}
        <ellipse
          cx="15"
          cy="14"
          rx="8"
          ry="2.6"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
        />
        <path
          d="M 8.6 15 C 9.5 20.5 11 24.5 13 27.5 M 21.4 15 C 20.5 20.5 19 24.5 17 27.5 M 11 17.5 L 19 17.5 M 10 20.5 L 20 20.5 M 11.6 23.5 L 18.4 23.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.85"
        />
        <line
          x1="15"
          y1="6.5"
          x2="15"
          y2="11.5"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* bola de basquete com costuras características */}
        <circle
          cx="30"
          cy="29"
          r="12"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="30"
          cy="29"
          r="12"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 30 17 C 26.5 21 24.8 24.8 24.8 29 C 24.8 33.2 26.5 37 30 41 M 30 17 C 33.5 21 35.2 24.8 35.2 29 C 35.2 33.2 33.5 37 30 41 M 18.6 25.5 C 22 27 26 27.8 30 27.8 C 34 27.8 38 27 41.4 25.5 M 18.6 32.5 C 22 31 26 30.2 30 30.2 C 34 30.2 38 31 41.4 32.5 M 18 29 L 42 29"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity="0.9"
        />
        <ellipse
          cx="25.5"
          cy="22"
          rx="3.6"
          ry="2"
          transform="rotate(-38 25.5 22)"
          fill={`url(#${uid}-spec)`}
          opacity="0.8"
        />
        <Sparkle x="39" y="12" s={1.4} />
        <Sparkle x="9" y="33" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* TÊNIS — raquete com cordas, bola e quadra                            */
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
      <InnerGlow uid={uid} r={13.5} />
      <ShadowGroup uid={uid}>
        {/* raquete inclinada: cabeçalho oval + cordas + cabo */}
        <ellipse
          cx="28"
          cy="18"
          rx="11"
          ry="8.4"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`rotate(38 28 18) translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <ellipse
          cx="28"
          cy="18"
          rx="11"
          ry="8.4"
          transform="rotate(38 28 18)"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        {/* cordas */}
        <path
          d="M 21.5 11.5 C 25 15 31 22 34.5 24.5 M 19 14.5 C 22.5 18 28.5 25 32 27.5 M 23.5 25.5 C 27 22 33 16 36.5 12.5 M 20.5 28.5 C 24 25 30 19 33.5 15.5 M 20 20 L 36 20 M 28 12 L 28 28"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* cabo + punho */}
        <DuoStroke uid={uid} d="M 19.5 26 L 12 36.5" sw={2.2} />
        <path
          d="M 13.5 35.5 C 12 37.5 12.5 39.5 14.5 40 C 16.5 40.5 18 39 17.5 37"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* bola de tênis com costura */}
        <circle
          cx="12.5"
          cy="12"
          r="5"
          fill={`url(#${uid}-glow)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <path
          d="M 8.5 9.5 C 11 11.5 11 12.5 8.5 14.5 M 16.5 9.5 C 14 11.5 14 12.5 16.5 14.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* linha da quadra */}
        <path
          d="M 6.5 43.5 C 14 41.5 24 41.5 32 43.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <Sparkle x="36" y="30" s={1.3} />
        <Sparkle x="19" y="7.5" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* MUSCULAÇÃO — atleta levantando barra sobre a cabeça                  */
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
      <InnerGlow uid={uid} r={13.5} />
      <ShadowGroup uid={uid}>
        {/* barra sobre a cabeça + anilhas */}
        <line
          x1="9"
          y1="12"
          x2="39"
          y2="12"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="3.2"
          strokeOpacity="0.3"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <line
          x1="9"
          y1="12"
          x2="39"
          y2="12"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect
          x="5.5"
          y="5"
          width="4.4"
          height="14"
          rx="2.2"
          fill={`url(#${uid}-glow)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.7"
        />
        <rect
          x="38.1"
          y="5"
          width="4.4"
          height="14"
          rx="2.2"
          fill={`url(#${uid}-glow)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.7"
        />
        {/* braços erguendo a barra */}
        <path
          d="M 24 15.5 L 14.5 12.5 M 24 15.5 L 33.5 12.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* corpo: cabeça, tronco e pernas em agachamento */}
        <circle
          cx="24"
          cy="19"
          r="3"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <DuoStroke
          uid={uid}
          d="M 24 22.5 L 24 30 L 18.5 38.5 M 24 30 L 29.5 38.5"
          sw={2}
        />
        <line
          x1="24"
          y1="24.5"
          x2="18"
          y2="28"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="24.5"
          x2="30"
          y2="28"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* chão */}
        <line
          x1="10"
          y1="41"
          x2="38"
          y2="41"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.55"
        />
        <Sparkle x="36" y="26" s={1.3} />
        <Sparkle x="11" y="27" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CICLISMO — bicicleta esportiva com ciclista em pedalada              */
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
      <InnerGlow uid={uid} r={13.5} />
      <ShadowGroup uid={uid}>
        {/* rodas */}
        <circle
          cx="13"
          cy="31"
          r="9"
          fill={`url(#${uid}-glow)`}
          opacity="0.5"
        />
        <circle
          cx="13"
          cy="31"
          r="9"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <circle
          cx="36"
          cy="31"
          r="9"
          fill={`url(#${uid}-glow)`}
          opacity="0.5"
        />
        <circle
          cx="36"
          cy="31"
          r="9"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        {/* raios */}
        <path
          d="M 13 22.5 L 13 39.5 M 4.5 31 L 21.5 31 M 7 25 L 19 37 M 19 25 L 7 37 M 36 22.5 L 36 39.5 M 27.5 31 L 44.5 31 M 30 25 L 42 37 M 42 25 L 30 37"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.75"
        />
        {/* quadro */}
        <DuoStroke
          uid={uid}
          d="M 13 31 L 21 31 L 27 16.5 L 20.5 16.5 M 21 31 L 27.5 24.5 L 36 31 M 27.5 24.5 L 27 16.5 M 36 31 L 32.5 17.5 M 32.5 17.5 L 37 17.5"
          sw={1.7}
        />
        {/* guidão */}
        <path
          d="M 32.5 17.5 C 34.5 17.5 36 16 36 14"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* selim */}
        <line
          x1="17.5"
          y1="16.5"
          x2="21.5"
          y2="16.5"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* ciclista: cabeça, tronco inclinado, braço ao guidão, perna pedalando */}
        <circle
          cx="20.5"
          cy="9.5"
          r="2.9"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.7"
        />
        <DuoStroke
          uid={uid}
          d="M 21.5 12.3 C 24 14.5 26 16.5 27.5 18.5 M 26 18 C 28.5 17 30.5 16 32.3 14.6 M 24.5 23.5 C 26.5 24.5 28.5 25 30.5 25.3"
          sw={1.6}
        />
        <path
          d="M 30.5 25.3 C 32 25.5 33.5 27 34 28.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 6 42.5 C 15 41 30 41 44 42.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.5"
        />
        <Sparkle x="41" y="16" s={1.2} />
        <Sparkle x="8" y="14" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* NATAÇÃO — nadador em braçada (crawl) + respingos de água             */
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
        {/* nadador: cabeça com touca + óculos, tronco e braçada de crawl */}
        <circle
          cx="30"
          cy="14.5"
          r="3.4"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="30"
          cy="14.5"
          r="3.4"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.9"
        />
        <path
          d="M 27 13.4 C 28.5 14.2 31.5 14.2 33 13.4"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* tronco na diagonal + braços em braçada */}
        <DuoStroke
          uid={uid}
          d="M 27 17.5 C 23 19.5 19.5 21 16 21.5 M 16.5 21.4 C 13.5 19 11.5 16.5 10.5 13 M 20 20 C 22.5 18 25.5 16.5 28.5 16"
          sw={1.9}
        />
        {/* pernas com batida */}
        <DuoStroke
          uid={uid}
          d="M 16 21.5 C 13.5 23.5 10.5 25.5 7 27 M 7 27 C 9.5 28 12.5 28.5 15.5 28.5"
          sw={1.7}
        />
        {/* água: linhas onduladas + respingos */}
        <path
          d="M 5 31 C 9 28.5 13 34.5 17 31.5 C 21 28.5 25 34.5 29 31.5 C 33 28.5 37 34.5 41 31.5 C 42.5 30.4 43.5 30 44.5 30"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M 8 37 C 12 34.5 16 40 20 37 C 24 34 28 40 32 37 C 35 34.8 38 39.5 41 37.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* gotas / respingos */}
        <circle
          cx="36.5"
          cy="20"
          r="1"
          fill={RING_SERENITY_SOFT}
          opacity="0.85"
        />
        <circle
          cx="39.5"
          cy="23.5"
          r="0.8"
          fill={RING_SERENITY_SOFT}
          opacity="0.7"
        />
        <circle
          cx="34"
          cy="23.5"
          r="0.7"
          fill={RING_SERENITY_SOFT}
          opacity="0.6"
        />
        <ellipse
          cx="28.5"
          cy="11.8"
          rx="2.4"
          ry="1.4"
          transform="rotate(-25 28.5 11.8)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="39" y="15" s={1.2} />
        <Sparkle x="10" y="21" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CORRIDA — atleta correndo com postura de sprint                     */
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
        {/* cabeça inclinada para frente */}
        <circle
          cx="30"
          cy="10"
          r="3.5"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="30"
          cy="10"
          r="3.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.9"
        />
        {/* tronco inclinado (sprint) */}
        <DuoStroke
          uid={uid}
          d="M 28.5 13.8 C 26 16.5 24 18.5 21.5 20.5"
          sw={2.1}
        />
        {/* braços em tesoura */}
        <DuoStroke
          uid={uid}
          d="M 27 15.5 C 30.5 18.5 34 21 37.5 22.5 M 26.5 16.5 C 22.5 16 19 15 15.5 13.5"
          sw={1.8}
        />
        {/* pernas em passada larga */}
        <DuoStroke
          uid={uid}
          d="M 21.5 20.5 C 19.5 24.5 18 28.5 16 32 C 14 35.5 11 38 7.5 39.5 M 21.5 20.5 C 24.5 24.5 27 28.5 29.5 31.5 C 31.5 34 34.5 35.5 38 36"
          sw={2}
        />
        {/* linhas de velocidade */}
        <path
          d="M 6 15.5 L 11.5 15.5 M 4.5 20.5 L 10.5 20.5 M 6.5 25.5 L 11.5 25.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* pista */}
        <path
          d="M 6 42.5 C 14 41 24 41 32 42.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.5"
        />
        <Sparkle x="38" y="28" s={1.3} />
        <Sparkle x="14" y="31" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* JIU-JÍTSU / JUDÔ — dois atletas com quimono em pegada de luta        */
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
        {/* atleta 1 (esquerda, quimono dourado) em perfil agarrando */}
        <circle
          cx="15"
          cy="12.5"
          r="2.9"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <DuoStroke
          uid={uid}
          d="M 15.5 15.5 C 15.5 19 15.5 22.5 15.5 26 M 15.5 18 C 19 17 22 16.5 25 16.5 M 15.5 21.5 L 10.5 24.5 M 15.5 26 C 15 30 14.5 34 14 38.5 M 15.5 26 C 17 30 18.5 34 19.5 38.5"
          sw={1.9}
        />
        {/* faixa do quimono 1 */}
        <path
          d="M 12.5 22.5 L 18.5 26 M 18.5 22.5 L 12.5 26"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* atleta 2 (direita, quimono Serenity) espelhado, pegando o colar */}
        <circle
          cx="33.5"
          cy="13.5"
          r="2.9"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
        />
        <DuoStroke
          uid={uid}
          d="M 33 16.5 C 33 19.5 33 22.5 33 25.5 M 33 18.5 C 29 18 26 17.5 23 17 M 33 21.5 L 37.5 25 M 33 25.5 C 33.5 29.5 34 33.5 34.5 38 M 33 25.5 C 31.5 29.5 30 33.5 29 38"
          sw={1.9}
        />
        {/* faixa do quimono 2 */}
        <path
          d="M 30 22 L 36 25.5 M 36 22 L 30 25.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* tatame */}
        <path
          d="M 8 42 L 40 42"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <Sparkle x="24" y="9" s={1.3} />
        <Sparkle x="40" y="31" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* BOXE — luvas de boxe + atleta em posição de combate                  */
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
        {/* luva de boxe grande (primeiro plano) */}
        <path
          d="M 15 25 C 12.5 25 10.5 23 10.5 20.5 L 10.5 15.5 C 10.5 10 15 6 22 6 C 29 6 33.5 10 33.5 15.5 L 33.5 24 C 33.5 29 30 33 25 33 L 21.5 33 C 17.5 33 15 29.5 15 25.5 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 15 25 C 12.5 25 10.5 23 10.5 20.5 L 10.5 15.5 C 10.5 10 15 6 22 6 C 29 6 33.5 10 33.5 15.5 L 33.5 24 C 33.5 29 30 33 25 33 L 21.5 33 C 17.5 33 15 29.5 15 25.5 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* costura e polegar da luva */}
        <path
          d="M 15 21 L 10.5 21 M 24 33 C 24 30 24.5 27.5 26 26"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 19.5 33 L 18.5 39.5 L 28 39.5 L 27.5 33"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* segunda luva em guarda (atrás, direita) */}
        <path
          d="M 37 14 C 39.5 14.5 41 16.5 41 19 C 41 22 39 24.5 36 24.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* faíscas de impacto */}
        <path
          d="M 38.5 8 L 40.5 6 M 41 13 L 44 12.5 M 36.5 4.5 L 37.5 2.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <ellipse
          cx="18"
          cy="12"
          rx="3.6"
          ry="2.1"
          transform="rotate(-28 18 12)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="35" y="28" s={1.3} />
        <Sparkle x="12" y="30" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ------------------------------------------------------------------ */
/* CROSSFIT — atleta em kettlebell swing (exercício funcional)          */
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
      <InnerGlow uid={uid} r={13.5} />
      <ShadowGroup uid={uid}>
        {/* kettlebell no alto (balanço russo) */}
        <circle
          cx="33"
          cy="11.5"
          r="5"
          fill={`url(#${uid}-glow)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.9"
        />
        <path
          d="M 30.5 7.5 C 30.5 5 35.5 5 35.5 7.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* atleta: cabeça, tronco, braços estendidos ao kettlebell */}
        <circle
          cx="19"
          cy="15.5"
          r="3"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <DuoStroke
          uid={uid}
          d="M 20.5 18.5 C 23 20 25.5 21 28.5 22 M 21.5 19.5 C 24.5 18 27.5 16.5 30.5 15.5 M 28.5 21.5 L 32 15.5 M 22.5 21.5 L 30.5 15.5"
          sw={1.7}
        />
        {/* pernas afastadas em semiagachamento */}
        <DuoStroke
          uid={uid}
          d="M 20.5 22.5 L 18 30 L 14 38 M 20.5 22.5 L 24.5 30 L 27 38"
          sw={2}
        />
        {/* chão funcional */}
        <line
          x1="9"
          y1="41"
          x2="39"
          y2="41"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.55"
        />
        <Sparkle x="40" y="22" s={1.3} />
        <Sparkle x="11" y="19" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}
