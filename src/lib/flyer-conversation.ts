// FLYER CREATOR 2.0 — ETAPA A: interpretação conversacional da arte.
//
// A pessoa digita comandos em português ("aumente o nome dos times", "mude a
// data para domingo", "quero as cores roxo e dourado") e ESTE módulo os
// traduz em MUTAÇÕES estruturadas no FlyerArtSpec.
//
// REGRA CENTRAL: alterar SOMENTE o que foi pedido, preservando integralmente
// todo o restante do spec — a função nunca devolve um spec do zero; ela recebe
// o spec atual e devolve uma cópia com poucos campos mudados.
//
// Isto é um INTERPRETADOR DETERMINÍSTICO de regras (client-side, sem rede,
// sem LLM, sem geração de imagem por API, sem latência simulada): a mesma
// frase sempre produz a mesma mutação. A UI nunca afirma que aqui há
// inteligência artificial.
//
// Consumo real dos campos: a mutação usa apenas campos que o renderizador
// DESENHA de verdade (flyer-render.ts) — titleScale/badgeScale/emphasizedInfo
// para escala e destaque, palette para cores, layout/typography/treatments
// para estilo. A troca da IMAGEM de fundo não é fingida: o spec não carrega
// a foto (quem a detém é a UI, via designData) — o interpretador DEVOLVE a
// sugestão de acervo escolhida (stockImage) para a UI da Etapa B aplicar.

import {
  FLYER_STOCK_LIBRARY,
  stockImageUrl,
  stockItemForSport,
  type FlyerArtSpec,
} from "./flyer-types"
import { FLYER_STYLES, styleById } from "./flyer-styles"

// --- normalização -----------------------------------------------------------
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(normalize(w)))
}

// --- vocabulário: cores ------------------------------------------------------
interface ColorWordEntry {
  words: string[]
  hex: string
  label: string
}

/** Par cor-lêível (forma nomeada: o formatter achata tipos inline em linha
 * única e quebra o tsc — ver nota do formatter no topo do projeto). */
interface ColorPick {
  hex: string
  label: string
}

const COLOR_WORDS: ColorWordEntry[] = [
  { words: ["branco", "branca"], hex: "#ffffff", label: "branco" },
  { words: ["preto", "preta"], hex: "#111111", label: "preto" },
  { words: ["vermelho", "vermelha"], hex: "#ef4444", label: "vermelho" },
  { words: ["azul"], hex: "#3b82f6", label: "azul" },
  { words: ["verde"], hex: "#22c55e", label: "verde" },
  {
    words: ["amarelo", "amarela", "dourado", "dourada", "ouro", "gold"],
    hex: "#eab308",
    label: "dourado",
  },
  {
    words: ["roxo", "roxa", "violeta", "purple"],
    hex: "#a855f7",
    label: "roxo",
  },
  { words: ["rosa", "pink"], hex: "#ec4899", label: "rosa" },
  { words: ["laranja"], hex: "#f97316", label: "laranja" },
  { words: ["cinza"], hex: "#9ca3af", label: "cinza" },
  {
    words: ["ciano", "turquesa", "azul claro"],
    hex: "#22d3ee",
    label: "ciano",
  },
  { words: ["magenta", "fucsia"], hex: "#e879f9", label: "magenta" },
  {
    words: ["verde limao", "verde-limao", "verde limão", "verde-limão"],
    hex: "#a3e635",
    label: "verde-limão",
  },
  {
    words: ["vinho", "bordo", "marsala"],
    hex: "#7f1d1d",
    label: "vinho",
  },
  { words: ["marrom", "cafe"], hex: "#78350f", label: "marrom" },
]

function colorsIn(text: string): ColorPick[] {
  const t = normalize(text)
  const found: ColorPick[] = []
  for (const entry of COLOR_WORDS) {
    if (entry.words.some((w) => t.includes(normalize(w)))) {
      found.push({ hex: entry.hex, label: entry.label })
    }
  }
  // "verde limão" também casa o "verde" genérico: remove-o quando há composto
  const hasCompound = found.some((c) => c.label === "verde-limão")
  return hasCompound ? found.filter((c) => c.label !== "verde") : found
}

