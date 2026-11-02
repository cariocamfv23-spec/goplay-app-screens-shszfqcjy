import { supabase } from "@/lib/supabase/client"
import { rankingService } from "@/services/ranking"

export interface AthleteStatRecord {
  id: string
  user_id: string
  season: string
  season_normalized?: string | null
  sport: string
  matches: number | null
  wins: number | null
  draws: number | null
  losses: number | null
  mvp: number | null
  info_status?: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AthleteStatsSummary {
  totalMatches: number
  totalWins: number
  totalDraws: number
  totalLosses: number
  totalMvp: number
  seasonsCount: number
  records: AthleteStatRecord[]
}

export interface UpsertAthleteStatPayload {
  season: string
  sport: string
  matches?: number | null
  wins?: number | null
  draws?: number | null
  losses?: number | null
  mvp?: number | null
  notes?: string | null
}

export const athleteStatsService = {
  /**
   * Busca todas as estatísticas registradas para o atleta informado, ordenadas pela mais recente.
   */
  async getByUserId(userId: string): Promise<{
    data: AthleteStatRecord[]
    summary: AthleteStatsSummary
    error: Error | null
  }> {
    const emptySummary: AthleteStatsSummary = {
      totalMatches: 0,
      totalWins: 0,
      totalDraws: 0,
      totalLosses: 0,
      totalMvp: 0,
      seasonsCount: 0,
      records: [],
    }

    if (!userId) {
      return { data: [], summary: emptySummary, error: null }
    }

    try {
      const { data, error } = await supabase
        .from("athlete_stats")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return {
          data: [],
          summary: emptySummary,
          error: new Error(error.message),
        }
      }

      const records = (data || []) as AthleteStatRecord[]

      const summary: AthleteStatsSummary = records.reduce<AthleteStatsSummary>(
        (acc, r) => {
          if (typeof r.matches === "number") acc.totalMatches += r.matches
          if (typeof r.wins === "number") acc.totalWins += r.wins
          if (typeof r.draws === "number") acc.totalDraws += r.draws
          if (typeof r.losses === "number") acc.totalLosses += r.losses
          if (typeof r.mvp === "number") acc.totalMvp += r.mvp
          return acc
        },
        {
          totalMatches: 0,
          totalWins: 0,
          totalDraws: 0,
          totalLosses: 0,
          totalMvp: 0,
          seasonsCount: records.length,
          records,
        },
      )

      return { data: records, summary, error: null }
    } catch (err: any) {
      return {
        data: [],
        summary: emptySummary,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Adiciona um novo registro de estatísticas para a temporada informada.
   */
  async createStat(userId: string, payload: UpsertAthleteStatPayload): Promise<{
    data: AthleteStatRecord | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase
        .from("athlete_stats")
        .insert({
          user_id: userId,
          season: payload.season.trim(),
          sport: payload.sport.trim(),
          matches: payload.matches ?? null,
          wins: payload.wins ?? null,
          draws: payload.draws ?? null,
          losses: payload.losses ?? null,
          mvp: payload.mvp ?? null,
          notes: payload.notes ? payload.notes.trim() : null,
        })
        .select()
        .single()

      if (error) {
        return { data: null, error: new Error(error.message) }
      }

      rankingService.clearCache()
      return { data: data as AthleteStatRecord, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Atualiza uma temporada existente pertencente ao atleta autenticado.
   */
  async updateStat(statId: string, payload: UpsertAthleteStatPayload): Promise<{
    data: AthleteStatRecord | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase
        .from("athlete_stats")
        .update({
          season: payload.season.trim(),
          sport: payload.sport.trim(),
          matches: payload.matches ?? null,
          wins: payload.wins ?? null,
          draws: payload.draws ?? null,
          losses: payload.losses ?? null,
          mvp: payload.mvp ?? null,
          notes: payload.notes ? payload.notes.trim() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", statId)
        .select()
        .single()

      if (error) {
        return { data: null, error: new Error(error.message) }
      }

      rankingService.clearCache()
      return { data: data as AthleteStatRecord, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Remove um registro de estatísticas do atleta.
   */
  async deleteStat(statId: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("athlete_stats")
        .delete()
        .eq("id", statId)

      if (error) {
        return { error: new Error(error.message) }
      }

      rankingService.clearCache()
      return { error: null }
    } catch (err: any) {
      return {
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },
}
