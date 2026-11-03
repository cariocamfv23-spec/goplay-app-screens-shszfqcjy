import { supabase } from "@/lib/supabase/client"

export const REWARD_CATEGORIES = [
  "Produtos esportivos",
  "Camisas e uniformes",
  "Acessórios esportivos",
  "Serviços esportivos",
  "Benefícios e descontos",
  "Experiências esportivas",
  "Cupons de parceiros",
] as const

export type RewardCategory = typeof REWARD_CATEGORIES[number]

export const REWARD_ORDER_STATUSES = [
  "Aguardando aprovação",
  "Aprovado",
  "Em processamento",
  "Disponível para retirada",
  "Enviado",
  "Concluído",
  "Recusado",
  "Cancelado",
] as const

export type RewardOrderStatus = typeof REWARD_ORDER_STATUSES[number]

export interface Reward {
  id: string
  name: string
  description: string
  image_url: string
  category: RewardCategory
  points_cost: number
  stock: number
  is_active: boolean
  rules: string
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface RewardOrderHistoryItem {
  id: string
  previous_status: string | null
  new_status: string
  note: string | null
  created_at: string
}

export interface RewardOrder {
  id: string
  order_number: string
  user_id?: string
  user_name?: string
  user_email?: string
  reward_id: string
  reward_name: string
  reward_image_url: string
  reward_category: string
  points_cost: number
  status: RewardOrderStatus
  delivery_notes: string | null
  admin_notes: string | null
  created_at: string
  updated_at: string
  history?: RewardOrderHistoryItem[]
}

export interface RedeemRewardResult {
  success: boolean
  error?: string
  message: string
  order_id?: string
  order_number?: string
  reward_id?: string
  reward_name?: string
  points_debited?: number
  new_balance?: number
  status?: string
  transaction_id?: string
  idempotent_replay?: boolean
  current_balance?: number
  required_points?: number
}

export interface AdminUpdateOrderStatusResult {
  success: boolean
  error?: string
  message: string
  order_id?: string
  previous_status?: string
  new_status?: string
  points_refunded?: boolean
  refund_transaction_id?: string | null
  no_change?: boolean
}

/**
 * Busca catálogo de recompensas ativas para exibição ao usuário
 */
export async function getActiveRewards(
  category?: string | null,
): Promise<Reward[]> {
  let query = supabase
    .from("rewards")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })

  if (category && category !== "all" && category !== "Todos") {
    query = query.eq("category", category)
  }

  const { data, error } = await query
  if (error) {
    console.error("Erro ao buscar recompensas ativas:", error)
    return []
  }
  return (data || []) as Reward[]
}

/**
 * Busca detalhes de uma recompensa específica
 */
export async function getRewardById(id: string): Promise<Reward | null> {
  const { data, error } = await supabase
    .from("rewards")
    .select("*")
    .eq("id", id)
    .single()

  if (error) {
    console.error("Erro ao buscar recompensa:", error)
    return null
  }
  return data as Reward
}

/**
 * Executa o resgate atômico de uma recompensa via RPC SECURITY DEFINER
 * Protegido com chave de idempotência para evitar duplo clique ou requisições paralelas
 */
