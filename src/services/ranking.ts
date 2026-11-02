import { supabase } from "@/lib/supabase/client"
import { RankingLocationFilter } from "./ranking-types"

/**
 * Modalidades e regras oficiais do Ranking Real V1 - GoPlay
 * Fórmulas verbatim do usuário:
 * - Futebol e Futsal: Vitória 3 pts, Empate 1 pt, MVP 2 pts
 * - Basquete: Vitória 2 pts, MVP 2 pts (sem pontos por derrota)
 * - Vôlei: Vitória 3 pts, MVP 2 pts
 * - Natação, Judô e individuais: NÃO calcular ranking nesta versão (exibir "Em breve")
 */

export const MIN_MATCHES_DEFAULT = 5

export interface SportScoringRule {
  sport: string
  label: string
  winPts: number
  drawPts: number
  mvpPts: number
  hasDraws: boolean
  isSupportedV1: boolean
  unavailableReason?: string
}

export const RANKING_SPORT_RULES: Record<string, SportScoringRule> = {
  Futebol: {
    sport: "Futebol",
    label: "Futebol",
    winPts: 3,
    drawPts: 1,
    mvpPts: 2,
    hasDraws: true,
    isSupportedV1: true,
  },
  Futsal: {
    sport: "Futsal",
    label: "Futsal",
    winPts: 3,
    drawPts: 1,
    mvpPts: 2,
    hasDraws: true,
    isSupportedV1: true,
  },
  Basquete: {
    sport: "Basquete",
    label: "Basquete",
    winPts: 2,
    drawPts: 0,
    mvpPts: 2,
    hasDraws: false,
    isSupportedV1: true,
  },
  Vôlei: {
    sport: "Vôlei",
    label: "Vôlei",
    winPts: 3,
    drawPts: 0,
    mvpPts: 2,
    hasDraws: false,
    isSupportedV1: true,
  },
  Natação: {
    sport: "Natação",
    label: "Natação",
    winPts: 0,
    drawPts: 0,
    mvpPts: 0,
    hasDraws: false,
    isSupportedV1: false,
    unavailableReason:
      "Modalidades individuais estarão disponíveis em breve. Não calculamos métricas sintéticas.",
  },
  Judô: {
    sport: "Judô",
    label: "Judô",
    winPts: 0,
    drawPts: 0,
    mvpPts: 0,
    hasDraws: false,
    isSupportedV1: false,
    unavailableReason:
      "Modalidades individuais estarão disponíveis em breve. Não calculamos métricas sintéticas.",
  },
  Corrida: {
    sport: "Corrida",
    label: "Corrida",
    winPts: 0,
    drawPts: 0,
    mvpPts: 0,
    hasDraws: false,
    isSupportedV1: false,
    unavailableReason:
      "Modalidade individual em estruturação de tempos oficiais. Em breve.",
  },
  Tênis: {
    sport: "Tênis",
    label: "Tênis",
    winPts: 0,
    drawPts: 0,
    mvpPts: 0,
    hasDraws: false,
    isSupportedV1: false,
    unavailableReason:
      "Ranking de modalidades individuais em desenvolvimento. Em breve.",
  },
}

export function isSportSupportedInRankingV1(sport: string): boolean {
  const normalized = sport.trim()
  const rule = RANKING_SPORT_RULES[normalized]
  if (rule) return rule.isSupportedV1

  const lower = normalized.toLowerCase()
  if (
    lower.startsWith("futebol") ||
    lower.startsWith("futsal") ||
    lower.startsWith("basquete") ||
    lower.startsWith("vôlei") ||
    lower.startsWith("volei")
  ) {
    return true
  }
  return false
}

export function getSportScoringRule(sport: string): SportScoringRule | null {
  const normalized = sport.trim()
  if (RANKING_SPORT_RULES[normalized]) {
    return RANKING_SPORT_RULES[normalized]
  }
  const lower = normalized.toLowerCase()
  if (lower.startsWith("futebol")) return RANKING_SPORT_RULES.Futebol
  if (lower.startsWith("futsal")) return RANKING_SPORT_RULES.Futsal
  if (lower.startsWith("basquete")) return RANKING_SPORT_RULES.Basquete
  if (lower.startsWith("vôlei") || lower.startsWith("volei"))
    return RANKING_SPORT_RULES.Vôlei
  return null
}

export function calculateAthletePointsV1(
  sport: string,
  stats: {
    wins?: number | null
    draws?: number | null
    mvp?: number | null
  },
): number {
  const rule = getSportScoringRule(sport)
  if (!rule || !rule.isSupportedV1) return 0

  const wins = Math.max(0, stats.wins || 0)
  const draws = rule.hasDraws ? Math.max(0, stats.draws || 0) : 0
  const mvp = Math.max(0, stats.mvp || 0)

  return wins * rule.winPts + draws * rule.drawPts + mvp * rule.mvpPts
}

