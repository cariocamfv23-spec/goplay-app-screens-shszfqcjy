// Arena Go 3.9 — Fase 1 — Identidade do organizador.
// Tipos e service do fluxo de cadastro/validação de organizadores.
// Entidade própria organizer_profiles vinculada a profiles.id (o usuário
// NÃO ganha um segundo cadastro nem um novo account_type: organizador é um
// papel sobre o perfil existente). Estados + regras espelham as policies/RLS
// e os RPCs SECURITY DEFINER da migration 20261204130000.

export type OrganizerValidationState = "iniciado" | "aguardando_validacao" | "validado" | "rejeitado" | "suspenso"

export type OrganizerAdminAction = "aprovar" | "rejeitar" | "suspender" | "reativar"

/** Interface nomeada multilinha — tipos inline de 1 linha quebram tsc após o formatter. */
export interface OrganizerProfile {
  id: string
  profile_id: string
  organizer_name: string
  organization_name: string | null
  description: string | null
  logo_url: string | null
  sports: string[]
  country: string
  state: string | null
  city: string | null
  website_url: string | null
  institutional_contact: string | null
  social_links: Record<string, string>
  validation_state: OrganizerValidationState
  rejection_reason: string | null
  suspension_reason: string | null
  validated_by: string | null
  validated_at: string | null
  created_at: string
  updated_at: string
}

export interface OrganizerValidationHistoryEntry {
  id: string
  organizer_id: string
  action: string
  previous_state: string | null
  new_state: string
  performed_by: string
  justification: string | null
  created_at: string
}

/** Payload do cadastro — interface nomeada (formatter-proof), campos opcionais separados. */
export interface OrganizerProfileInput {
  organizer_name: string
  organization_name: string | null
  description: string | null
  logo_url: string | null
  sports: string[]
  country: string
  state: string | null
  city: string | null
  website_url: string | null
  institutional_contact: string | null
  social_links: Record<string, string>
}

/** Resultado de leitura — interface nomeada (formatter-proof). */
export interface OrganizerProfileResult {
  data: OrganizerProfile | null
  error: string | null
}

export interface OrganizerHistoryResult {
  data: OrganizerValidationHistoryEntry[]
  error: string | null
}

export interface OrganizerMutationResult {
  ok: boolean
  error: string | null
  data: OrganizerProfile | null
}

export const ORGANIZER_VALIDATION_STATES: readonly OrganizerValidationState[] =
  [
    "iniciado",
    "aguardando_validacao",
    "validado",
    "rejeitado",
    "suspenso",
  ] as const

export const ORGANIZER_STATE_LABELS: Record<OrganizerValidationState, string> =
  {
    iniciado: "Em preenchimento",
    aguardando_validacao: "Aguardando validação",
    validado: "Validado",
    rejeitado: "Rejeitado",
    suspenso: "Suspenso",
  }

export const ORGANIZER_ACTION_LABELS: Record<OrganizerAdminAction, string> = {
  aprovar: "Aprovação",
  rejeitar: "Rejeição",
  suspender: "Suspensão",
  reativar: "Reativação",
}

// Modalidades ofertadas no cadastro (as mesmas do acervo Arena Go).
export const ORGANIZER_SPORT_OPTIONS = [
  "Futebol",
  "Vôlei",
  "Basquete",
  "Natação",
  "Tênis",
  "Corrida",
  "Jiu-Jitsu",
  "Judô",
  "Boxe",
  "Ciclismo",
  "Handebol",
  "Futsal",
] as const

/** Formatter-proof: interface nomeada multilinha (inline achatado quebra tsc). */
interface OrganizerRpcPayload {
  ok?: boolean
  error?: string
  data?: unknown
}

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
}

function mapRow(row: Record<string, unknown> | null): OrganizerProfile | null {
  if (!row) return null
  const r = row as Record<string, unknown>
  return {
    id: String(r.id),
    profile_id: String(r.profile_id),
    organizer_name: String(r.organizer_name ?? ""),
    organization_name: r.organization_name as string ?? null,
    description: r.description as string ?? null,
    logo_url: r.logo_url as string ?? null,
    sports: Array.isArray(r.sports) ? r.sports as string[] : [],
    country: String(r.country ?? "Brasil"),
    state: r.state as string ?? null,
    city: r.city as string ?? null,
    website_url: r.website_url as string ?? null,
    institutional_contact: r.institutional_contact as string ?? null,
    social_links: r.social_links as Record<string, string> ?? {},
    validation_state:
      r.validation_state as OrganizerValidationState ?? "iniciado",
    rejection_reason: r.rejection_reason as string ?? null,
    suspension_reason: r.suspension_reason as string ?? null,
    validated_by: r.validated_by as string ?? null,
    validated_at: r.validated_at as string ?? null,
    created_at: String(r.created_at ?? ""),
    updated_at: String(r.updated_at ?? ""),
  }
}

function mapHistoryRow(
  row: Record<string, unknown>,
): OrganizerValidationHistoryEntry {
  return {
    id: String(row.id),
    organizer_id: String(row.organizer_id),
    action: String(row.action ?? ""),
    previous_state: row.previous_state as string ?? null,
    new_state: String(row.new_state ?? ""),
    performed_by: String(row.performed_by ?? ""),
    justification: row.justification as string ?? null,
    created_at: String(row.created_at ?? ""),
  }
}

