/**
 * GoPlay Creative Stories — Fase 2.4
 * Modelo de dados dos elementos criativos persistidos em stories.elements (JSONB).
 *
 * Contrato de renderização universal:
 * - x/y: posição do CENTRO do elemento, normalizada 0..1 relativa AO FRAME
 *   da mídia (o container visível no viewer/editor) — responsivo por design;
 * - fontPx: tamanho do texto em px na LARGURA DE REFERÊNCIA 420px; o renderer
 *   escala por (larguraRealDoFrame / 420);
 * - scale: multiplicador de tamanho para figurinhas/emojis (0.2..4);
 * - rotationDeg: rotação em graus (-180..180);
 * - layerOrder: ordem de sobreposição (0 = fundo); normalizado ao sanitizar;
 * - styles: apenas para type="text";
 * - avatar: Motion Avatar (Etapa 1) — sprite sheet animado com canal alfa
 *   verdadeiro; campos avatarId/animationId/assetSrc/fps/loop.
 */

export type StoryElementType = "text" | "sticker" | "emoji" | "photo" | "avatar"

export interface StoryTextStyles {
  fontFamily: string
  fontPx: number
  color: string
  bgColor: string | null
  outlineColor: string | null
  bold: boolean
  italic: boolean
  underline: boolean
  align: "left" | "center" | "right"
}

export interface StoryCreativeElement {
  id: string
  type: StoryElementType
  x: number
  y: number
  rotationDeg: number
  scale: number
  layerOrder: number
  content: string
  styles?: StoryTextStyles
  /**
   * Somente type="photo": true quando a imagem publicada JÁ É o canvas 9:16
   * composto (fundo blur total + foto contain com a transformação aplicada).
   * O visualizador NÃO reaplica a transformação (seria dobrar o deslocamento).
   */
  composed?: boolean
}

/** Campos exclusivos do Motion Avatar (Etapa 1, PoC). */
export interface StoryAvatarFields {
  /** id do personagem no registro MOTION_AVATARS. */
  avatarId: string
  /** id da animação (corrida com condução na Etapa 1). */
  animationId: string
  /** URL estática do sprite sheet (referência estável, não estado). */
  assetSrc: string
  /** Frames por segundo de reprodução. */
  fps: number
  /** Loop contínuo (sempre true na Etapa 1). */
  loop: boolean
}

/**
 * Etapa 2A — cores personalizadas do uniforme, em hex "#rrggbb" validado.
 * "original" restaura a peça. Campo OPCIONAL: Stories antigos sem uniform
 * continuam exibindo o personagem original da 0.0.1336.
 */
export interface StoryUniformColors {
  shirt: string
  shorts: string
  socks: string
}

/** Interseção NOMEADA (o oxfmt colapsa interseções inline e quebra o tsc). */
type StoryAvatarElementBase = StoryCreativeElement & Partial<StoryAvatarFields>

export type StoryCreativeElementWithAvatar = StoryAvatarElementBase & {
  uniform?: StoryUniformColors
}

/** Largura de referência para tamanhos em px (fonte). */
export const STORY_REFERENCE_WIDTH = 420
/** Tamanhos base (px na referência 420) para figurinhas e emojis. */
export const STORY_STICKER_BASE_PX = 104
export const STORY_EMOJI_BASE_PX = 56

export const MAX_STORY_ELEMENTS = 40
export const MAX_STORY_ELEMENTS_JSON_CHARS = 32000

/* ------------------------------------------------------------------ */
/* Fontes, cores e fundos — identidade GoPlay                          */
/* ------------------------------------------------------------------ */

export interface StoryFontOption {
  id: string
  label: string
  css: string
}

export const STORY_TEXT_FONTS: StoryFontOption[] = [
  { id: "classic", label: "Clássica", css: "Inter, system-ui, sans-serif" },
  { id: "impact", label: "Impacto", css: "'Arial Black', 'Inter', sans-serif" },
  { id: "serif", label: "Serifada", css: "Georgia, 'Times New Roman', serif" },
  {
    id: "fun",
    label: "Divertida",
    css: "'Comic Sans MS', 'Segoe UI', cursive",
  },
  { id: "mono", label: "Mono", css: "'Courier New', ui-monospace, monospace" },
]

export const STORY_TEXT_COLORS: string[] = [
  "#ffffff",
  "#0f172a",
  "#fcd34d",
  "#c084fc",
  "#fb7185",
  "#38bdf8",
  "#34d399",
  "#fb923c",
]

export interface StoryBgOption {
  id: string
  label: string
  css: string | null
}

export const STORY_TEXT_BGS: StoryBgOption[] = [
  { id: "none", label: "Sem fundo", css: null },
  { id: "dark", label: "Escuro", css: "rgba(0,0,0,0.65)" },
  { id: "purple", label: "Roxo", css: "rgba(126,34,206,0.6)" },
  { id: "gold", label: "Dourado", css: "rgba(251,191,36,0.78)" },
  { id: "white", label: "Branco", css: "rgba(255,255,255,0.88)" },
  { id: "rose", label: "Rosa", css: "rgba(225,29,72,0.6)" },
]