export interface RealRankingAthlete {
  position: number
  userId: string
  fullName: string
  avatarUrl: string | null
  sport: string
  city: string | null
  state: string | null
  totalPoints: number
  matches: number
  wins: number
  draws: number
  losses: number
  mvp: number
  infoStatus: "informed" | "confirmed"
  seasonsCount: number
}

export interface GetRankingFilterParams {
  sport: string
  season?: string | null
  city?: string | null
  state?: string | null
  minMatches?: number
  limit?: number
  offset?: number
  forceRefresh?: boolean
}

interface CacheEntry {
  timestamp: number
  data: RealRankingAthlete[]
}

const rankingCache = new Map<string, CacheEntry>()
const CACHE_TTL_MS = 45 * 1000 // 45 segundos (janela 30-60s)

export const rankingService = {
  /**
   * Busca ranking real calculado pela RPC segura `get_ranking`.
   * Inclui cache no cliente de 30-60 segundos.
   */
  async getRanking(params: GetRankingFilterParams): Promise<{
    data: RealRankingAthlete[]
    isSupported: boolean
    error: Error | null
  }> {
    const sport = params.sport.trim() || "Futebol"

    if (!isSportSupportedInRankingV1(sport)) {
      return {
        data: [],
        isSupported: false,
        error: null,
      }
    }

    const minMatches =
      typeof params.minMatches === "number"
        ? params.minMatches
        : MIN_MATCHES_DEFAULT
    const cacheKey = JSON.stringify({
      sport: sport.toLowerCase(),
      season: params.season?.trim() || null,
      city: params.city?.trim() || null,
      state: params.state?.trim() || null,
      minMatches,
      limit: params.limit || 100,
      offset: params.offset || 0,
    })

    if (!params.forceRefresh) {
      const cached = rankingCache.get(cacheKey)
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return {
          data: cached.data,
          isSupported: true,
          error: null,
        }
      }
    }

    try {
      const { data, error } = await supabase.rpc("get_ranking", {
        p_sport: sport,
        p_season: params.season?.trim() || null,
        p_city: params.city?.trim() || null,
        p_state: params.state?.trim() || null,
        p_min_matches: minMatches,
        p_limit: params.limit || 100,
        p_offset: params.offset || 0,
      })

      if (error) {
        return {
          data: [],
          isSupported: true,
          error: new Error(error.message),
        }
      }

      const rawRows = (data || []) as Array<{
        rank_position: number
        user_id: string
        full_name: string | null
        avatar_url: string | null
        sport: string | null
        city: string | null
        state: string | null
        total_points: number
        matches: number
        wins: number
        draws: number
        losses: number
        mvp: number
        info_status: string
        seasons_count: number
      }>

      const mapped: RealRankingAthlete[] = rawRows.map((r) => ({
        position: Number(r.rank_position),
        userId: r.user_id,
        fullName: r.full_name || "Atleta GoPlay",
        avatarUrl: r.avatar_url,
        sport: r.sport || sport,
        city: r.city,
        state: r.state,
        totalPoints: Number(r.total_points),
        matches: Number(r.matches),
        wins: Number(r.wins),
        draws: Number(r.draws),
        losses: Number(r.losses),
        mvp: Number(r.mvp),
        infoStatus: r.info_status === "confirmed" ? "confirmed" : "informed",
        seasonsCount: Number(r.seasons_count),
      }))

      rankingCache.set(cacheKey, {
        timestamp: Date.now(),
        data: mapped,
      })

      return {
        data: mapped,
        isSupported: true,
        error: null,
      }
    } catch (err: any) {
      return {
        data: [],
        isSupported: true,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Obtém temporadas e localizações existentes no banco real para preencher os filtros.
   */
  async getRankingFilters(sport?: string): Promise<{
    seasons: string[]
    locations: RankingLocationFilter[]
  }> {
    try {
      const { data, error } = await supabase.rpc("get_ranking_filters", {
        p_sport: sport?.trim() || null,
      })

      if (error || !data) {
        return { seasons: [], locations: [] }
      }

      const res = data as {
        seasons?: string[]
        locations?: RankingLocationFilter[]
      }

      return {
        seasons: Array.isArray(res.seasons) ? res.seasons : [],
        locations: Array.isArray(res.locations) ? res.locations : [],
      }
    } catch {
      return { seasons: [], locations: [] }
    }
  },

  /**
   * Limpa o cache local caso o usuário adicione ou edite suas estatísticas.
   */
  clearCache(): void {
    rankingCache.clear()
  },
}
