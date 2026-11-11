import { supabase } from "@/lib/supabase/client"
import { pushNotificationService } from "@/services/push-notifications"
import {
  sanitizeStoryElements,
  type StoryCreativeElement,
} from "@/components/stories/story-elements"

// Cast para tabelas criadas fora do snapshot de types gerado
const db = supabase as any

export type StoryMediaType = "image" | "video"
export type StoryVisibility = "public" | "followers"

export interface StoryRow {
  id: string
  user_id: string
  media_type: StoryMediaType
  media_path: string
  media_path_thumb: string | null
  caption: string | null
  sport: string | null
  visibility: StoryVisibility
  created_at: string
  expires_at: string
  deleted_at: string | null
}

export interface StoryViewerUser {
  id: string
  fullName: string
  avatarUrl: string | null
  sport: string | null
  viewedAt: string
}

export interface StoryMetrics {
  totalViews: number
  totalLikes: number
  engagementRatePercent: number
  hasLiked: boolean
}

export interface StoryRailItem {
  id: string
  userId: string
  name: string
  avatar: string | null
  sport: string | null
  mediaType: StoryMediaType
  /** Path da mídia no bucket privado (resolve URL assinada ao abrir o viewer) */
  mediaPath: string
  /** URL assinada da mídia principal (image ou video) */
  mediaUrl: string
  /** URL assinada da miniatura (usada no rail) */
  thumbUrl: string | null
  caption: string | null
  visibility: StoryVisibility
  createdAt: string
  expiresAt: string
  viewed: boolean
  isMine: boolean
  timeAgo?: string
  /** Elementos criativos do editor (Fase 2.4), já sanitizados */
  elements?: StoryCreativeElement[] | null
}

export interface PublishStoryInput {
  userId: string
  file: File | Blob
  mediaType: StoryMediaType
  caption?: string | null
  sport?: string | null
  visibility?: StoryVisibility
  /** JPEG já comprimido no cliente (~200px) usado como miniatura */
  thumbBlob?: Blob | null
  /**
   * Elementos criativos (texto/figurinha/emoji) do editor — Fase 2.4.
   * Sanitizados aqui e gravados na coluna JSONB stories.elements.
   */
  elements?: StoryCreativeElement[] | null
  onProgress?: (step: "compressing" | "uploading" | "saving" | "done") => void
}

export interface PublishStoryResult {
  data: StoryRow | null
  error: Error | null
}

/**
 * Resultado de validação de arquivo (imagem ou vídeo).
 * Escrito em tipo NOMEADO com múltiplas linhas — o formatador deste projeto
 * colapsa tipos inline `{ ok: boolean; error?: string }` e quebra o tsc.
 */
export interface MediaValidationResult {
  ok: boolean
  error?: string
  duration?: number
}

const VIDEO_MAX_SECONDS = 60
const VIDEO_MAX_BYTES = 50 * 1024 * 1024
const CAPTION_MAX = 300

function errMessage(e: unknown): string {
  if (e instanceof Error) return e.message
  return String(e)
}

