// FLYER CREATOR 2.0 — tipos compartilhados entre a tela do Criador de Flyers,
// o renderizador canvas (preview + export PNG) e o gerador por descrição.
//
// Regra de ouro desta fase: PREVIEW E ARQUIVO EXPORTADO SÃO A MESMA COISA.
// O preview não é mais um DOM refeito à mão — é o próprio canvas do
// renderizador desenhado em tamanho menor. Assim o PNG exportado é sempre
// idêntico ao que a pessoa viu, e a arte exportada não contém NENHUMA marca
// do Goplay (nem rodapé, nem marca d'água, nem selo de acervo).

export type FlyerTemplateId = "matchup" | "event" | "fight"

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
  /** Texto curto de topo da arte ("PENEIRA", "MATCH DAY"...). Sem marca Goplay. */
  kicker: string
}

/** Famílias de fonte disponíveis no renderizador (stacks locais, sem rede). */
export type FlyerFontKey = "sans" | "impact" | "serif" | "condensed" | "mono"

export type FlyerTreatment = "duotone" | "grayscale" | "energy-lines" | "halftone" | "stripes" | "grain" | "glow"

export type FlyerLayoutId = "cover-center" | "side-band" | "framed" | "diagonal-split" | "top-block" | "poster-type" | "minimal-card" | "neon-night"

export interface FlyerStylePalette {
  /** cor de fundo da arte (áreas sólidas) */
  bg: string
  /** cor principal dos textos */
  text: string
  /** cor de destaque — faixas, VS, ícones, kicker */
  accent: string
  /** segunda cor de apoio — gradientes e detalhes */
  accentSoft: string
}

export interface FlyerTypography {
  titleFont: FlyerFontKey
  bodyFont: FlyerFontKey
  /** letter-spacing do título, em px de canvas */
  titleTracking: number
  titleItalic: boolean
}

export interface FlyerStyleDef {
  id: string
  name: string
  layout: FlyerLayoutId
  palette: FlyerStylePalette
  typography: FlyerTypography
  treatments: FlyerTreatment[]
  /** opacidade da foto de fundo (0 a 1) */
  photoOpacity: number
}

export interface FlyerDesignData {
  /** id do estilo visual escolhido (ver FLYER_STYLES em flyer-styles.ts) */
  styleId: string
  /** null = usa a cor do estilo; string = substitui a cor de texto */
  textColorOverride: string | null
  /** null = usa a cor do estilo; string = substitui a cor de destaque */
  accentColorOverride: string | null
  /** null = usa a segunda cor do estilo; string = substitui */
  accentSoftColorOverride: string | null
  /** null = usa a cor de fundo do estilo; string = substitui */
  bgColorOverride: string | null
  imageSource: "stock" | "upload"
  customImage: string | null
  /** URL da imagem de acervo escolhida (rotulada como acervo na UI). */
  stockImage: string | null
  /** Rótulo do item de acervo, exibido SOMENTE na interface do editor. */
  stockLabel: string | null
  /** Escudo do time enviado pela pessoa (data URL local, PNG/JPG com
   * transparência). Desenhado na arte pelo renderizador — entra no preview
   * e no PNG exportado. Nunca sai do aparelho. */
  badgeImage: string | null
}

/** Chaves das linhas de informação da arte (data / hora / local). Usado pela
 * edição conversacional ("Deixe o horário mais destacado") e pelo render. */
export type FlyerInfoKey = "date" | "time" | "location"

/** Especificação imutável da arte: é isso que o renderizador desenha —
 * no preview e no arquivo exportado, sem diferença nenhuma. */
export interface FlyerArtSpec {
  templateId: FlyerTemplateId
  styleId: string
  layout: FlyerLayoutId
  kicker: string
  title: string
  teamA: string
  teamB: string
  date: string
  time: string
  location: string
  category: string
  palette: FlyerStylePalette
  typography: FlyerTypography
  treatments: FlyerTreatment[]
  /** Escudo do time (imagem carregada no aparelho) — desenhado por cima da
   * arte, sem distorcer proporção, em todos os layouts. */
  badge: FlyerBadgeSpec | null
  /** Multiplicador de escala dos textos principais (título e nomes dos times)
   * em TODOS os layouts. 1 = padrão do layout; limitado a [0.6, 2].
   * Comando de chat: "Aumente o nome dos times". */
  titleScale?: number
  /** Multiplicador de escala do escudo do time (1 = padrão; até 2 = destaque).
   * Comando de chat: "Coloque os escudos em destaque". */
  badgeScale?: number
  /** Informações (data, hora, local) desenhadas maiores, em negrito e na cor
   * de destaque. Comando de chat: "Deixe o horário mais destacado". */
  emphasizedInfo?: FlyerInfoKey[]
}

