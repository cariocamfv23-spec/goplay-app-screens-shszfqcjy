// GOPLAY FOOD SPORT — F6: serviço de moderação, denúncias e qualidade.
// Denúncia (usuário): food_report_create — valida auth, conteúdo publicado,
// motivo da lista oficial e anti-duplicidade (uma denúncia ativa por usuário
// por conteúdo, tratada na RPC — nunca estoura constraint).
// Decisão (admin): food_report_decide — registra food_moderation_log PERMANENTE,
// aplica ação ao conteúdo e notifica o autor via fila única food_notify_once,
// SEM revelar quem denunciou.
// Verificação de profissional (pendente desde a F5): análise DOCUMENTAL pelo
// admin — nunca selo automático por autodeclaração; documentos NUNCA expostos.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { supabase } from "@/lib/supabase/client"

/** Motivos oficiais da denúncia (lista fechada no banco + UI). */
export const FOOD_REPORT_REASONS = [
  "spam_publicidade",
  "assedio_ofensas",
  "informacoes_enganosas",
  "falsas_credenciais",
  "risco_saude",
  "outros",
] as const

export type FoodReportReason = typeof FOOD_REPORT_REASONS[number]

export type FoodReportContentType = "post" | "comment" | "editorial"

/** Rótulos para a UI (nunca exibimos a chave crua). */
export const FOOD_REPORT_REASON_LABELS: Record<FoodReportReason, string> = {
  spam_publicidade: "Spam / publicidade abusiva",
  assedio_ofensas: "Assédio, ofensas ou discriminação",
  informacoes_enganosas: "Informações enganosas",
  falsas_credenciais: "Falsas credenciais profissionais",
  risco_saude: "Risco à saúde",
  outros: "Outros",
}

export const FOOD_REPORT_REASON_DESCRIPTIONS: Record<FoodReportReason, string> =
  {
    spam_publicidade: "Divulgação repetida, propaganda disfarçada de conteúdo.",
    assedio_ofensas: "Ataques, preconceito ou tratamento humilhante.",
    informacoes_enganosas: "Dados, estudos ou claims sem embasamento.",
    falsas_credenciais:
      "Título, registro (ex.: CRN) ou especialidade não comprovada.",
    risco_saude: "Orientação que pode causar dano físico a quem seguir.",
    outros: "Algo que não se encaixa nos outros motivos.",
  }

/** Status da denúncia no painel admin. */
export type FoodReportStatus = "pendente" | "em_analise" | "resolvida" | "descartada"

/** Ações de moderação (aplicadas ao conteúdo + log permanente). */
export type FoodModerationAction = "aprovar" | "ocultar" | "remover" | "descartar" | "restaurar"

export interface FoodReportAdminRow {
  id: string
  content_id: string
  content_type: FoodReportContentType
  reason: FoodReportReason
  description: string | null
  status: FoodReportStatus
  created_at: string
  resolved_at: string | null
  reporter_name: string
  action: FoodModerationAction | null
  justification: string | null
}

export interface FoodReportContentDetail {
  id: string
  content: string
  status: string
  created_at: string | null
  author_id: string | null
  author_name: string
}

interface RpcResult {
  ok?: boolean
  error?: string
}

interface FoodReportCreateArgs {
  contentId: string
  contentType: FoodReportContentType
  reason: FoodReportReason
  description?: string
}

// formatter-proof: retorno nomeado multilinha (inline re-achatado gera TS1005)
export interface FoodReportResult {
  ok: boolean
  error?: string
}

/** Cria uma denúncia (usuário autenticado). Anti-duplicidade tratado no banco. */
export async function createFoodReport(
  args: FoodReportCreateArgs,
): Promise<FoodReportResult> {
  const { data, error } = await supabase.rpc("food_report_create", {
    p_content_id: args.contentId,
    p_content_type: args.contentType,
    p_reason: args.reason,
    p_description: args.description ?? null,
  })
  if (error) {
    return { ok: false, error: "Não foi possível registrar a denúncia agora." }
  }
  const result = (data ?? {}) as RpcResult
  if (!result.ok) {
    return {
      ok: false,
      error: result.error || "Falha ao registrar a denúncia.",
    }
  }
  return { ok: true }
}

interface FoodReportAdminListEntry {
  id: string
  content_id: string
  content_type: string
  reason: string
  description: string | null
  status: string
  created_at: string
  resolved_at: string | null
  reporter_name: string | null
  action: string | null
  justification: string | null
}

