// Central de Oportunidades — C4 — inteligência da Central: recomendações
// ("Para você"), favoritos, preferências de alerta, telemetria e painel
// admin. Espelha as RPCs SECURITY DEFINER da migration
// 20261210000000 (opportunities_for_you, opportunity_favorite_toggle,
// opportunity_favorites_list, alert_preferences_get/upsert,
// alert_notify_new_opportunity, opportunity_track_event,
// admin_opportunity_dashboard) e as policies RLS de
// sport_opportunity_favorites e sport_alert_preferences.
// Nenhum dado fictício. Interfaces nomeadas multilinha — formatter-proof
// (convenção 0.0.1349).
import { supabase } from "@/lib/supabase/client"

/** Motivos legíveis devolvidos pela RPC opportunities_for_you. */
export type OpportunityReason = "Mesma modalidade" | "Posição compatível" | "Categoria compatível" | "Mesma cidade" | "Mesmo estado" | "Nível compatível"

/** Oportunidade recomendada (campos públicos de sport_opportunities). */
export interface RecommendedOpportunity {
  id: string
  title: string
  organization_name: string | null
  opportunity_type: string | null
  sport: string | null
  category: string | null
  gender: string | null
  level: string | null
  country: string | null
  state: string | null
  city: string | null
  age_min: number | null
  age_max: number | null
  application_deadline: string | null
  expires_at: string | null
  image_urls: string[] | null
  reasons: string[]
}

/** Item da lista de favoritos (sempre com a oportunidade embutida). */
export interface OpportunityFavoriteItem {
  opportunity_id: string
  favorited_at: string
  expired: boolean
  opportunity: RecommendedOpportunity
}

/** Preferências de alerta do atleta (tabela sport_alert_preferences). */
export interface SportAlertPreferences {
  sports: string[]
  categories: string[]
  opportunity_types: string[]
  state: string | null
  city: string | null
  radius_km: number
  frequency: "instantaneo" | "diario" | "semanal"
  alerts_enabled: boolean
}

/** Preferências brutas lidas da RPC (valores default já normalizados). */
export interface SportAlertPreferencesRaw {
  alerts_enabled: boolean
  sports: string[]
  categories: string[]
  opportunity_types: string[]
  state: string | null
  city: string | null
  radius_km: number
  frequency: string
}

/** Entrada de upsert — todos os campos opcionais exceto o que se envia. */
export interface SportAlertPreferencesInput {
  alerts_enabled?: boolean
  sports?: string[]
  categories?: string[]
  opportunity_types?: string[]
  state?: string | null
  city?: string | null
  radius_km?: number
  frequency?: "instantaneo" | "diario" | "semanal"
}

/** Indicadores REAIS do painel admin (RPC admin_opportunity_dashboard). */
export interface OpportunityDashboardMetrics {
  published_total: number
  verified_total: number
  pending_review_total: number
  rejected_total: number
  expired_total: number
  suspended_total: number
  applications_received_total: number
  favorites_total: number
  alerts_sent_total: number
  recommendation_shown_total: number
  opportunity_view_total: number
  opportunity_click_total: number
  published_by_sport: SportCountBySportEntry[]
  verified_by_sport: SportCountBySportEntry[]
}

/** Par {modalidade, total} do dashboard — interface nomeada multilinha, formatter-proof. */
export interface SportCountBySportEntry {
  sport: string
  total: number
}

export interface RecommendationsResult {
  data: RecommendedOpportunity[]
  error: string | null
}

export interface FavoritesListResult {
  data: OpportunityFavoriteItem[]
  error: string | null
}

export interface FavoriteToggleResult {
  favorited: boolean
  error: string | null
}

export interface AlertPreferencesResult {
  data: SportAlertPreferences | null
  error: string | null
}

export interface AlertPreferencesWriteResult {
  ok: boolean
  error: string | null
}

export interface TrackEventResult {
  ok: boolean
  error: string | null
}

export interface OpportunityDashboardResult {
  data: OpportunityDashboardMetrics | null
  error: string | null
}

/** Filtros aceitos por opportunities_for_you (tudo opcional). */
export interface OpportunitiesForYouInput {
  sport?: string | null
  position?: string | null
  category?: string | null
  age?: number | null
  gender?: string | null
  state?: string | null
  city?: string | null
  radiusKm?: number | null
  limit?: number | null
}

const VALID_FREQUENCIES: readonly string[] = [
  "instantaneo",
  "diario",
  "semanal",
]

function mapRpcError(raw: unknown): string {
  let message = "Erro inesperado"
  if (typeof raw === "string") {
    message = raw
  } else if (raw && typeof raw === "object" && "message" in raw) {
    message = String((raw as { message?: unknown }).message)
  }
  return message
}