/** Escudo do time na arte. `badgeAsBackground` reutiliza a MESMA imagem como
 * fundo (quando a pessoa só quer o escudo dela na arte). */
export interface FlyerBadgeSpec {
  src: string
  badgeAsBackground: boolean
}

/** Dimensão fixa do arquivo exportado (proporção 3:4, alinhada ao preview). */
export const FLYER_CANVAS_WIDTH = 1080
export const FLYER_CANVAS_HEIGHT = 1440

export interface FlyerTemplateDef {
  id: FlyerTemplateId
  name: string
  description: string
  /** kicker padrão do template (texto curto de topo, sem marca Goplay) */
  defaultKicker: string
}

export const FLYER_TEMPLATES: FlyerTemplateDef[] = [
  {
    id: "matchup",
    name: "Dia de Jogo",
    description:
      "Clássico confronto 1x1 ou Time vs Time — futebol, vôlei, basquete e mais",
    defaultKicker: "MATCH DAY",
  },
  {
    id: "event",
    name: "Evento Esportivo",
    description:
      "Corridas, ciclismo, campeonatos, peneiras, convocação e encontros gerais",
    defaultKicker: "EVENTO",
  },
  {
    id: "fight",
    name: "Fight Night",
    description: "Boxe, MMA e artes marciais",
    defaultKicker: "FIGHT NIGHT",
  },
]

/**
 * Acervo — ilustrações por modalidade, servidas pelo proxy de mídia do
 * backend (CORS aberto) para permitir exportação em canvas sem "taint".
 * São ILUSTRAÇÕES DE ACERVO, nunca apresentadas como fotos reais ou como
 * geração de IA: a UI do editor rotula cada item como "Acervo", mas o
 * rótulo NUNCA entra na arte exportada.
 */
export const FLYER_STOCK_LIBRARY: StockItem[] = [
  {
    label: "Acervo — Futebol",
    query: "soccer stadium night",
    color: "blue",
    keywords: ["futebol", "soccer", "fut7", "futsal", "varzea", "várzea"],
  },
  {
    label: "Acervo — Vôlei",
    query: "volleyball court action",
    color: "orange",
    keywords: ["volei", "vôlei", "volleyball"],
  },
  {
    label: "Acervo — Basquete",
    query: "basketball hoop action",
    color: "black",
    keywords: ["basquete", "basketball", "nba"],
  },
  {
    label: "Acervo — Corrida",
    query: "road race running",
    color: "green",
    keywords: ["corrida", "running", "corrida de rua", "maratona", "atletismo"],
  },
  {
    label: "Acervo — Ciclismo",
    query: "cycling road race",
    color: "cyan",
    keywords: ["ciclismo", "cycling", "bike"],
  },
  {
    label: "Acervo — Lutas",
    query: "boxing ring dark",
    color: "red",
    keywords: [
      "boxe",
      "mma",
      "lutas",
      "luta",
      "judo",
      "judô",
      "jiu-jitsu",
      "karate",
      "karatê",
    ],
  },
  {
    label: "Acervo — Natação",
    query: "swimming pool lanes",
    color: "azure",
    keywords: ["natacao", "natação", "swimming"],
  },
  {
    label: "Acervo — Tênis",
    query: "tennis court racket",
    color: "green",
    keywords: ["tenis", "tênis", "tennis"],
  },
  {
    label: "Acervo — Handebol",
    query: "handball court players",
    color: "purple",
    keywords: ["handebol", "handball"],
  },
  {
    label: "Acervo — Skate",
    query: "skateboard park air",
    color: "pink",
    keywords: ["skate", "skateboarding"],
  },
  {
    label: "Acervo — Esportes",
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
