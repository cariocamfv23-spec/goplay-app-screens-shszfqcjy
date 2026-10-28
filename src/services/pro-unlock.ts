import { supabase } from "@/lib/supabase/client"

export interface AthleteProDetails {
  authorized: boolean
  is_minor: boolean
  pro_info_enabled: boolean
  has_unlock: boolean
  experience: string | null
  previous_clubs: string | null
  sports_goals: string | null
}

export interface ProUnlockResponse {
  ok: boolean
  mode?: "test"
  status?: "active" | "revoked"
  unlock_id?: string
  error?: string
}

export interface ProContactResponse {
  ok: boolean
  already_requested?: boolean
  reason?: "minor" | string
  error?: string
  message?: string
}

export interface ProfileUnlockItem {
  id: string
  athlete_id: string
  accessor_id: string
  mode: "test" | "paid"
  status: "active" | "revoked"
  created_at: string
  updated_at: string
  accessor_profile?: {
    id: string
    full_name: string | null
    avatar_url: string | null
    account_type: string
    club_name?: string | null
    sport?: string | null
  } | null
}

export interface UnlockPaymentItem {
  id: string
  athlete_id: string
  accessor_id: string
  gateway: string | null
  gateway_reference: string
  amount_cents: number
  currency: string
  status: "pending" | "confirmed" | "failed" | "refunded"
  paid_at: string | null
  created_at: string
  updated_at: string
}

export const proUnlockService = {
  /**
   * Calls get_athlete_pro_details RPC.
   * Returns { authorized, is_minor, pro_info_enabled, has_unlock, experience, previous_clubs, sports_goals }
   */
  async getAthleteProDetails(athleteId: string): Promise<{
    data: AthleteProDetails | null
    error: Error | null
  }> {
    try {
      if (!athleteId) {
        return { data: null, error: new Error("ID do atleta não fornecido.") }
      }

      const { data, error } = await (supabase as any).rpc(
        "get_athlete_pro_details",
        {
          p_athlete_id: athleteId,
        },
      )

      if (error) {
        return { data: null, error: new Error(error.message) }
      }

      return { data: data as AthleteProDetails ?? null, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Calls request_pro_unlock RPC to unlock athlete's profile in test mode.
   */
  async requestProUnlock(athleteId: string): Promise<{
    data: ProUnlockResponse | null
    error: Error | null
  }> {
    try {
      if (!athleteId) {
        return { data: null, error: new Error("ID do atleta não fornecido.") }
      }

      const { data, error } = await (supabase as any).rpc(
        "request_pro_unlock",
        {
          p_athlete_id: athleteId,
        },
      )

      if (error) {
        return { data: null, error: new Error(error.message) }
      }

      return { data: data as ProUnlockResponse ?? null, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Calls request_pro_contact RPC to request contact with an unlocked adult athlete.
   */
  async requestProContact(athleteId: string): Promise<{
    data: ProContactResponse | null
    error: Error | null
  }> {
    try {
      if (!athleteId) {
        return { data: null, error: new Error("ID do atleta não fornecido.") }
      }

      const { data, error } = await (supabase as any).rpc(
        "request_pro_contact",
        {
          p_athlete_id: athleteId,
        },
      )

      if (error) {
        return { data: null, error: new Error(error.message) }
      }

      return { data: data as ProContactResponse ?? null, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Fetches the unlocks on an athlete's profile (viewable by the athlete themselves or admin).
   */
  async getAthleteUnlocks(athleteId: string): Promise<{
    data: ProfileUnlockItem[]
    error: Error | null
  }> {
    try {
      if (!athleteId) {
        return { data: [], error: new Error("ID do atleta não fornecido.") }
      }

      const { data, error } = await (supabase as any)
        .from("profile_unlocks")
        .select(
          "id, athlete_id, accessor_id, mode, status, created_at, updated_at",
        )
        .eq("athlete_id", athleteId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }

      if (!data || data.length === 0) {
        return { data: [], error: null }
      }

      // Fetch accessor profiles
      const accessorIds = Array.from(
        new Set<string>(data.map((row: any) => String(row.accessor_id))),
      )
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, account_type, club_name, sport")
        .in("id", accessorIds)

      const profileMap = new Map<string, any>()
      profiles?.forEach((p: any) => profileMap.set(p.id, p))

      const items: ProfileUnlockItem[] = data.map((row: any) => ({
        id: row.id,
        athlete_id: row.athlete_id,
        accessor_id: row.accessor_id,
        mode: row.mode,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        accessor_profile: profileMap.get(row.accessor_id) || null,
      }))

      return { data: items, error: null }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Athlete revokes an accessor's unlock by setting status='revoked'.
   */
  async revokeUnlock(unlockId: string): Promise<{
    success: boolean
    error: Error | null
  }> {
    try {
      if (!unlockId) {
        return {
          success: false,
          error: new Error("ID do desbloqueio ausente."),
        }
      }

      const { error } = await (supabase as any)
        .from("profile_unlocks")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", unlockId)

      if (error) {
        return { success: false, error: new Error(error.message) }
      }

      return { success: true, error: null }
    } catch (err: any) {
      return {
        success: false,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Athlete re-activates a previously revoked unlock.
   */
  async reactivateUnlock(unlockId: string): Promise<{
    success: boolean
    error: Error | null
  }> {
    try {
      if (!unlockId) {
        return {
          success: false,
          error: new Error("ID do desbloqueio ausente."),
        }
      }

      const { error } = await (supabase as any)
        .from("profile_unlocks")
        .update({ status: "active", updated_at: new Date().toISOString() })
        .eq("id", unlockId)

      if (error) {
        return { success: false, error: new Error(error.message) }
      }

      return { success: true, error: null }
    } catch (err: any) {
      return {
        success: false,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Updates athlete's pro_info_enabled toggle on profiles table.
   */
  async setProInfoEnabled(athleteId: string, enabled: boolean): Promise<{
    success: boolean
    error: Error | null
  }> {
    try {
      if (!athleteId) {
        return { success: false, error: new Error("ID do atleta ausente.") }
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          pro_info_enabled: enabled,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", athleteId)

      if (error) {
        return { success: false, error: new Error(error.message) }
      }

      return { success: true, error: null }
    } catch (err: any) {
      return {
        success: false,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },
}
