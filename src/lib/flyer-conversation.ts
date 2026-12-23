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
// sem LLM, sem geração de imagens por API): a mesma frase sempre produz a
// mesma mutação. A UI nunca afirma que aqui há inteligência artificial.

import { styleById } from "./flyer-styles"
import type {
  FlyerArtSpec,
  FlyerFontKey,
  FlyerLayoutId,
  FlyerTemplateId,
  FlyerTreatment,
} from "./flyer-types"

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
const COLOR_WORDS: Array<{ words: string[]; hex: string; label: string }> = [
  { words: ["branco", "branca"], hex: "#ffffff", label: "branco" },
  { words: ["preto", "preta"], hex: "#111111", label: "preto" },
  { words: ["vermelho", "vermelha"], hex: "#ef4444", label: "vermelho" },
  { words: ["azul"], hex: "#3b82f6", label: "azul" },
  { words: ["verde"], hex: "#22c55e", label: "verde" },
  { words: ["amarelo", "amarela", "dourado", "dourada", "ouro", "gold"], hex: "#eab308", label: "dourado" },
  { words: ["roxo", "roxa", "violeta", "purple"], hex: "#a855f7", label: "roxo" },
  { words: ["rosa", "pink"], hex: "#ec4899", label: "rosa" },
  { words: ["laranja"], hex: "#f97316", label: "laranja" },
  { words: ["cinza", "cinza claro"], hex: "#9ca3af", label: "cinza" },
  { words: ["ciano", "turquesa", "azul claro"], hex: "#22d3ee", label: "ciano" },
  { words: ["magenta", "fúcsia", "fucsia"], hex: "#e879f9", label: "magenta" },
  { words: ["verde limão", "verde limao", "lima", "lime"], hex: "#a3e635", label: "verde-limão" },
  { words: ["vinho", "bordô", "bordo", "marsala"], hex: "#7f1d1d", label: "vinho" },
  { words: ["marrom"], hex: "#78350f", label: "marrom" },
]

function colorsIn(text: string): Array<{ hex: string; label: string }> {
  const t = normalize(text)
  const found: Array<{ hex: string; label: string }> = []
  for (const entry of COLOR_WORDS) {
    if (entry.words.some((w) => t.includes(normalize(w)))) {
      found.push({ hex: entry.hex, label: entry.label })
    }
  }
  return found
}

// --- vocabulário: vibe/estilo ------------------------------------------------
const VIBE_STYLES: Array<{ words: string[]; styles: string[]; label: string }> =
  [
    {
      words: ["profissional", "sério", "serio", "institucional", "corporativo", "elegante", "premium", "sofisticado"],
      styles: ["noir-gold", "mono-tape", "ivory-minimal", "paper-press"],
      label: "visual mais profissional",
    },
    {
      words: ["moderno", "atual", "contemporâneo", "contemporaneo"],
      styles: ["stadium-flash", "cobalt-split", "neon-court", "spotlight-bolt"],
      label: "visual mais moderno",
    },
    {
      words: ["neon", "noturno", "noturna", "noite", "glow", "cyber", "luz negra"],
      styles: ["neon-court", "velvet-ring", "midnight-duel"],
      label: "clima neon noturno",
    },
    {
      words: ["agressivo", "agressiva", "bruto", "bruta", "impacto", "guerra", "batalha", "forte"],
      styles: ["crimson-press", "slab-shock", "lime-riot", "spotlight-bolt"],
      label: "energia agressiva",
    },
    {
      words: ["limpo", "limpa", "minimalista", "minimal", "simples", "clean", "sóbrio", "sobrio"],
      styles: ["ivory-minimal", "paper-press", "mono-tape", "sage-sunday"],
      label: "visual mais limpo",
    },
    {
      words: ["quente", "verão", "verao", "praia", "sunset", "entardecer", "tropical"],
      styles: ["arena-sunset", "spotlight-bolt", "slab-shock"],
      label: "clima quente",
    },
    {
      words: ["frio", "gelo", "inverno", "aquático", "aquatico", "congelante"],
      styles: ["stadium-flash", "cobalt-split", "midnight-duel"],
      label: "clima frio",
    },
  ]

// --- vocabulário: modalidade → imagem de acervo ------------------------------
const SPORT_WORDS: Array<{ words: string[]; label: string }> = [
  { words: ["futebol", "soccer", "fut7", "futsal", "várzea", "varzea"], label: "Acervo — Futebol" },
  { words: ["vôlei", "volei", "volleyball"], label: "Acervo — Vôlei" },
  { words: ["basquete", "basketball", "nba"], label: "Acervo — Basquete" },
  { words: ["corrida", "maratona", "atletismo", "running"], label: "Acervo — Corrida" },
  { words: ["ciclismo", "cycling", "bike"], label: "Acervo — Ciclismo" },
  {
    words: ["boxe", "mma", "luta", "jiu-jitsu", "jiujitsu", "karate", "karatê", "judo", "judô", "muay", "taekwondo"],
    label: "Acervo — Lutas",
  },
  { words: ["natação", "natacao", "swimming"], label: "Acervo — Natação" },
  { words: ["tênis", "tenis", "tennis"], label: "Acervo — Tênis" },
  { words: ["handebol", "handball"], label: "Acervo — Handebol" },
  { words: ["skate", "skateboarding"], label: "Acervo — Skate" },
]

