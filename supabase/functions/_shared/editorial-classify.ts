// Arena Go 3.6.2: classificação editorial (área World/Amateur, gênero, faixa etária, nível,
// divisão, localização, competição, equipe, tipo de conteúdo) a partir das pistas do PRÓPRIO
// TEXTO do artigo. REGRA: nada é inventado. Se o texto não der evidência, permanece
// "A classificar" / "Não informado".
//
// CORREÇÃO 3.6.2 (bug das capturas A54):
// - As categorias da FONTE (sport_categories) NÃO entram mais no texto de área/nível:
//   uma fonte generalista que declara "Amador/Várzea" ou "MMA" entre várias categorias
//   contaminava TODOS os artigos dela (Gazeta Esportiva → 27 notícias de Santos/
//   Brasileirão na aba Amateur; UOL → NASCAR com selo MMA).
// - Pistas de base/copinha/sub- NÃO forçam mais área Amateur: notícia de base de clube
//   profissional é do mundo profissional (World, nível Base) ou fica honestamente
//   "A classificar" — nunca Amateur.
// - CLUB_HINTS: nomes de clubes profissionais são evidência explícita de contexto pro.

import { extractLocation } from "./br-locations.ts"

export const UNCLASSIFIED = "A classificar"
export const GENDER_NOT_INFORMED = "Não informado"

interface SourceHint {
  sportCategories: string[]
  coverageRegion: string | null
}

interface EditorialClassification {
  area: string
  age_category: string
  gender: string
  level: string
  division: string | null
  country: string | null
  state: string | null
  city: string | null
  region: string | null
  competition: string | null
  team_name: string | null
  content_type: string | null
}

/** País/região inferida SOMENTE de menção explícita no texto (nunca presumida) */
const COUNTRY_HINTS: Record<string, string[]> = {
  Brasil: ["brasil", "seleção brasileira", "selecao brasileira"],
  Inglaterra: ["premier league", "inglaterra", "england"],
  Espanha: ["laliga", "la liga", "espanha", "spain"],
  Itália: ["serie a italiana", "calcio", "itália", "italia", "italy"],
  Alemanha: ["bundesliga", "alemanha", "germany"],
  França: ["ligue 1", "frança", "franca", "france"],
  "Estados Unidos": ["nba", "nfl", "mlb", "nhl", "estados unidos", "usa"],
  "Nova Zelândia": ["all blacks"],
  Argentina: ["argentina", "superclásico", "superclasico"],
  Portugal: ["primeira liga", "portugal", "benfica", "porto", "sporting"],
}

/** Pistas de nível profissional/competições globais (World) — apenas termos explícitos */
const WORLD_HINTS = [
  "profissional",
  "libertadores",
  "champions league",
  "premier league",
  "laliga",
  "la liga",
  "bundesliga",
  "serie a italiana",
  "ligue 1",
  "nba",
  "nfl",
  "ufc",
  "wimbledon",
  "roland garros",
  "tour de france",
  "olimpíadas",
  "olimpiadas",
  "olímpico",
  "olimpico",
  "mundial",
  "copa do mundo",
  "grand prix",
  "motogp",
  "moto2",
  "moto3",
  "formula 1",
  "fórmula 1",
  "f1",
  "indycar",
  "stock car",
  "nascar",
  "rally",
  "cricket",
  "snooker",
  "rugby",
  "nfl draft",
  "cfp",
  "college football",
  "nfc",
  "afc",
  "mlb",
  "nhl",
  "pga",
  " Ryder Cup",
  "six nations",
  "world series",
  "super bowl",
  "uefa",
  "wwe",
  "boxing",
  "world cup",
  "seleção",
  "selecao",
  "transferência",
  "transferencia",
  "mercado da bola",
  "recorde mundial",
  "europa league",
  "conmebol",
  "fifa",
  "brasileirão",
  "brasileirao",
  "copa do brasil",
  "série a",
  "serie a",
  "série b",
  "serie b",
  "copa do nordeste",
  "paulistão",
  "paulistao",
  "cariocão",
  "cariocao",
  "gaúcho",
  "gaucho",
]

/**
 * Clubes profissionais: a menção explícita do nome de um clube pro é evidência
 * de contexto profissional (World) — mesmo quando a notícia é da base do clube
 * (nesses casos o nível sai como "Base", nunca área Amateur).
 */
