/**
 * GoPlay Motion Avatar — Etapa 1 (PoC)
 * Registro dos personagens esportivos animados disponíveis para o editor
 * de Stories (elemento type="avatar" em stories.elements JSONB).
 *
 * O CATÁLOGO ESTÁ VAZIO: nenhum sprite sheet de futebolista existe ainda no
 * projeto (verificado em public/, src/assets/ e scripts/ nesta rodada) e a
 * geração com canal alfa verdadeiro não pôde ser executada dentro do Skip
 * (sem shell; PNG binário com transparência não é gerável por aqui — a regra
 * do usuário proíbe improvisar com SVG/emoji/fundo sólido).
 *
 * ARQUIVO NECESSÁRIO (regra do usuário — não improvisar):
 * - Nome: public/motion-avatars/futebolista-corrida.png (ou .webp)
 * - Formato: PNG/WebP COM CANAL ALFA REAL (sem retângulo, sem disco, sem
 *   fundo sólido — a folha com fundo sólido foi rejeitada neste projeto)
 * - Conteúdo: atleta de futebol 3D premium, corpo inteiro, conduzindo a bola
 *   (movimento contínuo de corrida com condução), uniforme GoPlay
 *   (Roxo Serenity + Dourado Soft)
 * - Grade: 12–16 frames em GRADE REGULAR (ex.: 4 colunas × 4 linhas), todos
 *   os quadros com DIMENSÕES IGUAIS (célula exata: largura = sheetW / cols)
 * - Resolução sugerida: célula 256×256 px ⇒ folha 1024×1024 (16 frames) ou
 *   4×3 de 256 (12 frames ⇒ 1024×768)
 * - Ao recebê-lo: basta registrá-lo em MOTION_AVATARS abaixo (com cols/rows/
 *   frameCount/cellAspect) — toda a pipeline (seletor, renderer, gestos,
 *   persistência) já está implementada e pronta.
 */

export interface MotionAvatarDef {
  /** id estável persistido no elemento (stories.elements.avatarId). */
  id: string
  /** Nome exibido no seletor. */
  label: string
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
 * Catálogo de Motion Avatars. VAZIO até o sprite sheet real (com alfa
 * verdadeiro) ser recebido e registrado — a regra do usuário proíbe
 * substituí-lo por SVG/emoji/imagem estática/CSS.
 */
export const MOTION_AVATARS: MotionAvatarDef[] = []

export function getMotionAvatarById(id: string): MotionAvatarDef | undefined {
  return MOTION_AVATARS.find((a) => a.id === id)
}