function str(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value)
}

function strArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v)) : []
}

function num(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** Linha crua devolvida pela RPC opportunities_for_you (jsonb). */
interface RecommendedOpportunityRow {
  id: unknown
  title: unknown
  organization_name: unknown
  opportunity_type: unknown
  sport: unknown
  category: unknown
  gender: unknown
  level: unknown
  country: unknown
  state: unknown
  city: unknown
  age_min: unknown
  age_max: unknown
  application_deadline: unknown
  expires_at: unknown
  image_urls: unknown
  reasons: unknown
}

function mapRecommended(
  row: RecommendedOpportunityRow,
): RecommendedOpportunity {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    organization_name: str(row.organization_name),
    opportunity_type: str(row.opportunity_type),
    sport: str(row.sport),
    category: str(row.category),
    gender: str(row.gender),
    level: str(row.level),
    country: str(row.country),
    state: str(row.state),
    city: str(row.city),
    age_min: num(row.age_min),
    age_max: num(row.age_max),
    application_deadline: str(row.application_deadline),
    expires_at: str(row.expires_at),
    image_urls: Array.isArray(row.image_urls)
      ? row.image_urls.map((u) => String(u))
      : null,
    reasons: strArray(row.reasons),
  }
}

/** Item cru da RPC opportunity_favorites_list (jsonb). */
interface FavoriteItemRow {
  opportunity_id: unknown
  favorited_at: unknown
  expired: unknown
  opportunity: unknown
}

function mapFavoriteItem(row: FavoriteItemRow): OpportunityFavoriteItem {
  const nested = (row.opportunity ?? {}) as Record<string, unknown>
  return {
    opportunity_id: String(row.opportunity_id ?? ""),
    favorited_at: String(row.favorited_at ?? ""),
    expired: row.expired === true,
    opportunity: mapRecommended(nested as RecommendedOpportunityRow),
  }
}

