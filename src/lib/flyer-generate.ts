// FLYER CREATOR 2.0 — gerador por descrição.
//
// A pessoa DESCREVE o que quer (ex.: "peneira sub-17 sábado às 14h, vibe
// agressiva") e o Goplay COMPÕE a arte: família de template, estilo visual,
// paleta, tipografia e layout são escolhidos a partir de palavras-chave da
// descrição, com variação determinística entre gerações.
//
// Isto é um MOTOR DE COMPOSIÇÃO GRÁFICA (client-side, determinístico) — não é
// geração de IA. A UI chama a função de "Gerar arte" / "Criar com descrição"
// e nunca afirma que a arte foi gerada por inteligência artificial.

import {
  stockImageUrl,
  stockItemForSport,
  type FlyerData,
  type FlyerTemplateId,
  type StockItem,
} from "./flyer-types"
import { styleById } from "./flyer-styles"

export interface FlyerGeneration {
  templateId: FlyerTemplateId
  styleId: string
  data: FlyerData
  stockImage: string | null
  /** rótulo de proveniência (só para a UI, nunca entra na arte) */
  stockLabel: string | null
  /** resumo curto do que foi reconhecido na descrição — exibido na UI */
  notes: string[]
}

export interface VibeMatch {
  label: string
  styles: string[]
}

export interface ExtractedTeams {
  a: string
  b: string
}

export interface GenerateOptions {
  /** variação: muda o estilo entre gerações mesmo com a mesma descrição */
  variation: number
  /** estilo a evitar na variação (o anterior), para trocar de cara */
  avoidStyleId?: string | null
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(normalize(w)))
}

// --- vocabulário: família de template --------------------------------------
const FAMILY_MATCHUP = [
  "jogo",
  "vs",
  "contra",
  "derby",
  "classico",
  "clássico",
  "confronto",
  "duelo",
  "partida",
  "amistoso",
]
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
  "valente",
  "ringue",
]
const FAMILY_EVENT = [
  "peneira",
  "tryout",
  "convocacao",
  "convocação",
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
  "anuncio",
  "anúncio",
  "resultado",
  "inscricoes",
  "inscrições",
  "treino aberto",
  "seletiva",
]

function familyFor(text: string): FlyerTemplateId {
  if (hasAny(text, FAMILY_FIGHT)) return "fight"
  if (hasAny(text, FAMILY_EVENT)) return "event"
  if (hasAny(text, FAMILY_MATCHUP)) return "matchup"
  // padrão sensato: se a pessoa citou dois nomes próprios, é confronto;
  // senão, evento. Heurística simples: palavras capitalizadas no original.
  const capitalized = text
    .split(/\s+/)
    .filter((w) => /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(w))
  return capitalized.length >= 2 ? "matchup" : "event"
}

// --- vocabulário: vibe → conjuntos de estilos -------------------------------
// Cada vibe lista ids de FLYER_STYLES coerentes com ela.
const VIBES: Array<{
  id: string
  label: string
  words: string[]
  styles: string[]
}> = [
  {
    id: "agressivo",
    label: "energia agressiva",
    words: [
      "agressiva",
      "agressivo",
      "bruta",
      "brutal",
      "guerra",
      "batalha",
      "raiz",
      "impacto",
      "choque",
      "força",
      "forca",
      "panico",
      "pânico",
    ],
    styles: ["crimson-press", "slab-shock", "lime-riot", "spotlight-bolt"],
  },
  {
    id: "premium",
    label: "clima premium",
    words: [
      "premium",
      "luxo",
      "elegante",
      "elegancia",
      "elegância",
      "sofisticado",
      "sofisticada",
      "gala",
      "premiacao",
      "premiação",
      "homenagem",
      "especial",
    ],
    styles: ["noir-gold", "velvet-ring", "mono-tape", "ivory-minimal"],
  },
  {
    id: "neon",
    label: "noite neon",
    words: [
      "neon",
      "noite",
      "noturno",
      "noturna",
      "festa",
      "glow",
      "luz negra",
      "cyber",
    ],
    styles: ["neon-court", "midnight-duel", "velvet-ring", "arena-sunset"],
  },
  {
    id: "limpo",
    label: "visual limpo",
    words: [
      "limpo",
      "limpa",
      "minimalista",
      "minimal",
      "simples",
      "sóbrio",
      "sobrio",
      "clean",
      "serio",
      "sério",
      "institucional",
    ],
    styles: ["ivory-minimal", "paper-press", "mono-tape", "sage-sunday"],
  },
  {
    id: "quente",
    label: "clima quente",
    words: [
      "quente",
      "sol",
      "verao",
      "verão",
      "praia",
      "sunset",
      "entardecer",
      "tropical",
    ],
    styles: ["arena-sunset", "spotlight-bolt", "slab-shock"],
  },
  {
    id: "frio",
    label: "clima frio",
    words: [
      "frio",
      "gelo",
      "inverno",
      "azul",
      "congelante",
      "aquatico",
      "aquático",
    ],
    styles: ["stadium-flash", "cobalt-split", "midnight-duel"],
  },
]