export async function redeemReward(
  rewardId: string,
  idempotencyKey?: string,
): Promise<RedeemRewardResult> {
  try {
    const key =
      idempotencyKey ||
      `redeem-${rewardId}-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
    const { data, error } = await supabase.rpc("redeem_reward", {
      p_reward_id: rewardId,
      p_idempotency_key: key,
    })

    if (error) {
      console.error("Erro na RPC redeem_reward:", error)
      return {
        success: false,
        error: error.code || "rpc_error",
        message: error.message || "Erro ao processar resgate no servidor.",
      }
    }

    return data as unknown as RedeemRewardResult
  } catch (err: unknown) {
    console.error("Exceção ao resgatar recompensa:", err)
    const msg =
      err instanceof Error
        ? err.message
        : "Erro inesperado ao resgatar recompensa."
    return {
      success: false,
      error: "exception",
      message: msg,
    }
  }
}

/**
 * Consulta pedidos do próprio usuário logado com histórico de auditoria
 */
export async function getMyRewardOrders(): Promise<RewardOrder[]> {
  try {
    const { data, error } = await supabase.rpc("get_my_reward_orders")
    if (error) {
      console.error("Erro ao buscar pedidos do usuário:", error)
      return []
    }
    const res = data as unknown as {
      success: boolean
      orders?: RewardOrder[]
    }
    return res?.orders || []
  } catch (err) {
    console.error("Exceção ao buscar pedidos:", err)
    return []
  }
}

/**
 * Busca um pedido específico do usuário
 */
export async function getMyRewardOrderById(
  orderId: string,
): Promise<RewardOrder | null> {
  const orders = await getMyRewardOrders()
  return orders.find((o) => o.id === orderId) || null
}

// ---------------------------------------------------------------------------
// OPERAÇÕES ADMINISTRATIVAS (Restritas ao servidor / admins via is_current_user_admin)
// ---------------------------------------------------------------------------

/**
 * Admin: Lista todas as recompensas cadastradas (incluindo inativas)
 */
export async function adminListAllRewards(): Promise<Reward[]> {
  const { data, error } = await supabase
    .from("rewards")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Erro ao buscar catálogo completo (admin):", error)
    return []
  }
  return (data || []) as Reward[]
}

export interface CreateRewardInput {
  name: string
  description?: string
  image_url: string
  category: RewardCategory
  points_cost: number
  stock: number
  is_active?: boolean
  rules?: string
  expires_at?: string | null
}

/**
 * Admin: Cadastra nova recompensa
 */
export async function adminCreateReward(
  input: CreateRewardInput,
): Promise<{
  success: boolean
  data?: Reward
  error?: string
}> {
  const { data, error } = await supabase
    .from("rewards")
    .insert({
      name: input.name,
      description: input.description || "",
      image_url: input.image_url,
      category: input.category,
      points_cost: input.points_cost,
      stock: input.stock,
      is_active: input.is_active ?? true,
      rules: input.rules || "",
      expires_at: input.expires_at || null,
    })
    .select()
    .single()

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true, data: data as Reward }
}

/**
 * Admin: Edita recompensa existente
 */
export async function adminUpdateReward(
  id: string,
  input: Partial<CreateRewardInput>,
): Promise<{
  success: boolean
  data?: Reward
  error?: string
}> {
  const { data, error } = await supabase
    .from("rewards")
    .update({
      ...input,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true, data: data as Reward }
}

/**
 * Admin: Deleta recompensa (ou desativa)
 */
export async function adminDeleteReward(
  id: string,
): Promise<{
  success: boolean
  error?: string
}> {
  const { error } = await supabase.from("rewards").delete().eq("id", id)

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true }
}

/**
 * Admin: Lista pedidos de resgate com filtros
 */
export async function adminListRewardOrders(
  statusFilter?: string | null,
): Promise<{
  success: boolean
  total: number
  orders: RewardOrder[]
  error?: string
}> {
  try {
    const { data, error } = await supabase.rpc("admin_list_reward_orders", {
      p_status_filter:
        statusFilter && statusFilter !== "all" ? statusFilter : null,
      p_limit: 100,
      p_offset: 0,
    })

    if (error) {
      return { success: false, total: 0, orders: [], error: error.message }
    }

    const res = data as unknown as {
      success: boolean
      total: number
      orders: RewardOrder[]
      error?: string
    }
    return {
      success: res.success,
      total: res.total || 0,
      orders: res.orders || [],
      error: res.error,
    }
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Erro ao listar pedidos (admin)"
    return { success: false, total: 0, orders: [], error: msg }
  }
}

/**
 * Admin: Atualiza status do pedido com estorno automático de pontos se cancelado/recusado
 */
export async function adminUpdateOrderStatus(
  orderId: string,
  newStatus: RewardOrderStatus,
  note: string = "",
  refundPoints: boolean = true,
): Promise<AdminUpdateOrderStatusResult> {
  try {
    const { data, error } = await supabase.rpc(
      "admin_update_reward_order_status",
      {
        p_order_id: orderId,
        p_new_status: newStatus,
        p_note: note,
        p_refund_points: refundPoints,
      },
    )

    if (error) {
      return {
        success: false,
        error: error.code || "rpc_error",
        message: error.message || "Erro ao atualizar status do pedido.",
      }
    }

    return data as unknown as AdminUpdateOrderStatusResult
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro inesperado."
    return {
      success: false,
      error: "exception",
      message: msg,
    }
  }
}