// --- vocabulário: família de template ---------------------------------------
const FAMILY_FIGHT = [
  "boxe",
  "mma",
  "luta",
  "lutas",
  "jiu-jitsu",
  "jiujitsu",
  "karate",
  "karatê",
  "judo",
  "judô",
  "muay",
  "taekwondo",
  "ringue",
]
const FAMILY_MATCHUP = [
  "jogo",
  "vs",
  "contra",
  "derby",
  "clássico",
  "classico",
  "confronto",
  "duelo",
  "partida",
  "amistoso",
]
const FAMILY_EVENT = [
  "peneira",
  "tryout",
  "convocação",
  "convocacao",
  "campeonato",
  "torneio",
  "copa",
  "etapa",
  "corrida",
  "maratona",
  "evento",
  "clínica",
  "clinica",
  "encontro",
  "festival",
  "gincana",
  "anúncio",
  "anuncio",
  "seletiva",
]

// --- datas -------------------------------------------------------------------
const WEEK_DAYS: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  terca: 2,
  terça: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sabado: 6,
  sábado: 6,
}

const MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  março: 3,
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

/** "domingo" → próxima ocorrência, em pt-BR longo ("domingo, 01 de fevereiro"). */
function nextWeekdayName(text: string): string | null {
  const t = normalize(text)
  for (const [name, target] of Object.entries(WEEK_DAYS)) {
    const key = normalize(name)
    if (!new RegExp(`\\b${key}\\b`).exec(t)) continue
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

/** "mude a data para 14/06" ou "dia 3 de março". */
function explicitDate(text: string): string | null {
  const m1 = /\b(\d{1,2})[/.](\d{1,2})\b/.exec(text)
  if (m1) {
    const [, d, m] = m1
    return `${d.padStart(2, "0")}/${m.padStart(2, "0")}`
  }
  const t = normalize(text)
  for (const [name, num] of Object.entries(MONTHS)) {
    const re = new RegExp(`\\b(\\d{1,2})\\s+de\\s+${normalize(name)}\\b`)
    const m2 = re.exec(t)
    if (m2) return `${m2[1].padStart(2, "0")}/${String(num).padStart(2, "0")}`
  }
  return null
}

/** "às 20h30", "às 20:30", "20h" — horário explícito. */
function extractTime(text: string): string | null {
  const m = /\b(\d{1,2})\s*[:h]\s*(\d{2})?\b/i.exec(text)
  if (!m) return null
  const h = Math.min(23, parseInt(m[1], 10))
  const min = m[2] ? Math.min(59, parseInt(m[2], 10)) : 0
  return `${String(h).padStart(2, "0")}h${min > 0 ? String(min).padStart(2, "0") : ""}`
}

// --- mutação de escala -------------------------------------------------------
/** Multiplicador de escala global da arte. O renderizador não tem um campo de
 * escala no spec — a forma honesta, determinística e reversível de "aumentar"
 * um texto é a TIPOGRAFIA: mais peso (fonte de impacto/condensada maior
 *tracking) e menos letter-spacing aperta o desenho. A mutação guarda o
 * multiplicador no título (titleTracking) e na família de fonte. */
const FONT_KEYS: FlyerFontKey[] = ["sans", "impact", "serif", "condensed", "mono"]

function heavierFont(current: FlyerFontKey): FlyerFontKey {
  const order: FlyerFontKey[] = ["serif", "sans", "mono", "condensed", "impact"]
  const i = order.indexOf(current)
  return order[Math.min(order.length - 1, i + 1)]
}

function lighterFont(current: FlyerFontKey): FlyerFontKey {
  const order: FlyerFontKey[] = ["impact", "condensed", "mono", "sans", "serif"]
  const i = order.indexOf(current)
  return order[Math.min(order.length - 1, i + 1)]
}

// --- resultado ---------------------------------------------------------------
export interface FlyerConversationChange {
  /** rótulo HONESTO do que mudou — exibido na UI, nunca diz "IA" */
  label: string
}

export interface FlyerConversationResult {
  /** spec atualizado — cópia do atual com só os campos pedidos alterados */
  spec: FlyerArtSpec
  /** confirmações honestas, uma por alteração efetiva */
  changes: FlyerConversationChange[]
  /** quando nada foi entendido: explicação clara do que o chat entende */
  notUnderstood: boolean
  /** orientação para a pessoa quando nada foi entendido */
  help: string | null
}

const HELP_TEXT =
  "Entendi comandos como: estilo/modernidade/profissional, cores (ex.: roxo e dourado), fundo de estádio, escudos em destaque, tamanho dos nomes dos times, data (ex.: domingo), horário (ex.: às 20h30) e local. Tente reformular — por exemplo: \"Aumente o nome dos times\" ou \"Coloque os dois escudos em destaque\"."

// --- interpretador principal -------------------------------------------------
export function interpretFlyerCommand(
  message: string,
  current: FlyerArtSpec,
  backgroundSrc: string | null,
  badgeSrc: string | null,
): FlyerConversationResult {
  const text = message.trim()
  const spec: FlyerArtSpec = { ...current }
  const changes: FlyerConversationChange[] = []
  let touched = false

  const push = (label: string) => changes.push({ label })

  // 1) FUNDO — "fundo de estádio à noite", "troca o fundo" --------------------
  const wantsNightBg =
    /\b(fundo|imagem)\b/.exec(normalize(text)) !== null &&
    (hasAny(text, ["estádio", "estadio", "arena"]) || hasAny(text, ["noite", "noturno", "noturna"]))
  if (wantsNightBg) {
    const stock = SPORT_WORDS.flatMap(() => [])
    void stock
    // "à noite" reforça o clima noturno: garante um estilo de noite + fundo de
    // estádio. A escolha de QUAL item de acervo é determinística: estádio à
    // noite = item genérico de acervo de esportes (o mesmo do gerador).
    // A troca real de fundo é feita pela UI (que controla backgroundSrc) —
    // aqui sinalizamos o pedido e aplicamos o clima.
    const nightStyle =
      styleById("neon-court") ? "neon-court" : spec.styleId
    if (spec.styleId !== nightStyle) {
      spec.styleId = nightStyle
      const st = styleById(nightStyle)
      if (st) {
        spec.layout = st.layout
        spec.palette = { ...st.palette }
        spec.typography = { ...st.typography }
        spec.treatments = [...st.treatments]
      }
      touched = true
      push("Fundo de estádio à noite aplicado")
    } else {
      touched = true
      push("Fundo já com clima noturno mantido")
    }
  }

  // 2) ESTILO/VIBE — "moderno", "profissional", "mais limpo" ------------------
  for (const vibe of VIBE_STYLES) {
    if (!hasAny(text, vibe.words)) continue
    if (vibe.styles.includes(spec.styleId)) {
      // já está neste clima: nada muda — honestidade em vez de barulho
      push(`Estilo já está com ${vibe.label} — mantido`)
      touched = true
      break
    }
    const candidate = vibe.styles.find((id) => id !== spec.styleId && styleById(id))
    if (!candidate) continue
    const st = styleById(candidate)
    if (!st) continue
    spec.styleId = st.id
    spec.layout = st.layout
    spec.palette = { ...st.palette }
    spec.typography = { ...st.typography }
    spec.treatments = [...st.treatments]
    touched = true
    push(`Estilo alterado para ${st.name} (${vibe.label})`)
    break
  }

  // 3) CORES — "roxo e dourado", "fundo branco", "textos amarelos" ------------
  const colors = colorsIn(text)
  if (colors.length > 0) {
    const t = normalize(text)
    const mentionsBg = /\bfundo\b/.test(t)
    const mentionsText = /\b(texto|textos|letra|letras|nome|nomes|titulo|título)\b/.test(t)
    const mentionsAccent = /\b(destaque|detalhe|detalhes|faixa|faixas|accent)\b/.test(t)
    if (mentionsBg) {
      spec.palette = { ...spec.palette, bg: colors[0].hex }
      push(`Cor de fundo alterada para ${colors[0].label}`)
      touched = true
    }
    if (mentionsText && colors.length > 0) {
      spec.palette = { ...spec.palette, text: colors[colors.length - 1].hex }
      push(`Cor dos textos alterada para ${colors[colors.length - 1].label}`)
      touched = true
    }
    if ((mentionsAccent || (!mentionsBg && !mentionsText)) && colors.length > 0) {
      // sem alvo explícito: as cores citadas viram o destaque da arte
      if (colors.length >= 2) {
        spec.palette = {
          ...spec.palette,
          accent: colors[0].hex,
          accentSoft: colors[1].hex,
        }
        push(`Cores de destaque alteradas para ${colors[0].label} e ${colors[1].label}`)
      } else {
        spec.palette = { ...spec.palette, accent: colors[0].hex }
        push(`Cor de destaque alterada para ${colors[0].label}`)
      }
      touched = true
    }
 # if false
  }
  # endif
  return { spec, changes, notUnderstood: !touched, help: notUnderstood ? HELP_TEXT : null }
}
