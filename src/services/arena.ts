import { supabase } from "@/lib/supabase/client"
import type {
  NewsArticle,
  NewsSource,
  NewsArticleInput,
  NewsSourceInput,
  NewsArticleStatus,
} from "@/types/arena"

export * from "@/types/arena"

function errMessage(error: unknown): string {
  if (!error) return "Erro desconhecido"
  if (typeof error === "string") return error
  if (typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message)
  }
  return "Erro ao processar requisição"
}

export const arenaService = {
  // ----------------------------------------------------
  // LEITURA PÚBLICA (ArenaGo.tsx)
  // ----------------------------------------------------
  async getPublishedArticles(filters?: {
    category?: string
    sport?: string
    search?: string
    limit?: number
  }): Promise<{
    data: NewsArticle[]
    error: string | null
  }> {
    try {
      let query = supabase
        .from("news_articles")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })

      if (
        filters?.category &&
        filters.category !== "all" &&
        filters.category !== "Todos"
      ) {
        query = query.eq("category", filters.category)
      }

      if (
        filters?.sport &&
        filters.sport !== "all" &&
        filters.sport !== "Todos"
      ) {
        query = query.eq("sport", filters.sport)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      } else {
        query = query.limit(50)
      }

      const { data, error } = await query

      if (error) {
        return { data: [], error: errMessage(error) }
      }

      let list = (data || []) as unknown as NewsArticle[]

      if (filters?.search && filters.search.trim()) {
        const term = filters.search.trim().toLowerCase()
        list = list.filter(
          (a) =>
            a.title.toLowerCase().includes(term) ||
            a.summary.toLowerCase().includes(term) ||
            a.source_name.toLowerCase().includes(term) ||
            (a.broadcaster && a.broadcaster.toLowerCase().includes(term)),
        )
      }

      return { data: list, error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async getPublishedArticleById(id: string): Promise<{
    data: NewsArticle | null
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_articles")
        .select("*")
        .eq("id", id)
        .eq("status", "published")
        .maybeSingle()

      if (error) {
        return { data: null, error: errMessage(error) }
      }

      return { data: data as unknown as NewsArticle || null, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  // ----------------------------------------------------
  // ADMIN: ARTIGOS (news_articles)
  // ----------------------------------------------------
  async adminListArticles(): Promise<{
    data: NewsArticle[]
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_articles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200)

      if (error) {
        return { data: [], error: errMessage(error) }
      }

      return { data: (data || []) as unknown as NewsArticle[], error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async adminCreateArticle(input: NewsArticleInput): Promise<{
    data: NewsArticle | null
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = {
        title: input.title.trim(),
        summary: input.summary.trim(),
        content: (input.content || "").trim(),
        image_url: input.image_url || null,
        category: input.category,
        sport: input.sport,
        source_name: input.source_name.trim(),
        source_url: input.source_url?.trim() || null,
        author: input.author?.trim() || "Redação",
        broadcaster: input.broadcaster?.trim() || null,
        event_date: input.event_date || null,
        event_time: input.event_time?.trim() || null,
        status: input.status || "draft",
        is_featured: Boolean(input.is_featured),
        published_at:
          input.status === "published"
            ? input.published_at || new Date().toISOString()
            : null,
      }

      const { data, error } = await supabase
        .from("news_articles")
        .insert(payload as never)
        .select()
        .single()

      if (error) {
        return { data: null, error: errMessage(error) }
      }

      return { data: data as unknown as NewsArticle || null, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async adminUpdateArticle(
    id: string,
    input: Partial<NewsArticleInput>,
  ): Promise<{
    data: NewsArticle | null
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = {}
      if (input.title !== undefined) payload.title = input.title.trim()
      if (input.summary !== undefined) payload.summary = input.summary.trim()
      if (input.content !== undefined) payload.content = input.content.trim()
      if (input.image_url !== undefined)
        payload.image_url = input.image_url || null
      if (input.category !== undefined) payload.category = input.category
      if (input.sport !== undefined) payload.sport = input.sport
      if (input.source_name !== undefined)
        payload.source_name = input.source_name.trim()
      if (input.source_url !== undefined)
        payload.source_url = input.source_url?.trim() || null
      if (input.author !== undefined) payload.author = input.author.trim()
      if (input.broadcaster !== undefined)
        payload.broadcaster = input.broadcaster?.trim() || null
      if (input.event_date !== undefined)
        payload.event_date = input.event_date || null
      if (input.event_time !== undefined)
        payload.event_time = input.event_time?.trim() || null
      if (input.status !== undefined) {
        payload.status = input.status
        if (input.status === "published" && !input.published_at) {
          payload.published_at = new Date().toISOString()
        } else if (input.status === "draft") {
          payload.published_at = null
        }
      }
      if (input.published_at !== undefined)
        payload.published_at = input.published_at
      if (input.is_featured !== undefined)
        payload.is_featured = Boolean(input.is_featured)

      const { data, error } = await supabase
        .from("news_articles")
        .update(payload as never)
        .eq("id", id)
        .select()
        .single()

      if (error) {
        return { data: null, error: errMessage(error) }
      }

      return { data: data as unknown as NewsArticle || null, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async adminSetArticleStatus(id: string, status: NewsArticleStatus): Promise<{
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = {
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
      }
      const { error } = await supabase
        .from("news_articles")
        .update(payload as never)
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  async adminToggleFeatured(id: string, currentFeatured: boolean): Promise<{
    error: string | null
  }> {
    try {
      const { error } = await supabase
        .from("news_articles")
        .update({ is_featured: !currentFeatured } as never)
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  async adminDeleteArticle(id: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("news_articles")
        .delete()
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  // ----------------------------------------------------
  // ADMIN: FONTES (news_sources)
  // ----------------------------------------------------
  async adminListSources(): Promise<{
    data: NewsSource[]
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("news_sources")
        .select("*")
        .order("name", { ascending: true })

      if (error) {
        return { data: [], error: errMessage(error) }
      }

      return { data: (data || []) as unknown as NewsSource[], error: null }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async adminCreateSource(input: NewsSourceInput): Promise<{
    data: NewsSource | null
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = {
        name: input.name.trim(),
        source_type: input.source_type,
        feed_url: input.feed_url?.trim() || null,
        sport_categories: input.sport_categories || [],
        is_active: input.is_active ?? true,
      }

      const { data, error } = await supabase
        .from("news_sources")
        .insert(payload as never)
        .select()
        .single()

      if (error) {
        return { data: null, error: errMessage(error) }
      }

      return { data: data as unknown as NewsSource || null, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async adminUpdateSource(
    id: string,
    input: Partial<NewsSourceInput>,
  ): Promise<{
    data: NewsSource | null
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = {}
      if (input.name !== undefined) payload.name = input.name.trim()
      if (input.source_type !== undefined)
        payload.source_type = input.source_type
      if (input.feed_url !== undefined)
        payload.feed_url = input.feed_url?.trim() || null
      if (input.sport_categories !== undefined)
        payload.sport_categories = input.sport_categories
      if (input.is_active !== undefined) payload.is_active = input.is_active

      const { data, error } = await supabase
        .from("news_sources")
        .update(payload as never)
        .eq("id", id)
        .select()
        .single()

      if (error) {
        return { data: null, error: errMessage(error) }
      }

      return { data: data as unknown as NewsSource || null, error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async adminToggleSourceActive(id: string, currentActive: boolean): Promise<{
    error: string | null
  }> {
    try {
      const { error } = await supabase
        .from("news_sources")
        .update({ is_active: !currentActive } as never)
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  async adminDeleteSource(id: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("news_sources")
        .delete()
        .eq("id", id)
      return { error: error ? errMessage(error) : null }
    } catch (err) {
      return { error: errMessage(err) }
    }
  },

  // ----------------------------------------------------
  // UPLOAD DE IMAGEM EDITORIAL (bucket public-assets, prefixo arena/)
  // ----------------------------------------------------
  async adminUploadArticleImage(file: File): Promise<{
    url: string | null
    error: string | null
  }> {
    try {
      const ext = file.name.split(".").pop() || "jpg"
      const path = `arena/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`

      const { error } = await supabase.storage
        .from("public-assets")
        .upload(path, file, { contentType: file.type, upsert: true })

      if (error) {
        return { url: null, error: error.message }
      }

      const { data } = supabase.storage.from("public-assets").getPublicUrl(path)
      return { url: data.publicUrl, error: null }
    } catch (err) {
      return { url: null, error: errMessage(err) }
    }
  },
}
