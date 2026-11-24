/**
 * GoPlay Motion Avatar — Etapa 1 (PoC)
 * Registro dos personagens esportivos animados disponíveis para o editor
 * de Stories (elemento type="avatar" em stories.elements JSONB).
 *
 * ASSET REAL RECEBIDO (Etapa 1 ativada): sprite sheet 4×4 (16 frames) do
 * futebolista 3D premium — corpo inteiro, correndo conduzindo a bola,
 * uniforme Roxo Serenity com detalhes Dourado Soft, meião roxo, chuteira
 * dourada, número 10, fundo com canal alfa verdadeiro (transparente).
 * O arquivo vive em src/assets/ (salvo via upload) e é servido pelo Vite
 * com hash de conteúdo no nome — cache busting automático do bundle — e o
 * URL persistido no JSONB recebe ainda um sufixo ?v= explícito para forçar
 * o PWA a baixar o asset fresco (padrão anti-cache já usado no projeto).
 *
 * Grade regular 4 colunas × 4 linhas, leitura row-major, todas as células
 * quadradas e de dimensões iguais (célula = folha/4 em cada eixo).
 */
import futebolistaCorridaSheet from "@/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"
import basqueteSheet from "@/assets/goplaymotionavatarbasquete-2-725aa.png"
import voleiSheet from "@/assets/goplaymotionavatarvolei-1-7937a.png"
import tenisSheet from "@/assets/goplaymotionavatartenis-018dc.png"
import {
  ATLETISMO_SHEET,
  ARTES_MARCIAIS_SHEET,
  NATACAO_SHEET,
} from "./motion-avatar-lote2-assets"

/** Sufixo anti-cache PWA (padrão do projeto: novo valor a cada asset novo).
 * 0.0.1362: buster novo para a PWA do A54 invalidar o sheet em cache — a
 * máscara de meiões da construção única 0.0.1362 exige o asset fresco.
 * PRESERVAÇÃO: o buster do futebolista NUNCA muda — o asset aprovado e o
 * comportamento em produção (A54) permanecem idênticos. */
const MOTION_AVATAR_CACHE_BUSTER = "mv-1362"

/** Buster dos NOVOS avatares multiesportivos (Lote 1). */
const MOTION_AVATAR_LOTE1_BUSTER = "mv-lote1-1371"

/**
 * Buster do LOTE 2 (Atletismo, Artes Marciais, Natação).
 * Se um asset do Lote 2 faltar em src/assets/ no build, o avatar correspondente
 * NÃO é publicado no catálogo (sem sheet, sem card no seletor — sem quebrar).
 */
const MOTION_AVATAR_LOTE2_BUSTER = "mv-lote2-1372"

/** Mesmo buster, exportado para o pipeline de recoloração do uniforme. */
export const MOTION_AVATAR_SHEET_BUSTER = MOTION_AVATAR_CACHE_BUSTER

export interface MotionAvatarDef {
  /** id estável persistido no elemento (stories.elements.avatarId). */
  id: string
  /** Nome exibido no seletor. */
  label: string
  /** Descrição curta em pt-BR da animação/movimento. */
  description: string
  /** Identificador da animação persistido no elemento (stories.elements.animationId). */
  animationId: string
  /** URL estática do sprite sheet (import do asset ou URL pública). */
  src: string
  /** Colunas da grade regular de frames. */
  cols: number
  /** Linhas da grade regular de frames. */
  rows: number
  /** Total de frames usados (≤ cols × rows; leitura row-major). */
  frameCount: number
  /** FPS de reprodução (12–16 recomendado). */
  fps: number
  /** Loop contínuo (sempre true na Etapa 1). */
  loop: boolean
  /** Proporção largura/altura de CADA frame (1 = quadrado). */
  cellAspect: number
  /** Tamanho base do elemento na referência de 420px (largura do frame). */
  basePx: number
}

/**
 * Catálogo de Motion Avatars — Lote 1 (multiesportivo): futebolista aprovado
 * (Etapa 1, INTOCÁVEL) + basquete, vôlei e tênis (novos, SEM recolor de
 * uniforme — a personalização 2A permanece exclusiva do futebolista, pois as
 * máscaras existentes são calibradas apenas para o sheet dele).
 */
