// GOPLAY FOOD SPORT — F3 PARTE 1 (backend editorial real)
// Classificação FOOD de artigos vindos dos feeds de nutrição processados pela
// edge ingest-news. Roda APÓS o fluxo existente da Arena Go, que permanece
// intacto: nada aqui altera area/gênero/nível/local dos artigos esportivos.
//
// REGRA FUNDAMENTAL: nada é inventado. food_sports só é preenchido quando o
// próprio texto cita modalidades; menções superficiais NUNCA viram hub
// food_sport (não aparecem no feed editorial da FOOD SPORT).

export type FoodRelevance = "principal" | "mencao"

export interface FoodClassification {
  food_relevance: FoodRelevance | null
  food_categories: string[]
  food_editorial_type: string
  food_sports: string[]
}

// Vocabulário fechado de categorias FOOD SPORT (espelha a migration F3)
export const FOOD_CATEGORIES_VOCAB = [
  "Nutrição Esportiva",
  "Alimentação Pré-Treino",
  "Pós-Treino",
  "Hidratação",
  "Recuperação Muscular",
  "Proteínas",
  "Carboidratos e Energia",
  "Vitaminas e Minerais",
  "Alimentação Saudável",
  "Receitas",
  "Vegetariana e Vegana",
  "Hipertrofia e Desempenho",
  "Nutrição Veteranos",
  "Infância e Adolescência",
  "Ciência e Pesquisas",
  "Saúde e Bem-Estar",
] as const

interface FoodKeywordGroup {
  category: string
  terms: string[]
}

// Cada grupo: termos fortes de tema + categoria correspondente do vocabulário
const FOOD_KEYWORD_GROUPS: FoodKeywordGroup[] = [
  {
    category: "Hidratação",
    terms: [
      "hidrata",
      "desidrata",
      "água",
      "agua de coco",
      "eletrólito",
      "eletrolito",
      "isotônico",
      "isotonico",
      "reposição hídrica",
      "reposicao hidrica",
    ],
  },
  {
    category: "Proteínas",
    terms: [
      "proteína",
      "proteina",
      "whey",
      "aminoácido",
      "aminoacido",
      "caseína",
      "caseina",
      "creatina",
    ],
  },
  {
    category: "Carboidratos e Energia",
    terms: [
      "carboidrato",
      "glicogênio",
      "glicogenio",
      "energético",
      "energetico",
      "gel de carboidrato",
      "maltodextrina",
    ],
  },
  {
    category: "Alimentação Pré-Treino",
    terms: [
      "pré-treino",
      "pre-treino",
      "antes do treino",
      "antes da prova",
      "antes do exercício",
      "antes do exercicio",
    ],
  },
  {
    category: "Pós-Treino",
    terms: [
      "pós-treino",
      "pos-treino",
      "depois do treino",
      "recuperação após",
      "recuperacao apos",
      "janela anabólica",
      "janela anabolica",
    ],
  },
  {
    category: "Recuperação Muscular",
    terms: [
      "recuperação muscular",
      "recuperacao muscular",
      "dor muscular",
      "lesão muscular",
      "lesao muscular",
      "fibrila",
      "repara muscular",
    ],
  },
  {
    category: "Vitaminas e Minerais",
    terms: [
      "vitamina",
      "mineral",
      "ferro",
      "cálcio",
      "calcio",
      "magnésio",
      "magnesio",
      "zinco",
      "vitamina d",
      "ômega",
      "omega",
      "suplemento",
    ],
  },
  {
    category: "Receitas",
    terms: ["receita", "ingredientes", "modo de preparo", "rende", "porções"],
  },
  {
    category: "Vegetariana e Vegana",
    terms: [
      "vegetarian",
      "vegan",
      "vegana",
      "plant-based",
      "sem carne",
      "planta",
    ],
  },
  {
    category: "Hipertrofia e Desempenho",
    terms: [
      "hipertrofia",
      "ganho de massa",
      "ganho muscular",
      "desempenho",
      "performance",
      "rendimento",
    ],
  },
  {
    category: "Nutrição Veteranos",
    terms: [
      "idoso",
      "idosos",
      "terceira idade",
      "veterano",
      "envelhecimento",
      "sarcopenia",
    ],
  },
  {
    category: "Infância e Adolescência",
    terms: [
      "criança",
      "crianca",
      "adolescente",
      "infantil",
      "escolar",
      "juvenil",
    ],
  },
  {
    category: "Ciência e Pesquisas",
    terms: [
      "estudo",
      "pesquisa",
      "científico",
      "cientifico",
      "revisão sistemática",
      "revisao sistematica",
      "meta-análise",
      "meta-analise",
      "pubmed",
    ],
  },
  {
    category: "Saúde e Bem-Estar",
    terms: ["bem-estar", "saúde", "saude", "qualidade de vida", "bem estar"],
  },
  {
    category: "Alimentação Saudável",
    terms: [
      "alimentação",
      "alimentacao",
      "alimentação saudável",
      "dieta",
      "refeição",
      "refeicao",
      "nutriente",
      "cardápio",
      "cardapio",
      "alimentar",
    ],
  },
  {
    category: "Nutrição Esportiva",
    terms: [
      "nutrição esportiva",
      "nutricao esportiva",
      "nutricionista esportivo",
      "nutrição do esportista",
      "nutrição e esporte",
    ],
  },
]

