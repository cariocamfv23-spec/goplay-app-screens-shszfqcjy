// Goplay Match — Onda 1 (fundação): necessidades de equipes, procura de
// atletas, motor de compatibilidade, interesses e denúncias.
// Tudo via RPC SECURITY DEFINER server-side (migration 20261207000000).
// Nenhum dado fictício; estado inicial do catálogo é VAZIO por design.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).
import { supabase } from "@/lib/supabase/client"

export type SeekingStatus = "ativa" | "pausada" | "encerrada" | "expirada"

export type TeamVerificationState = "aguardando_verificacao" | "verificada" | "rejeitada" | "suspensa"

export type InterestStatus = "enviado" | "aceito" | "recusado" | "cancelado"

export type InterestDirection = "athlete_to_team" | "team_to_athlete"

export type ReportReason = "anuncio_falso" | "discriminacao" | "fraude" | "assedio" | "informacao_enganosa" | "outro"

export type ReportStatus = "aberta" | "em_analise" | "resolvida" | "descartada"

export interface SportTeamSeeking {
  id: string
  owner_id: string
  team_name: string
  team_identification: string | null
  team_type: string
  sport: string
  position_sought: string
  position_other: string | null
  quantity: number
  category: string | null
  age_min: number | null
  age_max: number | null
  gender: string | null
  level: string | null
  state: string | null
  city: string | null
  training_location: string | null
  training_days: string | null
  training_time: string | null
  game_availability: string | null
  requirements: string | null
  desired_experience: string | null
  accepts_beginners: boolean
  compensation_type: string
  compensation_notes: string | null
  additional_info: string | null
  valid_until: string | null
  responsible_name: string
  responsible_role: string
  responsible_contact: string
  activity_evidence: string
  status: SeekingStatus
  verification_state: TeamVerificationState
  reviewed_by: string | null
  reviewed_at: string | null
  review_justification: string | null
  correction_requested: string | null
  created_at: string
  updated_at: string
}

export interface SportAthleteSeeking {
  id: string
  owner_id: string
  sport: string
  position_sought: string
  position_other: string | null
  category: string | null
  level: string | null
  gender: string | null
  state: string | null
  city: string | null
  max_distance_km: number | null
  availability_trainings: string | null
  availability_games: string | null
  experience: string | null
  preferred_team_types: string | null
  additional_info: string | null
  passport_linked: boolean
  status: SeekingStatus
  created_at: string
  updated_at: string
}

// Colunas REAIS da tabela (migration 20261207000000): position + position_label.
export interface SportPosition {
  id: string
  modality: string
  position: string
  position_label: string
  is_custom: boolean
}

export interface MatchMotivos {
  athlete_seeking_id?: string
  team_seeking_id?: string
  athlete_user_id?: string
  team_name?: string
  full_name?: string
  avatar_url?: string | null
  age?: number | null
  sport?: string
  position?: string
  level?: string | null
  location?: string | null
  training?: string | null
  compensation_type?: string | null
  quantity?: number | null
  motivos: string[]
  avisos: string[]
}

export interface MatchFindResult {
  ok: boolean
  error: string | null
  matches: MatchMotivos[]
}

export interface SportInterest {
  id: string
  team_seeking_id: string
  athlete_seeking_id: string
  direction: InterestDirection
  from_user: string
  to_user: string
  status: InterestStatus
  message: string | null
  created_at: string
  responded_at: string | null
}

export interface SportListingReport {
  id: string
  reporter_id: string
  entity_type: "team_seeking" | "athlete_seeking"
  entity_id: string
  reason: ReportReason
  details: string | null
  status: ReportStatus
  resolved_by: string | null
  resolved_at: string | null
  resolution_note: string | null
  created_at: string
}

export interface SeekingHistoryEntry {
  id: string
  entity_type: string
  entity_id: string
  action: string
  previous_state: string | null
  new_state: string | null
  performed_by: string | null
  justification: string | null
  created_at: string
}

export interface SportMatchAdminStats {
  equipes_aguardando: number
  equipes_verificadas: number
  equipes_rejeitadas: number
  equipes_suspensas: number
  equipes_ativas: number
  atletas_ativos: number
  atletas_pausados: number
  interesses_enviados: number
  interesses_aceitos: number
  interesses_recusados: number
  denuncias_abertas: number
  denuncias_total: number
  reincidentes: number
}

export interface SportMutationResult {
  ok: boolean
  error: string | null
  id: string | null
  duplicado?: boolean
  reativado?: boolean
}

