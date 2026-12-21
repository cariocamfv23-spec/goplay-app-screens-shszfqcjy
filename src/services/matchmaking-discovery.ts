// Goplay Match — Etapa 1: camada de DESCOBERTA (dados + operações) do
// Matchmaking, consultando as tabelas reais sport_team_seekings /
// sport_athlete_seekings e delegando interesses/status às RPCs já
// centralizadas em sport-match.ts (interest_send, interest_respond,
// team/athlete_seeking_set_status). Nada de dado fictício: estado inicial é
// VAZIO por design.
//
// Segurança (preservada, nunca contornada):
// - Toda leitura passa pelo RLS do Supabase (PostgREST aplica as policies
//   server-side; este serviço apenas NÃO pede colunas sensíveis).
// - Seleção explícita de colunas públicas: NUNCA responsible_name,
//   legitimacy_evidence, reviewed_by/review_justification, owner_id,
//   contato ou qualquer dado pessoal do anunciante.
// - Equipes: só anúncio 'verificada' + status 'ativa' + não expirado
//   (a policy team_seekings_select já exige isso para público — o filtro
//   explícito mantém a descoberta correta também para o próprio dono).
// - Atletas: status 'ativa' (policy athlete_seekings_select).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).
import { supabase } from "@/lib/supabase/client"
import { seekingService } from "@/services/sport-match"
import type {
  InterestDirection,
  SeekingStatus,
  SportMutationResult,
} from "@/services/sport-match"

// Colunas públicas de um anúncio de equipe — SEM dados sensíveis.
const TEAM_PUBLIC_COLUMNS = [
  "id",
  "team_name",
  "team_type",
  "sport",
  "position_sought",
  "position_other",
  "quantity",
  "category",
  "age_min",
  "age_max",
  "gender",
  "level",
  "state",
  "city",
  "training_location",
  "training_days",
  "training_time",
  "game_availability",
  "technical_requirements",
  "experience_required",
  "accepts_beginners",
  "compensation_type",
  "additional_info",
  "expires_at",
  "status",
  "verification_state",
  "created_at",
].join(", ")

// Colunas públicas de uma procura de atleta — SEM dados sensíveis.
const ATHLETE_PUBLIC_COLUMNS = [
  "id",
  "sport",
  "position_sought",
  "position_other",
  "category",
  "gender",
  "level",
  "state",
  "city",
  "region_radius_km",
  "availability_trainings",
  "availability_games",
  "experience",
  "preferred_team_types",
  "additional_info",
  "passport_linked",
  "status",
  "created_at",
].join(", ")

/** Anúncio público de equipe (colunas públicas apenas). */
export interface PublicTeamSeeking {
  id: string
  team_name: string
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
  technical_requirements: string | null
  experience_required: string | null
  accepts_beginners: boolean
  compensation_type: string
  additional_info: string | null
  expires_at: string | null
  status: SeekingStatus
  verification_state: string
  created_at: string
}

/** Procura pública de atleta (colunas públicas apenas). */
export interface PublicAthleteSeeking {
  id: string
  sport: string
  position_sought: string
  position_other: string | null
  category: string | null
  gender: string | null
  level: string | null
  state: string | null
  city: string | null
  region_radius_km: number | null
  availability_trainings: string | null
  availability_games: string | null
  experience: string | null
  preferred_team_types: string[]
  additional_info: string | null
  passport_linked: boolean
  status: SeekingStatus
  created_at: string
}

/** Filtros de descoberta de equipes — todos opcionais, todos por igualdade. */
export interface TeamDiscoveryFilters {
  sport?: string
  position?: string
  category?: string
  level?: string
  teamType?: string
  state?: string
  city?: string
  /** Gênero procurado pelo atleta: aceita 'misto' e anúncio sem gênero. */
  gender?: string
  /** Idade do atleta: só anúncios cuja faixa o inclua (ou sem faixa). */
  age?: number
}

/** Filtros de descoberta de atletas — todos opcionais. */
export interface AthleteDiscoveryFilters {
  sport?: string
  position?: string
  category?: string
  level?: string
  gender?: string
  state?: string
  city?: string
}

/** Entrada de paginação (1-based). */
export interface DiscoveryPageInput {
  page?: number
  pageSize?: number
}

/** Resultado paginado genérico. */
export interface DiscoveryPage<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  error: string | null
}

const MIN_PAGE_SIZE = 1
const MAX_PAGE_SIZE = 50
const DEFAULT_PAGE_SIZE = 12

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
}

function clampPagination(
  input: DiscoveryPageInput | undefined,
): {
  page: number
  pageSize: number
} {
  const page = Math.max(0, Math.floor(input?.page ?? 0))
  const rawSize = Math.floor(input?.pageSize ?? DEFAULT_PAGE_SIZE)
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, rawSize))
  return { page, pageSize }
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null
}

