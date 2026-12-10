// GOPLAY FOOD SPORT — F5: serviço de DESCUBERTA de tribos temáticas.
// As "tribos" são agregações de conteúdo REAL (nada de associação de membros —
// não existe estrutura de tribos/grupos no banco e NADA é inventado):
//   • posts reais da comunidade (food_posts, status 'publicado', não deletados,
//     autor via profiles com RLS);
//   • conteúdo editorial REAL aprovado (news_articles com editorial_hub=
//     'food_sport', status='published', food_relevance='principal' — via RPC
//     food_editorial_feed, mesma fonte da F3).
// Cada tribo é um MAPPING ESTÁTICO no código (tema → categorias/esportes),
// sem nova estrutura de banco. Contagem REAL de itens por tribo.
// Estado vazio claro: "essa tribo ainda não tem publicações — publique a
// primeira" quando não há nada.
// PENDÊNCIA REGISTRADA (requisito 2 do usuário): não há mecanismo de
// verificação documental de CRN/credenciais profissionais no Goplay — por isso
// NENHUM selo verificado é exibido e autodeclaração NÃO é aceita aqui.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { supabase } from "@/lib/supabase/client"
import {
  fetchFoodEditorial,
  type FoodEditorialItem,
} from "@/services/food-editorial"
import {
  FOOD_PAGE_SIZE,
  type FoodPostRow,
  type FoodPostView,
} from "@/services/food-posts"
import { SPORT_CATALOG_ORDER } from "@/services/sport-positions-catalog"

// ---------------------------------------------------------------------------
// As 9 tribos temáticas (pedido verbatim da usuária — F5).
// ---------------------------------------------------------------------------

export type FoodTribeId = "nutricao-futebol" | "nutricao-corrida" | "nutricao-ciclismo" | "nutricao-musculacao" | "nutricao-artes-marciais" | "alimentacao-esportes-coletivos" | "hidratacao-desempenho" | "receitas-saudaveis" | "ciencia-nutricao-esportiva"

export interface FoodTribeDefinition {
  id: FoodTribeId
  name: string
  description: string
  /** Ícone lucide — nome único por tribo (usado pela lista e pelo detalhe). */
  icon: "dumbbell" | "footprints" | "bike" | "heart-pulse" | "swords" | "users" | "droplets" | "chef-hat" | "flask-conical"
  /** Dourado Soft / Roxo Serenity — alterna o destaque entre tribos. */
  accent: "purple" | "gold"
  /** Categorias de posts (coluna livre `category`) que casam com a tribo. */
  postCategories: string[]
  /** Categorias editoriais (food_categories de news_articles / F3). */
  editorialCategories: string[]
  /** Modalidades do CATÁLOGO OFICIAL (SPORT_CATALOG_ORDER) da tribo. */
  sports: string[]
}