/** Interface nomeada multilinha — formatter-proof. */
export interface TeamSeekingSubmitInput {
  team_name: string
  team_identification: string | null
  team_type: string
  sport: string
  position_sought: string
  position_other: string | null
  quantity: number
  category: string | null
  age_min: number | null
  age_max: number | null
  gender: string | null
  level: string | null
  state: string | null
  city: string | null
  training_location: string | null
  training_days: string | null
  training_time: string | null
  game_availability: string | null
  requirements: string | null
  desired_experience: string | null
  accepts_beginners: boolean
  compensation_type: string
  compensation_notes: string | null
  additional_info: string | null
  valid_until: string | null
  responsible_name: string
  responsible_role: string
  responsible_contact: string
  activity_evidence: string
}

/** Interface nomeada multilinha — formatter-proof. */
export interface AthleteSeekingSubmitInput {
  sport: string
  position_sought: string
  position_other: string | null
  category: string | null
  level: string | null
  gender: string | null
  state: string | null
  city: string | null
  max_distance_km: number | null
  availability_trainings: string | null
  availability_games: string | null
  experience: string | null
  preferred_team_types: string | null
  additional_info: string | null
  passport_linked: boolean
}

interface SeekingRpcPayload {
  ok?: boolean
  error?: string
  id?: string
  duplicado?: boolean
  reativado?: boolean
  matches?: MatchMotivos[]
}

interface TeamStatsPayload {
  equipes_aguardando?: number
  equipes_verificadas?: number
  equipes_rejeitadas?: number
  equipes_suspensas?: number
  equipes_ativas?: number
  atletas_ativos?: number
  atletas_pausados?: number
  interesses_enviados?: number
  interesses_aceitos?: number
  interesses_recusados?: number
  denuncias_abertas?: number
  denuncias_total?: number
  reincidentes?: number
}

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
}

function mapRpc(payload: unknown): SportMutationResult {
  const p = payload as SeekingRpcPayload | null
  if (!p?.ok) {
    return { ok: false, error: p?.error ?? "Ação não permitida", id: null }
  }
  return {
    ok: true,
    error: null,
    id: p.id ?? null,
    duplicado: p.duplicado === true,
    reativado: p.reativado === true,
  }
}

function mapTeamRow(row: Record<string, unknown>): SportTeamSeeking {
  return {
    id: String(row.id),
    owner_id: String(row.owner_id ?? ""),
    team_name: String(row.team_name ?? ""),
    team_identification: row.team_identification as string ?? null,
    team_type: String(row.team_type ?? ""),
    sport: String(row.sport ?? ""),
    position_sought: String(row.position_sought ?? ""),
    position_other: row.position_other as string ?? null,
    quantity: Number(row.quantity ?? 1),
    category: row.category as string ?? null,
    age_min: row.age_min as number ?? null,
    age_max: row.age_max as number ?? null,
    gender: row.gender as string ?? null,
    level: row.level as string ?? null,
    state: row.state as string ?? null,
    city: row.city as string ?? null,
    training_location: row.training_location as string ?? null,
    training_days: row.training_days as string ?? null,
    training_time: row.training_time as string ?? null,
    game_availability: row.game_availability as string ?? null,
    requirements: row.requirements as string ?? null,
    desired_experience: row.desired_experience as string ?? null,
    accepts_beginners: row.accepts_beginners === true,
    compensation_type: String(row.compensation_type ?? "voluntario"),
    compensation_notes: row.compensation_notes as string ?? null,
    additional_info: row.additional_info as string ?? null,
    valid_until: row.valid_until as string ?? null,
    responsible_name: String(row.responsible_name ?? ""),
    responsible_role: String(row.responsible_role ?? ""),
    responsible_contact: String(row.responsible_contact ?? ""),
    activity_evidence: String(row.activity_evidence ?? ""),
    status: row.status as SeekingStatus ?? "ativa",
    verification_state:
      row.verification_state as TeamVerificationState ??
      "aguardando_verificacao",
    reviewed_by: row.reviewed_by as string ?? null,
    reviewed_at: row.reviewed_at as string ?? null,
    review_justification: row.review_justification as string ?? null,
    correction_requested: row.correction_requested as string ?? null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  }
}

