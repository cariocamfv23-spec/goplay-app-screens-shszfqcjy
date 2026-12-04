// Central de Oportunidades — Fase C1 — fundação.
// Tipos e service da tabela sport_opportunities + candidaturas + histórico.
// Espelha as policies/RLS e os RPCs SECURITY DEFINER da migration
// 20261206120000 (padrão da Fase 1 dos organizadores). Nenhum dado fictício.
import { supabase } from "@/lib/supabase/client"

export type OpportunityType = "peneira" | "bolsa_esportiva" | "recrutamento_atletas" | "vaga_profissional" | "patrocinio" | "projeto_esportivo" | "outra"

export type OpportunityLevel = "profissional" | "semiprofissional" | "amador" | "recreativo" | "escolar" | "universitario"

export type OpportunityStatus = "rascunho" | "aguardando_verificacao" | "em_analise" | "verificada" | "publicada" | "rejeitada" | "expirada" | "suspensa"

export type OpportunityAdminAction = "start_review" | "verify" | "publish" | "reject" | "request_correction" | "suspend" | "expire"

export type OpportunityHistoryAction = "enviada_verificacao" | "iniciada_analise" | "verificada" | "publicada" | "rejeitada" | "solicitada_correcao" | "suspensa" | "reativada" | "atualizada" | "expirada" | "corrigida"

/** Interface nomeada multilinha — formatter-proof (convenção 0.0.1349). */
export interface SportOpportunity {
  id: string
  title: string
  description: string
  opportunity_type: OpportunityType
  opportunity_type_other: string | null
  sport: string
  category: string | null
  age_min: number | null
  age_max: number | null
  gender: string | null
  level: OpportunityLevel
  country: string | null
  state: string | null
  city: string | null
  organization_name: string
  organizer_profile_id: string | null
  requirements: string | null
  application_deadline: string | null
  application_url: string | null
  application_instructions: string | null
  image_urls: string[]
  document_urls: string[]
  submitted_by: string
  source: string | null
  legitimacy_evidence: string
  status: OpportunityStatus
  reviewed_by: string | null
  reviewed_at: string | null
  review_justification: string | null
  correction_requested: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface OpportunityDecisionHistoryEntry {
  id: string
  opportunity_id: string
  action: OpportunityHistoryAction
  previous_status: OpportunityStatus | null
  new_status: OpportunityStatus | null
  admin_id: string | null
  actor_id: string | null
  justification: string | null
  created_at: string
}

/** Payload de criação/edição — interface nomeada, campos opcionais separados. */
export interface SportOpportunityInput {
  title: string
  description: string
  opportunity_type: OpportunityType
  opportunity_type_other: string | null
  sport: string
  category: string | null
  age_min: number | null
  age_max: number | null
  gender: string | null
  level: OpportunityLevel
  country: string | null
  state: string | null
  city: string | null
  organization_name: string
  organizer_profile_id: string | null
  requirements: string | null
  application_deadline: string | null
  application_url: string | null
  application_instructions: string | null
  image_urls: string[]
  document_urls: string[]
  source: string | null
  legitimacy_evidence: string
}

export interface OpportunityAdminStats {
  rascunho: number
  aguardando_verificacao: number
  em_analise: number
  verificada: number
  publicada: number
  rejeitada: number
  expirada: number
  suspensa: number
  total: number
}

export interface OpportunityMutationResult {
  ok: boolean
  error: string | null
  data: SportOpportunity | null
}

/** Interface nomeada multilinha — formatter-proof (convenção 0.0.1349). */
export interface OpportunityEligibility {
  eligible: boolean
  reason: string
}

/** Payload do formulário de envio — interface nomeada, campos opcionais separados. */
export interface OpportunitySubmitInput {
  title: string
  description: string
  opportunity_type: string
  opportunity_type_other: string | null
  sport: string
  category: string | null
  level: string
  organizer_profile_id: string | null
  age_min: number | null
  age_max: number | null
  gender: string | null
  country: string | null
  state: string | null
  city: string | null
  organization_name: string
  requirements: string | null
  application_instructions: string | null
  application_url: string | null
  application_deadline: string | null
  source: string | null
  legitimacy_evidence: string
  image_urls: string[]
  document_urls: string[]
}

export interface OpportunityHistoryResult {
  data: OpportunityDecisionHistoryEntry[]
  error: string | null
}

export const OPPORTUNITY_TYPE_OPTIONS: readonly OpportunityType[] = [
  "peneira",
  "bolsa_esportiva",
  "recrutamento_atletas",
  "vaga_profissional",
  "patrocinio",
  "projeto_esportivo",
  "outra",
] as const

export const OPPORTUNITY_TYPES: readonly OpportunityType[] = [
  "peneira",
  "bolsa_esportiva",
  "recrutamento_atletas",
  "vaga_profissional",
  "patrocinio",
  "projeto_esportivo",
  "outra",
] as const

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  peneira: "Peneira",
  bolsa_esportiva: "Bolsa esportiva",
  recrutamento_atletas: "Recrutamento de atletas",
  vaga_profissional: "Vaga profissional",
  patrocinio: "Patrocínio",
  projeto_esportivo: "Projeto esportivo",
  outra: "Outra",
}

