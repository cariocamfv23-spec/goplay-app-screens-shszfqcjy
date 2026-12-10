// GOPLAY FOOD SPORT — F4: interações reais entre usuários.
// Reações temáticas (carne|vegetais|frutas|abacate), comentários (criar,
// editar, excluir — exclusão lógica no servidor), favoritos (toggle) e
// leitura agregada via RPC food_post_stats (counts reais calculados em
// leitura — NUNCA coluna armazenada). Toda escrita passa por RPCs
// SECURITY DEFINER da F1/F4 (grants para authenticated conferidos no banco);
// usuários não autenticados não interagem (guard do auth.uid() no servidor).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { supabase } from "@/lib/supabase/client"

export const FOOD_REACTIONS = [
  "carne",
  "vegetais",
  "frutas",
  "abacate",
] as const

export type FoodReactionType = typeof FOOD_REACTIONS[number]

/** Emoji temático da reação — mesma cartela aprovada da UI. */
export function foodReactionEmoji(type: string): string {
  switch (type) {
    case "carne":
      return "🥩"
    case "vegetais":
      return "🥦"
    case "frutas":
      return "🍓"
    case "abacate":
      return "🥑"
    default:
      return "👍"
  }
}

export function isFoodReactionType(value: string): value is FoodReactionType {
  return (FOOD_REACTIONS as readonly string[]).includes(value)
}

// ---------- tipos de leitura agregada (RPC food_post_stats) ----------

/** Contagens de um post — interface nomeada multilinha (formatter-proof). */
export interface FoodPostStatsEntry {
  post_id: string
  /** Ex.: {"carne": 2, "abacate": 1} — só tipos com ao menos 1 reação. */
  reactions: Record<string, number>
  comments_count: number
  favorited: boolean
  my_reaction: string | null
}

export interface FoodStatsResult {
  ok: boolean
  error?: string
  stats?: FoodPostStatsEntry[]
}

/** Leitura agregada real. Passar os ids da página atual do feed; sem
 * argumento o servidor cobre todos os posts não deletados (usado em "Salvos"). */
export async function fetchFoodPostStats(
  postIds: string[],
): Promise<FoodStatsResult> {
  const args: Record<string, unknown> =
    postIds.length > 0 ? { p_post_ids: postIds } : {}
  const { data, error } = await supabase.rpc("food_post_stats", args)
  if (error) return { ok: false, error: error.message }
  const result = data as FoodStatsResult
  if (!result || !result.ok) {
    return {
      ok: false,
      error: (result && result.error) || "Falha ao carregar interações.",
    }
  }
  return { ok: true, stats: result.stats || [] }
}

// ---------- tipos de escrita ----------

export interface FoodInteractionResult {
  ok: boolean
  error?: string
  /** Para reação: o tipo efetivado. Para favorito: estado resultante. */
  reaction?: string
  favorited?: boolean
}

function toResult(data: unknown, fallbackError: string): FoodInteractionResult {
  const result = data as FoodInteractionResult
  if (!result || !result.ok) {
    return { ok: false, error: (result && result.error) || fallbackError }
  }
  return result
}

/**
 * Reação REAL. Uma reação por usuário por post (UNIQUE no banco):
 * reagir com outro tipo TROCA a reação; reagir com o mesmo tipo é idempotente.
 * O otimista + rollback fica no chamador (UI), que conhece o estado anterior.
 */
export async function reactToFoodPost(
  postId: string,
  reactionType: FoodReactionType,
): Promise<FoodInteractionResult> {
  const { data, error } = await supabase.rpc("food_post_react", {
    p_post_id: postId,
    p_reaction_type: reactionType,
  })
  if (error) return { ok: false, error: error.message }
  return toResult(data, "Não foi possível reagir agora.")
}

/** Remove a reação do próprio usuário no post. Idempotente no servidor. */
export async function unreactFoodPost(
  postId: string,
): Promise<FoodInteractionResult> {
  const { data, error } = await supabase.rpc("food_post_unreact", {
    p_post_id: postId,
  })
  if (error) return { ok: false, error: error.message }
  return toResult(data, "Não foi possível remover a reação agora.")
}

/** Favorito REAL (toggle): o servidor decide o estado resultante. */
export async function toggleFoodFavorite(
  postId: string,
): Promise<FoodInteractionResult> {
  const { data, error } = await supabase.rpc("food_favorite_toggle", {
    p_post_id: postId,
  })
  if (error) return { ok: false, error: error.message }
  return toResult(data, "Não foi possível favoritar agora.")
}

// ---------- comentários ----------

/** Comentário pronto para a UI — autor real (avatar/nome do perfil). */
export interface FoodCommentView {
  id: string
  postId: string
  content: string
  createdAt: string
  updatedAt: string | null
  author: {
    id: string
    name: string
    avatar: string | null
    typeLabel: string
  }
}

export interface FoodCommentCreateInput {
  postId: string
  content: string
  parentId?: string | null
}

function accountTypeLabel(accountType: string | null): string {
  if (accountType === "club") return "Clube"
  if (accountType === "coach") return "Técnico"
  return "Atleta"
}

/** Linha real de food_post_comments com o autor embutido (join profiles). */
export interface FoodCommentRow {
  id: string
  post_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string | null
  author: {
    id: string
    full_name: string | null
    avatar_url: string | null
    account_type: string | null
  } | null
}