function mapAthleteRow(row: Record<string, unknown>): SportAthleteSeeking {
  return {
    id: String(row.id),
    owner_id: String(row.owner_id ?? ""),
    sport: String(row.sport ?? ""),
    position_sought: String(row.position_sought ?? ""),
    position_other: row.position_other as string ?? null,
    category: row.category as string ?? null,
    level: row.level as string ?? null,
    gender: row.gender as string ?? null,
    state: row.state as string ?? null,
    city: row.city as string ?? null,
    max_distance_km: row.max_distance_km as number ?? null,
    availability_trainings: row.availability_trainings as string ?? null,
    availability_games: row.availability_games as string ?? null,
    experience: row.experience as string ?? null,
    preferred_team_types: row.preferred_team_types as string ?? null,
    additional_info: row.additional_info as string ?? null,
    passport_linked: row.passport_linked === true,
    status: row.status as SeekingStatus ?? "ativa",
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  }
}

export const seekingService = {
  /** Posições padronizadas por modalidade (colunas reais: position/position_label). */
  async listPositions(modality: string): Promise<SportPosition[]> {
    try {
      const { data, error } = await supabase
        .from("sport_positions")
        .select("id, modality, position, position_label, is_custom")
        .eq("modality", modality)
        .order("position", { ascending: true })
      if (error) return []
      return (data || []).map((r) => {
        const row = r as Record<string, unknown>
        return {
          id: String(row.id),
          modality: String(row.modality),
          position: String(row.position),
          position_label: String(row.position_label),
          is_custom: row.is_custom === true,
        }
      })
    } catch {
      return []
    }
  },

  /** Submete anúncio de equipe — nasce 'aguardando_verificacao', status 'ativa'. */
  async submitTeamSeeking(
    values: TeamSeekingSubmitInput,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("team_seeking_submit", {
        p_payload: values,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  /** Submete procura de atleta — nasce 'ativa' (sem verificação prévia). */
  async submitAthleteSeeking(
    values: AthleteSeekingSubmitInput,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("athlete_seeking_submit", {
        p_payload: values,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  /** Atleta/equipe muda o status do próprio anúncio (pausar/encerrar/reativar). */
  async setTeamSeekingStatus(id: string, status: SeekingStatus) {
    try {
      const { data, error } = await supabase.rpc("team_seeking_set_status", {
        p_seeking_id: id,
        p_status: status,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  async setAthleteSeekingStatus(id: string, status: SeekingStatus) {
    try {
      const { data, error } = await supabase.rpc("athlete_seeking_set_status", {
        p_seeking_id: id,
        p_status: status,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  /** Lista as procuras do usuário autenticado (equipe OU atleta). */
  async listMyTeamSeekings(): Promise<SportTeamSeeking[]> {
    try {
      const { data, error } = await supabase
        .from("sport_team_seekings")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapTeamRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  async listMyAthleteSeekings(): Promise<SportAthleteSeeking[]> {
    try {
      const { data, error } = await supabase
        .from("sport_athlete_seekings")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapAthleteRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  /** Motor de compatibilidade — sempre server-side (RPC match_find). */
  async findMatches(
    kind: "team" | "athlete",
    seekingId: string,
    limit = 20,
  ): Promise<MatchFindResult> {
    try {
      const { data, error } = await supabase.rpc("match_find", {
        p_kind: kind,
        p_seeking_id: seekingId,
        p_limit: limit,
      })
      if (error) return { ok: false, error: errMessage(error), matches: [] }
      const payload = data as SeekingRpcPayload | null
      if (!payload?.ok) {
        return {
          ok: false,
          error: payload?.error ?? "Não foi possível calcular matches.",
          matches: [],
        }
      }
      return {
        ok: true,
        error: null,
        matches: payload.matches || [],
      }
    } catch (err) {
      return { ok: false, error: errMessage(err), matches: [] }
    }
  },

  /** Interesse/convite — idempotente no servidor (sem duplicidade). */
  async sendInterest(
    teamSeekingId: string,
    athleteSeekingId: string,
    direction: InterestDirection,
    message: string | null,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("interest_send", {
        p_team_seeking_id: teamSeekingId,
        p_athlete_seeking_id: athleteSeekingId,
        p_direction: direction,
        p_message: message,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  async respondInterest(id: string, accept: boolean) {
    try {
      const { data, error } = await supabase.rpc("interest_respond", {
        p_interest_id: id,
        p_accept: accept,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  async cancelInterest(id: string) {
    try {
      const { data, error } = await supabase.rpc("interest_cancel", {
        p_interest_id: id,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  async listMyInterests(): Promise<SportInterest[]> {
    try {
      const { data, error } = await supabase
        .from("sport_interests")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []) as unknown as SportInterest[]
    } catch {
      return []
    }
  },

  /** Denúncia — idempotente por denunciante+entidade. */
  async submitReport(
    entityType: "team_seeking" | "athlete_seeking",
    entityId: string,
    reason: ReportReason,
    details: string | null,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("report_submit", {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_reason: reason,
        p_details: details,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  /** Histórico administrativo (RLS admin-only; vazio para usuário comum). */
  async listHistory(
    entityType: string,
    entityId: string,
  ): Promise<SeekingHistoryEntry[]> {
    try {
      const { data, error } = await supabase
        .from("sport_seeking_history")
        .select("*")
        .eq("entity_type", entityType)
        .eq("entity_id", entityId)
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []) as unknown as SeekingHistoryEntry[]
    } catch {
      return []
    }
  },
}

export const seekingAdminService = {
  /** Lista todos os anúncios (RLS libera só para admin; vazio para o resto). */
  async listAllTeamSeekings(): Promise<SportTeamSeeking[]> {
    try {
      const { data, error } = await supabase
        .from("sport_team_seekings")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapTeamRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  async listAllAthleteSeekings(): Promise<SportAthleteSeeking[]> {
    try {
      const { data, error } = await supabase
        .from("sport_athlete_seekings")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapAthleteRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  async listReports(): Promise<SportListingReport[]> {
    try {
      const { data, error } = await supabase
        .from("sport_listing_reports")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []) as unknown as SportListingReport[]
    } catch {
      return []
    }
  },

  /** Decisão admin — sempre via RPC SECURITY DEFINER server-side. */
  async decide(
    entityType: "team_seeking" | "athlete_seeking",
    entityId: string,
    action: "verificar" | "rejeitar" | "suspender" | "reativar" | "solicitar_correcao",
    justification: string | null,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("seeking_admin_decide", {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_action: action,
        p_justification: justification,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  async resolveReport(
    reportId: string,
    status: "em_analise" | "resolvida" | "descartada",
    note: string | null,
  ): Promise<SportMutationResult> {
    try {
      const { data, error } = await supabase.rpc("report_resolve", {
        p_report_id: reportId,
        p_status: status,
        p_note: note,
      })
      if (error) return { ok: false, error: errMessage(error), id: null }
      return mapRpc(data)
    } catch (err) {
      return { ok: false, error: errMessage(err), id: null }
    }
  },

  /** Indicadores REAIS do banco — zeros verdadeiros, nada inventado. */
  async stats(): Promise<SportMatchAdminStats | null> {
    try {
      const { data, error } = await supabase.rpc("sport_match_admin_stats")
      if (error) return null
      const payload = data as TeamStatsPayload | null
      if (!payload) return null
      return {
        equipes_aguardando: Number(payload.equipes_aguardando ?? 0),
        equipes_verificadas: Number(payload.equipes_verificadas ?? 0),
        equipes_rejeitadas: Number(payload.equipes_rejeitadas ?? 0),
        equipes_suspensas: Number(payload.equipes_suspensas ?? 0),
        equipes_ativas: Number(payload.equipes_ativas ?? 0),
        atletas_ativos: Number(payload.atletas_ativos ?? 0),
        atletas_pausados: Number(payload.atletas_pausados ?? 0),
        interesses_enviados: Number(payload.interesses_enviados ?? 0),
        interesses_aceitos: Number(payload.interesses_aceitos ?? 0),
        interesses_recusados: Number(payload.interesses_recusados ?? 0),
        denuncias_abertas: Number(payload.denuncias_abertas ?? 0),
        denuncias_total: Number(payload.denuncias_total ?? 0),
        reincidentes: Number(payload.reincidentes ?? 0),
      }
    } catch {
      return null
    }
  },
}

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  anuncio_falso: "Anúncio falso",
  discriminacao: "Discriminação",
  fraude: "Fraude",
  assedio: "Assédio",
  informacao_enganosa: "Informação enganosa",
  outro: "Outro",
}

export const SEEKING_STATUS_LABELS: Record<SeekingStatus, string> = {
  ativa: "Ativa",
  pausada: "Pausada",
  encerrada: "Encerrada",
  expirada: "Expirada",
}

export const VERIFICATION_LABELS: Record<TeamVerificationState, string> = {
  aguardando_verificacao: "Aguardando verificação",
  verificada: "Verificada",
  rejeitada: "Rejeitada",
  suspensa: "Suspensa",
}

export const INTEREST_STATUS_LABELS: Record<InterestStatus, string> = {
  enviado: "Enviado",
  aceito: "Aceito",
  recusado: "Recusado",
  cancelado: "Cancelado",
}