const CLUB_HINTS = [
  "flamengo",
  "palmeiras",
  "corinthians",
  "são paulo",
  "sao paulo",
  "santos",
  "vasco",
  "grêmio",
  "gremio",
  "internacional",
  "cruzeiro",
  "atlético-mg",
  "atletico-mg",
  "atlético mineiro",
  "atletico mineiro",
  "athletico-pr",
  "athletico paranaense",
  "botafogo",
  "fluminense",
  "bahia",
  "fortaleza",
  "náutico",
  "nautico",
  "sport recife",
  "santa cruz",
  "ceará",
  "ceara",
  "goiás",
  "goias",
  "criciúma",
  "criciuma",
  "juventude",
  "mirassol",
  "novorizontino",
  "bragantino",
  "vitória fc",
  "esporte clube vitória",
  "real madrid",
  "barcelona",
  "atlético de madrid",
  "atletico de madrid",
  "manchester city",
  "manchester united",
  "liverpool",
  "arsenal",
  "chelsea",
  "tottenham",
  "juventus",
  "inter de milão",
  "milan",
  "napoli",
  "psg",
  "bayern",
  "borussia",
  "ajax",
  "benfica",
  "porto fc",
]

/**
 * Pistas de esporte GENUINAMENTE amador/várzea/comunitário. Termos de base
 * (copinha, sub-, juvenil, categorias de base) NÃO estão aqui por propósito:
 * base de clube profissional não é esporte amador.
 */
const AMATEUR_HINTS = [
  "várzea",
  "varzea",
  "futebol amador",
  "campeonato amador",
  "torneio amador",
  "copa amador",
  "amador",
  "amadora",
  "sociedade",
  "society",
  "soçaite",
  "socaite",
  "futebol 7",
  "futebol seven",
  "fut7",
  "futsal",
  "copa de bairro",
  "liga de bairro",
  "campeonato municipal",
  "torneio comunitário",
  "comunitário",
  "comunitario",
  "projeto social",
  "intercolegial",
  "universitário",
  "universitario",
  "universiade",
  "escolinha",
  "escolar",
  "adaptado",
  "paralímpico amador",
  "feminino amador",
  "veteranos",
]

const GENDER_HINTS = {
  feminino: [
    "feminino",
    "feminina",
    "mulheres",
    "women",
    "wta",
    "seleção feminina",
    "selecao feminina",
    "liga feminina",
    "copa feminina",
  ],
  masculino: [
    "masculino",
    "masculina",
    "homens",
    "men",
    "seleção masculina",
    "selecao masculina",
  ],
  misto: ["misto", "mista", "mistas", "mixed", "duplas mistas", "co-ed"],
}

interface AgeHint {
  pattern: RegExp
  category: string
}

