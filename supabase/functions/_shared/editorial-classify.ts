// Arena Go 3.5-C: classificação editorial (área World/Amateur, gênero, faixa etária, nível,
// divisão, localização, competição, equipe, tipo de conteúdo) a partir das pistas da PRÓPRIA FONTE.
// REGRA: nada é inventado. Se a fonte não informar, permanece "A classificar" / "Não informado".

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

/** Pistas de nível profissional (World) e amador (Amateur) — apenas termos explícitos */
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
  "formula 1",
  "stock car",
  "cricket",
  "snooker",
  "rugby",
  "nfl draft",
  "cfp",
  "college football",
  "nfc",
  "afc",
  "nascar",
  "mlb",
  "nhl",
  "pga",
  " Ryder Cup",
  "six nations",
  "world series",
  "super bowl",
  "uefa",
  "ufc",
  "wwe",
  "boxing",
  "world cup",
  "transfer",
  "signs",
  "signing",
  "seleção",
  "selecao",
  "transferência",
  "transferencia",
  "mercatto",
  "janela de transferências",
  "recorde mundial",
  "europa league",
  "conmebol",
  "uefa",
  "fifa",
]

const AMATEUR_HINTS = [
  "várzea",
  "varzea",
  "amador",
  "amadora",
  "sociedade",
  "society",
  "futsal",
  "futebol 7",
  "futebol seven",
  "soçaite",
  "socaite",
  "veteranos",
  "veterano",
  "master",
  "master 40",
  "master 50",
  "sub-",
  "sub ",
  "juvenil",
  "infantil",
  "mirim",
  "pré-mirim",
  "escolinha",
  "escolas",
  "escolar",
  "intercolegial",
  "universitário",
  "universitario",
  "universiade",
  "projeto social",
  "comunitário",
  "comunitario",
  "bairro",
  "municipal",
  "copa de bairro",
  "liga de bairro",
  "independente",
  "adaptado",
  "paralímpico amador",
  "feminino amador",
  "copinha",
  "copinha f",
  "base",
  "categorias de base",
  "time de base",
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
    terms: ["base", "juvenil", "sub-", "próximo das categorias"],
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
    pattern: /\b(escalacao|escala[çc][ãa]o|convo[çc][ãa]o|relacionados)\b/i,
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
  const text = `${title} ${summary} ${feedCategories.join(" ")}`.toLowerCase()

  // ---- Área (World / Amateur): apenas com termo explícito na fonte ----
  // Fonte declarada amador/várzea/escolar conta como pista de área Amateur.
  const declaredAmateurSource = (hint.sportCategories || []).some((c) =>
    /^(Amador\/Várzea|Escolar\/Universitário)$/i.test(c.trim()),
  )
  const amateurHit = firstMatch(text, AMATEUR_HINTS)
  const worldHit = firstMatch(text, WORLD_HINTS)
  let area: string
  if (declaredAmateurSource) {
    area = "Amateur"
  } else if (amateurHit && !worldHit) {
    area = "Amateur"
  } else if (worldHit) {
    area = "World"
  } else {
    area = UNCLASSIFIED
  }

  // ---- Área por fonte declarada: fontes profissionais com cobertura Global/Brasil e
  // aprovação editorial assumem World APENAS quando a MODALIDADE/CONTEXTO é profissional
  // (a lista WORLD_HINTS acima cobre competições; aqui NÃO inventamos: só registramos
  // o que a própria fonte declara via cobertura, sem mudar o resultado do texto). ----

  // ---- Modalidade: herdada da fonte (sport_categories) ou detectada do texto pelo classificador existente ----
  // O classificador existente (classifySportAndCategory) já define sport/category; aqui
  // só registramos quando a fonte declara a modalidade da fonte.
  const sourceSport = hint.sportCategories?.[0] || null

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
  const state: string | null = null
  const city: string | null = null
  const region: string | null = hint.coverageRegion || null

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
    ...(sourceSport ? { _sourceSport: sourceSport } : {}),
  } as EditorialClassification & { _sourceSport?: string }
}
