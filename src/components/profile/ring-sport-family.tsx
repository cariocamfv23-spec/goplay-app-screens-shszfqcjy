import React from "react"
import { cn } from "@/lib/utils"
import { getGoplayIconInnerSvg } from "@/lib/icon-svg"
import { HandebolRingArt } from "./ring-sport-art-2"
import {
  ArcoArt3D,
  AtletismoArt3D,
  BasqueteArt3D,
  BoxeArt3D,
  CiclismoArt3D,
  CorridaArt3D,
  CrossfitArt3D,
  FutebolArt3D,
  JudoArt3D,
  LiderancaArt3D,
  MusculacaoArt3D,
  NatacaoArt3D,
  PerformanceArt3D,
  RugbyArt3D,
  TenisArt3D,
  TrofeuArt3D,
  VoleiArt3D,
} from "@/components/sportart3d"

/* ------------------------------------------------------------------ */
/* VERSO DO FLIP: símbolo GoPlay em relevo dourado.                    */
/* Reaproveita o SVG OFICIAL via getGoplayIconInnerSvg (intocado);      */
/* apenas aplica um banho dourado via filtro CSS — nenhuma mudança no   */
/* GoplayIcon, GoplayPlanetIcon ou icon-svg.ts.                         */
/* ------------------------------------------------------------------ */

export function GoplayGoldReliefSymbol({
  size = 20,
  className,
}: {
  size?: number
  className?: string
}) {
  const innerSvg = React.useMemo(() => getGoplayIconInnerSvg(null), [])
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("select-none", className)}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: innerSvg }}
      style={{
        filter:
          "drop-shadow(0 0 3px rgba(251,191,36,0.55)) drop-shadow(0 1px 0.5px rgba(255,251,235,0.4))",
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* FAMÍLIA COMPLETA + RESOLVER PRÓPRIO DOS ANÉIS                       */
/* (independente de resolveSportIcon / HomeSportSpinningIcons)          */
/* ------------------------------------------------------------------ */

export interface RingSportArtDefinition {
  id: string
  label: string
  Art: React.FC<{
    size?: number
    className?: string
    title?: string
  }>
}

export const RING_SPORT_ART_POOL: RingSportArtDefinition[] = [
  // VISUAL LIBRARY 4.0 (FOLHA VERDE): TODAS as modalidades da folha 4×4
  // verde croma aprovada usam as artes 3D REAIS (PNG rasterizado, chroma-key
  // anti-halo em render time) — a MESMA fonte da galeria de figurinhas
  // (identidade unificada galeria ↔ separadores). Futebol/Basquete/Tênis
  // seguem nos PNGs individuais da Etapa A. Handebol permanece na família
  // 2.0 até o usuário gerar arte própria.
  { id: "Futebol", label: "Futebol", Art: FutebolArt3D },
  { id: "Basquete", label: "Basquete", Art: BasqueteArt3D },
  { id: "Tênis", label: "Tênis", Art: TenisArt3D },
  { id: "Musculação", label: "Musculação", Art: MusculacaoArt3D },
  { id: "Ciclismo", label: "Ciclismo", Art: CiclismoArt3D },
  { id: "Natação", label: "Natação", Art: NatacaoArt3D },
  { id: "Corrida", label: "Corrida", Art: CorridaArt3D },
  { id: "Jiu-jítsu", label: "Jiu-jítsu", Art: JudoArt3D },
  { id: "Boxe", label: "Boxe", Art: BoxeArt3D },
  { id: "Crossfit", label: "Crossfit", Art: CrossfitArt3D },
  { id: "Tiro com arco", label: "Tiro com arco", Art: ArcoArt3D },
  { id: "Atletismo", label: "Atletismo", Art: AtletismoArt3D },
  { id: "Vôlei", label: "Vôlei", Art: VoleiArt3D },
  { id: "Campeonato", label: "Competição", Art: TrofeuArt3D },
  { id: "Performance", label: "Performance", Art: PerformanceArt3D },
  { id: "Liderança", label: "Liderança", Art: LiderancaArt3D },
  { id: "Rugby", label: "Rugby", Art: RugbyArt3D },
  { id: "Handebol", label: "Handebol", Art: HandebolRingArt },
]

/**
 * Mapeia a modalidade cadastrada no perfil para a arte da família dos anéis.
 * Espírito idêntico ao de resolveSportIcon, porém retornando artes DESTA
 * família — sem depender (nem importar) de HomeSportSpinningIcons.
 */
export function resolveRingSportArt(
  sportName?: string | null,
): RingSportArtDefinition {
  const fallback = RING_SPORT_ART_POOL[0] // Futebol
  if (!sportName || !sportName.trim()) {
    return fallback
  }
  const clean = sportName.trim().toLowerCase()

  if (
    clean.includes("futebol") ||
    clean.includes("soccer") ||
    clean.includes("futsal") ||
    clean.includes("campo") ||
    clean.includes("society")
  ) {
    return RING_SPORT_ART_POOL[0]
  }
  if (
    clean.includes("basquete") ||
    clean.includes("basketball") ||
    clean.includes("nba")
  ) {
    return RING_SPORT_ART_POOL[1]
  }
  if (
    clean.includes("tênis") ||
    clean.includes("tennis") ||
    clean.includes("padel") ||
    clean.includes("squash") ||
    clean.includes("badminton")
  ) {
    return RING_SPORT_ART_POOL[2]
  }
  if (
    clean.includes("muscula") ||
    clean.includes("academia") ||
    clean.includes("fitness") ||
    clean.includes("lpo") ||
    clean.includes("peso") ||
    clean.includes("halter")
  ) {
    return RING_SPORT_ART_POOL[3]
  }
  if (
    clean.includes("ciclismo") ||
    clean.includes("bike") ||
    clean.includes("bicicleta") ||
    clean.includes("mtb") ||
    clean.includes("pedal")
  ) {
    return RING_SPORT_ART_POOL[4]
  }
  if (
    clean.includes("natação") ||
    clean.includes("natacao") ||
    clean.includes("aquat") ||
    clean.includes("surf") ||
    clean.includes("remo") ||
    clean.includes("polo aquático")
  ) {
    return RING_SPORT_ART_POOL[5]
  }
  if (clean.includes("atletismo")) {
    return RING_SPORT_ART_POOL[11]
  }
  if (
    clean.includes("corrida") ||
    clean.includes("maratona") ||
    clean.includes("running")
  ) {
    return RING_SPORT_ART_POOL[6]
  }
  if (
    clean.includes("vôlei") ||
    clean.includes("volei") ||
    clean.includes("vólei")
  ) {
    return RING_SPORT_ART_POOL[12]
  }
  if (clean.includes("boxe") || clean.includes("boxing")) {
    return RING_SPORT_ART_POOL[8]
  }
  if (
    clean.includes("jiu") ||
    clean.includes("bjj") ||
    clean.includes("jud") ||
    clean.includes("karat") ||
    clean.includes("taekwondo") ||
    clean.includes("wrestling") ||
    clean.includes("luta") ||
    clean.includes("mma")
  ) {
    return RING_SPORT_ART_POOL[7]
  }
  if (clean.includes("rugby")) {
    return RING_SPORT_ART_POOL[16]
  }
  if (clean.includes("handebol") || clean.includes("handball")) {
    return RING_SPORT_ART_POOL[17]
  }
  if (clean.includes("crossfit") || clean.includes("funcional")) {
    return RING_SPORT_ART_POOL[9]
  }
  if (clean.includes("arco") || clean.includes("archery")) {
    return RING_SPORT_ART_POOL[10]
  }

  return fallback
}
