import React from "react"
import { MagicGlow } from "./MagicGlow"
import {
  SportArtSvg,
  InnerGlow,
  ShadowGroup,
  Sparkle,
  RELIEF_DX,
  RELIEF_DY,
  RING_SERENITY_DEEP,
  type ArtComponent,
} from "./ring-sport-art"

/* ------------------------------------------------------------------ */
/* Continuação da família dos anéis (parte 2): tiro com arco,          */
/* atletismo, vôlei, troféu, performance, liderança, rugby, handebol.  */
/* Refinamento de REALISMO (mesma linguagem do volume 1): brilho       */
/* interno vivo, sombra projetada, contorno profundo (relevo), luz     */
/* especular reforçada e micro-brilhos (sparkles). MAGIA (volume 1):   */
/* glow dourado em camadas (MagicGlow) — a arte "emana luz".           */
/* ------------------------------------------------------------------ */

/* TIRO COM ARCO */
export const ArcoRingArt: ArtComponent = (props) => {
  const uid = "ring-arco"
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
          d="M 14 9 C 30 13 30 35 14 39"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 14 9 C 30 13 30 35 14 39"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="14"
          y1="9"
          x2="14"
          y2="39"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="24"
          x2="39"
          y2="24"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.6"
          strokeOpacity="0.3"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <line
          x1="9"
          y1="24"
          x2="39"
          y2="24"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 39 24 L 33.5 20.5 M 39 24 L 33.5 27.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 12 24 L 9 21.5 M 12 24 L 9 26.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 14 9 L 9 24 L 14 39"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.6"
        />
        <ellipse
          cx="20"
          cy="15"
          rx="3.2"
          ry="1.8"
          transform="rotate(-30 20 15)"
          fill={`url(#${uid}-spec)`}
          opacity="0.6"
        />
        <Sparkle x="36" y="17" s={1.2} />
        <Sparkle x="18" y="33" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ATLETISMO (medalha) */
export const AtletismoRingArt: ArtComponent = (props) => {
  const uid = "ring-atletismo"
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
          d="M 19 7 L 24 15 L 29 7"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="24"
          cy="27"
          r="10.5"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="24"
          cy="27"
          r="10.5"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="27"
          r="10.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 24 21 L 25.7 25 L 30 25.4 L 26.8 28.2 L 27.8 32.4 L 24 30.2 L 20.2 32.4 L 21.2 28.2 L 18 25.4 L 22.3 25 Z"
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.4"
          strokeOpacity="0.3"
          strokeLinejoin="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 24 21 L 25.7 25 L 30 25.4 L 26.8 28.2 L 27.8 32.4 L 24 30.2 L 20.2 32.4 L 21.2 28.2 L 18 25.4 L 22.3 25 Z"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <ellipse
          cx="19"
          cy="21"
          rx="3.4"
          ry="2"
          transform="rotate(-35 19 21)"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="33" y="18" s={1.2} />
        <Sparkle x="15" y="34" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* VÔLEI */
export const VoleiRingArt: ArtComponent = (props) => {
  const uid = "ring-volei"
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
        <path
          d="M 24 7 C 17 14 17 34 24 41"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 9 16 C 17 20 31 20 39 16"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 9 32 C 17 28 31 28 39 32"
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
        <Sparkle x="31" y="31" s={1.3} />
        <Sparkle x="13" y="22" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* COMPETIÇÃO / CAMPEONATO (troféu) */
export const TrofeuRingArt: ArtComponent = (props) => {
  const uid = "ring-trofeu"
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
          d="M 16 8 L 32 8 L 32 19 C 32 24 28.5 27.5 24 27.5 C 19.5 27.5 16 24 16 19 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 16 8 L 32 8 L 32 19 C 32 24 28.5 27.5 24 27.5 C 19.5 27.5 16 24 16 19 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M 16 11 C 10.5 11 10.5 19 16 19"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M 32 11 C 37.5 11 37.5 19 32 19"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="27.5"
          x2="24"
          y2="33"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="17"
          y1="35"
          x2="31"
          y2="35"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="19"
          y1="39.5"
          x2="29"
          y2="39.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <ellipse
          cx="20.5"
          cy="11.5"
          rx="3.4"
          ry="1.8"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="30" y="14" s={1.2} />
        <Sparkle x="18" y="22" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* PERFORMANCE (raio) */
export const PerformanceRingArt: ArtComponent = (props) => {
  const uid = "ring-performance"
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
          d="M 27 5 L 13 27 L 22 27 L 20 43 L 35 20.5 L 26 20.5 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 27 5 L 13 27 L 22 27 L 20 43 L 35 20.5 L 26 20.5 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M 24.5 15 L 19 24 M 23.5 33 L 28.5 24.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <ellipse
          cx="21"
          cy="14"
          rx="3"
          ry="1.8"
          transform="rotate(-40 21 14)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="33" y="12" s={1.2} />
        <Sparkle x="16" y="35" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* LIDERANÇA (coroa) */
export const LiderancaRingArt: ArtComponent = (props) => {
  const uid = "ring-lideranca"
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
          d="M 9 34 L 7.5 15 L 16.5 23 L 24 11 L 31.5 23 L 40.5 15 L 39 34 Z"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 9 34 L 7.5 15 L 16.5 23 L 24 11 L 31.5 23 L 40.5 15 L 39 34 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <line
          x1="10"
          y1="39"
          x2="38"
          y2="39"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle
          cx="24"
          cy="26.5"
          r="2"
          fill={`url(#${uid}-ser)`}
          opacity="0.9"
        />
        <circle
          cx="7.5"
          cy="13"
          r="1.6"
          fill={`url(#${uid}-ser)`}
          opacity="0.85"
        />
        <circle
          cx="40.5"
          cy="13"
          r="1.6"
          fill={`url(#${uid}-ser)`}
          opacity="0.85"
        />
        <circle
          cx="24"
          cy="9"
          r="1.6"
          fill={`url(#${uid}-ser)`}
          opacity="0.85"
        />
        <ellipse
          cx="17"
          cy="17"
          rx="3.4"
          ry="1.8"
          transform="rotate(-28 17 17)"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="31" y="20" s={1.2} />
        <Sparkle x="13" y="30" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* RUGBY (bola oval) */
export const RugbyRingArt: ArtComponent = (props) => {
  const uid = "ring-rugby"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={13} />
      <ShadowGroup uid={uid}>
        <ellipse
          cx="24"
          cy="24"
          rx="17.5"
          ry="11.5"
          transform={`rotate(-40 24 24) translate(${RELIEF_DX} ${RELIEF_DY})`}
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
        />
        <ellipse
          cx="24"
          cy="24"
          rx="17.5"
          ry="11.5"
          transform="rotate(-40 24 24)"
          fill={`url(#${uid}-glow)`}
          opacity="0.55"
        />
        <ellipse
          cx="24"
          cy="24"
          rx="17.5"
          ry="11.5"
          transform="rotate(-40 24 24)"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <line
          x1="16.5"
          y1="31.5"
          x2="31.5"
          y2="16.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <line
          x1="20.5"
          y1="31"
          x2="19"
          y2="29.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="29"
          y1="19"
          x2="31"
          y2="21"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="18"
          cy="16.5"
          rx="4.6"
          ry="2.2"
          transform="rotate(-40 18 16.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="32" y="14" s={1.2} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* HANDEBOL */
export const HandebolRingArt: ArtComponent = (props) => {
  const uid = "ring-handebol"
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
        <path
          d="M 12 12.5 C 18 18 30 30 35.5 36.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 35.5 12.5 C 30 18 18 30 12 36.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 24 7 C 20 16 20 32 24 41"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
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
        <Sparkle x="31" y="14" s={1.2} />
        <Sparkle x="14" y="32" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}
