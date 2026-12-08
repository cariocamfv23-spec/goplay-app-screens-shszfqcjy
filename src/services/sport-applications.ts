// Central de Oportunidades — C3 — serviço de candidaturas do atleta e do
// organizador. Espelha as RPCs SECURITY DEFINER da migration
// 20261209000000 (application_submit, application_cancel,
// application_status_update) e as policies RLS de opportunity_applications
// e opportunity_application_history. Nenhum dado fictício.
// Interfaces nomeadas multilinha — formatter-proof (convenção 0.0.1349).
import { supabase } from "@/lib/supabase/client"

export type ApplicationStatus = "rascunho" | "enviada" | "em_analise" | "pre_selecionada" | "convocada" | "selecionada" | "aprovada" | "reprovada" | "nao_selecionada" | "cancelada" | "encerrada"

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  em_analise: "Em análise",
  pre_selecionada: "Pré-selecionada",
  convocada: "Convocada",
  selecionada: "Selecionada",
  aprovada: "Aprovada",
  reprovada: "Reprovada",
  nao_selecionada: "Não selecionada",
  cancelada: "Cancelada",
  encerrada: "Encerrada",
}

/** Badge colorida por status (padrão das páginas da Central). */
export const APPLICATION_STATUS_BADGE: Record<ApplicationStatus, string> = {
  rascunho: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  enviada: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  em_analise: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  pre_selecionada: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  convocada: "bg-amber-400/20 text-amber-200 border-amber-400/40",
  selecionada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  aprovada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  reprovada: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  nao_selecionada: "bg-rose-500/10 text-rose-200/80 border-rose-500/25",
  cancelada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  encerrada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
}

/** Status em que o atleta ainda pode cancelar (espelha application_cancel). */
export const ATHLETE_CANCELLABLE_STATUSES: readonly ApplicationStatus[] = [
  "enviada",
  "em_analise",
  "pre_selecionada",
]
/** Alias legado — não remover: páginas podem importar qualquer um dos dois. */
export const CANCELABLE_STATUSES = ATHLETE_CANCELLABLE_STATUSES

/**
 * Transições que o ORGANIZADOR pode pedir (espelha o CASE da RPC
 * application_status_update — o servidor é quem decide de verdade).
 */
export const ORGANIZER_ALLOWED_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> =
  {
    rascunho: [],
    enviada: [
      "em_analise",
      "pre_selecionada",
      "convocada",
      "selecionada",
      "aprovada",
      "reprovada",
      "nao_selecionada",
      "encerrada",
    ],
    em_analise: [
      "pre_selecionada",
      "convocada",
      "selecionada",
      "aprovada",
      "reprovada",
      "nao_selecionada",
      "encerrada",
    ],
    pre_selecionada: [
      "em_analise",
      "convocada",
      "selecionada",
      "aprovada",
      "reprovada",
      "nao_selecionada",
      "encerrada",
    ],
    convocada: ["selecionada", "reprovada", "nao_selecionada", "encerrada"],
    selecionada: ["encerrada"],
    aprovada: ["encerrada"],
    reprovada: ["encerrada"],
    nao_selecionada: ["encerrada"],
    cancelada: [],
    encerrada: [],
  }

/** Mensagens amigáveis para os códigos de exceção das RPCs. */
const RPC_ERROR_MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: "Faça login para continuar.",
  PROFILE_NOT_FOUND: "Complete seu perfil Goplay antes de se candidatar.",
  OPPORTUNITY_NOT_FOUND: "Oportunidade não encontrada.",
  OPPORTUNITY_NOT_OPEN: "Esta oportunidade não está aberta a candidaturas.",
  OPPORTUNITY_EXPIRED: "Esta oportunidade expirou.",
  OPPORTUNITY_DEADLINE_PASSED: "O prazo de candidatura já encerrou.",
  SPORT_MISMATCH:
    "Sua modalidade no Passaporte não corresponde à modalidade desta vaga.",
  AGE_OUT_OF_RANGE: "Sua idade não está na faixa prevista para esta vaga.",
  GUARDIAN_CONSENT_REQUIRED:
    "Sendo menor de idade, é obrigatória a autorização do responsável legal (com nome).",
  ALREADY_APPLIED:
    "Você já se candidatou a esta oportunidade — acompanhe o status em Minhas candidaturas.",
  APPLICATION_NOT_FOUND: "Candidatura não encontrada.",
  FORBIDDEN: "Você não tem permissão para esta ação.",
  CANNOT_CANCEL:
    "Esta candidatura não pode mais ser cancelada — já existe decisão favorável (aprovada, convocada ou selecionada).",
  INVALID_TRANSITION: "Mudança de status não permitida nesta etapa do fluxo.",
}