function toAdminRow(raw: FoodReportAdminListEntry): FoodReportAdminRow {
  return {
    id: raw.id,
    content_id: raw.content_id,
    content_type:
      raw.content_type === "comment"
        ? "comment"
        : raw.content_type === "editorial"
          ? "editorial"
          : "post",
    reason: (FOOD_REPORT_REASONS as readonly string[]).includes(raw.reason)
      ? raw.reason as FoodReportReason
      : "outros",
    description: raw.description,
    status:
      raw.status === "resolvida"
        ? "resolvida"
        : raw.status === "descartada"
          ? "descartada"
          : raw.status === "em_analise"
            ? "em_analise"
            : "pendente",
    created_at: raw.created_at,
    resolved_at: raw.resolved_at,
    reporter_name: raw.reporter_name || "Usuário",
    action:
      raw.action === "aprovar" ||
      raw.action === "ocultar" ||
      raw.action === "remover" ||
      raw.action === "descartar" ||
      raw.action === "restaurar"
        ? raw.action as FoodModerationAction
        : null,
    justification: raw.justification,
  }
}

// formatter-proof: retorno nomeado multilinha (inline re-achatado gera TS1005)
export interface FoodReportAdminListResult {
  ok: boolean
  reports: FoodReportAdminRow[]
  error?: string
}

/** Lista de denúncias para o painel admin (RPC SECURITY DEFINER). */
export async function listFoodReportsAdmin(): Promise<FoodReportAdminListResult> {
  const { data, error } = await supabase.rpc("food_reports_admin_list")
  if (error) {
    return {
      ok: false,
      reports: [],
      error: "Não foi possível carregar as denúncias.",
    }
  }
  const rows = (data ?? []) as FoodReportAdminListEntry[]
  return { ok: true, reports: rows.map(toAdminRow) }
}

/** Decisão de moderação (admin) — ação + justificativa obrigatória. */
export async function decideFoodReport(
  reportId: string,
  action: FoodModerationAction,
  justification: string,
): Promise<FoodReportResult> {
  const { data, error } = await supabase.rpc("food_report_decide", {
    p_report_id: reportId,
    p_action: action,
    p_justification: justification,
  })
  if (error) {
    return { ok: false, error: "Não foi possível registrar a decisão agora." }
  }
  const result = (data ?? {}) as RpcResult
  if (!result.ok) {
    return { ok: false, error: result.error || "Falha ao registrar a decisão." }
  }
  return { ok: true }
}

// formatter-proof: retorno nomeado multilinha (inline re-achatado gera TS1005)
export interface FoodReportContentResult {
  ok: boolean
  content?: FoodReportContentDetail
  error?: string
}

// formatter-proof: interface nomeada multilinha (inline re-achatado gera TS1005)
export interface FoodModerationLogEntry {
  id: string
  action: FoodModerationAction
  justification: string
  created_at: string
  admin_name: string | null
}

// formatter-proof: retorno nomeado multilinha (inline re-achatado gera TS1005)
export interface FoodReportHistoryResult {
  ok: boolean
  entries: FoodModerationLogEntry[]
  error?: string
}

/**
 * Histórico de moderação de uma denúncia (append-only em food_moderation_log).
 * Leitura direta por SELECT — policy admin de SELECT já permite; cada redecisão
 * é uma nova linha (nunca UPDATE do log).
 */
export async function fetchFoodReportHistory(
  reportId: string,
): Promise<FoodReportHistoryResult> {
  const { data, error } = await supabase
    .from("food_moderation_log")
    .select("id, action, justification, created_at, admin:admin_id(full_name)")
    .eq("report_id", reportId)
    .order("created_at", { ascending: false })
  if (error) {
    return {
      ok: false,
      entries: [],
      error: "Não foi possível carregar o histórico.",
    }
  }
  const entries: FoodModerationLogEntry[] = ((data ?? []) as unknown[]).map(
    (raw) => {
      const row = raw as {
        id?: unknown
        action?: unknown
        justification?: unknown
        created_at?: unknown
        admin?: { full_name?: unknown } | null
      }
      const actions: FoodModerationAction[] = [
        "aprovar",
        "ocultar",
        "remover",
        "descartar",
        "restaurar",
      ]
      const action = actions.find((a) => a === row.action)
      return {
        id: typeof row.id === "string" ? row.id : "",
        action: action ?? "aprovar",
        justification:
          typeof row.justification === "string" ? row.justification : "",
        created_at:
          typeof row.created_at === "string"
            ? row.created_at
            : new Date(0).toISOString(),
        admin_name:
          typeof row.admin?.full_name === "string" ? row.admin.full_name : null,
      }
    },
  )
  return { ok: true, entries }
}

/** Detalhe do conteúdo denunciado (somente admin, via RPC). */
export async function fetchFoodReportContent(
  contentId: string,
  contentType: FoodReportContentType,
): Promise<FoodReportContentResult> {
  const { data, error } = await supabase.rpc("food_report_content", {
    p_content_id: contentId,
    p_content_type: contentType,
  })
  if (error) {
    return { ok: false, error: "Não foi possível carregar o conteúdo." }
  }
  const result = (data ?? {}) as RpcResult & {
    content?: FoodReportContentDetail
  }
  if (!result.ok || !result.content) {
    return { ok: false, error: result.error || "Conteúdo não encontrado." }
  }
  return { ok: true, content: result.content }
}