// --- vocabulário: vibe/estilo (mesmos conjuntos de flyer-generate.ts) --------
interface VibeEntry {
  words: string[]
  styles: string[]
  label: string
}

const VIBE_STYLES: VibeEntry[] = [
  {
    words: [
      "profissional",
      "serio",
      "institucional",
      "corporativo",
      "elegante",
      "premium",
      "sofisticado",
      "luxo",
    ],
    styles: ["noir-gold", "mono-tape", "ivory-minimal", "paper-press"],
    label: "visual mais profissional",
  },
  {
    words: ["moderno", "atual", "contemporaneo"],
    styles: ["stadium-flash", "cobalt-split", "neon-court", "spotlight-bolt"],
    label: "visual mais moderno",
  },
  {
    words: ["neon", "noturno", "noturna", "glow", "cyber"],
    styles: ["neon-court", "velvet-ring", "midnight-duel"],
    label: "clima neon noturno",
  },
  {
    words: [
      "agressivo",
      "agressiva",
      "bruto",
      "bruta",
      "impacto",
      "guerra",
      "batalha",
      "forte",
    ],
    styles: ["crimson-press", "slab-shock", "lime-riot", "spotlight-bolt"],
    label: "energia agressiva",
  },
  {
    words: [
      "limpo",
      "limpa",
      "minimalista",
      "minimal",
      "simples",
      "clean",
      "sobrio",
    ],
    styles: ["ivory-minimal", "paper-press", "mono-tape", "sage-sunday"],
    label: "visual mais limpo",
  },
  {
    words: ["quente", "verao", "praia", "sunset", "entardecer", "tropical"],
    styles: ["arena-sunset", "spotlight-bolt", "slab-shock"],
    label: "clima quente",
  },
  {
    words: ["frio", "gelo", "inverno", "aquatico", "congelante"],
    styles: ["stadium-flash", "cobalt-split", "midnight-duel"],
    label: "clima frio",
  },
]

// --- datas -------------------------------------------------------------------
const WEEK_DAYS: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  terca: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sabado: 6,
}

const MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
}

function mentionWeekDay(t: string): boolean {
  return Object.keys(WEEK_DAYS).some((name) =>
    new RegExp(`\\b${name}\\b`).test(t),
  )
}

/** "mude a data para domingo" → próxima ocorrência, em pt-BR longo. */
function nextWeekdayName(text: string): string | null {
  const t = normalize(text)
  for (const [name, target] of Object.entries(WEEK_DAYS)) {
    if (!new RegExp(`\\b${name}\\b`).exec(t)) continue
    const today = new Date()
    const delta = (target - today.getDay() + 7) % 7 || 7
    const d = new Date(today)
    d.setDate(today.getDate() + delta)
    return d.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    })
  }
  return null
}

/** "mude a data para 15/03" ou "dia 3 de março" → "dd/mm". */
function explicitDate(text: string): string | null {
  const m1 = /\b(\d{1,2})\s*[/.]\s*(\d{1,2})\b/.exec(text)
  if (m1) {
    const [, d, m] = m1
    return `${d.padStart(2, "0")}/${m.padStart(2, "0")}`
  }
  const t = normalize(text)
  for (const [name, num] of Object.entries(MONTHS)) {
    const re = new RegExp(`\\b(\\d{1,2})\\s+de\\s+${name}\\b`)
    const m2 = re.exec(t)
    if (m2) {
      return `${m2[1].padStart(2, "0")}/${String(num).padStart(2, "0")}`
    }
  }
  return null
}

/** "às 20h30", "às 20:30", "16h" — horário explícito. */
function extractTime(text: string): string | null {
  const m = /\b(\d{1,2})\s*[:h]\s*(\d{2})?\b/i.exec(text)
  if (!m) return null
  const h = Math.min(23, parseInt(m[1], 10))
  const min = m[2] ? Math.min(59, parseInt(m[2], 10)) : 0
  return `${String(h).padStart(2, "0")}h${
    min > 0 ? String(min).padStart(2, "0") : ""
  }`
}