export const MOTION_AVATARS: MotionAvatarDef[] = [
  {
    id: "futebolista",
    label: "Futebolista · corrida com bola",
    description: "Correndo conduzindo a bola, drible e arranque.",
    animationId: "run-with-ball",
    src: `${futebolistaCorridaSheet}?v=${MOTION_AVATAR_CACHE_BUSTER}`,
    cols: 4,
    rows: 4,
    frameCount: 16,
    fps: 10,
    loop: true,
    cellAspect: 1,
    basePx: 120,
  },
  {
    id: "basquete",
    label: "Basquete · drible e corrida",
    description: "Driblando baixo e acelerando em corrida com a bola.",
    animationId: "drible-corrida",
    src: `${basqueteSheet}?v=${MOTION_AVATAR_LOTE1_BUSTER}`,
    cols: 4,
    rows: 4,
    frameCount: 16,
    fps: 10,
    loop: true,
    cellAspect: 1,
    basePx: 120,
  },
  {
    id: "volei",
    label: "Vôlei · cortada",
    description: "Aproximação, salto, cortada e recuperação no piso.",
    animationId: "aproximacao-salto-cortada",
    src: `${voleiSheet}?v=${MOTION_AVATAR_LOTE1_BUSTER}`,
    cols: 4,
    rows: 4,
    frameCount: 16,
    fps: 10,
    loop: true,
    cellAspect: 1,
    basePx: 120,
  },
  {
    id: "tenis",
    label: "Tênis · saque",
    description: "Preparação, lançamento da bola, saque e recuperação.",
    animationId: "preparacao-saque",
    src: `${tenisSheet}?v=${MOTION_AVATAR_LOTE1_BUSTER}`,
    cols: 4,
    rows: 4,
    frameCount: 16,
    fps: 10,
    loop: true,
    cellAspect: 1,
    basePx: 120,
  },
]

/**
 * Lote 2 — entradas condicionais: cada avatar entra SOMENTE quando o seu
 * sprite sheet existir em src/assets/ (resolvido em build time pelo
 * motion-avatar-lote2-assets). Sem sheet no build = sem card no seletor,
 * sem quebrar o catálogo dos 4 avatares existentes.
 *
 * NATAÇÃO (CAMINHO A): o sheet entra COM despill obrigatório — o campo
 * despill:true marca o avatar para o pipeline de limpeza de chroma em
 * render time (natacao-despill.ts, via StoryAvatarSpriteDespill). Todos os
 * demais avatares renderizam o PNG original, sem tratamento.
 */
interface MotionAvatarLote2Extra {
  /** true: sheet passa pelo despill/chroma-key em render time (SÓ natação). */
  despill: boolean
}

type MotionAvatarDefLote2 = MotionAvatarDef & MotionAvatarLote2Extra

function defLote2(
  id: string,
  label: string,
  description: string,
  animationId: string,
  sheet: string | null,
  basePx: number,
  despill: boolean,
): MotionAvatarDefLote2 | null {
  if (!sheet) return null
  return {
    id,
    label,
    description,
    animationId,
    src: `${sheet}?v=${MOTION_AVATAR_LOTE2_BUSTER}`,
    cols: 4,
    rows: 4,
    frameCount: 16,
    fps: 10,
    loop: true,
    cellAspect: 1,
    basePx,
    despill,
  }
}

const MOTION_AVATARS_LOTE2: MotionAvatarDefLote2[] = [
  defLote2(
    "atletismo",
    "Atletismo · corrida",
    "Saída inclinada, aceleração, passadas largas e ritmo de velocidade.",
    "corrida-velocidade",
    ATLETISMO_SHEET,
    120,
    false,
  ),
  defLote2(
    "artes-marciais",
    "Artes marciais · golpes",
    "Guarda, joelhadas, chute alto e recuperação, kimono Roxo Serenity.",
    "sequencia-golpes",
    ARTES_MARCIAIS_SHEET,
    120,
    false,
  ),
  defLote2(
    "natacao",
    "Natação · borboleta",
    "Nado borboleta completo com espuma e respiro lateral.",
    "nado-borboleta",
    NATACAO_SHEET,
    120,
    true,
  ),
].filter((a): a is MotionAvatarDefLote2 => a !== null)

/** Catálogo final: 4 aprovados + Lote 2 (até 7 personagens). */
export const MOTION_AVATARS_WITH_LOTE2: Array<MotionAvatarDef | MotionAvatarDefLote2> =
  [...MOTION_AVATARS, ...MOTION_AVATARS_LOTE2]

/** Flag por-avatar para o renderer saber quem passa pelo despill. */
export function motionAvatarNeedsDespill(id: string): boolean {
  return (
    id === "natacao" &&
    MOTION_AVATARS_LOTE2.some((a) => a.id === "natacao" && a.despill)
  )
}

export function getMotionAvatarById(
  id: string,
): MotionAvatarDef | MotionAvatarDefLote2 | undefined {
  return MOTION_AVATARS_WITH_LOTE2.find((a) => a.id === id)
}