const AGE_HINTS: AgeHint[] = [
  { pattern: /\bsub[-\s]?7\b/i, category: "Sub-7" },
  { pattern: /\bsub[-\s]?9\b/i, category: "Sub-9" },
  { pattern: /\bsub[-\s]?1[01]\b/i, category: "Sub-11" },
  { pattern: /\bsub[-\s]?1[23]\b/i, category: "Sub-13" },
  { pattern: /\bsub[-\s]?1[45]\b/i, category: "Sub-15" },
  { pattern: /\bsub[-\s]?1[67]\b/i, category: "Sub-17" },
  { pattern: /\bsub[-\s]?20\b/i, category: "Sub-20" },
  { pattern: /\bsub[-\s]?23\b/i, category: "Sub-23" },
  { pattern: /\bveteran[oa]s?\b/i, category: "Veterano" },
  { pattern: /\bmaster'?s?\b.*\b(40|50|60|70)\b/i, category: "Master" },
  { pattern: /\b(40)\s?\+/i, category: "40+" },
  { pattern: /\b(50)\s?\+/i, category: "50+" },
  { pattern: /\b(60)\s?\+/i, category: "60+" },
  { pattern: /\b(70)\s?\+/i, category: "70+" },
]

interface LevelHint {
  terms: string[]
  level: string
}

const LEVEL_HINTS: LevelHint[] = [
  {
    terms: ["profissional", "elite", "principal", "serie a", "série a"],
    level: "Profissional",
  },
  {
    terms: ["semiprofissional", "semi-profissional", "acess"],
    level: "Semiprofissional",
  },
  {
    terms: ["amador", "várzea", "varzea", "society", "futsal", "futebol 7"],
    level: "Amador",
  },
  {
    terms: ["escolinha", "escolar", "intercolegial", "colegial"],
    level: "Escolar",
  },
  {
    terms: ["universitário", "universitario", "universiade"],
    level: "Universitário",
  },
  {
    // Copinha/categorias de base: nível Base de clube profissional (área NÃO sai daqui)
    terms: ["copinha", "base", "juvenil", "sub-", "próximo das categorias"],
    level: "Base",
  },
  { terms: ["recreativo", "recreativa", "pelada"], level: "Recreativo" },
  {
    terms: ["comunitário", "comunitario", "projeto social"],
    level: "Comunitário",
  },
]

interface DivisionHint {
  pattern: RegExp
  division: string
}

const DIVISION_HINTS: DivisionHint[] = [
  { pattern: /\bs[ée]rie\s*a\b/i, division: "Série A" },
  { pattern: /\bs[ée]rie\s*b\b/i, division: "Série B" },
  { pattern: /\bs[ée]rie\s*c\b/i, division: "Série C" },
  { pattern: /\bs[ée]rie\s*d\b/i, division: "Série D" },
  { pattern: /\belite\b/i, division: "Elite" },
  { pattern: /\bouro\b/i, division: "Ouro" },
  { pattern: /\bprata\b/i, division: "Prata" },
  { pattern: /\bbronze\b/i, division: "Bronze" },
]

interface ContentTypeHint {
  pattern: RegExp
  type: string
}

const CONTENT_TYPE_HINTS: ContentTypeHint[] = [
  {
    pattern: /\b(entrevista|declara|disse|afirmou)\b/i,
    type: "Entrevista/Declaração",
  },
  {
    pattern: /\b(resultad|placar|venceu|derrot|empate|empatou)\b/i,
    type: "Resultado",
  },
  {
    pattern:
      /\b(contrata[çc][ãa]o|fichagem|refor[çc]o|transfer[êe]ncia|rescis[ãa]o)\b/i,
    type: "Transferência/Contratação",
  },
  { pattern: /\b(record|recorde|marca hist[óo]rica)\b/i, type: "Recorde" },
  {
    // F7: 'convocação' sozinha gerava falso positivo em textos NÃO esportivos
    // (ex.: CFN 'convocando' nutricionistas / 'convocar a sociedade' para um
    // tema de saúde). Exige pista REAL de escalação/convocação de equipe:
    // 'convocação da seleção', 'lista de relacionados', 'escalação do time' —
    // ou 'convocados' (plural, time convocado de fato).
    pattern:
      /\b(escalacao|escala[çc][ãa]o|relacionados|convo[çc][ãa]o\s+(d[ao]s?\s+)?(sele[çc][ãa]o|equipe|time|clube)|convocados)\b/i,
    type: "Escalação/Convocação",
  },
  {
    pattern: /\b(tabela|classifica[çc][ãa]o do campeonato)\b/i,
    type: "Tabela/Classificação",
  },
]

// Palavra inteira (word-boundary): evita falso positivo de "men"/"women" dentro
// de outras palavras (ex.: "moment", "tournament") — nunca classificar sem pista real.
function firstMatch(text: string, terms: string[]): string | null {
  for (const t of terms) {
    if (t.includes(" ")) {
      if (text.includes(t)) return t
    } else {
      const re = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`)
      if (re.test(text)) return t
    }
  }
  return null
}

export function classifyEditorial(
  title: string,
  summary: string,
  feedCategories: string[],
  hint: SourceHint,
): EditorialClassification {
  // CORREÇÃO 3.6.2: o texto de decisão de área/nível/local é SÓ o conteúdo do
  // artigo. feedCategories continua servindo apenas para faixa etária declarada
  // pela fonte; sportCategories NÃO entra em decisão nenhuma.
  const text = `${title} ${summary}`.toLowerCase()

  // ---- Área (World / Amateur): apenas evidência explícita no próprio texto ----
  // 3.6.6: ordem de precedência corrigida. CLUB_HINTS vence tudo (clube pro = World);
  // pistas GENUINAMENTE amadoras vencem os hints genéricos de World — "Campeonato
  // Acreano de Futsal" caía em World porque um hint genérico batia antes do
  // amateurHit. Sem clubHit nem worldHit nem amateurHit: "A classificar".
  const amateurHit = firstMatch(text, AMATEUR_HINTS)
  const clubHit = firstMatch(text, CLUB_HINTS)
  const worldHit = firstMatch(text, WORLD_HINTS)
  // 3.7 fechamento: FRASE amadora forte (inequívoca, ex. "Supercopa de Futebol
  // Amador de Uberlândia", "elite do futebol amador de Uberlândia-MG") prevalece
  // sobre a menção isolada de um nome de clube profissional — nesses textos o
  // "Flamengo"/"América" citado é time amador LOCAL homônimo, não o clube pro.
  const STRONG_AMATEUR_PHRASES = [
    "futebol amador",
    "campeonato amador",
    "torneio amador",
    "copa amador",
    "liga amador",
    "copa de futebol amador",
    "supercopa de futebol amador",
  ]
  const strongAmateurPhraseHit = STRONG_AMATEUR_PHRASES.find((p) =>
    text.includes(p),
  )
  let area: string
  if (strongAmateurPhraseHit) {
    area = "Amateur"
  } else if (clubHit) {
    area = "World"
  } else if (amateurHit) {
    area = "Amateur"
  } else if (worldHit) {
    area = "World"
  } else {
    area = UNCLASSIFIED
  }

  // ---- Gênero: só com termo explícito ----
  let gender = GENDER_NOT_INFORMED
  if (firstMatch(text, GENDER_HINTS.feminino)) gender = "Feminino"
  else if (firstMatch(text, GENDER_HINTS.masculino)) gender = "Masculino"
  else if (firstMatch(text, GENDER_HINTS.misto)) gender = "Misto"

  // ---- Faixa etária: só com padrão explícito ----
  let ageCategory = UNCLASSIFIED
  for (const h of AGE_HINTS) {
    if (h.pattern.test(text)) {
      ageCategory = h.category
      break
    }
  }
  // Fonte pode declarar faixa etária (ex.: fonte de veteranos)
  if (ageCategory === UNCLASSIFIED) {
    const srcAge = feedCategories.find((c) =>
      /^(sub-|veterano|master|adulto)/i.test(c),
    )
    if (srcAge) ageCategory = srcAge
  }

  // ---- Nível ----
  let level = UNCLASSIFIED
  for (const h of LEVEL_HINTS) {
    if (firstMatch(text, h.terms)) {
      level = h.level
      break
    }
  }
  if (level === UNCLASSIFIED) {
    if (area === "World") level = "Profissional"
    else if (area === "Amateur") level = "Amador"
  }

  // ---- Divisão ----
  let division: string | null = null
  for (const h of DIVISION_HINTS) {
    if (h.pattern.test(text)) {
      division = h.division
      break
    }
  }

  // ---- Localização: só de país explicitamente mencionado OU cobertura declarada da fonte ----
  let country: string | null = null
  for (const [countryName, terms] of Object.entries(COUNTRY_HINTS)) {
    if (firstMatch(text, terms)) {
      country = countryName
      break
    }
  }
  if (!country && hint.coverageRegion) {
    // Fontes nacionais declaradas (ex.: cobertura_region = "Brasil")
    if (/^(brasil|global|internacional)$/i.test(hint.coverageRegion)) {
      country = /brasil/i.test(hint.coverageRegion) ? "Brasil" : null
    }
  }
  // ---- Localização (Arena Go 3.7.3): UF/cidade/região só com evidência TEXTUAL ----
  // Mesma lógica do backfill (migration 20261203000000): dicionário
  // br-locations.ts, prioridade cidade > estado > apelido regional. Nada é
  // inferido de fonte, clube ou cobertura declarada.
  const location = extractLocation(`${title} ${summary}`)
  const state: string | null = location.state
  const city: string | null = location.city
  // Região: primeiro a evidência geográfica do texto (sub-regiões como
  // "Baixada Santista", UFs → Sudeste/Sul/…); sem evidência geográfica, cai na
  // cobertura declarada da fonte (compatibilidade com a 3.5-C).
  const region: string | null = location.region || hint.coverageRegion || null

  // ---- Competição: nome explícito de competição conhecida (primeira menção) ----
  const competitions = [
    "Libertadores",
    "Champions League",
    "Premier League",
    "LaLiga",
    "Bundesliga",
    "Serie A italiana",
    "Ligue 1",
    "NBA",
    "NFL",
    "Wimbledon",
    "Roland Garros",
    "Tour de France",
    "Copa do Brasil",
    "Brasileirão",
    "Brasileirão Série A",
    "UFC",
    "Copa do Mundo",
    "Olímpíadas",
    "Superliga",
    "Copa do Nordeste",
  ]
  let competition: string | null = null
  for (const c of competitions) {
    if (text.includes(c.toLowerCase())) {
      competition = c
      break
    }
  }

  // ---- Tipo de conteúdo ----
  let contentType: string | null = null
  for (const h of CONTENT_TYPE_HINTS) {
    if (h.pattern.test(text)) {
      contentType = h.type
      break
    }
  }

  return {
    area,
    age_category: ageCategory,
    gender,
    level,
    division,
    country,
    state,
    city,
    region,
    competition,
    team_name: null,
    content_type: contentType,
  }
}
