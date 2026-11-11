import React from "react"
import { cn } from "@/lib/utils"
import { getGoplayIconInnerSvg } from "@/lib/icon-svg"
import {
  FutebolRingArt,
  BasqueteRingArt,
  TenisRingArt,
  MusculacaoRingArt,
  CiclismoRingArt,
  NatacaoRingArt,
  CorridaRingArt,
  JiujitsuRingArt,
  BoxeRingArt,
  CrossfitRingArt,
} from "./ring-sport-art"
import {
  ArcoRingArt,
  AtletismoRingArt,
  VoleiRingArt,
  TrofeuRingArt,
  PerformanceRingArt,
  LiderancaRingArt,
  RugbyRingArt,
  HandebolRingArt,
} from "./ring-sport-art-2"
import {
  FutebolArt3D,
  BasqueteArt3D,
  TenisArt3D,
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
  // AMOSTRA Visual Library 3.0: Futebol/Basquete/Tênis usam as novas artes
  // 3D volumétricas (mesma fonte da galeria de figurinhas). Demais
  // modalidades seguem na família 2.0 até aprovação do usuário.
  { id: "Futebol", label: "Futebol", Art: FutebolArt3D },
  { id: "Basquete", label: "Basquete", Art: BasqueteArt3D },
  { id: "Tênis", label: "Tênis", Art: TenisArt3D },
  { id: "Musculação", label: "Musculação", Art: MusculacaoRingArt },
  { id: "Ciclismo", label: "Ciclismo", Art: CiclismoRingArt },
  { id: "Natação", label: "Natação", Art: NatacaoRingArt },
  { id: "Corrida", label: "Corrida", Art: CorridaRingArt },
  { id: "Jiu-jítsu", label: "Jiu-jítsu", Art: JiujitsuRingArt },
  { id: "Boxe", label: "Boxe", Art: BoxeRingArt },
  { id: "Crossfit", label: "Crossfit", Art: CrossfitRingArt },
  { id: "Tiro com arco", label: "Tiro com arco", Art: ArcoRingArt },
  { id: "Atletismo", label: "Atletismo", Art: AtletismoRingArt },
  { id: "Vôlei", label: "Vôlei", Art: VoleiRingArt },
  { id: "Campeonato", label: "Competição", Art: TrofeuRingArt },
  { id: "Performance", label: "Performance", Art: PerformanceRingArt },
  { id: "Liderança", label: "Liderança", Art: LiderancaRingArt },
  { id: "Rugby", label: "Rugby", Art: RugbyRingArt },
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
