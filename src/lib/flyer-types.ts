// FASE FLYER CREATOR 1.0 — tipos compartilhados entre a tela do Criador de
// Flyers, o renderizador canvas (export PNG) e os presets de templates.

export type FlyerTemplateId = "matchup" | "event" | "fight"
export type FlyerLayout = "classic" | "modern" | "bold"
export type FlyerImageSource = "stock" | "upload"

/** Item da biblioteca de acervo. */
export interface StockItem {
  label: string
  query: string
  color: string
  keywords: string[]
}

export interface FlyerData {
  title: string
  teamA: string
  teamB: string
  date: string
  time: string
  location: string
  category: string
}

export interface FlyerDesignData {
  layout: FlyerLayout
  primaryColor: string
  secondaryColor: string
  imageSource: FlyerImageSource
  customImage: string | null
  /** URL da imagem de acervo escolhida (rotulada como acervo na UI). */
  stockImage: string | null
  /** Rótulo do item de acervo, exibido na UI ("Acervo Goplay — Futebol"). */
  stockLabel: string | null
}

/** Especificação imutável da arte: é isso que o renderizador desenha. */
export interface FlyerArtSpec {
  templateId: FlyerTemplateId
  layout: FlyerLayout
  title: string
  teamA: string
  teamB: string
  date: string
  time: string
  location: string
  category: string
  primaryColor: string
  /** cor de destaque (secundária) — usada em faixas, VS e ícones do rodapé */
  accentColor: string
}

/** Dimensão fixa do arquivo exportado (proporção 3:4, alinhada ao preview). */
export const FLYER_CANVAS_WIDTH = 1080
export const FLYER_CANVAS_HEIGHT = 1440

export interface FlyerTemplateDef {
  id: FlyerTemplateId
  name: string
  description: string
  defaultSecondary: string
}

export const FLYER_TEMPLATES: FlyerTemplateDef[] = [
  {
    id: "matchup",
    name: "Dia de Jogo",
    description:
      "Clássico confronto 1x1 ou Time vs Time — futebol, vôlei, basquete e mais",
    defaultSecondary: "#eab308",
  },
  {
    id: "event",
    name: "Evento Esportivo",
    description:
      "Corridas, ciclismo, campeonatos, peneiras, convocação e encontros gerais",
    defaultSecondary: "#22c55e",
  },
  {
    id: "fight",
    name: "Fight Night",
    description: "Boxe, MMA e artes marciais",
    defaultSecondary: "#ef4444",
  },
]

/**
 * Acervo Goplay — ilustrações por modalidade, servidas pelo proxy de mídia do
 * backend (CORS aberto) para permitir exportação em canvas sem "taint".
 * São ILUSTRAÇÕES DE ACERVO, nunca apresentadas como fotos reais ou como
 * geração de IA: a UI rotula cada item como "Acervo Goplay".
 */
export const FLYER_STOCK_LIBRARY: StockItem[] = [
  {
    label: "Acervo Goplay — Futebol",
    query: "soccer stadium night",
    color: "blue",
    keywords: ["futebol", "soccer", "fut7", "futsal", "futsal", "varzea"],
  },
  {
    label: "Acervo Goplay — Vôlei",
    query: "volleyball court action",
    color: "orange",
    keywords: ["volei", "vôlei", "volleyball"],
  },
  {
    label: "Acervo Goplay — Basquete",
    query: "basketball hoop action",
    color: "black",
    keywords: ["basquete", "basketball", "nba"],
  },
  {
    label: "Acervo Goplay — Corrida",
    query: "road race running",
    color: "green",
    keywords: ["corrida", "running", "corrida de rua", "maratona"],
  },
  {
    label: "Acervo Goplay — Ciclismo",
    query: "cycling road race",
    color: "cyan",
    keywords: ["ciclismo", "cycling", "bike"],
  },
  {
    label: "Acervo Goplay — Lutas",
    query: "boxing ring dark",
    color: "red",
    keywords: ["boxe", "mma", "lutas", "judo", "judô", "jiu-jitsu", "karate"],
  },
  {
    label: "Acervo Goplay — Natação",
    query: "swimming pool lanes",
    color: "azure",
    keywords: ["natacao", "natação", "swimming"],
  },
  {
    label: "Acervo Goplay — Tênis",
    query: "tennis court racket",
    color: "green",
    keywords: ["tenis", "tênis", "tennis"],
  },
  {
    label: "Acervo Goplay — Esportes",
    query: "sports stadium lights",
    color: "purple",
    keywords: [],
  },
]

/** URL do item de acervo (via proxy de mídia — CORS para canvas sem taint). */
export function stockImageUrl(
  item: StockItem,
  width = 1080,
  height = 1440,
): string {
  return `https://img.usecurling.com/p/${width}/${height}?q=${encodeURIComponent(item.query)}&color=${item.color}`
}

/** Escolhe o item de acervo pela modalidade/categoria informada. */
export function stockItemForSport(sport?: string | null) {
  if (!sport) return null
  const s = sport
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
  const found = FLYER_STOCK_LIBRARY.find((item) =>
    item.keywords.some((k) =>
      s.includes(
        k
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
      ),
    ),
  )
  return found ?? null
}