function nullableNum(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function mapTeamRow(row: Record<string, unknown>): PublicTeamSeeking {
  return {
    id: text(row.id),
    team_name: text(row.team_name),
    team_type: text(row.team_type, "amadora"),
    sport: text(row.sport),
    position_sought: text(row.position_sought),
    position_other: nullableText(row.position_other),
    quantity: nullableNum(row.quantity) ?? 1,
    category: nullableText(row.category),
    age_min: nullableNum(row.age_min),
    age_max: nullableNum(row.age_max),
    gender: nullableText(row.gender),
    level: nullableText(row.level),
    state: nullableText(row.state),
    city: nullableText(row.city),
    training_location: nullableText(row.training_location),
    training_days: nullableText(row.training_days),
    training_time: nullableText(row.training_time),
    game_availability: nullableText(row.game_availability),
    technical_requirements: nullableText(row.technical_requirements),
    experience_required: nullableText(row.experience_required),
    accepts_beginners: row.accepts_beginners === true,
    compensation_type: text(row.compensation_type, "nao_informado"),
    additional_info: nullableText(row.additional_info),
    expires_at: nullableText(row.expires_at),
    status: text(row.status, "ativa") as SeekingStatus ?? "ativa",
    verification_state: text(row.verification_state, "verificada"),
    created_at: text(row.created_at),
  }
}

function mapAthleteRow(row: Record<string, unknown>): PublicAthleteSeeking {
  return {
    id: text(row.id),
    sport: text(row.sport),
    position_sought: text(row.position_sought),
    position_other: nullableText(row.position_other),
    category: nullableText(row.category),
    gender: nullableText(row.gender),
    level: nullableText(row.level),
    state: nullableText(row.state),
    city: nullableText(row.city),
    region_radius_km: nullableNum(row.region_radius_km),
    availability_trainings: nullableText(row.availability_trainings),
    availability_games: nullableText(row.availability_games),
    experience: nullableText(row.experience),
    preferred_team_types: Array.isArray(row.preferred_team_types)
      ? row.preferred_team_types as string[]
      : [],
    additional_info: nullableText(row.additional_info),
    passport_linked: row.passport_linked === true,
    status: text(row.status, "ativa") as SeekingStatus ?? "ativa",
    created_at: text(row.created_at),
  }
}

/**
 * Compatibilidade de gênero para descoberta de equipes: um anúncio serve ao
 * atleta quando o gênero é igual, quando o anúncio é 'misto' ou quando o
 * anúncio não informou gênero. Filtro server-side via .or() — valores
 * vindos de constantes do app, nunca de input livre interpolado.
 */
function teamGenderOr(gender: string): string {
  if (gender === "misto") {
    return "gender.is.null,gender.eq.misto"
  }
  return `gender.is.null,gender.eq.${gender},gender.eq.misto`
}

/**
 * Compatibilidade de faixa etária: anúncio inclui a idade quando não
 * informou faixa ou quando age_min <= idade <= age_max.
 */
function ageMinOr(age: number): string {
  return `age_min.is.null,age_min.lte.${age}`
}

function ageMaxOr(age: number): string {
  return `age_max.is.null,age_max.gte.${age}`
}

export const matchmakingDiscoveryService = {
  /**
   * A. Descoberta de equipes — procuras ATIVAS, VERIFICADAS e dentro da
   * validade (expires_at). Filtros por modalidade, posição, categoria,
   * nível, tipo de equipe, localização, gênero e faixa etária. Nunca cruza
   * modalidades: sport é igualdade exata. Paginação com total real (count).
   */
  async listTeamSeekings(
    filters: TeamDiscoveryFilters | undefined,
    paging: DiscoveryPageInput | undefined,
  ): Promise<DiscoveryPage<PublicTeamSeeking>> {
    const { page, pageSize } = clampPagination(paging)
    const from = page * pageSize
    const to = from + pageSize - 1
    try {
      let query = supabase
        .from("sport_team_seekings")
        .select(TEAM_PUBLIC_COLUMNS, { count: "exact" })
        .eq("status", "ativa")
        .eq("verification_state", "verificada")
        // Validade: sem prazo OU ainda válido hoje (comparação no servidor).
        .or(
          "expires_at.is.null,expires_at.gte." +
            new Date().toISOString().slice(0, 10),
        )
        .order("created_at", { ascending: false })
        .range(from, to)

      const f = filters ?? {}
      if (f.sport) query = query.eq("sport", f.sport)
      if (f.position) query = query.eq("position_sought", f.position)
      if (f.category) query = query.eq("category", f.category)
      if (f.level) query = query.eq("level", f.level)
      if (f.teamType) query = query.eq("team_type", f.teamType)
      if (f.state) query = query.eq("state", f.state)
      if (f.city) query = query.eq("city", f.city)
      if (f.gender) query = query.or(teamGenderOr(f.gender))
      if (typeof f.age === "number" && Number.isFinite(f.age)) {
        query = query.or(ageMinOr(f.age)).or(ageMaxOr(f.age))
      }

      const { data, error, count } = await query
      if (error) {
        return { data: [], total: 0, page, pageSize, error: errMessage(error) }
      }
      return {
        data: (data || []).map((r) =>
          mapTeamRow(r as unknown as Record<string, unknown>),
        ),
        total: count ?? 0,
        page,
        pageSize,
        error: null,
      }
    } catch (err) {
      return { data: [], total: 0, page, pageSize, error: errMessage(err) }
    }
  },

  /**
   * B. Descoberta de atletas — procuras ATIVAS (RLS libera público por
   * status='ativa'). Filtros por modalidade, posição, categoria, nível,
   * gênero e localização, conforme os campos existentes da tabela.
   */
  async listAthleteSeekings(
    filters: AthleteDiscoveryFilters | undefined,
    paging: DiscoveryPageInput | undefined,
  ): Promise<DiscoveryPage<PublicAthleteSeeking>> {
    const { page, pageSize } = clampPagination(paging)
    const from = page * pageSize
    const to = from + pageSize - 1
    try {
      let query = supabase
        .from("sport_athlete_seekings")
        .select(ATHLETE_PUBLIC_COLUMNS, { count: "exact" })
        .eq("status", "ativa")
        .order("created_at", { ascending: false })
        .range(from, to)

      const f = filters ?? {}
      if (f.sport) query = query.eq("sport", f.sport)
      if (f.position) query = query.eq("position_sought", f.position)
      if (f.category) query = query.eq("category", f.category)
      if (f.level) query = query.eq("level", f.level)
      if (f.state) query = query.eq("state", f.state)
      if (f.city) query = query.eq("city", f.city)
      if (f.gender) query = query.eq("gender", f.gender)

      const { data, error, count } = await query
      if (error) {
        return { data: [], total: 0, page, pageSize, error: errMessage(error) }
      }
      return {
        data: (data || []).map((r) =>
          mapAthleteRow(r as unknown as Record<string, unknown>),
        ),
        total: count ?? 0,
        page,
        pageSize,
        error: null,
      }
    } catch (err) {
      return { data: [], total: 0, page, pageSize, error: errMessage(err) }
    }
  },

  /** Detalhe público de um anúncio de equipe (null se invisível/RLS nega). */
  async getTeamSeeking(id: string): Promise<PublicTeamSeeking | null> {
    try {
      const { data, error } = await supabase
        .from("sport_team_seekings")
        .select(TEAM_PUBLIC_COLUMNS)
        .eq("id", id)
        .eq("status", "ativa")
        .eq("verification_state", "verificada")
        .maybeSingle()
      if (error || !data) return null
      return mapTeamRow(data as unknown as Record<string, unknown>)
    } catch {
      return null
    }
  },

  /** Detalhe público de uma procura de atleta (null se invisível). */
  async getAthleteSeeking(id: string): Promise<PublicAthleteSeeking | null> {
    try {
      const { data, error } = await supabase
        .from("sport_athlete_seekings")
        .select(ATHLETE_PUBLIC_COLUMNS)
        .eq("id", id)
        .eq("status", "ativa")
        .maybeSingle()
      if (error || !data) return null
      return mapAthleteRow(data as unknown as Record<string, unknown>)
    } catch {
      return null
    }
  },

  /**
   * C. Interesse — DELEGAÇÃO à RPC interest_send já centralizada em
   * sport-match.ts (idempotente por par via uq_sport_interests_pair; guarda
   * adulto→menor server-side). Nenhuma lógica paralela aqui.
   */
  async sendInterest(
    teamSeekingId: string,
    athleteSeekingId: string,
    direction: InterestDirection,
    message: string | null,
  ): Promise<SportMutationResult> {
    return seekingService.sendInterest(
      teamSeekingId,
      athleteSeekingId,
      direction,
      message,
    )
  },

  /** C. Resposta a interesse — delega à RPC interest_respond (sport-match). */
  async respondInterest(
    id: string,
    accept: boolean,
  ): Promise<SportMutationResult> {
    return seekingService.respondInterest(id, accept)
  },

  /** C. Cancelamento — delega à RPC interest_cancel (sport-match). */
  async cancelInterest(id: string): Promise<SportMutationResult> {
    return seekingService.cancelInterest(id)
  },

  /** D. Status da procura de equipe — delega à RPC team_seeking_set_status. */
  async setTeamSeekingStatus(
    id: string,
    status: SeekingStatus,
  ): Promise<SportMutationResult> {
    return seekingService.setTeamSeekingStatus(id, status)
  },

  /** D. Status da procura de atleta — delega à RPC athlete_seeking_set_status. */
  async setAthleteSeekingStatus(
    id: string,
    status: SeekingStatus,
  ): Promise<SportMutationResult> {
    return seekingService.setAthleteSeekingStatus(id, status)
  },
}
