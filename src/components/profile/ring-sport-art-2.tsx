import React from "react"
import {
  SportArtSvg,
  InnerGlow,
  ShadowGroup,
  Sparkle,
  DuoStroke,
  RELIEF_DX,
  RELIEF_DY,
  RING_SERENITY_DEEP,
  type ArtComponent,
} from "./ring-sport-art"

/* ------------------------------------------------------------------ */
/* Continuação da família dos anéis (parte 2). BIBLIOTECA VISUAL 2.0:  */
/* mantém INTEGRALMENTE o frame GoPlay (halo Serenity, brilho interno  */
/* vivo, sombra, relevo, MagicGlow, sparkles) e troca APENAS o motivo  */
/* central por ilustrações esportivas detalhadas e reconhecíveis.      */
/* Troféu, Performance e Liderança são símbolos de mérito (não espor-  */
/* tes) e permanecem como estão.                                       */
/* ------------------------------------------------------------------ */

/* TIRO COM ARCO — arco, flecha engatada e alvo */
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
        {/* arco (D) com empunhadura */}
        <path
          d="M 13 6 C 30 11 30 37 13 42"
          fill={`url(#${uid}-glow)`}
          fillOpacity="0.45"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <path
          d="M 13 6 C 30 11 30 37 13 42"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 21.5 9.5 C 23.5 11.5 23.5 13 21.5 14.5 M 21.5 33.5 C 23.5 35 23.5 36.5 21.5 38.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* corda esticada */}
        <line
          x1="13"
          y1="6"
          x2="13"
          y2="42"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* flecha engatada (ponta à direita) */}
        <line
          x1="10"
          y1="24"
          x2="37"
          y2="24"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.6"
          strokeOpacity="0.3"
          strokeLinecap="round"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <line
          x1="10"
          y1="24"
          x2="37"
          y2="24"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 37 24 L 31.5 20.5 M 37 24 L 31.5 27.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* penas */}
        <path
          d="M 12.5 24 L 9 21 M 12.5 24 L 9 27 M 16 24 L 13 21.5 M 16 24 L 13 26.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* alvo (discos concêntricos) à direita */}
        <circle
          cx="37.5"
          cy="34.5"
          r="6.8"
          fill={`url(#${uid}-glow)`}
          opacity="0.5"
        />
        <circle
          cx="37.5"
          cy="34.5"
          r="6.8"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
        />
        <circle
          cx="37.5"
          cy="34.5"
          r="3.6"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.5"
        />
        <circle
          cx="37.5"
          cy="34.5"
          r="1"
          fill={RING_SERENITY_DEEP}
          opacity="0.9"
        />
        <ellipse
          cx="19"
          cy="12"
          rx="3.2"
          ry="1.8"
          transform="rotate(-30 19 12)"
          fill={`url(#${uid}-spec)`}
          opacity="0.6"
        />
        <Sparkle x="27" y="7" s={1.2} />
        <Sparkle x="14" y="33" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* ATLETISMO — atleta saltando a barreira (pista) */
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
        {/* barreira (hurdle): dois pés + travessa */}
        <path
          d="M 30 26 L 30 41 M 44 26 L 44 41 M 28.5 28 L 42 28"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
        <line
          x1="28.5"
          y1="26"
          x2="42"
          y2="26"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* atleta em salto: cabeça, tronco inclinado */}
        <circle
          cx="13"
          cy="12.5"
          r="3.2"
          fill={`url(#${uid}-glow)`}
          opacity="0.6"
        />
        <circle
          cx="13"
          cy="12.5"
          r="3.2"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <DuoStroke uid={uid} d="M 15 15.5 C 18.5 18 21.5 20 24.5 22" sw={2} />
        {/* braços: um à frente, um atrás */}
        <path
          d="M 17 16.5 C 20 15.5 23 14.5 26 14 M 16 17.5 C 13 19.5 10.5 21 8 22"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* pernas: passada sobre a barreira */}
        <DuoStroke
          uid={uid}
          d="M 24.5 22 C 27 24 29 26.5 30.5 29.5 M 24.5 22 C 21.5 25.5 18 29 13.5 32"
          sw={1.9}
        />
        {/* pés com impulso */}
        <path
          d="M 30.5 29.5 C 32.5 29 34.5 29.5 36 31 M 13.5 32 C 11 33 9 34.5 7.5 36.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* pista com raias */}
        <path
          d="M 5 43.5 L 43 43.5 M 9 40.5 L 40 40.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.5"
        />
        <Sparkle x="20" y="7.5" s={1.2} />
        <Sparkle x="7" y="13" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* VÔLEI — bola de vôlei com faixas características + rede */