export const FOOD_TRIBES: FoodTribeDefinition[] = [
  {
    id: "nutricao-futebol",
    name: "Nutrição para Futebol",
    description:
      "Combustível para os 90 minutos: pré-jogo, recuperação e rotina de quem joga futebol e futsal.",
    icon: "dumbbell",
    accent: "purple",
    postCategories: ["Pré treino", "Pós treino", "Energia", "Proteína"],
    editorialCategories: [
      "Nutrição Esportiva",
      "Alimentação Pré-Treino",
      "Alimentação Pós-Treino",
    ],
    sports: ["Futebol", "Futsal"],
  },
  {
    id: "nutricao-corrida",
    name: "Nutrição para Corrida",
    description:
      "Energia para treinos e provas: carboidratos, hidratação e recuperação de quem corre.",
    icon: "footprints",
    accent: "gold",
    postCategories: ["Pré treino", "Pós treino", "Energia", "Emagrecimento"],
    editorialCategories: [
      "Carboidratos e Energia",
      "Alimentação Pré-Treino",
      "Nutrição Esportiva",
    ],
    sports: ["Atletismo"],
  },
  {
    id: "nutricao-ciclismo",
    name: "Nutrição para Ciclismo",
    description:
      "Alimentação de estrada: resistência, reposição e estratégia para pedaladas longas.",
    icon: "bike",
    accent: "purple",
    postCategories: ["Pré treino", "Energia", "Saudável"],
    editorialCategories: [
      "Carboidratos e Energia",
      "Hidratação",
      "Nutrição Esportiva",
    ],
    sports: ["Ciclismo"],
  },
  {
    id: "nutricao-musculacao",
    name: "Nutrição para Musculação",
    description:
      "Ganho de força e massa: proteína, hipertrofia e janelas de recuperação.",
    icon: "heart-pulse",
    accent: "gold",
    postCategories: ["Proteína", "Hipertrofia", "Pós treino", "Fitness"],
    editorialCategories: [
      "Proteínas",
      "Hipertrofia e Desempenho",
      "Recuperação Muscular",
    ],
    sports: ["Ginástica"],
  },
  {
    id: "nutricao-artes-marciais",
    name: "Nutrição para Artes Marciais",
    description:
      "Peso, explosão e foco: corte de peso, energia e recuperação nas lutas.",
    icon: "swords",
    accent: "purple",
    postCategories: ["Pós treino", "Proteína", "Emagrecimento"],
    editorialCategories: ["Nutrição Esportiva", "Recuperação Muscular"],
    sports: ["Judô", "Jiu-Jitsu", "Artes marciais"],
  },
  {
    id: "alimentacao-esportes-coletivos",
    name: "Alimentação para Esportes Coletivos",
    description:
      "Rotina de quadra e campo: vôlei, basquete, handebol, rugby, tênis e mais.",
    icon: "users",
    accent: "gold",
    postCategories: ["Pré treino", "Pós treino", "Saudável"],
    editorialCategories: ["Nutrição Esportiva", "Alimentação Saudável"],
    sports: [
      "Basquete",
      "Vôlei",
      "Vôlei de praia",
      "Handebol",
      "Rugby",
      "Padel",
      "Beach tênis",
      "Tênis",
    ],
  },
  {
    id: "hidratacao-desempenho",
    name: "Hidratação e Desempenho",
    description:
      "Água, eletrólitos e desempenho: antes, durante e depois do exercício.",
    icon: "droplets",
    accent: "purple",
    postCategories: ["Pré treino", "Pós treino", "Saudável"],
    editorialCategories: ["Hidratação", "Saúde e Bem-Estar"],
    sports: ["Natação"],
  },
  {
    id: "receitas-saudaveis",
    name: "Receitas Saudáveis",
    description:
      "Cozinha prática da comunidade: receitas reais publicadas por quem treina.",
    icon: "chef-hat",
    accent: "gold",
    postCategories: ["Receita", "Alimentação saudável", "Vegano", "Low carb"],
    editorialCategories: [
      "Receitas",
      "Alimentação Vegetariana e Vegana",
      "Alimentação Saudável",
    ],
    sports: [],
  },
  {
    id: "ciencia-nutricao-esportiva",
    name: "Ciência e Nutrição Esportiva",
    description:
      "Estudos, pesquisas e evidências sobre nutrição aplicada ao esporte.",
    icon: "flask-conical",
    accent: "purple",
    postCategories: ["Nutrição esportiva"],
    editorialCategories: [
      "Ciência e Pesquisas",
      "Nutrição na Infância e Adolescência no Esporte",
      "Nutrição para Atletas Veteranos",
    ],
    sports: [],
  },
]

/** Rótulo do tipo editorial (F3) — diferencia educativo/científico/jornalístico
 * e opinião na exibição da tribo. */
export function editorialTypeLabel(type: string | null): string {
  if (!type) return "Editorial"
  if (type === "artigo_cientifico" || type === "pesquisa") return "Ciência"
  if (type === "educativo") return "Educativo"
  if (type === "noticia") return "Notícia"
  if (type === "opiniao") return "Opinião"
  if (type === "receita") return "Receita"
  if (type === "institucional") return "Institucional"
  if (type === "experiencia") return "Experiência"
  return "Editorial"
}

// ---------------------------------------------------------------------------
// Consultas REAIS: contagem por tribo + conteúdo da tribo.
// ---------------------------------------------------------------------------

export interface FoodTribeCounts {
  posts: number
  editorial: number
}

export interface FoodTribeCountOptions {
  /** Modalidade selecionada (catálogo oficial). null = todas. */
  sport: string | null
}

/** Contagem REAL de posts da tribo — RLS aplicada (só 'publicado'/não deletado
 * aparecem para qualquer chamador). */
async function countPostsInTribe(
  tribe: FoodTribeDefinition,
  sport: string | null,
): Promise<number> {
  let query = supabase
    .from("food_posts")
    .select("id", { count: "exact", head: true })
    .eq("status", "publicado")
    .eq("is_deleted", false)
  if (sport) {
    // Modalidade ativa tem prioridade sobre a categoria da tribo.
    query = query.eq("sport", sport)
  } else if (tribe.postCategories.length > 0) {
    query = query.in("category", tribe.postCategories)
  }
  const { count, error } = await query
  if (error) throw new Error(error.message)
  return count || 0
}

/** Busca TODAS as páginas do editorial público (RPC food_editorial_feed,
 * page size 12) — o hub food_sport é pequeno (dezenas de artigos), e o RPC é
 * a fonte canônica: nunca se lê news_articles direto no cliente. */
async function fetchAllEditorial(): Promise<FoodEditorialItem[]> {
  const all: FoodEditorialItem[] = []
  for (let offset = 0; ; offset += FOOD_PAGE_SIZE) {
    const page = await fetchFoodEditorial({ offset })
    all.push(...page.items)
    if (!page.hasMore || page.items.length === 0) break
  }
  return all
}