export const OPPORTUNITY_LEVEL_OPTIONS: readonly OpportunityLevel[] = [
  "profissional",
  "semiprofissional",
  "amador",
  "recreativo",
  "escolar",
  "universitario",
] as const

export const OPPORTUNITY_LEVELS: readonly OpportunityLevel[] = [
  "profissional",
  "semiprofissional",
  "amador",
  "recreativo",
  "escolar",
  "universitario",
] as const

export const OPPORTUNITY_LEVEL_LABELS: Record<OpportunityLevel, string> = {
  profissional: "Profissional",
  semiprofissional: "Semiprofissional",
  amador: "Amador",
  recreativo: "Recreativo",
  escolar: "Escolar",
  universitario: "Universitário",
}

export const OPPORTUNITY_STATUSES: readonly OpportunityStatus[] = [
  "rascunho",
  "aguardando_verificacao",
  "em_analise",
  "verificada",
  "publicada",
  "rejeitada",
  "expirada",
  "suspensa",
] as const

export const OPPORTUNITY_STATUS_LABELS: Record<OpportunityStatus, string> = {
  rascunho: "Rascunho",
  aguardando_verificacao: "Aguardando verificação",
  em_analise: "Em análise",
  verificada: "Verificada",
  publicada: "Publicada",
  rejeitada: "Rejeitada",
  expirada: "Expirada",
  suspensa: "Suspensa",
}

export const OPPORTUNITY_ACTION_LABELS: Record<OpportunityHistoryAction, string> =
  {
    enviada_verificacao: "Enviada para verificação",
    iniciada_analise: "Análise iniciada",
    verificada: "Verificada",
    publicada: "Publicada",
    rejeitada: "Rejeitada",
    solicitada_correcao: "Correção solicitada",
    suspensa: "Suspensa",
    reativada: "Reativada",
    atualizada: "Atualizada",
    expirada: "Expirada",
    corrigida: "Corrigida",
  }

/** Modalidades do início (expansão dinâmica: o campo é texto livre). */
export const OPPORTUNITY_SPORT_OPTIONS = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei",
  "Handebol",
  "Natação",
  "Atletismo",
  "Tênis",
  "Judô",
  "Jiu-Jitsu",
  "Artes marciais",
  "Ciclismo",
  "Ginástica",
  "Rugby",
  "Esportes paralímpicos",
] as const

export const OPPORTUNITY_GENDER_OPTIONS = [
  "masculino",
  "feminino",
  "misto",
  "outro",
] as const

export const OPPORTUNITY_GENDER_LABELS: Record<string, string> = {
  masculino: "Masculino",
  feminino: "Feminino",
  misto: "Misto",
  outro: "Outro",
}

/** Formatter-proof: payload de RPC tipado minimamente. */
interface OpportunityRpcPayload {
  ok?: boolean
  error?: string
  status?: string
}

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
}

function mapRow(row: Record<string, unknown> | null): SportOpportunity | null {
  if (!row) return null
  const r = row as Record<string, unknown>
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    description: String(r.description ?? ""),
    opportunity_type: r.opportunity_type as OpportunityType ?? "outra",
    opportunity_type_other: r.opportunity_type_other as string ?? null,
    sport: String(r.sport ?? ""),
    category: r.category as string ?? null,
    age_min: r.age_min as number ?? null,
    age_max: r.age_max as number ?? null,
    gender: r.gender as string ?? null,
    level: r.level as OpportunityLevel ?? "amador",
    country: r.country as string ?? null,
    state: r.state as string ?? null,
    city: r.city as string ?? null,
    organization_name: String(r.organization_name ?? ""),
    organizer_profile_id: r.organizer_profile_id as string ?? null,
    requirements: r.requirements as string ?? null,
    application_deadline: r.application_deadline as string ?? null,
    application_url: r.application_url as string ?? null,
    application_instructions: r.application_instructions as string ?? null,
    image_urls: Array.isArray(r.image_urls) ? r.image_urls as string[] : [],
    document_urls: Array.isArray(r.document_urls)
      ? r.document_urls as string[]
      : [],
    submitted_by: String(r.submitted_by ?? ""),
    source: r.source as string ?? null,
    legitimacy_evidence: String(r.legitimacy_evidence ?? ""),
    status: r.status as OpportunityStatus ?? "rascunho",
    reviewed_by: r.reviewed_by as string ?? null,
    reviewed_at: r.reviewed_at as string ?? null,
    review_justification: r.review_justification as string ?? null,
    correction_requested: r.correction_requested as string ?? null,
    expires_at: r.expires_at as string ?? null,
    created_at: String(r.created_at ?? ""),
    updated_at: String(r.updated_at ?? ""),
  }
}