export const VoleiRingArt: ArtComponent = (props) => {
  const uid = "ring-volei"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        {/* rede no alto (malha) */}
        <line
          x1="6"
          y1="9"
          x2="26"
          y2="13"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="5"
          y1="17"
          x2="25"
          y2="21"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.8"
        />
        <path
          d="M 10 10.2 L 8 16.8 M 15 11.2 L 13 17.8 M 20 12.2 L 18 18.8"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* antena da rede */}
        <line
          x1="25"
          y1="13"
          x2="24.2"
          y2="10"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* bola de vôlei com gomos em espiral */}
        <circle
          cx="25"
          cy="31"
          r="12.5"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="25"
          cy="31"
          r="12.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 14 26.5 C 18 28 22.5 28.5 27 27.8 C 31.5 27 35.5 25 38.5 22.5 M 12.6 34 C 16.5 35 21 35.2 25.5 34.2 M 20 43 C 22.5 39.5 25 35.5 26.5 31 C 28 26.5 28.3 22.5 27.7 18.7 M 30 42.5 C 31.5 38 33 33.5 34.5 29.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.35"
          strokeLinecap="round"
          opacity="0.9"
        />
        <ellipse
          cx="19.5"
          cy="23.5"
          rx="3.6"
          ry="2"
          transform="rotate(-32 19.5 23.5)"
          fill={`url(#${uid}-spec)`}
          opacity="0.8"
        />
        <Sparkle x="38" y="14" s={1.3} />
        <Sparkle x="11" y="24" s={1} o={0.6} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* RUGBY — bola oval com costuras + traves em H */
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
        {/* traves de gol em H (fundo, direita) */}
        <path
          d="M 37 21 L 37 9 M 44 21 L 44 9 M 37 13.5 L 44 13.5 M 36 21.5 L 45 21.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />
        {/* bola oval inclinada */}
        <ellipse
          cx="20"
          cy="27"
          rx="15.5"
          ry="10"
          transform={`rotate(-40 20 27) translate(${RELIEF_DX} ${RELIEF_DY})`}
          fill="none"
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
        />
        <ellipse
          cx="20"
          cy="27"
          rx="15.5"
          ry="10"
          transform="rotate(-40 20 27)"
          fill={`url(#${uid}-glow)`}
          opacity="0.55"
        />
        <ellipse
          cx="20"
          cy="27"
          rx="15.5"
          ry="10"
          transform="rotate(-40 20 27)"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        {/* costuras e pegadas da bola */}
        <line
          x1="12"
          y1="34.5"
          x2="28"
          y2="19.5"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 15.5 34 L 14.5 32 M 18.5 31 L 17.5 29 M 21.5 28 L 20.5 26 M 24.5 25 L 23.5 23 M 27.5 22 L 26.5 20"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <ellipse
          cx="14.5"
          cy="19"
          rx="4.2"
          ry="2"
          transform="rotate(-40 14.5 19)"
          fill={`url(#${uid}-spec)`}
          opacity="0.75"
        />
        <Sparkle x="30" y="12" s={1.2} />
        <Sparkle x="7" y="14" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* HANDEBOL — bola característica + atleta em arremesso */
export const HandebolRingArt: ArtComponent = (props) => {
  const uid = "ring-handebol"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={14} />
      <ShadowGroup uid={uid}>
        {/* bola com os sulcos em "Y" do handebol */}
        <circle
          cx="31"
          cy="14"
          r="7.5"
          fill={`url(#${uid}-glow)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <path
          d="M 25.5 10.5 C 28.5 12.5 33.5 15.5 36.5 17.5 M 36.5 10.5 C 33.5 12.5 28.5 15.5 25.5 17.5 M 31 6.5 C 31 11.5 31 16.5 31 21.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* atleta: cabeça, tronco, braço estendido em arremesso */}
        <circle
          cx="12.5"
          cy="17.5"
          r="3"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.8"
        />
        <DuoStroke
          uid={uid}
          d="M 14.5 20.5 C 17.5 22 20 23 22.5 23.5 M 15 21.5 C 19.5 20.5 24 19 27.5 17.5"
          sw={1.8}
        />
        {/* pernas em apoio de arremesso */}
        <DuoStroke
          uid={uid}
          d="M 22.5 23.5 C 23 27.5 23.5 32 24 37.5 M 22.5 23.5 C 20 27.5 17 31.5 13.5 35 M 13.5 35 C 11.5 36.5 9.5 37.5 7 38"
          sw={1.9}
        />
        {/* linhas de movimento da bola */}
        <path
          d="M 33 25 L 35 23.5 M 36.5 27 L 38.5 25.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* quadra */}
        <path
          d="M 5 41.5 C 14 40 24 40 33 41.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.5"
        />
        <Sparkle x="39" y="9" s={1.2} />
        <Sparkle x="9" y="24" s={1} o={0.55} />
      </ShadowGroup>
    </SportArtSvg>
  )
}

/* MEDALHA — premiação GoPlay (fita + medalha com estrela) */
export const MedalhaRingArt: ArtComponent = (props) => {
  const uid = "ring-medalha"
  return (
    <SportArtSvg
      uid={uid}
      title={props.title}
      size={props.size}
      className={props.className}
    >
      <InnerGlow uid={uid} r={13} />
      <ShadowGroup uid={uid}>
        {/* fita em V */}
        <path
          d="M 16 6 L 24 17 L 32 6"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* medalha */}
        <circle
          cx="24"
          cy="29"
          r="11.5"
          fill={`url(#${uid}-glow)`}
          stroke={RING_SERENITY_DEEP}
          strokeWidth="2.9"
          strokeOpacity="0.32"
          transform={`translate(${RELIEF_DX} ${RELIEF_DY})`}
        />
        <circle
          cx="24"
          cy="29"
          r="11.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2"
        />
        <circle
          cx="24"
          cy="29"
          r="7.5"
          fill="none"
          stroke={`url(#${uid}-ser)`}
          strokeWidth="1.2"
          opacity="0.75"
        />
        {/* estrela */}
        <path
          d="M 24 23.5 L 25.6 27.2 L 29.6 27.6 L 26.6 30.3 L 27.5 34.2 L 24 32.2 L 20.5 34.2 L 21.4 30.3 L 18.4 27.6 L 22.4 27.2 Z"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="19.5"
          cy="23"
          rx="3.2"
          ry="1.8"
          transform="rotate(-35 19.5 23)"
          fill={`url(#${uid}-spec)`}
          opacity="0.7"
        />
        <Sparkle x="32.5" y="19.5" s={1.2} />
        <Sparkle x="15.5" y="36" s={1} o={0.55} />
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