function mapRpcError(raw: unknown): string {
  let message = "Erro inesperado"
  if (typeof raw === "string") {
    message = raw
  } else if (raw && typeof raw === "object" && "message" in raw) {
    message = String((raw as { message?: unknown }).message)
  }
  for (const [code, friendly] of Object.entries(RPC_ERROR_MESSAGES)) {
    if (message.includes(code)) return friendly
  }
  return message
}

/** Resumo da oportunidade embutido na candidatura (via relacionamento). */
export interface SportOpportunitySummary {
  id: string
  title: string
  organization_name: string | null
  sport: string | null
  category: string | null
  level: string | null
  city: string | null
  state: string | null
  expires_at: string | null
}

/** Interface nomeada multilinha — formatter-proof. */
export interface OpportunityApplication {
  id: string
  opportunity_id: string
  applicant_id: string
  status: ApplicationStatus
  message: string | null
  contact_phone: string | null
  contact_email: string | null
  passport_share_consent: boolean
  guardian_consent: boolean
  guardian_name: string | null
  minor: boolean
  created_at: string
  updated_at: string
  opportunity: SportOpportunitySummary | null
}

/** Entrada da tabela opportunity_application_history. */
export interface ApplicationHistoryEntry {
  id: string
  application_id: string
  previous_status: ApplicationStatus | null
  new_status: ApplicationStatus
  reason: string | null
  created_at: string
}

export interface ApplicationActionResult {
  ok: boolean
  error: string | null
}

export interface ApplicationListResult {
  data: OpportunityApplication[]
  error: string | null
}

export interface ApplicationHistoryResult {
  data: ApplicationHistoryEntry[]
  error: string | null
}

/** Dados do formulário de candidatura (modal do detalhe). */
export interface ApplicationSubmitInput {
  opportunityId: string
  message: string | null
  contactPhone: string | null
  contactEmail: string | null
  passportShareConsent: boolean
  guardianConsent: boolean
  guardianName: string | null
  guardianContact: string | null
}

/** Interface nomeada multilinha — formatter-proof. */
interface ApplicationRow {
  id: unknown
  opportunity_id: unknown
  applicant_id: unknown
  status: unknown
  message: unknown
  contact_phone: unknown
  contact_email: unknown
  passport_share_consent: unknown
  guardian_consent: unknown
  guardian_name: unknown
  minor: unknown
  created_at: unknown
  updated_at: unknown
  opportunity: unknown
}

function str(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value)
}

function mapApplication(row: ApplicationRow): OpportunityApplication {
  const nested = row.opportunity as Record<string, unknown> | null
  let opportunity: SportOpportunitySummary | null = null
  if (nested && typeof nested === "object" && nested.id) {
    opportunity = {
      id: String(nested.id),
      title: String(nested.title ?? ""),
      organization_name: str(nested.organization_name),
      sport: str(nested.sport),
      category: str(nested.category),
      level: str(nested.level),
      city: str(nested.city),
      state: str(nested.state),
      expires_at: str(nested.expires_at),
    }
  }
  return {
    id: String(row.id),
    opportunity_id: String(row.opportunity_id ?? ""),
    applicant_id: String(row.applicant_id ?? ""),
    status: row.status as ApplicationStatus ?? "enviada",
    message: str(row.message),
    contact_phone: str(row.contact_phone),
    contact_email: str(row.contact_email),
    passport_share_consent: row.passport_share_consent === true,
    guardian_consent: row.guardian_consent === true,
    guardian_name: str(row.guardian_name),
    minor: row.minor === true,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    opportunity,
  }
}

function mapHistoryRow(row: Record<string, unknown>): ApplicationHistoryEntry {
  return {
    id: String(row.id),
    application_id: String(row.application_id ?? ""),
    previous_status: row.previous_status as ApplicationStatus ?? null,
    new_status: row.new_status as ApplicationStatus ?? "enviada",
    reason: str(row.reason),
    created_at: String(row.created_at ?? ""),
  }
}

const APPLICATION_COLUMNS =
  "id, opportunity_id, applicant_id, status, message, contact_phone, contact_email, passport_share_consent, guardian_consent, guardian_name, minor, created_at, updated_at, opportunity:sport_opportunities(id, title, organization_name, sport, category, level, city, state, expires_at)"

