// GOPLAY FOOD SPORT — F2: feed real conectado ao Supabase.
// Serviço do feed: leitura de food_posts (RLS aplicada — só 'publicado' e não
// deletado), criação via RPC food_post_create (assinatura da F1 conferida no
// catálogo do banco) e upload real ao bucket 'food-posts' (caminho
// <auth.uid()>/<arquivo>, MIME e 15 MB validados no cliente E no bucket).
// Nenhuma contagem fictícia; reações/comentários/favoritos ficam para a F4.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { supabase } from "@/lib/supabase/client"

/** Categorias da interface FOOD SPORT (mesma lista aprovada do mockData,
 * agora vivendo aqui para o mock nunca misturar ao feed de produção). */
export const FOOD_CATEGORIES = [
  "Todos",
  "Pré treino",
  "Pós treino",
  "Receita",
  "Saudável",
  "Fitness",
  "Proteína",
  "Energia",
  "Hipertrofia",
  "Emagrecimento",
  "Nutrição esportiva",
  "Vegano",
  "Low carb",
  "Alimentação saudável",
]

export const FOOD_PAGE_SIZE = 10

const MAX_MEDIA_BYTES = 15 * 1024 * 1024 // 15 MB — limite do bucket food-posts
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "video/mp4"]

/** Linha real de food_posts (colunas da migration 20261211000000). */
export interface FoodPostRow {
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

/** Autor pronto para a UI (sem credencial inventada — tipo real da conta). */
export interface FoodPostAuthorView {
  id: string
  name: string
  avatar: string | null
  typeLabel: string
}

/** Post pronto para o FoodPostCard. */
export interface FoodPostView {
  id: string
  author: FoodPostAuthorView
  content: string
  mediaUrl: string | null
  mediaKind: "image" | "video" | null
  category: string | null
  sport: string | null
  createdAt: string
}

export interface FoodFeedPage {
  posts: FoodPostView[]
  hasMore: boolean
}

function accountTypeLabel(accountType: string | null): string {
  if (accountType === "club") return "Clube"
  if (accountType === "coach") return "Técnico"
  return "Atleta"
}

function toView(row: FoodPostRow): FoodPostView {
  const media = (row.media_urls && row.media_urls[0]) || null
  const kind: "image" | "video" | null =
    row.content_type === "video" ? "video" : media ? "image" : null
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
    mediaKind: kind,
    category: row.category,
    sport: row.sport,
    createdAt: row.created_at,
  }
}

/** Opções do fetch do feed — interface nomeada multilinha (formatter-proof). */
export interface FoodFeedFetchOptions {
  offset: number
  limit?: number
  /** Categoria da UI (ex.: "Receita"). null/"Todos" não filtra. */
  category?: string | null
}

/** Página do feed real. O filtro de status reforça a RLS (nunca a contorna). */
export async function fetchFoodPosts(
  options: FoodFeedFetchOptions,
): Promise<FoodFeedPage> {
  const limit = options.limit || FOOD_PAGE_SIZE
  let query = supabase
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

  const category =
    options.category &&
    options.category !== "Todos" &&
    options.category !== "Todas"
      ? options.category
      : null
  if (category) {
    query = query.eq("category", category)
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .range(options.offset, options.offset + limit)

  if (error) throw new Error(error.message)
  const rows = (data || []) as unknown as FoodPostRow[]
  // .range é inclusivo: busca limit+1 linhas para saber se há próxima página.
  const hasMore = rows.length > limit
  return {
    posts: rows.slice(0, limit).map(toView),
    hasMore,
  }
}

export interface FoodCreateInput {
  content: string
  contentType: string
  category: string | null
  sport: string | null
  mediaUrls: string[]
}

/** Criação REAL via RPC da F1 — assinatura conferida no catálogo do banco:
 * food_post_create(p_content text, p_content_type text, p_sport text,
 *   p_category text, p_media_urls text[], p_source_url text, p_source_type text)
 * O autor é SEMPRE auth.uid() no servidor (RPC security definer). */
export interface FoodMutationResult {
  ok: boolean
  id?: string
  error?: string
}

export async function createFoodPost(
  input: FoodCreateInput,
): Promise<FoodMutationResult> {
  const { data, error } = await supabase.rpc("food_post_create", {
    p_content: input.content,
    p_content_type: input.contentType,
    p_sport: input.sport,
    p_category: input.category,
    p_media_urls: input.mediaUrls.length > 0 ? input.mediaUrls : null,
    p_source_url: null,
    p_source_type: null,
  })
  if (error) return { ok: false, error: error.message }
  // formatter-proof — o formatter re-achata blocos inline de tipos.
  const result = data as FoodMutationResult
  if (!result || !result.ok) {
    return {
      ok: false,
      error: (result && result.error) || "Falha ao publicar.",
    }
  }
  return { ok: true, id: result.id }
}

/** Exclusão lógica via RPC da F1: food_post_delete(p_post_id uuid). */
export async function deleteFoodPost(
  postId: string,
): Promise<FoodMutationResult> {
  const { data, error } = await supabase.rpc("food_post_delete", {
    p_post_id: postId,
  })
  if (error) return { ok: false, error: error.message }
  const result = data as FoodMutationResult
  if (!result || !result.ok) {
    return { ok: false, error: (result && result.error) || "Falha ao excluir." }
  }
  return { ok: true }
}

export interface FoodMediaValidation {
  ok: boolean
  error?: string
}

/** Validação de arquivo: MIME aceito pelo bucket e 15 MB. */
export function validateFoodMedia(file: File): FoodMediaValidation {
  if (!ALLOWED_MIME.includes(file.type)) {
    return {
      ok: false,
      error: "Formato não aceito. Use JPEG, PNG, WebP (imagem) ou MP4 (vídeo).",
    }
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return { ok: false, error: "Arquivo maior que 15 MB." }
  }
  return { ok: true }
}

export interface FoodUploadResult {
  ok: boolean
  url?: string
  error?: string
}

/** Upload REAL ao bucket food-posts, no caminho do próprio auth.uid()
 * (exigência da policy de INSERT do bucket). Retorna a URL pública que
 * persiste na publicação — nada de URL local como definitiva. */
export async function uploadFoodMedia(
  file: File,
  userId: string,
): Promise<FoodUploadResult> {
  const check = validateFoodMedia(file)
  if (!check.ok) return { ok: false, error: check.error }

  const ext = file.name.includes(".")
    ? file.name
        .split(".")
        .pop()!
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
    : file.type === "video/mp4"
      ? "mp4"
      : "jpg"
  const safeExt = ext || "jpg"
  const path = `${userId}/${crypto.randomUUID()}.${safeExt}`

  const { error: uploadError } = await supabase.storage
    .from("food-posts")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    })

  if (uploadError) {
    return {
      ok: false,
      error: "Falha no envio do arquivo: " + uploadError.message,
    }
  }

  const { data: publicData } = supabase.storage
    .from("food-posts")
    .getPublicUrl(path)

  if (!publicData || !publicData.publicUrl) {
    return {
      ok: false,
      error: "Arquivo enviado, mas a URL pública não foi gerada.",
    }
  }
  return { ok: true, url: publicData.publicUrl }
}

/** Rótulo relativo do post ("Agora", "há 2 h", "há 3 d"…). */
export function foodTimeLabel(createdAt: string): string {
  const then = new Date(createdAt).getTime()
  if (Number.isNaN(then)) return ""
  const diffMs = Date.now() - then
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return "Agora"
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `há ${days} d`
  return new Date(createdAt).toLocaleDateString("pt-BR")
}
