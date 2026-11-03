import { supabase } from "@/lib/supabase/client"

export interface MyPointsSummary {
  user_id: string
  referral_code: string
  balance: number
  referral_count: number
  points_from_referrals: number
  level_step: number
  current_level: number
  progress_pct: number
  points_remaining: number
  current_level_min: number
  next_level_min: number
}

export interface InviterInfo {
  code: string
  inviter_name: string
  inviter_avatar: string | null
  inviter_sport: string | null
}

export interface PointTransactionRow {
  id: string
  user_id: string
  amount: number
  reason: string
  source_id: string
  created_at: string
}

export interface ReferralRow {
  id: string
  referrer_id: string
  referred_id: string
  code: string
  status: string
  points_awarded: number
  created_at: string
  registered_at: string
  referred_name?: string
  referred_avatar?: string | null
}

export const myPointsService = {
  /**
   * Obtém o resumo real de pontos e código de convite do usuário autenticado.
   * Saldo vem somado diretamente do ledger append-only point_transactions.
   */
  async getSummary(): Promise<{
    data: MyPointsSummary | null
    error: Error | null
  }> {
    try {
      const { data, error } = await supabase.rpc("get_my_points_summary")
      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      const parsed = data as any
      if (!parsed || parsed.success === false) {
        return {
          data: null,
          error: new Error(parsed?.error || "Falha ao obter saldo MyPoints"),
        }
      }
      const balance = Number(parsed.balance || 0)
      const levelStep = Number(parsed.level_step || 100)
      const fallbackLevel = Math.max(1, Math.floor(balance / levelStep) + 1)
      const fallbackRemaining = Math.max(0, fallbackLevel * levelStep - balance)
      const inLevelPoints = balance - (fallbackLevel - 1) * levelStep
      const fallbackProgress = Math.max(
        0,
        Math.min(100, Math.floor((inLevelPoints / levelStep) * 100)),
      )

      return {
        data: {
          user_id: parsed.user_id,
          referral_code: parsed.referral_code,
          balance,
          referral_count: Number(parsed.referral_count || 0),
          points_from_referrals: Number(parsed.points_from_referrals || 0),
          level_step: levelStep,
          current_level: Number(parsed.current_level ?? fallbackLevel),
          progress_pct: Number(parsed.progress_pct ?? fallbackProgress),
          points_remaining: Number(
            parsed.points_remaining ?? fallbackRemaining,
          ),
          current_level_min: Number(
            parsed.current_level_min ?? (fallbackLevel - 1) * levelStep,
          ),
          next_level_min: Number(
            parsed.next_level_min ?? fallbackLevel * levelStep,
          ),
        },
        error: null,
      }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Consulta pública e segura das informações de quem convidou através do código.
   */
  async getInviterInfo(code: string): Promise<{
    data: InviterInfo | null
    error: Error | null
  }> {
    try {
      const cleanCode = (code || "").trim().toUpperCase()
      if (!cleanCode) {
        return { data: null, error: new Error("Código não fornecido.") }
      }
      const { data, error } = await supabase.rpc("get_inviter_info", {
        p_code: cleanCode,
      })
      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      const parsed = data as any
      if (!parsed || parsed.success === false) {
        return {
          data: null,
          error: new Error(parsed?.error || "Código de convite não encontrado"),
        }
      }
      return {
        data: {
          code: parsed.code,
          inviter_name: parsed.inviter_name,
          inviter_avatar: parsed.inviter_avatar,
          inviter_sport: parsed.inviter_sport,
        },
        error: null,
      }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Vincula um código de convite para a conta autenticada atual.
   * Utilizado quando o cadastro foi efetuado via OAuth ou caso o código tenha sido salvo no localStorage.
   */
  async claimReferralCode(code: string): Promise<{
    data: any
    error: Error | null
  }> {
    try {
      const cleanCode = (code || "").trim().toUpperCase()
      if (!cleanCode) {
        return { data: null, error: new Error("Código não informado.") }
      }
      const { data, error } = await supabase.rpc("claim_referral_code", {
        p_code: cleanCode,
      })
      if (error) {
        return { data: null, error: new Error(error.message) }
      }
      const parsed = data as any
      if (!parsed || parsed.success === false) {
        return {
          data: null,
          error: new Error(
            parsed?.error || "Não foi possível resgatar o código",
          ),
        }
      }
      return { data: parsed, error: null }
    } catch (err: any) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Retorna o histórico de transações reais do ledger do usuário autenticado.
   */
  async getTransactionHistory(userId: string): Promise<{
    data: PointTransactionRow[]
    error: Error | null
  }> {
    try {
      if (!userId) {
        return { data: [], error: new Error("Usuário não identificado.") }
      }
      const { data, error } = await supabase
        .from("point_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }
      return { data: data as PointTransactionRow[] || [], error: null }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },

  /**
   * Retorna as indicações realizadas pelo usuário autenticado.
   * Busca também nome público e foto pública do indicado (em profiles).
   */
  async getMyReferrals(userId: string): Promise<{
    data: ReferralRow[]
    error: Error | null
  }> {
    try {
      if (!userId) {
        return { data: [], error: new Error("Usuário não identificado.") }
      }
      const { data, error } = await supabase
        .from("referrals")
        .select("*")
        .eq("referrer_id", userId)
        .order("created_at", { ascending: false })

      if (error) {
        return { data: [], error: new Error(error.message) }
      }
      const rows = data as ReferralRow[] || []
      if (rows.length === 0) {
        return { data: [], error: null }
      }

      // Enriquecer com os dados públicos do perfil do indicado
      const referredIds = Array.from(new Set(rows.map((r) => r.referred_id)))
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", referredIds)

      const profileMap = new Map<string, {
        full_name: string | null
        avatar_url: string | null
      }>()
      if (profilesData) {
        for (const p of profilesData) {
          profileMap.set(p.id, {
            full_name: p.full_name,
            avatar_url: p.avatar_url,
          })
        }
      }

      const enriched: ReferralRow[] = rows.map((r) => {
        const prof = profileMap.get(r.referred_id)
        return {
          ...r,
          referred_name: prof?.full_name || "Atleta GoPlay",
          referred_avatar: prof?.avatar_url || null,
        }
      })

      return { data: enriched, error: null }
    } catch (err: any) {
      return {
        data: [],
        error: err instanceof Error ? err : new Error(String(err)),
      }
    }
  },
}