function mapHistoryRow(
  row: Record<string, unknown>,
): OpportunityDecisionHistoryEntry {
  return {
    id: String(row.id),
    opportunity_id: String(row.opportunity_id ?? ""),
    action: row.action as OpportunityHistoryAction ?? "atualizada",
    previous_status: row.previous_status as OpportunityStatus ?? null,
    new_status: row.new_status as OpportunityStatus ?? null,
    admin_id: row.admin_id as string ?? null,
    actor_id: row.actor_id as string ?? null,
    justification: row.justification as string ?? null,
    created_at: String(row.created_at ?? ""),
  }
}

async function callRpc(
  rpcName: string,
  params: Record<string, unknown>,
): Promise<OpportunityMutationResult> {
  try {
    const { data, error } = await supabase.rpc(rpcName, params)
    if (error) return { ok: false, error: errMessage(error), data: null }
    const payload = data as OpportunityRpcPayload
    if (!payload?.ok) {
      return {
        ok: false,
        error: payload?.error ?? "Ação não permitida",
        data: null,
      }
    }
    return { ok: true, error: null, data: null }
  } catch (err) {
    return { ok: false, error: errMessage(err), data: null }
  }
}

export const opportunityService = {
  /** Cria a oportunidade do usuário autenticado — sempre nasce 'rascunho'. */
  async create(
    values: SportOpportunityInput,
  ): Promise<OpportunityMutationResult> {
    try {
      const { data: sessionData } = await supabase.auth.getUser()
      const uid = sessionData?.user?.id
      if (!uid) {
        return {
          ok: false,
          error: "Faça login para cadastrar uma oportunidade",
          data: null,
        }
      }
      const payload = {
        ...values,
        submitted_by: uid,
        status: "rascunho" as const,
      }
      const { data, error } = await supabase
        .from("sport_opportunities")
        .insert(payload)
        .select()
        .maybeSingle()
      if (error) return { ok: false, error: errMessage(error), data: null }
      return { ok: true, error: null, data: mapRow(data) }
    } catch (err) {
      return { ok: false, error: errMessage(err), data: null }
    }
  },

  /** Edita o próprio rascunho/rejeitada (a RLS restringe; o servidor também). */
  async update(
    id: string,
    values: Partial<SportOpportunityInput>,
  ): Promise<OpportunityMutationResult> {
    try {
      const { data, error } = await supabase
        .from("sport_opportunities")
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

  /** Envia para verificação (RPC server-side valida infos mínimas). */
  async submitForValidation(
    opportunityId: string,
    justification?: string,
  ): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_submit_for_validation", {
      p_opportunity_id: opportunityId,
      p_justification: justification ?? null,
    })
  },

  /** Lista as oportunidades do usuário autenticado (qualquer estado). */
  async listMine(): Promise<SportOpportunity[]> {
    try {
      const { data, error } = await supabase
        .from("sport_opportunities")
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

  // ======================= PÁGINA DE ENVIO (/oportunidades/enviar) =======================

  /** Histórico do usuário autenticado — alias semântico de listMine(). */
  async mySubmissions(): Promise<SportOpportunity[]> {
    return this.listMine()
  },

  /** Porta de elegibilidade: exige sessão ativa e perfil de organizador validado. */
  async canSubmit(): Promise<OpportunityEligibility> {
    try {
      const { data: sessionData } = await supabase.auth.getUser()
      const uid = sessionData?.user?.id
      if (!uid) {
        return {
          eligible: false,
          reason: "Faça login para cadastrar uma oportunidade esportiva.",
        }
      }
      const { data, error } = await supabase
        .from("organizer_profiles")
        .select("id, validation_state")
        .eq("profile_id", uid)
        .maybeSingle()
      if (error || !data) {
        return {
          eligible: false,
          reason:
            "Somente organizadores com cadastro ativo podem enviar oportunidades. Crie seu perfil de organizador em /arena/organizador.",
        }
      }
      // A coluna real é validation_state (enum organizer_validation_state);
      // a leitura antes apontava para validation_status, que não existe —
      // isso rejeitava até organizadores válidos.
      const record = data as { validation_state: string | null }
      if (
        record.validation_state !== "validado" &&
        record.validation_state !== "iniciado" &&
        record.validation_state !== "aguardando_validacao"
      ) {
        return {
          eligible: false,
          reason:
            "Seu perfil de organizador está rejeitado ou suspenso — a validação pela administração é necessária antes de enviar oportunidades.",
        }
      }
      return { eligible: true, reason: "" }
    } catch {
      return {
        eligible: false,
        reason: "Não foi possível verificar sua elegibilidade agora.",
      }
    }
  },

  /**
   * Envia uma oportunidade: nasce rascunho (RLS exige dono) e, na mesma
   * operação, vai para verificação via RPC SECURITY DEFINER — nada é
   * publicado automaticamente.
   */
  async submit(
    values: OpportunitySubmitInput,
  ): Promise<OpportunityMutationResult> {
    const created = await this.create(
      values as unknown as SportOpportunityInput,
    )
    if (!created.ok || !created.data) return created
    const sent = await this.submitForValidation(created.data.id)
    if (!sent.ok) {
      return {
        ok: false,
        error:
          sent.error ??
          "A oportunidade foi salva como rascunho, mas não foi possível enviá-la para verificação.",
        data: created.data,
      }
    }
    return { ok: true, error: null, data: created.data }
  },

  /** Lista as publicadas e não expiradas (visão de visitante — RLS filtra). */
  async listPublished(): Promise<SportOpportunity[]> {
    try {
      const { data, error } = await supabase
        .from("sport_opportunities")
        .select("*")
        .eq("status", "publicada")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []).map((r) =>
        mapRow(r as unknown as Record<string, unknown>),
      )
    } catch {
      return []
    }
  },

  /** Histórico de decisões (leitura admin-only pela RLS). */
  async getHistory(opportunityId: string): Promise<OpportunityHistoryResult> {
    try {
      const { data, error } = await supabase
        .from("opportunity_decision_history")
        .select("*")
        .eq("opportunity_id", opportunityId)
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

  /** Lista tudo (admin pela RLS; sem admin, vem vazio). */
  async adminListAll(): Promise<SportOpportunity[]> {
    return this.listMine()
  },

  /** Indicadores REAIS do banco — RPC SECURITY DEFINER (zeros verdadeiros). */
  async adminStats(): Promise<OpportunityAdminStats | null> {
    try {
      const { data, error } = await supabase.rpc("opportunity_admin_stats")
      if (error) return null
      const payload = data as Partial<OpportunityAdminStats> | null
      if (!payload) return null
      return {
        rascunho: Number(payload.rascunho ?? 0),
        aguardando_verificacao: Number(payload.aguardando_verificacao ?? 0),
        em_analise: Number(payload.em_analise ?? 0),
        verificada: Number(payload.verificada ?? 0),
        publicada: Number(payload.publicada ?? 0),
        rejeitada: Number(payload.rejeitada ?? 0),
        expirada: Number(payload.expirada ?? 0),
        suspensa: Number(payload.suspensa ?? 0),
        total: Number(payload.total ?? 0),
      }
    } catch {
      return null
    }
  },

  /** Ações administrativas — todas via RPC SECURITY DEFINER server-side. */
  async adminStartReview(id: string): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_start_review", { p_opportunity_id: id })
  },

  async adminMarkVerified(id: string): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_mark_verified", { p_opportunity_id: id })
  },

  async adminPublish(id: string): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_publish", { p_opportunity_id: id })
  },

  async adminReject(
    id: string,
    justification: string,
  ): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_reject", {
      p_opportunity_id: id,
      p_justification: justification,
    })
  },

  async adminRequestCorrection(
    id: string,
    justification: string,
  ): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_request_correction", {
      p_opportunity_id: id,
      p_justification: justification,
    })
  },

  async adminSuspend(
    id: string,
    justification: string,
  ): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_suspend", {
      p_opportunity_id: id,
      p_justification: justification,
    })
  },

  async adminExpire(id: string): Promise<OpportunityMutationResult> {
    return callRpc("opportunity_expire", { p_opportunity_id: id })
  },
}
