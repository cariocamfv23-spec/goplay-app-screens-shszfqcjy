import { supabase } from "@/lib/supabase/client"
import type { Competition, Certification, PassportGoal } from "@/lib/data"

export interface PassportCompetitionRow {
  id: string
  user_id: string
  name: string
  date: string
  role: string
  result: string | null
  verified: boolean
  location: string | null
  organizer: string | null
  created_at: string
  updated_at: string
}

export interface PassportCertificationRow {
  id: string
  user_id: string
  name: string
  issuer: string
  date: string
  expiry: string | null
  verified: boolean
  credential_id: string | null
  created_at: string
  updated_at: string
}

export interface PassportGoalRow {
  id: string
  user_id: string
  title: string
  target_date: string
  status: "pending" | "in_progress" | "achieved"
  category: string
  created_at: string
  updated_at: string
}

// Adapters
export function rowToCompetition(row: PassportCompetitionRow): Competition {
  return {
    id: row.id,
    name: row.name,
    date: row.date,
    role: row.role,
    result: row.result || undefined,
    verified: row.verified,
    location: row.location || "",
    organizer: row.organizer || "",
  }
}

export function rowToCertification(
  row: PassportCertificationRow,
): Certification {
  return {
    id: row.id,
    name: row.name,
    issuer: row.issuer,
    date: row.date,
    expiry: row.expiry || undefined,
    verified: row.verified,
    credentialId: row.credential_id || undefined,
  }
}

export function rowToGoals(row: PassportGoalRow): PassportGoal {
  return {
    id: row.id,
    title: row.title,
    targetDate: row.target_date,
    status: row.status,
    category: row.category,
  }
}

export const passportService = {
  // Competitions
  async getCompetitions(userId: string): Promise<{
    data: Competition[]
    error: Error | null
  }> {
    try {
      if (!userId) return { data: [], error: null }
      const { data, error } = await supabase
        .from("passport_competitions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }
      return {
        data: ((data || []) as unknown as PassportCompetitionRow[]).map(
          rowToCompetition,
        ),
        error: null,
      }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async addCompetition(userId: string, comp: Omit<Competition, "id">): Promise<{
    data: Competition | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase
        .from("passport_competitions")
        .insert({
          user_id: userId,
          name: comp.name,
          date: comp.date,
          role: comp.role || "Atleta",
          result: comp.result || null,
          verified: Boolean(comp.verified),
          location: comp.location || null,
          organizer: comp.organizer || null,
        })
        .select()
        .single()

      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      return {
        data: rowToCompetition(data as unknown as PassportCompetitionRow),
        error: null,
      }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async deleteCompetition(id: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("passport_competitions")
        .delete()
        .eq("id", id)

      if (error) return { error: new Error(error.message) }
      return { error: null }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(String(err)) }
    }
  },

  // Certifications
  async getCertifications(userId: string): Promise<{
    data: Certification[]
    error: Error | null
  }> {
    try {
      if (!userId) return { data: [], error: null }
      const { data, error } = await supabase
        .from("passport_certifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }
      return {
        data: ((data || []) as unknown as PassportCertificationRow[]).map(
          rowToCertification,
        ),
        error: null,
      }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async addCertification(
    userId: string,
    cert: Omit<Certification, "id">,
  ): Promise<{
    data: Certification | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase
        .from("passport_certifications")
        .insert({
          user_id: userId,
          name: cert.name,
          issuer: cert.issuer,
          date: cert.date,
          expiry: cert.expiry || null,
          verified: Boolean(cert.verified),
          credential_id: cert.credentialId || null,
        })
        .select()
        .single()

      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      return {
        data: rowToCertification(data as unknown as PassportCertificationRow),
        error: null,
      }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async deleteCertification(id: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("passport_certifications")
        .delete()
        .eq("id", id)

      if (error) return { error: new Error(error.message) }
      return { error: null }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(String(err)) }
    }
  },

  // Goals
  async getGoals(userId: string): Promise<{
    data: PassportGoal[]
    error: Error | null
  }> {
    try {
      if (!userId) return { data: [], error: null }
      const { data, error } = await supabase
        .from("passport_goals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }
      return {
        data: ((data || []) as unknown as PassportGoalRow[]).map(rowToGoals),
        error: null,
      }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async addGoal(userId: string, goal: Omit<PassportGoal, "id">): Promise<{
    data: PassportGoal | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase
        .from("passport_goals")
        .insert({
          user_id: userId,
          title: goal.title,
          target_date: goal.targetDate,
          status: goal.status,
          category: goal.category || "Carreira",
        })
        .select()
        .single()

      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      return {
        data: rowToGoals(data as unknown as PassportGoalRow),
        error: null,
      }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  async updateGoalStatus(
    id: string,
    status: "pending" | "in_progress" | "achieved",
  ): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("passport_goals")
        .update({ status })
        .eq("id", id)

      if (error) return { error: new Error(error.message) }
      return { error: null }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(String(err)) }
    }
  },

  async deleteGoal(id: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("passport_goals")
        .delete()
        .eq("id", id)

      if (error) return { error: new Error(error.message) }
      return { error: null }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(String(err)) }
    }
  },
}