function editorialMatchesTribe(
  item: FoodEditorialItem,
  tribe: FoodTribeDefinition,
): boolean {
  const cats = item.food_categories || []
  const sports = item.food_sports || []
  const sportHit =
    tribe.sports.length === 0 ||
    sports.some((s) => tribe.sports.includes(s)) ||
    (item.sport ? tribe.sports.includes(item.sport) : false)
  const catHit =
    tribe.editorialCategories.length === 0 ||
    cats.some((c) => tribe.editorialCategories.includes(c))
  return catHit && sportHit
}

/** Linha bruta de food_posts (igual ao serviço do feed — F2). */
interface TribePostRow {
  id: string
  author_id: string
  content: string
  content_type: string
  sport: string | null
  category: string | null
  media_urls: string[] | null
  created_at: string
  author: {
    id: string
    full_name: string | null
    avatar_url: string | null
    account_type: string | null
  } | null
}

function accountTypeLabel(accountType: string | null): string {
  if (accountType === "club") return "Clube"
  if (accountType === "coach") return "Técnico"
  return "Atleta"
}

function postRowToView(row: TribePostRow): FoodPostView {
  const media = (row.media_urls && row.media_urls[0]) || null
  return {
    id: row.id,
    author: {
      id: row.author_id,
      name: (row.author && row.author.full_name) || "Atleta Goplay",
      avatar: (row.author && row.author.avatar_url) || null,
      typeLabel: accountTypeLabel(
        (row.author && row.author.account_type) || null,
      ),
    },
    content: row.content,
    mediaUrl: media,
    mediaKind:
      row.content_type === "video"
        ? "video" as const
        : media
          ? "image" as const
          : null,
    category: row.category,
    sport: row.sport,
    createdAt: row.created_at,
  }
}

export interface FoodTribeCountsResult {
  counts: Record<string, FoodTribeCounts>
}

/** Contagem REAL por tribo: 1 count por tribo nos posts + filtro do editorial
 * já carregado. Sem contagem inventada — o número exibido vem do banco. */
export async function fetchFoodTribeCounts(
  options: FoodTribeCountOptions,
): Promise<FoodTribeCountsResult> {
  const editorialAll = await fetchAllEditorial()
  const counts: Record<string, FoodTribeCounts> = {}
  for (const tribe of FOOD_TRIBES) {
    const postsCount = await countPostsInTribe(tribe, options.sport)
    const editorialCount = editorialAll.filter((item) =>
      editorialMatchesTribe(item, tribe),
    ).length
    counts[tribe.id] = { posts: postsCount, editorial: editorialCount }
  }
  return { counts }
}

export interface FoodTribeContent {
  tribe: FoodTribeDefinition
  posts: FoodPostView[]
  /** true quando há mais posts além desta página (paginação real). */
  hasMore: boolean
  editorial: FoodEditorialItem[]
}

interface FoodTribeContentFetchOptions
  extends FoodTribeCountOptions {
  /** Página de posts (20 por página, mesma ordem do feed). */
  offset?: number
}

/** Conteúdo REAL de UMA tribo: posts da comunidade (com autor p/ abrir o
 * perfil pela navegação existente) + editorial publicado. Quando há
 * modalidade selecionada, ela tem prioridade sobre a categoria da tribo. */
export async function fetchFoodTribeContent(
  tribeId: FoodTribeId,
  options: FoodTribeContentFetchOptions,
): Promise<FoodTribeContent> {
  const tribe = FOOD_TRIBES.find((t) => t.id === tribeId)
  if (!tribe) throw new Error("Tribo não encontrada.")

  const offset = Math.max(options.offset ?? 0, 0)
  const limit = 20

  let postsQuery = supabase
    .from("food_posts")
    .select(
      [
        "id",
        "author_id",
        "content",
        "content_type",
        "sport",
        "category",
        "media_urls",
        "created_at",
        "author:profiles!food_posts_author_id_fkey(id, full_name, avatar_url, account_type)",
      ].join(" "),
    )
    .eq("status", "publicado")
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit)

  if (options.sport) {
    postsQuery = postsQuery.eq("sport", options.sport)
  } else if (tribe.postCategories.length > 0) {
    postsQuery = postsQuery.in("category", tribe.postCategories)
  }

  const [postsResult, editorialAll] = await Promise.all([
    postsQuery,
    fetchAllEditorial(),
  ])

  if (postsResult.error) throw new Error(postsResult.error.message)

  const rows = (postsResult.data || []) as unknown as TribePostRow[]
  const hasMore = rows.length > limit

  return {
    tribe,
    posts: rows.slice(0, limit).map(postRowToView),
    hasMore,
    editorial: editorialAll.filter((item) =>
      editorialMatchesTribe(item, tribe),
    ),
  }
}

/** Modalidades do catálogo oficial (para o filtro F5). Reexportado p/ a UI. */
export const FOOD_TRIBE_SPORT_OPTIONS: string[] = [...SPORT_CATALOG_ORDER]

/** Mantém FOOD_PAGE_SIZE referenciado para o page size do editorial ficar
 * explícito neste módulo (12 páginas do RPC). */
export const FOOD_TRIBE_EDITORIAL_PAGE = FOOD_PAGE_SIZE
