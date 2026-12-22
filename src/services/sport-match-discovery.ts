// Goplay Match — camada de DESCOBERTA (Etapa 1): listagens públicas ativas de
// equipes e atletas com filtros e paginação, sobre sport_team_seekings /
// sport_athlete_seekings (RLS do backend permanece a autoridade: anúncio de
// equipe só é público quando verificado; atleta só quando ativo).
//
// Este é o ÚNICO serviço de descoberta do projeto (consolidação da Etapa 1:
// o antigo matchmaking-discovery.ts foi fundido aqui e removido).
//
// Envio/resposta de interesse e mudança de status NÃO são reimplementados:
// delegam para seekingService (src/services/sport-match.ts), que já fala com
// as RPCs SECURITY DEFINER interest_send / interest_respond /
// interest_cancel / team_seeking_set_status / athlete_seeking_set_status —
// idempotência e autorização vivem no servidor.
//
// Segurança: a projeção nunca inclui legitimacy_evidence (pode conter contatos
// de verificação), responsible_name, responsible_role, campos de review ou
// owner_id. Nenhuma tabela expõe telefone/endereço/documento/nascimento.
//
// Tratamento de ERRO: listagens e detalhes distinguem "lista vazia" de
// "falha de rede/permissão" — o campo `error` carrega a mensagem do
// PostgREST/Supabase (null em sucesso). A tela da Etapa 2 usa isso para
// estados vazios vs. estado de erro.
//
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).
import { supabase } from "@/lib/supabase/client"
import { seekingService } from "@/services/sport-match"
import type {
  InterestDirection,
  SeekingStatus,
  SportMutationResult,
} from "@/services/sport-match"

export interface TeamDiscoveryFilters {
  sport: string
  position?: string | null
  category?: string | null
  level?: string | null
  teamType?: string | null
  /** Gênero procurado pelo atleta: aceita 'misto' e anúncio sem gênero. */
  gender?: string | null
  state?: string | null
  city?: string | null
  /** Idade do atleta: só anúncios cuja faixa o inclua (ou sem faixa). */
  ageMin?: number | null
  ageMax?: number | null
}

export interface AthleteDiscoveryFilters {
  sport: string
  position?: string | null
  category?: string | null
  level?: string | null
  gender?: string | null
  state?: string | null
  city?: string | null
}

export interface DiscoveryPageMeta {
  page: number
  pageSize: number
  total: number
  hasNext: boolean
  /** Mensagem de erro (rede/RLS/PostgREST) — null em sucesso. */
  error: string | null
}

export interface TeamSeekingPublic {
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
  status: string
  verification_state: string
  created_at: string
}

export interface AthleteSeekingPublic {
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
  status: string
  created_at: string
}

export interface TeamDiscoveryPage {
  items: TeamSeekingPublic[]
  meta: DiscoveryPageMeta
}

export interface AthleteDiscoveryPage {
  items: AthleteSeekingPublic[]
  meta: DiscoveryPageMeta
}

export interface DiscoveryDetail<T> {
  item: T | null
  /** Mensagem de erro (rede/PostgREST) — null quando não houve falha. */
  error: string | null
}

// Projeção pública segura — colunas sensíveis ficam fora por construção.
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
].join(",")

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
].join(",")

const MIN_PAGE_SIZE = 1
const MAX_PAGE_SIZE = 50
const DEFAULT_PAGE_SIZE = 12

/** Data local de hoje (expires_at é date) no formato YYYY-MM-DD. */
function todayDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function normalizePaging(page: number, pageSize: number): {
  page: number
  pageSize: number
} {
  const safePage = Math.max(1, Math.floor(page) || 1)
  const safeSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(MIN_PAGE_SIZE, Math.floor(pageSize) || DEFAULT_PAGE_SIZE),
  )
  return { page: safePage, pageSize: safeSize }
}

function pageMeta(
  page: number,
  pageSize: number,
  count: number | null,
  error: string | null = null,
): DiscoveryPageMeta {
  const total = count ?? 0
  return {
    page,
    pageSize,
    total,
    hasNext: page * pageSize < total,
    error,
  }
}

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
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

