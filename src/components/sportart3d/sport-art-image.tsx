import React from "react"
import type { ArtComponent3D } from "./sport-art-3d-base"
import { cn } from "@/lib/utils"

/**
 * VISUAL LIBRARY 4.0 — fonte única das artes centrais rasterizadas.
 *
 * TODAS as 18 artes consomem PNGs individuais REAIS com transparência,
 * via import (objeto flutuando, object-fit contain):
 *   • Etapa A (0.0.1314): Futebol, Basquete e Tênis — PNGs originais da
 *     geração 3D externa. BUG 0.0.1318 corrigido: "e258...4ef03" é a
 *     RAQUETE de tênis e "7184...e5f99" é a BOLA de futebol.
 *   • Etapa final anti-verde: as 15 artes da folha verde 4×4 foram
 *     DIVIDIDAS FISICAMENTE FORA DO BUILD (scripts/split-green-sheet.mjs,
 *     mesma técnica dos ícones PWA — nunca dentro do vite build), com
 *     chroma-key/despill aplicados NO ARQUIVO. Nada de folha, canvas ou
 *     chroma-key em runtime: o pipeline em render time de 0.0.1318 foi
 *     removido. Os nomes usam o sufixo inédito "-vl4c" para quebrar o
 *     cache do navegador/PWA.
 *
 * REGRA INVIOLÁVEL: o objeto central NUNCA pode ser SVG, ícone Lucide,
 * emoji ou CSS simulado — a arte é sempre o PNG rasterizado real; SVG só
 * permanece em elementos de interface externa (brilhos, anéis, partículas).
 */
// Etapa A — PNGs individuais reais (Futebol → Basquete → Tênis).
import futebolPng from "@/assets/file000000007184820e844171813e6a4801-e5f99.png"
import basquetePng from "@/assets/file00000000bb9c820e80406cb8ca23edaf-6eb46.png"
import tenisPng from "@/assets/file00000000e258820e85747fbf96afa559-4ef03.png"
// Etapa final — 15 PNGs individuais JÁ TRANSPARENTES (folha verde dividida
// fisicamente fora do build; nomes novos "-vl4c" anti-cache).
import voleiPng from "@/assets/sportart3d/goplay-volei-4a-vl4c.png"
import natacaoPng from "@/assets/sportart3d/goplay-natacao-4a-vl4c.png"
import corridaPng from "@/assets/sportart3d/goplay-corrida-4a-vl4c.png"
import ciclismoPng from "@/assets/sportart3d/goplay-ciclismo-4a-vl4c.png"
import judoPng from "@/assets/sportart3d/goplay-judo-4a-vl4c.png"
import boxePng from "@/assets/sportart3d/goplay-boxe-4a-vl4c.png"
import musculacaoPng from "@/assets/sportart3d/goplay-musculacao-4a-vl4c.png"
import rugbyPng from "@/assets/sportart3d/goplay-rugby-4a-vl4c.png"
import arcoPng from "@/assets/sportart3d/goplay-arco-4a-vl4c.png"
import atletismoPng from "@/assets/sportart3d/goplay-atletismo-4a-vl4c.png"
import crossfitPng from "@/assets/sportart3d/goplay-crossfit-4a-vl4c.png"
import trofeuPng from "@/assets/sportart3d/goplay-trofeu-4a-vl4c.png"
import medalhaPng from "@/assets/sportart3d/goplay-medalha-4a-vl4c.png"
import performancePng from "@/assets/sportart3d/goplay-performance-4a-vl4c.png"
import liderancaPng from "@/assets/sportart3d/goplay-lideranca-4a-vl4c.png"

/** Metadados dos assets rasterizados (usados no diálogo de comparação). */
export const SPORT_ART_IMAGE_SRC = {
  Futebol: futebolPng,
  Basquete: basquetePng,
  Tênis: tenisPng,
} as const

export type SportArtImageKey = keyof typeof SPORT_ART_IMAGE_SRC

/** PNGs individuais transparentes das 15 artes (folha verde dividida). */
export const SPORT_ART_FILE_SRC = {
  Vôlei: voleiPng,
  Natação: natacaoPng,
  Corrida: corridaPng,
  Ciclismo: ciclismoPng,
  Judô: judoPng,
  Boxe: boxePng,
  Musculação: musculacaoPng,
  Rugby: rugbyPng,
  Arco: arcoPng,
  Atletismo: atletismoPng,
  Crossfit: crossfitPng,
  Troféu: trofeuPng,
  Medalha: medalhaPng,
  Performance: performancePng,
  Liderança: liderancaPng,
} as const

export type SportArtFileKey = keyof typeof SPORT_ART_FILE_SRC

/**
 * Renderiza um objeto central como <img> rasterizada real (PNG individual
 * com transparência). Mantém o contrato (size/className/title) da família
 * vetorial, para ser intercambiável em todos os consumidores.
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
      className={cn("select-none", className)}
      style={{
        width: px,
        height: px,
        objectFit: "contain",
        objectPosition: "center",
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

/**
 * Fábrica (etapa final anti-verde): cria um ArtComponent3D a partir do
 * PNG individual JÁ TRANSPARENTE da arte — o mesmo contrato das três da
 * Etapa A, sem folha, sem canvas e sem chroma-key em runtime.
 */
export function makeSportArtFileImage(key: SportArtFileKey): ArtComponent3D {
  const src = SPORT_ART_FILE_SRC[key]
  return (props) => (
    <SportArtImage3D
      src={src}
      size={props.size}
      className={props.className}
      title={props.title}
    />
  )
}