export const opportunitiesIntelligenceService = {
  /**
   * Recomendações "Para você" — RPC opportunities_for_you (status='publicada',
   * não expiradas; obrigatórios = exclui incompatíveis, preferenciais = ordena
   * e gera motivos legíveis; SEM percentuais de compatibilidade).
   */
  async forYou(
    input: OpportunitiesForYouInput,
  ): Promise<RecommendationsResult> {
    try {
      const { data, error } = await supabase.rpc("opportunities_for_you", {
        p_sport: input.sport ?? null,
        p_position: input.position ?? null,
        p_category: input.category ?? null,
        p_age: input.age ?? null,
        p_gender: input.gender ?? null,
        p_state: input.state ?? null,
        p_city: input.city ?? null,
        p_radius_km: input.radiusKm ?? null,
        p_limit: input.limit ?? 20,
      })
      if (error) return { data: [], error: mapRpcError(error) }
      return {
        data: (Array.isArray(data) ? data : []).map((r) =>
          mapRecommended(r as unknown as RecommendedOpportunityRow),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: mapRpcError(err) }
    }
  },

  /** Favoritar/desfavoratar via RPC opportunity_favorite_toggle (idempotente). */
  async toggleFavorite(opportunityId: string): Promise<FavoriteToggleResult> {
    try {
      const { data, error } = await supabase.rpc(
        "opportunity_favorite_toggle",
        { p_opportunity_id: opportunityId },
      )
      if (error) {
        return { favorited: false, error: mapRpcError(error) }
      }
      const payload = (data ?? {}) as { favorited?: unknown }
      return { favorited: payload.favorited === true, error: null }
    } catch (err) {
      return { favorited: false, error: mapRpcError(err) }
    }
  },

  /**
   * Lista os favoritos do atleta autenticado (RPC
   * opportunity_favorites_list — só ativas/publicadas; expiradas marcadas
   * como expiradas, nunca como abertas).
   */
  async listFavorites(): Promise<FavoritesListResult> {
    try {
      const { data, error } = await supabase.rpc("opportunity_favorites_list")
      if (error) return { data: [], error: mapRpcError(error) }
      return {
        data: (Array.isArray(data) ? data : []).map((r) =>
          mapFavoriteItem(r as unknown as FavoriteItemRow),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: mapRpcError(err) }
    }
  },

  /** Lê as preferências de alerta do atleta (RPC alert_preferences_get). */
  async getAlertPreferences(): Promise<AlertPreferencesResult> {
    try {
      const { data, error } = await supabase.rpc("alert_preferences_get")
      if (error) return { data: null, error: mapRpcError(error) }
      if (!data) return { data: null, error: null }
      const raw = (
        Array.isArray(data) ? data[0] : data
      ) as Record<string, unknown>
      const frequency = str(raw.frequency) ?? "instantaneo"
      return {
        data: {
          alerts_enabled: raw.alerts_enabled === true,
          sports: strArray(raw.sports),
          categories: strArray(raw.categories),
          opportunity_types: strArray(raw.opportunity_types),
          state: str(raw.state),
          city: str(raw.city),
          radius_km: num(raw.radius_km) ?? 50,
          frequency: (VALID_FREQUENCIES.includes(frequency)
            ? frequency
            : "instantaneo") as SportAlertPreferences["frequency"],
        },
        error: null,
      }
    } catch (err) {
      return { data: null, error: mapRpcError(err) }
    }
  },

  /**
   * Grava as preferências de alerta via RPC alert_preferences_upsert
   * (validação server-side de valores — o banco é quem decide).
   */
  async upsertAlertPreferences(
    input: SportAlertPreferencesInput,
  ): Promise<AlertPreferencesWriteResult> {
    try {
      const payload: Record<string, unknown> = {}
      if (input.alerts_enabled !== undefined) {
        payload.alerts_enabled = input.alerts_enabled
      }
      if (input.sports !== undefined) payload.sports = input.sports
      if (input.categories !== undefined) {
        payload.categories = input.categories
      }
      if (input.opportunity_types !== undefined) {
        payload.opportunity_types = input.opportunity_types
      }
      if (input.state !== undefined) payload.state = input.state
      if (input.city !== undefined) payload.city = input.city
      if (input.radius_km !== undefined) payload.radius_km = input.radius_km
      if (input.frequency !== undefined) payload.frequency = input.frequency
      const { error } = await supabase.rpc("alert_preferences_upsert", {
        p_prefs: payload,
      })
      if (error) return { ok: false, error: mapRpcError(error) }
      return { ok: true, error: null }
    } catch (err) {
      return { ok: false, error: mapRpcError(err) }
    }
  },

  /**
   * Telemetria de interação via RPC opportunity_track_event →
   * analytics_events. Eventos válidos: 'opportunity_view',
   * 'opportunity_click', 'recommendation_shown' (recomendação exibida NUNCA
   * conta como candidatura/conversão). Falha silenciosa: telemetria não deve
   * bloquear a navegação do atleta.
   */
  async trackEvent(
    eventName: "opportunity_view" | "opportunity_click" | "recommendation_shown",
    opportunityId: string,
    sessionId?: string | null,
  ): Promise<TrackEventResult> {
    try {
      const { error } = await supabase.rpc("opportunity_track_event", {
        p_event_name: eventName,
        p_target_id: opportunityId,
        p_session_id: sessionId ?? null,
      })
      if (error) return { ok: false, error: mapRpcError(error) }
      return { ok: true, error: null }
    } catch (err) {
      return { ok: false, error: mapRpcError(err) }
    }
  },

  /**
   * Painel admin: RPC admin_opportunity_dashboard (admin-only no banco via
   * is_current_user_admin).
   */
  async adminDashboard(): Promise<OpportunityDashboardResult> {
    try {
      const { data, error } = await supabase.rpc("admin_opportunity_dashboard")
      if (error) return { data: null, error: mapRpcError(error) }
      if (!data) return { data: null, error: null }
      const raw = (
        Array.isArray(data) ? data[0] : data
      ) as Record<string, unknown>
      const bySport = (arr: unknown): SportCountBySportEntry[] =>
        Array.isArray(arr)
          ? arr.map((item) => {
              const entry = (item ?? {}) as Record<string, unknown>
              return {
                sport: String(entry.sport ?? ""),
                total: num(entry.total) ?? 0,
              }
            })
          : []
      return {
        data: {
          published_total: num(raw.published_total) ?? 0,
          verified_total: num(raw.verified_total) ?? 0,
          pending_review_total: num(raw.pending_review_total) ?? 0,
          rejected_total: num(raw.rejected_total) ?? 0,
          expired_total: num(raw.expired_total) ?? 0,
          suspended_total: num(raw.suspended_total) ?? 0,
          applications_received_total:
            num(raw.applications_received_total) ?? 0,
          favorites_total: num(raw.favorites_total) ?? 0,
          alerts_sent_total: num(raw.alerts_sent_total) ?? 0,
          recommendation_shown_total: num(raw.recommendation_shown_total) ?? 0,
          opportunity_view_total: num(raw.opportunity_view_total) ?? 0,
          opportunity_click_total: num(raw.opportunity_click_total) ?? 0,
          published_by_sport: bySport(raw.published_by_sport),
          verified_by_sport: bySport(raw.verified_by_sport),
        },
        error: null,
      }
    } catch (err) {
      return { data: null, error: mapRpcError(err) }
    }
  },
}