export const applicationService = {
  /**
   * Envia a candidatura via RPC application_submit (idempotente no banco:
   * UNIQUE(opportunity_id, applicant_id) + mensagem amigável de duplicata).
   */
  async submit(
    input: ApplicationSubmitInput,
  ): Promise<ApplicationActionResult> {
    try {
      const { error } = await supabase.rpc("application_submit", {
        p_opportunity_id: input.opportunityId,
        p_message: input.message,
        p_contact_phone: input.contactPhone,
        p_contact_email: input.contactEmail,
        p_document_urls: null,
        p_passport_share_consent: input.passportShareConsent,
        p_guardian_consent: input.guardianConsent,
        p_guardian_name: input.guardianName,
        p_guardian_contact: input.guardianContact,
      })
      if (error) return { ok: false, error: mapRpcError(error) }
      return { ok: true, error: null }
    } catch (err) {
      return { ok: false, error: mapRpcError(err) }
    }
  },

  /** Cancela a candidatura do atleta via RPC application_cancel. */
  async cancel(
    applicationId: string,
    _reason?: string | null,
  ): Promise<ApplicationActionResult> {
    try {
      // application_cancel(uuid) recebe APENAS o id — o motivo não é enviado
      // (RPC do banco não o aceita; confirmado em show_schema, 2026-12-08).
      void _reason
      const { error } = await supabase.rpc("application_cancel", {
        p_application_id: applicationId,
      })
      if (error) return { ok: false, error: mapRpcError(error) }
      return { ok: true, error: null }
    } catch (err) {
      return { ok: false, error: mapRpcError(err) }
    }
  },

  /**
   * Organizador muda o status via RPC application_status_update (o servidor
   * valida transição e gravar histórico + notificação ao atleta).
   */
  async updateStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    reason: string | null,
  ): Promise<ApplicationActionResult> {
    try {
      const { error } = await supabase.rpc("application_status_update", {
        p_application_id: applicationId,
        p_new_status: newStatus,
        p_reason: reason,
      })
      if (error) return { ok: false, error: mapRpcError(error) }
      return { ok: true, error: null }
    } catch (err) {
      return { ok: false, error: mapRpcError(err) }
    }
  },

  /** Candidaturas do atleta autenticado (RLS: dono). */
  async listMine(): Promise<ApplicationListResult> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        return { data: [], error: "Faça login para ver suas candidaturas." }
      }
      const { data, error } = await supabase
        .from("opportunity_applications")
        .select(APPLICATION_COLUMNS)
        .eq("applicant_id", user.id)
        .order("created_at", { ascending: false })
      if (error) return { data: [], error: mapRpcError(error) }
      return {
        data: (data ?? []).map((r) =>
          mapApplication(r as unknown as ApplicationRow),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: mapRpcError(err) }
    }
  },

  /**
   * Candidaturas recebidas nas oportunidades do organizador autenticado
   * (RLS: "applications select organizer own opportunities").
   */
  async listOrganizer(): Promise<ApplicationListResult> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        return { data: [], error: "Faça login para ver suas candidaturas." }
      }
      const { data: profile, error: profileError } = await supabase
        .from("organizer_profiles")
        .select("id")
        .eq("profile_id", user.id)
        .maybeSingle()
      if (profileError) return { data: [], error: mapRpcError(profileError) }
      if (!profile) return { data: [], error: null }
      const { data, error } = await supabase
        .from("opportunity_applications")
        .select(APPLICATION_COLUMNS)
        .in(
          "opportunity_id",
          (
            await supabase
              .from("sport_opportunities")
              .select("id")
              .eq("organizer_profile_id", (profile as { id: string }).id)
          ).data?.map((o) => String((o as { id: unknown }).id)) ?? [],
        )
        .order("created_at", { ascending: false })
      if (error) return { data: [], error: mapRpcError(error) }
      return {
        data: (data ?? []).map((r) =>
          mapApplication(r as unknown as ApplicationRow),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: mapRpcError(err) }
    }
  },

  /** Histórico de alterações (dono ou organizador — RLS decide). */
  async listHistory(
    applicationIds: string[],
  ): Promise<ApplicationHistoryResult> {
    if (applicationIds.length === 0) {
      return { data: [], error: null }
    }
    try {
      const { data, error } = await supabase
        .from("opportunity_application_history")
        .select("*")
        .in("application_id", applicationIds)
        .order("created_at", { ascending: true })
      if (error) return { data: [], error: mapRpcError(error) }
      return {
        data: (data ?? []).map((r) =>
          mapHistoryRow(r as unknown as Record<string, unknown>),
        ),
        error: null,
      }
    } catch (err) {
      return { data: [], error: mapRpcError(err) }
    }
  },
}