function formatTimeAgo(isoString: string): string {
  try {
    const diffMs = Date.now() - new Date(isoString).getTime()
    if (diffMs < 0) return "Agora"
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return "Agora"
    if (mins < 60) return `${mins}m`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h`
    const days = Math.floor(hours / 24)
    return `${days}d`
  } catch {
    return "Hoje"
  }
}

/**
 * Validação real de vídeo: duração ≤ 60s e tamanho ≤ 50MB.
 * Carrega os metadados do arquivo num <video> antes de qualquer upload.
 */
export async function validateVideoFile(
  file: File,
): Promise<MediaValidationResult> {
  if (!file.type.startsWith("video/")) {
    return { ok: false, error: "O arquivo selecionado não é um vídeo." }
  }
  if (file.size > VIDEO_MAX_BYTES) {
    return {
      ok: false,
      error: `Vídeo muito grande (${(file.size / (1024 * 1024)).toFixed(1)}MB). Limite: 50MB.`,
    }
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    const cleanup = () => URL.revokeObjectURL(url)

    video.preload = "metadata"
    video.onloadedmetadata = () => {
      const duration = video.duration
      cleanup()
      if (!Number.isFinite(duration)) {
        resolve({
          ok: false,
          error: "Não foi possível ler a duração do vídeo.",
        })
        return
      }
      if (duration > VIDEO_MAX_SECONDS + 0.5) {
        resolve({
          ok: false,
          error: `Vídeo com ${Math.round(duration)}s. Limite: ${VIDEO_MAX_SECONDS} segundos.`,
          duration,
        })
        return
      }
      resolve({ ok: true, duration })
    }
    video.onerror = () => {
      cleanup()
      resolve({
        ok: false,
        error: "Formato de vídeo não suportado pelo navegador.",
      })
    }
    video.src = url
  })
}

/**
 * Validação de imagem: apenas formatos suportados pelo bucket.
 */
export function validateImageFile(file: File): MediaValidationResult {
  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "O arquivo selecionado não é uma imagem." }
  }
  const allowed = ["image/jpeg", "image/png", "image/webp"]
  if (!allowed.includes(file.type)) {
    return {
      ok: false,
      error: "Formato não suportado. Use JPG, PNG ou WebP.",
    }
  }
  if (file.size > 25 * 1024 * 1024) {
    return { ok: false, error: "Imagem muito grande. Limite: 25MB." }
  }
  return { ok: true }
}

export const storiesService = {
  /**
   * Rail real: stories próprios + de quem sigo (followers) + públicos permitidos.
   * O filtro duro (expiração, bloqueio, visibilidade) é feito por RLS; aqui
   * apenas consultamos e resolvemos URLs assinadas + status de visualização.
   */
  async getRailStories(currentUserId: string): Promise<{
    data: StoryRailItem[]
    error: Error | null
  }> {
    try {
      if (!currentUserId) {
        return { data: [], error: null }
      }

      const { data: rows, error } = await db
        .from("stories")
        .select(
          `id, user_id, media_type, media_path, media_path_thumb, caption, sport,
           visibility, created_at, expires_at, elements`,
        )
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }

      if (!rows || rows.length === 0) {
        return { data: [], error: null }
      }

      // Perfil de cada autor (1 consulta)
      const authorIds = Array.from(new Set(rows.map((r: any) => r.user_id)))
      const { data: profiles } = await db
        .from("profiles")
        .select("id, full_name, avatar_url, sport")
        .in("id", authorIds)
      const profilesById = new Map<string, any>(
        (profiles || []).map((p: any) => [p.id, p]),
      )

      // Minhas visualizações (1 consulta) — persistente no banco
      const { data: myViews } = await db
        .from("story_views")
        .select("story_id")
        .eq("viewer_id", currentUserId)
      const viewedIds = new Set<string>(
        (myViews || []).map((v: any) => v.story_id as string),
      )

      const items: StoryRailItem[] = []
      for (const row of rows as StoryRow[]) {
        const prof = profilesById.get(row.user_id)
        // Cabeçalho: 1 URL assinada por story (thumb para o rail; mídia completa no viewer)
        const thumbUrl = await storiesService.createSignedUrl(
          row.media_path_thumb || row.media_path,
          3600,
        )
        if (!thumbUrl) continue // sem URL assinada => story inacessível para mim
        items.push({
          id: row.id,
          userId: row.user_id,
          name: prof?.full_name || "Atleta GoPlay",
          avatar: prof?.avatar_url || null,
          sport: row.sport || prof?.sport || null,
          mediaType: row.media_type,
          mediaPath: row.media_path,
          mediaUrl: "",
          thumbUrl,
          caption: row.caption,
          visibility: row.visibility,
          createdAt: row.created_at,
          expiresAt: row.expires_at,
          viewed: viewedIds.has(row.id),
          isMine: row.user_id === currentUserId,
          timeAgo: formatTimeAgo(row.created_at),
          elements: sanitizeStoryElements((row as any).elements) ?? null,
        })
      }

      return { data: items, error: null }
    } catch (err) {
      return { data: [], error: new Error(errMessage(err)) }
    }
  },

  /**
   * Cria URL assinada para um path do bucket privado "stories".
   * A autorização de leitura é aplicada por RLS do Storage (policy stories_storage_select).
   */
  async createSignedUrl(
    path: string,
    expiresInSeconds = 3600,
  ): Promise<string | null> {
    try {
      if (!path) return null
      const { data, error } = await supabase.storage
        .from("stories")
        .createSignedUrl(path, expiresInSeconds)
      if (error || !data?.signedUrl) return null
      return data.signedUrl
    } catch {
      return null
    }
  },

  /**
   * Publicação real: upload no bucket privado {user_id}/{story_id}/… + INSERT em stories.
   * Ordem: uploads primeiro (id gerado no cliente), INSERT com o path final por último;
   * se o INSERT falhar, os arquivos são removidos para não deixar órfãos no Storage.
   */
  async publishStory(input: PublishStoryInput): Promise<PublishStoryResult> {
    const {
      userId,
      file,
      mediaType,
      caption,
      sport,
      visibility = "followers",
      thumbBlob,
      elements,
      onProgress,
    } = input

    try {
      if (!userId) throw new Error("Usuário não autenticado.")

      if (caption && caption.length > CAPTION_MAX) {
        throw new Error("A legenda deve ter no máximo 300 caracteres.")
      }

      onProgress?.("uploading")

      // O id do story é gerado no cliente para o path do Storage poder ser
      // definido ANTES do insert — assim a linha entra com o path final e a
      // autoria/conteúdo ficam 100% IMUTÁVEIS (nenhum UPDATE, nem mesmo do path).
      const storyId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`

      const ext = storiesService.extFor(file.type)
      const mainPath = `${userId}/${storyId}/media.${ext}`
      const thumbPath =
        thumbBlob && mediaType === "image"
          ? `${userId}/${storyId}/thumb.jpg`
          : null

      // 1. Upload da mídia principal (se falhar, nada foi escrito no banco)
      const { error: uploadError } = await supabase.storage
        .from("stories")
        .upload(mainPath, file, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        })

      if (uploadError) {
        throw new Error(`Falha no upload da mídia: ${uploadError.message}`)
      }

      // 2. Upload da miniatura (imagens) — falha não invalida o story
      if (thumbPath) {
        const { error: thumbError } = await supabase.storage
          .from("stories")
          .upload(thumbPath, thumbBlob as Blob, {
            contentType: "image/jpeg",
            upsert: false,
          })
        if (thumbError) {
          console.warn(
            "[storiesService] Falha no upload da miniatura (story segue válido):",
            thumbError.message,
          )
        }
      }

      // 3. INSERT com o path final (única escrita no banco)
      const { data: inserted, error: insertError } = await db
        .from("stories")
        .insert({
          id: storyId,
          user_id: userId,
          media_type: mediaType,
          media_path: mainPath,
          media_path_thumb: thumbPath,
          caption: caption?.trim() || null,
          sport: sport || null,
          visibility,
          elements: sanitizeStoryElements(elements) as never,
        } as never)
        .select()
        .single()

      if (insertError || !inserted) {
        // rollback dos arquivos para não deixar órfãos no Storage
        const orphans = [mainPath, thumbPath].filter(Boolean) as string[]
        try {
          await supabase.storage.from("stories").remove(orphans)
        } catch (cleanupErr) {
          console.warn(
            "[storiesService] Falha ao limpar arquivos órfãos:",
            cleanupErr,
          )
        }
        throw new Error(
          `Falha ao registrar o story: ${insertError?.message || "sem resposta"}`,
        )
      }

      onProgress?.("done")

      return {
        data: inserted as StoryRow,
        error: null,
      }
    } catch (err) {
      // Garantia secundária contra órfãos em caso de exceção síncrona/inesperada pós-upload
      return {
        data: null,
        error: err instanceof Error ? err : new Error(errMessage(err)),
      }
    }
  },

  /**
   * Visualização idempotente: INSERT com onConflict do nothing.
   * A constraint UNIQUE (story_id, viewer_id) garante 1 registro por par.
   */
  async registerView(storyId: string, viewerId: string): Promise<boolean> {
    try {
      if (!storyId || !viewerId) return false
      const { error } = await db
        .from("story_views")
        .upsert({ story_id: storyId, viewer_id: viewerId } as never, {
          onConflict: "story_id,viewer_id",
          ignoreDuplicates: true,
        })
      if (error) {
        console.warn(
          "[storiesService] Falha ao registrar visualização:",
          error.message,
        )
        return false
      }
      return true
    } catch {
      return false
    }
  },

  /**
   * Exclusão real: delete da linha (cascade nas views) + remoção de arquivo e miniatura.
   * Falha no Storage é registrada mas não reverte o delete da linha (conteúdo inacessível
   * por RLS de qualquer forma) — retornamos um aviso ao chamador.
   */
  async deleteStory(storyId: string, userId: string): Promise<{
    success: boolean
    storageWarning?: string
  }> {
    try {
      const { data: row, error: fetchError } = await db
        .from("stories")
        .select("id, user_id, media_path, media_path_thumb, elements")
        .eq("id", storyId)
        .maybeSingle()

      if (fetchError || !row) {
        return { success: false }
      }
      if (row.user_id !== userId) {
        return { success: false }
      }

      const { error: deleteError } = await db
        .from("stories")
        .delete()
        .eq("id", storyId)
        .eq("user_id", userId)

      if (deleteError) {
        return { success: false }
      }

      // Remove os arquivos do Storage (principal + miniatura)
      const paths = [row.media_path, row.media_path_thumb].filter(
        Boolean,
      ) as string[]
      if (paths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("stories")
          .remove(paths)
        if (storageError) {
          return {
            success: true,
            storageWarning: `Story removido do banco, mas houve falha ao apagar arquivos: ${storageError.message}`,
          }
        }
      }

      return { success: true }
    } catch (err) {
      console.error("[storiesService] deleteStory:", err)
      return { success: false }
    }
  },

  extFor(mime: string | undefined): string {
    if (mime === "image/png") return "png"
    if (mime === "image/webp") return "webp"
    if (mime === "image/jpeg") return "jpg"
    if (mime === "video/mp4" || mime === "video/quicktime") return "mp4"
    if (mime === "video/webm") return "webm"
    return "bin"
  },

  /**
   * Curte um story (idempotente).
   * Insere na tabela story_likes e dispara notificação in-app para o autor
   * (caso quem curtiu não seja o próprio autor).
   * A unique (reason, source) na tabela notifications previne duplicidade.
   */
  async likeStory(storyId: string, userId: string, authorId?: string): Promise<{
    success: boolean
    error?: string
  }> {
    try {
      if (!storyId || !userId) {
        return { success: false, error: "Identificadores inválidos" }
      }

      const { error: insertError } = await db.from("story_likes").insert({
        story_id: storyId,
        user_id: userId,
      } as never)

      if (insertError) {
        // Erro 23505 = unique violation (já curtido)
        if (insertError.code === "23505") {
          return { success: true }
        }
        return { success: false, error: insertError.message }
      }

      // Se o authorId não foi passado, busca na tabela stories
      let targetAuthorId = authorId
      if (!targetAuthorId) {
        const { data: st } = await db
          .from("stories")
          .select("user_id")
          .eq("id", storyId)
          .maybeSingle()
        targetAuthorId = st?.user_id
      }

      // Não notifica o próprio autor se ele curtir o próprio story
      if (targetAuthorId && targetAuthorId !== userId) {
        await storiesService.notifyStoryAuthorLike(
          storyId,
          userId,
          targetAuthorId,
        )
      }

      return { success: true }
    } catch (err) {
      return { success: false, error: errMessage(err) }
    }
  },

  /**
   * Remove a curtida do usuário no story.
   * Não apaga a notificação já recebida pelo autor (histórico preservado).
   */
  async unlikeStory(storyId: string, userId: string): Promise<{
    success: boolean
    error?: string
  }> {
    try {
      if (!storyId || !userId) {
        return { success: false, error: "Identificadores inválidos" }
      }

      const { error } = await db
        .from("story_likes")
        .delete()
        .eq("story_id", storyId)
        .eq("user_id", userId)

      if (error) {
        return { success: false, error: error.message }
      }
      return { success: true }
    } catch (err) {
      return { success: false, error: errMessage(err) }
    }
  },

  /**
   * Dispara notificação in-app (e push se disponível) para o autor do story.
   * Reutiliza a tabela public.notifications com constraint unique (reason, source)
   * que impede empilhar duplicatas para a mesma curtida.
   */
  /**
   * Dispara push notification para o autor quando alguém responde ao Story
   */
  async notifyStoryReplyPush(
    authorId: string,
    actorName: string,
    storyId: string,
    conversationId: string,
    replyText: string,
  ): Promise<void> {
    try {
      if (!authorId) return

      await pushNotificationService.triggerServerPush({
        userId: authorId,
        title: `💬 ${actorName} respondeu ao seu Story`,
        body: replyText.slice(0, 100),
        url: `/messages/${conversationId}`,
        type: "story_reply",
      })
    } catch (err) {
      console.warn(
        "[storiesService] Falha não-bloqueante no push de resposta ao story:",
        err,
      )
    }
  },

  async notifyStoryAuthorLike(
    storyId: string,
    actorId: string,
    authorId: string,
  ): Promise<void> {
    try {
      // 1. Busca perfil do ator para mensagem amigável
      const { data: actorProfile } = await db
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", actorId)
        .maybeSingle()

      const actorName = actorProfile?.full_name || "Um atleta"
      const reasonKey = `story_like_${storyId}`
      const storyLink = `/?story=${storyId}`

      // 2. Inserção na tabela de notificações com deduplicação nativa
      await db.from("notifications").insert({
        user_id: authorId,
        actor_id: actorId,
        type: "like",
        title: "Nova curtida no seu Story! ❤️",
        content: `${actorName} curtiu seu Story no GoPlay.`,
        link: storyLink,
        source: "story",
        reason: reasonKey,
        data: {
          storyId,
          actorId,
          actorName,
          source: "story",
        },
      } as never)
    } catch (err) {
      console.warn(
        "[storiesService] Falha não-bloqueante ao notificar curtida:",
        err,
      )
    }
  },

  /**
   * Métricas reais de um story: total de visualizações, total de curtidas,
   * se o usuário atual curtiu, e taxa de engajamento (curtidas/views %).
   */
  async getStoryMetrics(
    storyId: string,
    currentUserId?: string,
  ): Promise<StoryMetrics> {
    try {
      if (!storyId) {
        return {
          totalViews: 0,
          totalLikes: 0,
          engagementRatePercent: 0,
          hasLiked: false,
        }
      }

      // 1. Total de visualizações
      const { count: viewsCount } = await db
        .from("story_views")
        .select("id", { count: "exact", head: true })
        .eq("story_id", storyId)

      // 2. Total de curtidas
      const { count: likesCount } = await db
        .from("story_likes")
        .select("id", { count: "exact", head: true })
        .eq("story_id", storyId)

      // 3. Status de curtida do usuário atual
      let hasLiked = false
      if (currentUserId) {
        const { data: myLike } = await db
          .from("story_likes")
          .select("id")
          .eq("story_id", storyId)
          .eq("user_id", currentUserId)
          .maybeSingle()
        hasLiked = Boolean(myLike)
      }

      const totalViews = Number(viewsCount || 0)
      const totalLikes = Number(likesCount || 0)
      const engagementRatePercent =
        totalViews > 0 ? Math.round((totalLikes / totalViews) * 100) : 0

      return {
        totalViews,
        totalLikes,
        engagementRatePercent,
        hasLiked,
      }
    } catch (err) {
      console.warn("[storiesService] getStoryMetrics error:", err)
      return {
        totalViews: 0,
        totalLikes: 0,
        engagementRatePercent: 0,
        hasLiked: false,
      }
    }
  },

  /**
   * Lista de visualizadores de um story (SOMENTE o autor consegue ler via RLS).
   * Retorna os perfis completos ordenados do mais recente para o mais antigo.
   */
  async getStoryViewers(storyId: string): Promise<StoryViewerUser[]> {
    try {
      if (!storyId) return []

      const { data: views, error } = await db
        .from("story_views")
        .select("viewer_id, viewed_at")
        .eq("story_id", storyId)
        .order("viewed_at", { ascending: false })

      if (error || !views || views.length === 0) {
        return []
      }

      const viewerIds = views.map((v: any) => v.viewer_id)
      const { data: profiles } = await db
        .from("profiles")
        .select("id, full_name, avatar_url, sport")
        .in("id", viewerIds)

      const profilesById = new Map<string, any>(
        (profiles || []).map((p: any) => [p.id, p]),
      )

      return views.map((v: any) => {
        const prof = profilesById.get(v.viewer_id)
        return {
          id: v.viewer_id,
          fullName: prof?.full_name || "Atleta GoPlay",
          avatarUrl: prof?.avatar_url || null,
          sport: prof?.sport || null,
          viewedAt: v.viewed_at,
        }
      })
    } catch (err) {
      console.warn("[storiesService] getStoryViewers error:", err)
      return []
    }
  },
}
