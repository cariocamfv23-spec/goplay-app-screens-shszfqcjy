/**
 * GoPlay Creative Stories — Fase 2.4
 * Biblioteca visual própria de figurinhas esportivas GoPlay.
 *
 * Artes 100% originais da família ring-sport-* (volume 1 e 2), já
 * presentes no projeto e autorizadas como padrão oficial de artes
 * esportivas (Motion Stories / Motion Gallery). Nada de terceiros.
 *
 * VISUAL LIBRARY 3.0 — AMOSTRA: as 3 modalidades de amostra (Futebol,
 * Basquete e Tênis) usam as novas artes 3D volumétricas
 * (src/components/sportart3d). As demais continuam na família 2.0 até
 * aprovação da direção artística.
 */

import type { ArtComponent } from "@/components/profile/ring-sport-art"
import {
  BoxeRingArt,
  CiclismoRingArt,
  CorridaRingArt,
  CrossfitRingArt,
  JiujitsuRingArt,
  MusculacaoRingArt,
  NatacaoRingArt,
} from "@/components/profile/ring-sport-art"
import {
  ArcoRingArt,
  AtletismoRingArt,
  HandebolRingArt,
  LiderancaRingArt,
  MedalhaRingArt,
  PerformanceRingArt,
  RugbyRingArt,
  TrofeuRingArt,
  VoleiRingArt,
} from "@/components/profile/ring-sport-art-2"
import {
  BasqueteArt3D,
  FutebolArt3D,
  TenisArt3D,
} from "@/components/sportart3d"
import type { ArtComponent3D } from "@/components/sportart3d"

/** Componente de arte aceito numa figurinha: família 2.0 ou 3D. */
export type StickerArt = ArtComponent | ArtComponent3D

export interface StoryStickerDef {
  id: string
  label: string
  group: "modalidades" | "conquistas"
  Art: StickerArt
}

export const STORY_STICKER_GROUPS: {
  id: "modalidades" | "conquistas"
  label: string
}[] = [
  { id: "modalidades", label: "Modalidades" },
  { id: "conquistas", label: "Conquistas" },
]

export const STORY_STICKERS: StoryStickerDef[] = [
  // ---- Modalidades ----
  {
    id: "spt-futebol",
    label: "Futebol",
    group: "modalidades",
    Art: FutebolArt3D,
  },
  {
    id: "spt-basquete",
    label: "Basquete",
    group: "modalidades",
    Art: BasqueteArt3D,
  },
  { id: "spt-volei", label: "Vôlei", group: "modalidades", Art: VoleiRingArt },
  {
    id: "spt-natacao",
    label: "Natação",
    group: "modalidades",
    Art: NatacaoRingArt,
  },
  {
    id: "spt-corrida",
    label: "Corrida",
    group: "modalidades",
    Art: CorridaRingArt,
  },
  {
    id: "spt-ciclismo",
    label: "Ciclismo",
    group: "modalidades",
    Art: CiclismoRingArt,
  },
  { id: "spt-tenis", label: "Tênis", group: "modalidades", Art: TenisArt3D },
  {
    id: "spt-judo",
    label: "Judô/Jiu-jitsu",
    group: "modalidades",
    Art: JiujitsuRingArt,
  },
  {
    id: "spt-boxe",
    label: "Boxe/Lutas",
    group: "modalidades",
    Art: BoxeRingArt,
  },
  {
    id: "spt-musculacao",
    label: "Musculação",
    group: "modalidades",
    Art: MusculacaoRingArt,
  },
  {
    id: "spt-handebol",
    label: "Handebol",
    group: "modalidades",
    Art: HandebolRingArt,
  },
  { id: "spt-rugby", label: "Rugby", group: "modalidades", Art: RugbyRingArt },
  {
    id: "spt-arco",
    label: "Tiro com arco",
    group: "modalidades",
    Art: ArcoRingArt,
  },
  {
    id: "spt-atletismo",
    label: "Atletismo",
    group: "modalidades",
    Art: AtletismoRingArt,
  },
  {
    id: "spt-crossfit",
    label: "Crossfit",
    group: "modalidades",
    Art: CrossfitRingArt,
  },
  // ---- Conquistas / troféus / medalhas / comemorações ----
  {
    id: "spt-trofeu",
    label: "Troféu",
    group: "conquistas",
    Art: TrofeuRingArt,
  },
  {
    id: "spt-medalha",
    label: "Medalha",
    group: "conquistas",
    Art: MedalhaRingArt,
  },
  {
    id: "spt-performance",
    label: "Performance",
    group: "conquistas",
    Art: PerformanceRingArt,
  },
  {
    id: "spt-lideranca",
    label: "Liderança",
    group: "conquistas",
    Art: LiderancaRingArt,
  },
]

export function getStickerById(id: string): StoryStickerDef | undefined {
  return STORY_STICKERS.find((s) => s.id === id)
}