/** "local: Ginásio Municipal", "no Ginásio Municipal", "em Estádio X". */
function extractLocation(text: string): string | null {
  const explicit = /\b(?:local|onde)\s*:\s*([^\n]+)/i.exec(text)
  if (explicit) {
    const phrase = explicit[1].trim().replace(/[.;,]+$/, "")
    if (phrase.length > 2) return phrase
  }
  const re =
    /\b(?:no|na|em|pelo|pela)\s+((?:[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wáéíóúâêôãõçü]*)[\w\sáéíóúâêôãõçü.,-]*)/
  const m = re.exec(text)
  if (!m) return null
  const phrase = m[1].trim()
  const cut = phrase.split(/\s+(?=(?:às|as|dia|com|para|contra|e)\b)/i)[0]
  return cut.length > 2 ? cut : null
}

// --- limites dos multiplicadores (iguais aos do renderizador) ----------------
const SCALE_MIN = 0.6
const SCALE_MAX = 2
const SCALE_STEP = 0.2

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function applyStyle(spec: FlyerArtSpec, styleId: string): boolean {
  const st = styleById(styleId)
  if (!st) return false
  spec.styleId = st.id
  spec.layout = st.layout
  spec.palette = { ...st.palette }
  spec.typography = { ...st.typography }
  spec.treatments = [...st.treatments]
  return true
}

// --- resultado ---------------------------------------------------------------
export interface FlyerConversationChange {
  /** rótulo HONESTO do que mudou — exibido na UI, nunca diz "IA" */
  label: string
}

/** Item de acervo sugerido pelo comando de fundo. A UI (Etapa B) aplica —
 * o spec não carrega a foto de fundo, e NADA é simulado aqui. */
export interface FlyerStockSuggestion {
  url: string
  label: string
}

export interface FlyerConversationResult {
  /** spec atualizado — cópia do atual com só os campos pedidos alterados */
  spec: FlyerArtSpec
  /** confirmações honestas, uma por alteração efetiva */
  changes: FlyerConversationChange[]
  /** quando nada foi entendido */
  notUnderstood: boolean
  /** orientação para a pessoa quando nada foi entendido */
  help: string | null
  /** acervo escolhido por comando de fundo — a UI aplica se quiser */
  stockImage: FlyerStockSuggestion | null
}

const HELP_TEXT =
  'Entendi comandos como: estilo ("moderno", "profissional", "agressivo"), ' +
  'cores ("roxo e dourado"), fundo de estádio, escudos em destaque, tamanho ' +
  'dos nomes dos times, data ("mude a data para domingo"), horário ' +
  '("trocque o horário para 16h"), local ("local: Ginásio Municipal") e ' +
  'destaque ("Deixe o horário mais destacado").'