const DEFAULT_VIBE_STYLES = [
  "spotlight-bolt",
  "cobalt-split",
  "stadium-flash",
  "mono-tape",
  "sage-sunday",
  "noir-gold",
  "arena-sunset",
  "neon-court",
]

function vibeFor(text: string): VibeMatch {
  for (const vibe of VIBES) {
    if (hasAny(text, vibe.words)) {
      return { label: vibe.label, styles: vibe.styles }
    }
  }
  return { label: "equilibrada", styles: DEFAULT_VIBE_STYLES }
}

// --- extração de dados da descrição -----------------------------------------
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

function nextWeekdayName(text: string): string | null {
  const t = normalize(text)
  for (const [name, target] of Object.entries(WEEK_DAYS)) {
    const key = normalize(name)
    const re = new RegExp(`\\b${key}\\b`)
    const match = re.exec(t)
    if (!match) continue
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

function explicitDate(text: string): string | null {
  // dd/mm ou dd de <mês>
  const m1 = /\b(\d{1,2})[/.](\d{1,2})\b/.exec(text)
  if (m1) {
    const [, d, m] = m1
    return `${d.padStart(2, "0")}/${m.padStart(2, "0")}`
  }
  const t = normalize(text)
  for (const [name, num] of Object.entries(MONTHS)) {
    const key = normalize(name)
    const re = new RegExp(`\\b(\\d{1,2})\\s+de\\s+${key}\\b`)
    const m2 = re.exec(t)
    if (m2) {
      return `${m2[1].padStart(2, "0")}/${String(num).padStart(2, "0")}`
    }
  }
  return null
}

function extractTime(text: string): string | null {
  const m = /\b(\d{1,2})\s*[:hH]\s*(\d{2})?\b/.exec(text)
  if (!m) return null
  const h = Math.min(23, parseInt(m[1], 10))
  const min = m[2] ? Math.min(59, parseInt(m[2], 10)) : 0
  return `${String(h).padStart(2, "0")}h${
    min > 0 ? String(min).padStart(2, "0") : ""
  }`
}

function extractLocation(text: string): string | null {
  const re =
    /\b(?:no|na|em|pelo|pela)\s+((?:[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wáéíóúâêôãõçü]*)[\w\sáéíóúâêôãõçü.,-]*)/
  const m = re.exec(text)
  if (!m) return null
  const phrase = m[1].trim()
  // corta em conectivos que marcam o fim do lugar
  const cut = phrase.split(/\s+(?=(?:às|as|dia|com|para|contra|e|no|na)\b)/i)[0]
  return cut.length > 2 ? cut : null
}

function extractCategory(text: string): string | null {
  const m =
    /\b(sub[-\s]?\d{2}|sub\s*\d{2}|serie\s+[a-z]|série\s+[a-z]|categoria\s+[\w-]+)\b/i.exec(
      text,
    )
  return m ? m[1].toUpperCase() : null
}

function extractTitle(text: string, templateId: FlyerTemplateId): string {
  const t = normalize(text)
  const patterns: Array<[RegExp, FlyerTemplateId[]]> = [
    [/peneira|tryout|seletiva/, ["event"]],
    [/convocacao|convocação/, ["event"]],
    [/campeonato|torneio|copa|etapa/, ["event"]],
    [/corrida|maratona|prova/, ["event"]],
    [/clinica|clínica|workshop|encontro/, ["event"]],
    [/anuncio|anúncio|resultado/, ["event"]],
  ]
  for (const [re, ids] of patterns) {
    if (ids.includes(templateId) && re.test(t)) {
      const m = re.exec(t)
      if (m) {
        // capitaliza a palavra-chave encontrada como núcleo do título
        const word = m[0]
        return word.charAt(0).toUpperCase() + word.slice(1)
      }
    }
  }
  if (templateId === "fight") return "Fight Night"
  if (templateId === "matchup") return "Match Day"
  return "Evento Esportivo"
}

/** Extrai nomes de times/lutadores citados em maiúsculas ou com "vs"/"x"/"contra". */
function extractTeams(text: string): ExtractedTeams | null {
  const vs =
    /\b([\wáéíóúâêôãõçü.]+(?:\s+[\wáéíóúâêôãõçü.]+){0,2})\s+(?:vs|x|contra)\s+([\wáéíóúâêôãõçü.]+(?:\s+[\wáéíóúâêôãõçü.]+){0,2})\b/i.exec(
      text,
    )
  if (!vs) return null
  const a = vs[1].trim()
  const b = vs[2].trim()
  if (a.length < 2 || b.length < 2) return null
  return { a, b }
}

// --- escolha de estilo (variação determinística) ---------------------------
function pickStyle(
  candidates: string[],
  variation: number,
  avoidStyleId?: string | null,
): string {
  const valid = candidates.filter((id) => styleById(id))
  const pool = valid.length > 0 ? valid : DEFAULT_VIBE_STYLES
  let filtered = pool.filter((id) => id !== avoidStyleId)
  if (filtered.length === 0) filtered = pool
  const index = Math.abs(variation) % filtered.length
  return filtered[index]
}

// --- gerador principal ------------------------------------------------------
export function generateFromDescription(
  description: string,
  options: GenerateOptions,
): FlyerGeneration {
  const text = description.trim()
  const notes: string[] = []
  const templateId = familyFor(text)
  const vibe = vibeFor(text)
  const styleId = pickStyle(
    vibe.styles,
    options.variation,
    options.avoidStyleId,
  )
  if (vibe.label !== "equilibrada") notes.push(`clima: ${vibe.label}`)
  const style = styleById(styleId)
  if (style) notes.push(`estilo: ${style.name}`)

  const data: FlyerData = {
    title: "",
    teamA: "",
    teamB: "",
    date: "",
    time: "",
    location: "",
    category: "",
    kicker: "",
  }
  let stock: StockItem | null = null

  const teams = extractTeams(text)
  if (templateId === "matchup") {
    if (teams) {
      data.teamA = teams.a
      data.teamB = teams.b
      notes.push("confronto identificado")
    }
    data.kicker = "MATCH DAY"
  }
  if (templateId === "fight") {
    if (teams) {
      data.teamA = teams.a
      data.teamB = teams.b
    }
    data.kicker = "FIGHT NIGHT"
  }
  if (templateId === "event") {
    data.title = extractTitle(text, templateId)
    const category = extractCategory(text)
    if (category) {
      data.category = category
      notes.push(`categoria: ${category}`)
    }
    data.kicker = "EVENTO"
  }

  const day = explicitDate(text) ?? nextWeekdayName(text)
  if (day) {
    data.date = day
    notes.push("data reconhecida")
  }
  const time = extractTime(text)
  if (time) {
    data.time = time
    notes.push(`horário: ${time}`)
  }
  const location = extractLocation(text)
  if (location) {
    data.location = location
    notes.push("local reconhecido")
  }

  // imagem de acervo coerente com a modalidade citada
  stock = stockItemForSport(text) ?? stockItemForSport(data.title)
  if (stock) {
    notes.push("imagem do acervo por modalidade")
  }

  return {
    templateId,
    styleId,
    data,
    stockImage: stock ? stockImageUrl(stock) : null,
    stockLabel: stock?.label ?? null,
    notes,
  }
}
