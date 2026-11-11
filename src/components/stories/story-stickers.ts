/**
 * GoPlay Creative Stories — Fase 2.4
 * Biblioteca visual própria de figurinhas esportivas GoPlay.
 *
 * Artes 100% originais da família ring-sport-* (volume 1 e 2), já
 * presentes no projeto e autorizadas como padrão oficial de artes
 * esportivas (Motion Stories / Motion Gallery). Nada de terceiros.
 *
 * VISUAL LIBRARY 4.0 — FOLHA VERDE: as artes 3D REAIS da folha 4×4 com
 * fundo verde croma (#00FF00) aprovada pelo usuário cobrem Vôlei,
 * Natação, Corrida, Ciclismo, Judô, Boxe, Musculação, Rugby, Arco,
 * Atletismo e CrossFit + as conquistas Troféu, Medalha, Performance e
 * Liderança (PNG rasterizado, chroma-key anti-halo em render time, em
 * src/components/sportart3d). Futebol/Basquete/Tênis continuam nos PNGs
 * individuais da Etapa A (o Futebol da folha é duplicado — célula 8
 * fica VAGA, vaga de Handebol). A arte de Handebol (versão 2.0)
 * permanece ATÉ o usuário gerar arte própria — não substituir.
 */

import type { ArtComponent } from "@/components/profile/ring-sport-art"
import { HandebolRingArt } from "@/components/profile/ring-sport-art-2"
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
  MedalhaArt3D,
  MusculacaoArt3D,
  NatacaoArt3D,
  PerformanceArt3D,
  RugbyArt3D,
  TenisArt3D,
  TrofeuArt3D,
  VoleiArt3D,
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
  { id: "spt-volei", label: "Vôlei", group: "modalidades", Art: VoleiArt3D },
  {
    id: "spt-natacao",
    label: "Natação",
    group: "modalidades",
    Art: NatacaoArt3D,
  },
  {
    id: "spt-corrida",
    label: "Corrida",
    group: "modalidades",
    Art: CorridaArt3D,
  },
  {
    id: "spt-ciclismo",
    label: "Ciclismo",
    group: "modalidades",
    Art: CiclismoArt3D,
  },
  { id: "spt-tenis", label: "Tênis", group: "modalidades", Art: TenisArt3D },
  {
    id: "spt-judo",
    label: "Judô/Jiu-jitsu",
    group: "modalidades",
    Art: JudoArt3D,
  },
  {
    id: "spt-boxe",
    label: "Boxe/Lutas",
    group: "modalidades",
    Art: BoxeArt3D,
  },
  {
    id: "spt-musculacao",
    label: "Musculação",
    group: "modalidades",
    Art: MusculacaoArt3D,
  },
  {
    id: "spt-handebol",
    label: "Handebol",
    group: "modalidades",
    Art: HandebolRingArt,
  },
  { id: "spt-rugby", label: "Rugby", group: "modalidades", Art: RugbyArt3D },
  {
    id: "spt-arco",
    label: "Tiro com arco",
    group: "modalidades",
    Art: ArcoArt3D,
  },
  {
    id: "spt-atletismo",
    label: "Atletismo",
    group: "modalidades",
    Art: AtletismoArt3D,
  },
  {
    id: "spt-crossfit",
    label: "Crossfit",
    group: "modalidades",
    Art: CrossfitArt3D,
  },
  // ---- Conquistas / troféus / medalhas / comemorações ----
  {
    id: "spt-trofeu",
    label: "Troféu",
    group: "conquistas",
    Art: TrofeuArt3D,
  },
  {
    id: "spt-medalha",
    label: "Medalha",
    group: "conquistas",
    Art: MedalhaArt3D,
  },
  {
    id: "spt-performance",
    label: "Performance",
    group: "conquistas",
    Art: PerformanceArt3D,
  },
  {
    id: "spt-lideranca",
    label: "Liderança",
    group: "conquistas",
    Art: LiderancaArt3D,
  },
]

export function getStickerById(id: string): StoryStickerDef | undefined {
  return STORY_STICKERS.find((s) => s.id === id)
}