// --- interpretador principal -------------------------------------------------
export function interpretFlyerCommand(
  message: string,
  current: FlyerArtSpec,
): FlyerConversationResult {
  const text = message.trim()
  const spec: FlyerArtSpec = { ...current }
  const changes: FlyerConversationChange[] = []
  const push = (label: string) => changes.push({ label })
  const t = normalize(text)
  let stockImage: FlyerStockSuggestion | null = null

  if (text.length === 0) {
    return { spec, changes, notUnderstood: true, help: HELP_TEXT, stockImage }
  }

  // 1) DATA — "mude a data para domingo", "data 15/03", "dia 3 de março" -----
  const mentionsDate =
    /\bdata\b/.test(t) || /\bdia\b/.test(t) || mentionWeekDay(t)
  const wantsDateEmphasis =
    /\bdata\b/.test(t) && /\b(destac|realc|maior)/.test(t)
  if (mentionsDate && !wantsDateEmphasis) {
    const day = explicitDate(text) ?? nextWeekdayName(text)
    if (day) {
      spec.date = day
      push(`Data alterada para ${day}`)
    }
  }

  // 2) HORÁRIO — "trocque o horário para 16h", "às 20h30" --------------------
  const wantsTimeEmphasis =
    /\bhora(rio)?\b/.test(t) && /\b(destac|realc|maior)/.test(t)
  const mentionsTime =
    (/\bhora(rio)?\b/.test(t) || /(?:as|às)\s*\d/.test(t)) && !wantsTimeEmphasis
  if (mentionsTime) {
    const time = extractTime(text)
    if (time) {
      spec.time = time
      push(`Horário alterado para ${time}`)
    }
  }

  // 3) LOCAL — "local: Ginásio Municipal", "no Ginásio Municipal" ------------
  const wantsLocationEmphasis =
    /\blocal\b/.test(t) && /\b(destac|realc|maior)/.test(t)
  const mentionsLocation =
    (/\blocal\b|\bonde\b/.test(t) ||
      /\b(?:no|na|em)\s+(?:o\s+)?(?:estadio|ginasio|arena|quadra|campo)\b/.test(
        t,
      )) &&
    !wantsLocationEmphasis
  if (mentionsLocation) {
    const location = extractLocation(text)
    if (location) {
      spec.location = location
      push(`Local alterado para ${location}`)
    }
  }

  // 4) ESCALA DOS NOMES — "Aumente o nome dos times" -------------------------
  const mentionsNames = /\b(nome|nomes)\b/.test(t) && /\btimes?\b/.test(t)
  const mentionsResize =
    /\b(aumente|aumentar|maior|diminua|diminuir|menor)/.test(t)
  if (mentionsNames && mentionsResize) {
    const down = /\b(diminua|diminuir|menor)/.test(t)
    const cur = spec.titleScale ?? 1
    const next = clamp(
      down ? cur - SCALE_STEP : cur + SCALE_STEP,
      SCALE_MIN,
      SCALE_MAX,
    )
    if (next !== cur) {
      spec.titleScale = next
      push(
        down
          ? `Nome dos times reduzido (${next.toFixed(1)}x)`
          : `Nome dos times ampliado (${next.toFixed(1)}x)`,
      )
    } else {
      push(
        down
          ? "Nome dos times já está no mínimo"
          : "Nome dos times já está no máximo",
      )
    }
  }

  // 5) DESTAQUE de data/horário/local — "Deixe o horário mais destacado" -----
  if (wantsTimeEmphasis) {
    const currentEmphasis = spec.emphasizedInfo ?? []
    if (!currentEmphasis.includes("time")) {
      spec.emphasizedInfo = [...currentEmphasis, "time"]
      push("Horário destacado (maior e na cor de destaque)")
    } else {
      push("Horário já estava destacado")
    }
  }
  if (wantsDateEmphasis) {
    const currentEmphasis = spec.emphasizedInfo ?? []
    if (!currentEmphasis.includes("date")) {
      spec.emphasizedInfo = [...currentEmphasis, "date"]
      push("Data destacada (maior e na cor de destaque)")
    } else {
      push("Data já estava destacada")
    }
  }
  if (wantsLocationEmphasis) {
    const currentEmphasis = spec.emphasizedInfo ?? []
    if (!currentEmphasis.includes("location")) {
      spec.emphasizedInfo = [...currentEmphasis, "location"]
      push("Local destacado (maior e na cor de destaque)")
    } else {
      push("Local já estava destacado")
    }
  }

  // 6) ESCUDOS — "Coloque os dois escudos em destaque" -----------------------
  const mentionsBadge = /\bescudos?\b/.test(t)
  if (mentionsBadge && /\b(destac|realc|maior)/.test(t)) {
    const cur = spec.badgeScale ?? 1
    const next = clamp(cur + SCALE_STEP * 2, SCALE_MIN, SCALE_MAX)
    if (next !== cur) {
      spec.badgeScale = next
      push("Escudos em destaque (maiores na arte)")
    } else {
      push("Escudos já estão no tamanho máximo")
    }
  }

  // 7) FUNDO — "Utilize fundo de estádio à noite" ----------------------------
  const wantsBackground = /\bfundo\b|\bimagem\b/.test(t)
  const mentionsStadium = hasAny(t, ["estadio", "arena"])
  const mentionsNight = hasAny(t, ["noite", "noturno", "noturna"])
  const keepEverything =
    /\b(mantenha|mantem|mantendo)\b/.test(t) &&
    /\b(tudo|resto|demais)\b/.test(t)
  if (
    wantsBackground &&
    (mentionsStadium || mentionsNight) &&
    !keepEverything
  ) {
    // escolha determinística: item de acervo pela modalidade citada; sem
    // modalidade, o item genérico "Esportes" — a MESMA fonte do gerador
    const stock =
      stockItemForSport(text) ??
      FLYER_STOCK_LIBRARY.find((i) => i.label === "Acervo — Esportes") ??
      null
    if (stock) {
      stockImage = { url: stockImageUrl(stock), label: stock.label }
      push(`Fundo escolhido do acervo: ${stock.label}`)
      if (mentionsNight && spec.styleId !== "neon-court") {
        if (applyStyle(spec, "neon-court")) {
          push("Clima noturno aplicado ao estilo")
        }
      }
    }
  }

  // 8) CORES — "Quero as cores roxo e dourado", "cores verde e branco" ------
  const colors = colorsIn(text)
  const mentionsColors = /\bcor(es)?\b|\bpaleta\b/.test(t) || colors.length > 0
  if (mentionsColors && colors.length > 0 && !keepEverything) {
    const mentionsBg = /\bfundo\b/.test(t)
    const mentionsText = /\b(texto|textos|letra|letras|nome|nomes)\b/.test(t)
    if (mentionsBg) {
      spec.palette = { ...spec.palette, bg: colors[0].hex }
      push(`Cor de fundo alterada para ${colors[0].label}`)
    } else if (mentionsText) {
      spec.palette = { ...spec.palette, text: colors[colors.length - 1].hex }
      push(`Cor dos textos alterada para ${colors[colors.length - 1].label}`)
    } else if (colors.length >= 2) {
      spec.palette = {
        ...spec.palette,
        accent: colors[0].hex,
        accentSoft: colors[1].hex,
      }
      push(
        `Cores de destaque alteradas para ${colors[0].label} e ${colors[1].label}`,
      )
    } else {
      spec.palette = { ...spec.palette, accent: colors[0].hex }
      push(`Cor de destaque alterada para ${colors[0].label}`)
    }
  }

  // 9) ESTILO/VIBE — "moderno", "profissional", "mais agressivo", "sóbrio" --
  // (depois das cores: "cores roxo e dourado" não deve ser lido como vibe)
  if (!keepEverything) {
    for (const vibe of VIBE_STYLES) {
      if (!hasAny(t, vibe.words)) continue
      const candidate =
        vibe.styles.find((id) => id !== spec.styleId && styleById(id)) ??
        vibe.styles.find((id) => styleById(id))
      if (candidate && applyStyle(spec, candidate)) {
        const st = styleById(candidate)
        push(`Estilo alterado para ${st?.name ?? candidate} (${vibe.label})`)
      } else {
        push(`Estilo já está com ${vibe.label} — mantido`)
      }
      break
    }
  }

  // 10) "Mantenha tudo e altere somente o fundo" — conservador, honesto -------
  if (keepEverything) {
    push("Demais elementos preservados — só o fundo foi considerado")
  }

  const touched = changes.length > 0
  if (!touched) {
    // honestidade: nada entendido → devolve o spec ATUAL intacto + ajuda
    return {
      spec: { ...current },
      changes: [],
      notUnderstood: true,
      help: HELP_TEXT,
      stockImage,
    }
  }
  return { spec, changes, notUnderstood: false, help: null, stockImage }
}

// --- helpers de consulta (para a UI da Etapa B) ------------------------------
/** Opção de estilo para a UI (forma nomeada: o formatter achata tipos inline
 * de linha única e quebra o tsc). */
export interface FlyerStyleOption {
  id: string
  name: string
}

/** Opções de estilo válidas — reexport fino para a UI não importar o catálogo. */
export function flyerStyleOptions(): FlyerStyleOption[] {
  return FLYER_STYLES.map((s) => ({ id: s.id, name: s.name }))
}

/** Nome do estilo atual, para o chat citar o que está aplicado. */
export function currentStyleName(spec: FlyerArtSpec): string {
  return styleById(spec.styleId)?.name ?? spec.styleId
}