/* ------------------------------------------------------------------ */
/* Fábricas de elementos                                               */
/* ------------------------------------------------------------------ */

/** Fábrica do elemento de foto (transformações padrão: centrado e íntegro). */
export function createPhotoElement(layerOrder: number): StoryCreativeElement {
  return {
    id: makeId(),
    type: "photo",
    x: 0.5,
    y: 0.5,
    rotationDeg: 0,
    scale: 1,
    layerOrder,
    content: "",
  }
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `el-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function createTextElement(
  content: string,
  layerOrder: number,
): StoryCreativeElement {
  return {
    id: makeId(),
    type: "text",
    x: 0.5,
    y: 0.5,
    rotationDeg: 0,
    scale: 1,
    layerOrder,
    content: content.trim() || "Seu texto",
    styles: {
      fontFamily: STORY_TEXT_FONTS[0].css,
      fontPx: 28,
      color: "#ffffff",
      bgColor: null,
      outlineColor: "rgba(0,0,0,0.55)",
      bold: true,
      italic: false,
      underline: false,
      align: "center",
    },
  }
}

export function createStickerElement(
  stickerId: string,
  layerOrder: number,
): StoryCreativeElement {
  return {
    id: makeId(),
    type: "sticker",
    x: 0.5,
    y: 0.42,
    rotationDeg: 0,
    scale: 1,
    layerOrder,
    content: stickerId,
  }
}

export function createEmojiElement(
  emoji: string,
  layerOrder: number,
): StoryCreativeElement {
  return {
    id: makeId(),
    type: "emoji",
    x: 0.5,
    y: 0.58,
    rotationDeg: 0,
    scale: 1,
    layerOrder,
    content: emoji,
  }
}

/** Fábrica do Motion Avatar (Etapa 1): centrado, escala 1, sem rotação. */
export function createAvatarElement(
  avatarId: string,
  animationId: string,
  assetSrc: string,
  fps: number,
  layerOrder: number,
  uniform?: StoryUniformColors,
): StoryCreativeElementWithAvatar {
  const el: StoryCreativeElementWithAvatar = {
    id: makeId(),
    type: "avatar",
    x: 0.5,
    y: 0.6,
    rotationDeg: 0,
    scale: 1,
    layerOrder,
    content: "",
    avatarId,
    animationId,
    assetSrc,
    fps,
    loop: true,
  }
  if (uniform) {
    el.uniform = uniform
  }
  return el
}

/* ------------------------------------------------------------------ */
/* Sanitização (idempotente) — usada antes do INSERT e ao ler o JSONB  */
/* ------------------------------------------------------------------ */

function clampNum(
  v: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof v === "number" ? v : Number(v)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function safeColor(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback
  const s = v.trim()
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s
  if (
    /^rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(\s*,\s*[\d.]+)?\s*\)$/.test(s)
  ) {
    return s
  }
  return fallback
}

function safeNullableColor(v: unknown): string | null {
  if (v === null || v === undefined) return null
  return safeColor(v, "rgba(0,0,0,0.65)")
}

function safeFontCss(v: unknown): string {
  if (typeof v === "string") {
    const found = STORY_TEXT_FONTS.find((f) => f.css === v)
    if (found) return found.css
  }
  return STORY_TEXT_FONTS[0].css
}

function safeAlign(v: unknown): StoryTextStyles["align"] {
  return v === "left" || v === "right" ? v : "center"
}

/**
 * Etapa 2A: valida o objeto uniform do elemento avatar. Cada peça aceita
 * apenas hex "#rrggbb" (ou "original"); peças inválidas voltam a "original".
 * Retorna undefined quando não há uniform válido (Stories antigos intactos).
 */
export function sanitizeUniform(raw: unknown): StoryUniformColors | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const r = raw as Record<string, unknown>
  const piece = (v: unknown): string => {
    if (typeof v === "string" && v === "original") return "original"
    if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim())) {
      return v.trim().toLowerCase()
    }
    return "original"
  }
  const shirt = piece(r.shirt)
  const shorts = piece(r.shorts)
  const socks = piece(r.socks)
  const anyCustom =
    shirt !== "original" || shorts !== "original" || socks !== "original"
  if (!anyCustom) return undefined
  return { shirt, shorts, socks }
}

function sanitizeStyles(raw: unknown): StoryTextStyles {
  const r = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}
  return {
    fontFamily: safeFontCss(r.fontFamily),
    fontPx: clampNum(r.fontPx, 10, 96, 28),
    color: safeColor(r.color, "#ffffff"),
    bgColor: safeNullableColor(r.bgColor),
    outlineColor: safeNullableColor(r.outlineColor),
    bold: r.bold !== false,
    italic: r.italic === true,
    underline: r.underline === true,
    align: safeAlign(r.align),
  }
}

/**
 * Valida e normaliza o payload de elementos (origem: formulário do autor ou
 * JSONB lido do banco). Retorna null quando não há elementos válidos.
 * Nunca lança — dados corrompidos são descartados elemento a elemento.
 */
export function sanitizeStoryElements(
  input: unknown,
): StoryCreativeElement[] | null {
  if (!Array.isArray(input)) return null

  const out: StoryCreativeElement[] = []
  for (const raw of input.slice(0, MAX_STORY_ELEMENTS)) {
    if (!raw || typeof raw !== "object") continue
    const r = raw as Record<string, unknown>
    if (
      r.type !== "text" &&
      r.type !== "sticker" &&
      r.type !== "emoji" &&
      r.type !== "photo" &&
      r.type !== "avatar"
    ) {
      continue
    }
    const type: StoryElementType = r.type
    if (type === "photo") {
      // Foto manipulada por gestos (padrão Instagram): apenas a transformação
      // é persistida — o conteúdo é a própria mídia do story, não um texto.
      // composed: a mídia publicada JÁ É o canvas 9:16 composto (0.0.1368) —
      // o visualizador não reaplica a transformação (evita deslocamento duplo).
      const photoRawId = typeof r.id === "string" ? r.id.slice(0, 64) : ""
      out.push({
        id: /^[A-Za-z0-9_-]+$/.test(photoRawId) ? photoRawId : makeId(),
        type: "photo",
        // x/y podem sair levemente do quadro (foto ampliada arrastada para fora
        // do enquadramento) — a margem -0.2..1.2 preserva o ajuste do autor.
        x: clampNum(r.x, -0.2, 1.2, 0.5),
        y: clampNum(r.y, -0.2, 1.2, 0.5),
        rotationDeg: clampNum(r.rotationDeg, -180, 180, 0),
        scale: clampNum(r.scale, 0.5, 4, 1),
        layerOrder: clampNum(r.layerOrder, 0, 100000, 0),
        content: "",
        composed: r.composed === true,
      })
      continue
    }
    const maxLen = type === "text" ? 120 : 16
    const content =
      typeof r.content === "string" ? r.content.slice(0, maxLen) : ""
    if (type === "text" && !content.trim()) continue
    // type="avatar" não usa content (o personagem vive em avatarId/assetSrc) —
    // exigir content aqui DESCARTAVA o Motion Avatar no publish e na leitura
    // do JSONB: o avatar inserido nunca saía na postagem (bug 0.0.1365).
    if (type !== "text" && type !== "avatar" && !content) continue

    const rawId = typeof r.id === "string" ? r.id.slice(0, 64) : ""
    // Tipo NOMEADO (não inline) — o formatador deste projeto colapsa
    // interseções inline e quebra o tsc (padrão conhecido do oxfmt).
    const el: StoryCreativeElementWithAvatar = {
      id: /^[A-Za-z0-9_-]+$/.test(rawId) ? rawId : makeId(),
      type,
      x: clampNum(r.x, 0, 1, 0.5),
      y: clampNum(r.y, 0, 1, 0.5),
      rotationDeg: clampNum(r.rotationDeg, -180, 180, 0),
      scale: clampNum(r.scale, 0.2, 4, 1),
      layerOrder: clampNum(r.layerOrder, 0, 100000, 0),
      content,
    }
    if (type === "text") {
      el.styles = sanitizeStyles(r.styles)
    }
    if (type === "avatar") {
      // Motion Avatar (Etapa 1): apenas ids + URL estática + playback. O
      // assetSrc aceita somente caminhos relativos do próprio app (/…, ./…,
      // import resolvido pelo bundler) ou https — nada de javascript:/data:.
      const avatarId =
        typeof r.avatarId === "string" ? r.avatarId.slice(0, 64) : ""
      const animationId =
        typeof r.animationId === "string" ? r.animationId.slice(0, 64) : ""
      const assetSrc =
        typeof r.assetSrc === "string" ? r.assetSrc.slice(0, 512) : ""
      const srcOk =
        assetSrc.startsWith("/") ||
        assetSrc.startsWith("./") ||
        assetSrc.startsWith("https://")
      if (!avatarId || !srcOk) continue
      el.avatarId = avatarId
      el.animationId = animationId
      el.assetSrc = assetSrc
      el.fps = clampNum(r.fps, 1, 30, 12)
      el.loop = r.loop !== false
      // Etapa 2A: cores do uniforme (opcional; hex validado). Ausente ou
      // inválido = personagem original da 0.0.1336, sem tocar em nada mais.
      const uniform = sanitizeUniform(r.uniform)
      if (uniform) {
        ;(el as StoryCreativeElementWithAvatar).uniform = uniform
      }
    }
    out.push(el)
  }

  if (out.length === 0) return null

  // PoC (Etapa 1): no máximo UM Motion Avatar por Story — excedentes são
  // descartados (o primeiro em ordem de camada permanece).
  let avatarSeen = false
  const limited: StoryCreativeElement[] = []
  for (const el of out) {
    if (el.type === "avatar") {
      if (avatarSeen) continue
      avatarSeen = true
    }
    limited.push(el)
  }

  limited.sort((a, b) => a.layerOrder - b.layerOrder)
  limited.forEach((el, i) => {
    el.layerOrder = i
  })

  let jsonLen = 0
  try {
    jsonLen = JSON.stringify(limited).length
  } catch {
    return null
  }
  if (jsonLen > MAX_STORY_ELEMENTS_JSON_CHARS) return null

  return limited
}