export const matchDiscoveryService = {
  /**
   * Descoberta de EQUIPES recrutando: apenas status='ativa', verificação
   * 'verificada' (espelha a policy pública) e expires_at válido ou nulo.
   * `sport` é obrigatório — jamais cruza modalidades incompatíveis.
   */
  async listActiveTeamSeekings(
    filters: TeamDiscoveryFilters,
    page = 1,
    pageSize = 12,
  ): Promise<TeamDiscoveryPage> {
    const { page: p, pageSize: size } = normalizePaging(page, pageSize)
    const empty: TeamDiscoveryPage = {
      items: [],
      meta: pageMeta(p, size, 0),
    }
    if (!filters.sport) return empty
    try {
      let query = supabase
        .from("sport_team_seekings")
        .select(TEAM_PUBLIC_COLUMNS, { count: "exact" })
        .eq("sport", filters.sport)
        .eq("status", "ativa")
        .eq("verification_state", "verificada")
        .or(`expires_at.is.null,expires_at.gte.${todayDate()}`)
        .order("created_at", { ascending: false })

      if (filters.position)
        query = query.eq("position_sought", filters.position)
      if (filters.category) query = query.eq("category", filters.category)
      if (filters.level) query = query.eq("level", filters.level)
      if (filters.teamType) query = query.eq("team_type", filters.teamType)
      if (filters.state) query = query.eq("state", filters.state)
      if (filters.city) query = query.eq("city", filters.city)
      if (filters.gender) query = query.or(teamGenderOr(filters.gender))
      if (filters.ageMin != null) {
        query = query.or(`age_max.is.null,age_max.gte.${filters.ageMin}`)
      }
      if (filters.ageMax != null) {
        query = query.or(`age_min.is.null,age_min.lte.${filters.ageMax}`)
      }

      const from = (p - 1) * size
      const { data, error, count } = await query.range(from, from + size - 1)
      if (error) {
        return { items: [], meta: pageMeta(p, size, 0, errMessage(error)) }
      }
      return {
        items: (data || []) as unknown as TeamSeekingPublic[],
        meta: pageMeta(p, size, count),
      }
    } catch (err) {
      return { items: [], meta: pageMeta(p, size, 0, errMessage(err)) }
    }
  },

  /**
   * Descoberta de ATLETAS procurando equipe: apenas status='ativa' (RLS já
   * limita o público a isso; filtro explícito garante consistência).
   * `sport` é obrigatório — jamais cruza modalidades incompatíveis.
   */
  async listActiveAthleteSeekings(
    filters: AthleteDiscoveryFilters,
    page = 1,
    pageSize = 12,
  ): Promise<AthleteDiscoveryPage> {
    const { page: p, pageSize: size } = normalizePaging(page, pageSize)
    const empty: AthleteDiscoveryPage = {
      items: [],
      meta: pageMeta(p, size, 0),
    }
    if (!filters.sport) return empty
    try {
      let query = supabase
        .from("sport_athlete_seekings")
        .select(ATHLETE_PUBLIC_COLUMNS, { count: "exact" })
        .eq("sport", filters.sport)
        .eq("status", "ativa")
        .order("created_at", { ascending: false })

      if (filters.position)
        query = query.eq("position_sought", filters.position)
      if (filters.category) query = query.eq("category", filters.category)
      if (filters.level) query = query.eq("level", filters.level)
      if (filters.gender) query = query.eq("gender", filters.gender)
      if (filters.state) query = query.eq("state", filters.state)
      if (filters.city) query = query.eq("city", filters.city)

      const from = (p - 1) * size
      const { data, error, count } = await query.range(from, from + size - 1)
      if (error) {
        return { items: [], meta: pageMeta(p, size, 0, errMessage(error)) }
      }
      return {
        items: (data || []) as unknown as AthleteSeekingPublic[],
        meta: pageMeta(p, size, count),
      }
    } catch (err) {
      return { items: [], meta: pageMeta(p, size, 0, errMessage(err)) }
    }
  },

  /** Detalhe público de um anúncio de equipe (item null se invisível/RLS nega). */
  async getTeamSeeking(
    id: string,
  ): Promise<DiscoveryDetail<TeamSeekingPublic>> {
    try {
      const { data, error } = await supabase
        .from("sport_team_seekings")
        .select(TEAM_PUBLIC_COLUMNS)
        .eq("id", id)
        .eq("status", "ativa")
        .eq("verification_state", "verificada")
        .maybeSingle()
      if (error) return { item: null, error: errMessage(error) }
      if (!data) return { item: null, error: null }
      return {
        item: data as unknown as TeamSeekingPublic,
        error: null,
      }
    } catch (err) {
      return { item: null, error: errMessage(err) }
    }
  },

  /** Detalhe público de uma procura de atleta (item null se invisível). */
  async getAthleteSeeking(
    id: string,
  ): Promise<DiscoveryDetail<AthleteSeekingPublic>> {
    try {
      const { data, error } = await supabase
        .from("sport_athlete_seekings")
        .select(ATHLETE_PUBLIC_COLUMNS)
        .eq("id", id)
        .eq("status", "ativa")
        .maybeSingle()
      if (error) return { item: null, error: errMessage(error) }
      if (!data) return { item: null, error: null }
      return {
        item: data as unknown as AthleteSeekingPublic,
        error: null,
      }
    } catch (err) {
      return { item: null, error: errMessage(err) }
    }
  },

  /**
   * Enviar interesse — DELEGA para seekingService.sendInterest (RPC
   * interest_send SECURITY DEFINER: idempotência por par, guarda adulto→menor
   * e autorização vivem no servidor; nenhuma lógica paralela aqui).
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

  /**
   * Responder interesse — DELEGA para seekingService.respondInterest (RPC
   * interest_respond: autorização do destinatário e guarda de minoria no
   * servidor; também cria a conversa canônica e notificações, C2.1).
   */
  async respondInterest(
    interestId: string,
    accept: boolean,
  ): Promise<SportMutationResult> {
    return seekingService.respondInterest(interestId, accept)
  },

  /** Cancelar interesse — DELEGA para seekingService.cancelInterest (RPC interest_cancel). */
  async cancelInterest(id: string): Promise<SportMutationResult> {
    return seekingService.cancelInterest(id)
  },

  /**
   * Status da procura de equipe — DELEGA para seekingService (RPC
   * team_seeking_set_status: ownership verificado no servidor).
   * status válidos: 'pausada' | 'encerrada' | 'ativa' (reativar).
   */
  async setTeamSeekingStatus(
    seekingId: string,
    status: Exclude<SeekingStatus, "expirada">,
  ): Promise<SportMutationResult> {
    return seekingService.setTeamSeekingStatus(seekingId, status)
  },

  /**
   * Status da procura de atleta — DELEGA para seekingService (RPC
   * athlete_seeking_set_status: ownership verificado no servidor).
   */
  async setAthleteSeekingStatus(
    seekingId: string,
    status: Exclude<SeekingStatus, "expirada">,
  ): Promise<SportMutationResult> {
    return seekingService.setAthleteSeekingStatus(seekingId, status)
  },
}