import { supabase } from "@/lib/supabase/client"

export const organizerService = {
  /** Cadastro do organizador do usuário autenticado (o mais recente). */
  async getMine(): Promise<OrganizerProfileResult> {
    try {
      const { data, error } = await supabase
        .from("organizer_profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) return { data: null, error: errMessage(error) }
      return { data: mapRow(data), error: null }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  /** Cria o cadastro (sem duplicidade: no máximo um ATIVO por usuário). */
  async create(
    values: OrganizerProfileInput,
  ): Promise<OrganizerMutationResult> {
    try {
      const { data: sessionData } = await supabase.auth.getUser()
      const uid = sessionData?.user?.id
      if (!uid) {
        return {
          ok: false,
          error: "Faça login para criar seu cadastro",
          data: null,
        }
      }
      // Impedimento de duplicidade ANTES do insert (feedback amigável).
      const { data: existing } = await supabase
        .from("organizer_profiles")
        .select("id")
        .eq("profile_id", uid)
        .in("validation_state", [
          "iniciado",
          "aguardando_validacao",
          "validado",
        ])
        .limit(1)
        .maybeSingle()
      if (existing) {
        return {
          ok: false,
          error: "Você já possui um cadastro de organizador ativo",
          data: null,
        }
      }
      const payload = {
        ...values,
        profile_id: uid,
        validation_state: "iniciado" as const,
      }
      const { data, error } = await supabase
        .from("organizer_profiles")
        .insert(payload)
        .select()
        .maybeSingle()
      if (error) return { ok: false, error: errMessage(error), data: null }
      return { ok: true, error: null, data: mapRow(data) }
    } catch (err) {
      return { ok: false, error: errMessage(err), data: null }
    }
  },

  /** Edita dados institucionais (permitido em 'iniciado' e 'aguardando_validacao'). */
  async update(
    id: string,
    values: Partial<OrganizerProfileInput>,
  ): Promise<OrganizerMutationResult> {
    try {
      const { data, error } = await supabase
        .from("organizer_profiles")
        .update(values)
        .eq("id", id)
        .select()
        .maybeSingle()
      if (error) return { ok: false, error: errMessage(error), data: null }
      return { ok: true, error: null, data: mapRow(data) }
    } catch (err) {
      return { ok: false, error: errMessage(err), data: null }
    }
  },

  /** Envia para validação: 'iniciado' → 'aguardando_validacao' (RPC server-side). */
  async submitForValidation(): Promise<OrganizerMutationResult> {
    try {
      const { data, error } = await supabase.rpc(
        "organizer_submit_for_validation",
      )
      if (error) return { ok: false, error: errMessage(error), data: null }
      const payload = data as OrganizerRpcPayload
      if (!payload?.ok) {
        return {
          ok: false,
          error: payload?.error ?? "Não foi possível enviar para validação",
          data: null,
        }
      }
      return {
        ok: true,
        error: null,
        data: mapRow(payload.data as Record<string, unknown>),
      }
    } catch (err) {
      return { ok: false, error: errMessage(err), data: null }
    }
  },

  /** Histórico de validação do cadastro (leitura; escrita é admin-only). */
  async getHistory(organizerId: string): Promise<OrganizerHistoryResult> {
    try {
      const { data, error } = await supabase
        .from("organizer_validation_history")
        .select("*")
        .eq("organizer_id", organizerId)
        .order("created_at", { ascending: false })
      if (error) return { data: [], error: errMessage(error) }
      return {
        data: (data || []).map((r) =>
          mapHistoryRow(r as unknown as Record<string, unknown>),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  // ======================= ADMIN =======================

  /** Lista tudo (admin). RLS permite select a admins; sem admin, vem vazio. */
  async adminListAll(): Promise<OrganizerProfile[]> {
    try {
      const { data, error } = await supabase
        .from("organizer_profiles")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  /** Aprovar / rejeitar / suspender / reativar (RPC SECURITY DEFINER, server-side). */
  async adminDecide(
    organizerId: string,
    action: OrganizerAdminAction,
    justification?: string,
  ): Promise<OrganizerMutationResult> {
    try {
      const { data, error } = await supabase.rpc("organizer_admin_decide", {
        p_organizer_id: organizerId,
        p_action: action,
        p_justification: justification ?? null,
      })
      if (error) return { ok: false, error: errMessage(error), data: null }
      const payload = data as OrganizerRpcPayload
      if (!payload?.ok) {
        return {
          ok: false,
          error: payload?.error ?? "Ação não permitida",
          data: null,
        }
      }
      return {
        ok: true,
        error: null,
        data: mapRow(payload.data as Record<string, unknown>),
      }
    } catch (err) {
      return { ok: false, error: errMessage(err), data: null }
    }
  },

  /** Totais por estado de validação — para o painel administrativo. */
  async adminStats() {
    const items = await this.adminListAll()
    const byState: Record<OrganizerValidationState, number> = {
      iniciado: 0,
      aguardando_validacao: 0,
      validado: 0,
      rejeitado: 0,
      suspenso: 0,
    }
    for (const item of items) {
      byState[item.validation_state]++
    }
    return { total: items.length, byState }
  },
}