function toCommentView(row: FoodCommentRow): FoodCommentView {
  return {
    id: row.id,
    postId: row.post_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: row.user_id,
      name: (row.author && row.author.full_name) || "Atleta Goplay",
      avatar: (row.author && row.author.avatar_url) || null,
      typeLabel: accountTypeLabel(
        (row.author && row.author.account_type) || null,
      ),
    },
  }
}

/** Comentários REAIS do post (só publicados e não deletados — a RLS já
 * filtra; o filtro reforça). Ordenados do mais antigo ao mais recente. */
export async function fetchFoodComments(
  postId: string,
): Promise<{
  ok: boolean
  error?: string
  comments: FoodCommentView[]
}> {
  const { data, error } = await supabase
    .from("food_post_comments")
    .select(
      [
        "id",
        "post_id",
        "user_id",
        "content",
        "created_at",
        "updated_at",
        "author:profiles!food_post_comments_user_id_fkey(id, full_name, avatar_url, account_type)",
      ].join(" "),
    )
    .eq("post_id", postId)
    .eq("is_deleted", false)
    .eq("status", "publicado")
    .order("created_at", { ascending: true })

  if (error) return { ok: false, error: error.message, comments: [] }
  const rows = (data || []) as unknown as FoodCommentRow[]
  return { ok: true, comments: rows.map(toCommentView) }
}

export async function createFoodComment(
  input: FoodCommentCreateInput,
): Promise<FoodInteractionResult> {
  const { data, error } = await supabase.rpc("food_comment_create", {
    p_post_id: input.postId,
    p_content: input.content,
    p_parent_id: input.parentId ?? null,
  })
  if (error) return { ok: false, error: error.message }
  return toResult(data, "Não foi possível comentar agora.")
}

export interface FoodCommentEditResult {
  ok: boolean
  error?: string
  updated_at?: string | null
}

/** Edição REAL do PRÓPRIO comentário (guard de propriedade no servidor:
 * food_comment_update rejeita autor diferente). */
export async function updateFoodComment(
  commentId: string,
  content: string,
): Promise<FoodCommentEditResult> {
  const { data, error } = await supabase.rpc("food_comment_update", {
    p_comment_id: commentId,
    p_content: content,
  })
  if (error) return { ok: false, error: error.message }
  const result = data as FoodCommentEditResult
  if (!result || !result.ok) {
    return {
      ok: false,
      error: (result && result.error) || "Não foi possível editar agora.",
    }
  }
  return { ok: true, updated_at: result.updated_at || null }
}

/** Exclusão lógica REAL — o próprio autor (ou moderação) via
 * food_comment_delete; o servidor valida a propriedade. */
export async function deleteFoodComment(
  commentId: string,
): Promise<FoodInteractionResult> {
  const { data, error } = await supabase.rpc("food_comment_delete", {
    p_comment_id: commentId,
  })
  if (error) return { ok: false, error: error.message }
  return toResult(data, "Não foi possível excluir agora.")
}

// ---------- salvos (favoritos por usuário) ----------

/** Favorito com o post embutido — linha real de food_post_favorites. */
export interface FoodFavoriteRow {
  post_id: string
  created_at: string
  post: {
    id: string
    author_id: string
    content: string
    content_type: string
    sport: string | null
    category: string | null
    media_urls: string[] | null
    created_at: string
    status: string
    is_deleted: boolean
    author: {
      id: string
      full_name: string | null
      avatar_url: string | null
      account_type: string | null
    } | null
  } | null
}

export interface FoodSavedPage {
  ok: boolean
  error?: string
  posts: FoodPostViewLite[]
}

/** Post reduzido da lista de Salvos (sem depender do feed). */
export interface FoodPostViewLite {
  id: string
  author: {
    id: string
    name: string
    avatar: string | null
    typeLabel: string
  }
  content: string
  mediaUrl: string | null
  mediaKind: "image" | "video" | null
  category: string | null
  sport: string | null
  createdAt: string
}

/** Lista REAL dos posts que o próprio usuário favoritou (post publicado e
 * não deletado — a RLS de food_post_favorites já restringe ao dono). */
export async function fetchFoodSaved(limit = 50): Promise<FoodSavedPage> {
  const { data, error } = await supabase
    .from("food_post_favorites")
    .select(
      [
        "post_id",
        "created_at",
        "post:posts!food_post_favorites_post_id_fkey(" +
          "id, author_id, content, content_type, sport, category, media_urls," +
          "created_at, status, is_deleted," +
          "author:profiles!food_posts_author_id_fkey(id, full_name, avatar_url, account_type))",
      ].join(" "),
    )
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) return { ok: false, error: error.message, posts: [] }

  const rows = (data || []) as unknown as FoodFavoriteRow[]
  const posts: FoodPostViewLite[] = []
  for (const row of rows) {
    const p = row.post
    // Só publicado e não deletado — o favorito de post retirado some da lista.
    if (!p || p.is_deleted || p.status !== "publicado") continue
    const media = (p.media_urls && p.media_urls[0]) || null
    posts.push({
      id: p.id,
      author: {
        id: p.author_id,
        name: (p.author && p.author.full_name) || "Atleta Goplay",
        avatar: (p.author && p.author.avatar_url) || null,
        typeLabel: accountTypeLabel(
          (p.author && p.author.account_type) || null,
        ),
      },
      content: p.content,
      mediaUrl: media,
      mediaKind: p.content_type === "video" ? "video" : media ? "image" : null,
      category: p.category,
      sport: p.sport,
      createdAt: p.created_at,
    })
  }
  return { ok: true, posts }
}