// Termos nucleares: presença de pelo menos um indica tema alimentar/nutricional
const CORE_FOOD_TERMS = [
  "nutri",
  "alimenta",
  "dieta",
  "hidrata",
  "proteína",
  "proteina",
  "carboidrato",
  "vitamina",
  "creatina",
  "whey",
  "suplemento",
  "receita",
  "nutricionista",
  "pré-treino",
  "pre-treino",
  "pós-treino",
  "pos-treino",
  "refeição",
  "refeicao",
  "cardápio",
  "cardapio",
  "merenda",
  "cozinha",
]

// Evidência de modalidade NO PRÓPRIO TEXTO — nunca inferida da fonte
interface FoodSportEvidence {
  sport: string
  terms: string[]
}

const SPORT_EVIDENCE: FoodSportEvidence[] = [
  {
    sport: "Corrida",
    terms: ["corrida", "corredor", "maratona", "meia maratona", "running"],
  },
  { sport: "Futebol", terms: ["futebol", "soccer"] },
  {
    sport: "Musculação",
    terms: ["musculação", "musculacao", "academia", "levantamento de peso"],
  },
  { sport: "Ciclismo", terms: ["ciclismo", "ciclista", "bike"] },
  { sport: "Natação", terms: ["natação", "natacao", "nadador"] },
  { sport: "Basquete", terms: ["basquete", "basketball", "nba"] },
  { sport: "Vôlei", terms: ["vôlei", "volei", "volleyball"] },
  { sport: "CrossFit", terms: ["crossfit", "cross fit"] },
  { sport: "Triathlon", terms: ["triathlon", "triatlo", "ironman"] },
]

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

/** Fontes cujo conteúdo é evidentemente de receitas culinárias */
const RECIPE_SOURCE_HINTS = ["receita", "culinar", "gastronom", "cozinha"]

function countMatches(haystack: string, terms: string[]): number {
  let n = 0
  for (const t of terms) {
    if (haystack.includes(normalize(t))) n++
  }
  return n
}

/**
 * Classificação FOOD de um artigo (título + resumo do feed).
 * - food_relevance='principal': o texto gira em torno de alimentação/nutrição
 * - food_relevance='mencao': tema alimentar citado, mas o texto é de outra coisa
 * - null: nada no texto evidencia tema alimentar
 */
export function classifyFoodArticle(
  title: string,
  summary: string,
  sourceName: string,
): FoodClassification {
  const text = normalize(`${title} ${summary}`)
  const coreHits = countMatches(text, CORE_FOOD_TERMS)
  const strongHits: string[] = []
  for (const g of FOOD_KEYWORD_GROUPS) {
    if (countMatches(text, g.terms) > 0) strongHits.push(g.category)
  }

  // Relevância: tema nuclear presente E pelo menos uma categoria temática
  let relevance: FoodRelevance | null = null
  if (coreHits >= 2 && strongHits.length >= 1) {
    relevance = "principal"
  } else if (coreHits >= 1 || strongHits.length >= 1) {
    // menção superficial: tema aparece, mas o texto não é essencialmente
    // sobre isso — NUNCA vai para o feed FOOD SPORT
    relevance = "mencao"
  }

  // Categorias (máx. 4, ordem de força)
  const foodCategories = strongHits
    .slice(0, 4)
    .filter((c): c is typeof FOOD_CATEGORIES_VOCAB[number] =>
      (FOOD_CATEGORIES_VOCAB as readonly string[]).includes(c),
    )

  // Tipo editorial conservador
  let editorialType = "noticia"
  const sourceNorm = normalize(sourceName)
  if (RECIPE_SOURCE_HINTS.some((h) => sourceNorm.includes(normalize(h)))) {
    editorialType = "receita"
  }

  // Modalidades: apenas evidência explícita no texto
  const foodSports: string[] = []
  for (const s of SPORT_EVIDENCE) {
    if (s.terms.some((t) => text.includes(normalize(t))))
      foodSports.push(s.sport)
  }

  return {
    food_relevance: relevance,
    food_categories: foodCategories,
    food_editorial_type: editorialType,
    food_sports: foodSports,
  }
}
