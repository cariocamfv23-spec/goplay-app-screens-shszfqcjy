import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { useAuth } from "@/hooks/use-auth"
import { pushNotificationService } from "@/services/push-notifications"
import { toast } from "sonner"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sparkles,
  Send,
  Users,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  MessageSquare,
  Smartphone,
  Eye,
  Info,
  Layers,
  Flame,
  XCircle,
  BellRing,
  HelpCircle,
} from "lucide-react"

export interface ReferralNotificationPayload {
  title: string
  message: string
  highlight: string
  points: number
  type: string
  route: string
  badgeText: string
  icon: string
  source: string
}

export interface ReferralFlowStatus {
  has_referral_record: boolean
  referral_status: string | null
  referral_created_at: string | null
  referral_completed_at: string | null
  referral_code_used: string | null
  has_ledger_entry: boolean
  ledger_points: number | null
  ledger_description: string | null
  ledger_created_at: string | null
  has_notification: boolean
  notification_title: string | null
  notification_message: string | null
  notification_created_at: string | null
  is_fully_credited: boolean
  summary: string
}

export interface PushDeliveryReport {
  subId: string
  host: string
  status: "delivered" | "failed" | "pruned"
  statusCode?: number
  error?: string
}

export interface ReferralTestRunRecord {
  id: string
  admin_user_id: string
  mode: "preview" | "controlled_simulation" | "dispatch_test" | "flow_start" | "flow_cleanup" | "real_ab_test"
  execution_id: string | null
  target_user_id: string | null
  referrer_id: string | null
  referred_id: string | null
  internal_notification_status: "recorded" | "failed" | "na" | string
  push_delivery_status: "delivered" | "partial" | "failed" | "unavailable_no_subscription" | "pending_dispatch" | "na" | string
  push_reports: PushDeliveryReport[] | null
  result_summary: string | null
  points_reward: number
  is_test_data: boolean
  payload: Record<string, unknown> | null
  created_at: string
}

export function AdminReferralTestCenter() {
  const { user, profile } = useAuth()

  // State de permissão
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true)

  // Modo A: Prévia
  const [previewPayload, setPreviewPayload] =
    useState<ReferralNotificationPayload | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)

  // Modo B: Simulação
  const [isDispatchingSim, setIsDispatchingSim] = useState(false)
  const [lastExecutionId, setLastExecutionId] = useState<string | null>(null)
  const [lastInternalNotifStatus, setLastInternalNotifStatus] =
    useState<"recorded" | "failed" | null>(null)
  const [lastPushStatus, setLastPushStatus] =
    useState<"delivered" | "failed" | "unavailable_no_subscription" | "permission_denied" | null>(
      null,
    )
  const [lastPushStatusCode, setLastPushStatusCode] = useState<number | null>(
    null,
  )
  const [lastPushReports, setLastPushReports] = useState<PushDeliveryReport[]>(
    [],
  )
  const [lastPushMessage, setLastPushMessage] = useState<string | null>(null)

  // Modo C: Teste Real A->B
  const [referrerId, setReferrerId] = useState<string>("")
  const [referredId, setReferredId] = useState<string>("")
  const [referrerCode, setReferrerCode] = useState<string>("")
  const [isQueryingStatus, setIsQueryingStatus] = useState(false)
  const [flowStatus, setFlowStatus] = useState<ReferralFlowStatus | null>(null)
  const [isCleaningUp, setIsCleaningUp] = useState(false)

  // Auditoria
  const [auditRuns, setAuditRuns] = useState<ReferralTestRunRecord[]>([])
  const [isLoadingAudit, setIsLoadingAudit] = useState(false)

  // Verificação de Admin no servidor
  useEffect(() => {
    let isMounted = true
    const checkServerAdmin = async () => {
      setIsCheckingAdmin(true)
      try {
        const { error } = await supabase.rpc(
          "admin_referral_tests_assert_admin",
        )
        if (isMounted) {
          setIsAdmin(!error)
        }
      } catch {
        if (isMounted) setIsAdmin(false)
      } finally {
        if (isMounted) setIsCheckingAdmin(false)
      }
    }

    checkServerAdmin()
    return () => {
      isMounted = false
    }
  }, [user?.id])

  // Inicializa com dados do admin logado
  useEffect(() => {
    if (user?.id) {
      setReferrerId(user.id)
    }
    if (profile?.referral_code) {
      setReferrerCode(profile.referral_code)
    }
  }, [user?.id, profile?.referral_code])

  // Busca Prévia Canônica do servidor
  const fetchPreview = async () => {
    setIsLoadingPreview(true)
    try {
      const { data, error } = await supabase.rpc(
        "admin_referral_notification_payload",
      )
      if (error) {
        const { data: fbData, error: fbErr } = await supabase.rpc(
          "admin_get_referral_notification_payload",
        )
        if (fbErr) {
          toast.error("Erro ao obter payload canônico:", {
            description: fbErr.message,
          })
          return
        }
        const notif = (fbData as { notification?: ReferralNotificationPayload })
          ?.notification
        setPreviewPayload(
          notif || fbData as unknown as ReferralNotificationPayload,
        )
      } else {
        setPreviewPayload(data as unknown as ReferralNotificationPayload)
      }
    } catch (err) {
      toast.error("Erro inesperado ao buscar prévia.")
      console.error(err)
    } finally {
      setIsLoadingPreview(false)
    }
  }

  // Busca logs de auditoria
  const fetchAuditLogs = async () => {
    setIsLoadingAudit(true)
    try {
      const { data, error } = await supabase
        .from("admin_referral_test_runs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30)

      if (error) {
        toast.error("Erro ao carregar auditoria:", {
          description: error.message,
        })
      } else {
        setAuditRuns((data || []) as unknown as ReferralTestRunRecord[])
      }
    } catch (err) {
      console.error("Falha ao buscar auditoria:", err)
    } finally {
      setIsLoadingAudit(false)
    }
  }

  useEffect(() => {
    if (isAdmin) {
      fetchPreview()
      fetchAuditLogs()
    }
  }, [isAdmin])

  // Disparo Modo B: Separa Notificação Interna e Push
  const handleDispatchSimulation = async () => {
    if (!user) {
      toast.error("Usuário não autenticado.")
      return
    }

    setIsDispatchingSim(true)
    setLastExecutionId(null)
    setLastInternalNotifStatus(null)
    setLastPushStatus(null)
    setLastPushStatusCode(null)
    setLastPushReports([])
    setLastPushMessage(null)

    try {
      // 1. Grava notificação interna marcada como teste e registra execution_id no banco
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "admin_dispatch_referral_test_notification",
      )

      if (rpcError) {
        toast.error("Falha na preparação da simulação:", {
          description: rpcError.message,
        })
        setIsDispatchingSim(false)
        return
      }

      const typedRpc = rpcData as {
        execution_id?: string
        notification?: ReferralNotificationPayload
        target_user_id?: string
        push_subscriptions?: number
        internal_notification?: {
          recorded?: boolean
          id?: string
          title?: string
        }
      }

      const currentExecId = typedRpc.execution_id || null
      setLastExecutionId(currentExecId)

      // Notificação interna confirmada
      if (typedRpc.internal_notification?.recorded) {
        setLastInternalNotifStatus("recorded")
      } else {
        setLastInternalNotifStatus("failed")
      }

      const points = typedRpc?.notification?.points || 200

      // 2. Dispara Edge Function send-push reutilizando pushNotificationService.triggerServerPush
      // Garante renovação de sessão, header Authorization Bearer <jwt> e contrato body/url
      const pushTitle = `[TESTE ADMIN] Você ganhou pontos! 🎉`
      const pushMessage = `[SIMULAÇÃO CONTROLADA] Seu convite foi aceito! (+${points} pts simulados, saldo inalterado).`
      const pushDestinationUrl = "/gamification/my-points"

      const pushResult = await pushNotificationService.triggerServerPush({
        userId: user.id,
        title: pushTitle,
        body: pushMessage,
        url: pushDestinationUrl,
        interactionType: "referralTest",
        type: "referralTest",
        isTest: true,
        tag: `admin-sim-${currentExecId || Date.now()}`,
        actorId: user.id,
      })

      const httpCode = pushResult.statusCode ?? null
      setLastPushStatusCode(httpCode)

      const pushData = pushResult.data as {
        success?: boolean
        sentCount?: number
        totalDevices?: number
        message?: string
        reports?: PushDeliveryReport[]
      } | null

      let computedPushStatus: "delivered" | "failed" | "unavailable_no_subscription" | "permission_denied" =
        "failed"

      let diagnosticMessage = ""

      if (!pushResult.success) {
        // Falha no envio ou erro HTTP retornado pelo servidor
        if (httpCode === 401) {
          computedPushStatus = "permission_denied"
          diagnosticMessage =
            pushResult.error ||
            `Falha de autenticação (HTTP 401): Sessão expirada ou token inválido. Renove seu login no app.`
        } else if (httpCode === 403) {
          computedPushStatus = "permission_denied"
          diagnosticMessage =
            pushResult.error ||
            `Permissão negada (HTTP 403): Somente administradores com is_admin=true podem disparar o push de teste para a própria conta.`
        } else if (httpCode === 503) {
          computedPushStatus = "failed"
          diagnosticMessage =
            pushResult.error ||
            `Configuração ausente (HTTP 503): Credenciais VAPID não configuradas no servidor Supabase.`
        } else {
          computedPushStatus = "failed"
          const codePrefix = httpCode ? `[HTTP ${httpCode}] ` : ""
          diagnosticMessage =
            pushResult.error ||
            `${codePrefix}${pushData?.message || "Erro desconhecido na invocação da Edge Function send-push."}`
        }
      } else if (pushData?.sentCount && pushData.sentCount > 0) {
        computedPushStatus = "delivered"
        diagnosticMessage = `${pushData.sentCount} aparelho(s) notificado(s) com sucesso via FCM Google (HTTP 201).`
      } else if (pushData?.totalDevices === 0) {
        computedPushStatus = "unavailable_no_subscription"
        diagnosticMessage =
          "Nenhuma assinatura push ativa no banco para este usuário. Ative as notificações no PWA do dispositivo."
      } else {
        computedPushStatus = "failed"
        diagnosticMessage =
          pushData?.message ||
          "O gateway Web Push/FCM não confirmou a entrega para as assinaturas registradas."
      }

      const reports: PushDeliveryReport[] = Array.isArray(pushData?.reports)
        ? pushData.reports
        : []

      setLastPushStatus(computedPushStatus)
      setLastPushMessage(diagnosticMessage)
      setLastPushReports(reports)

      // 3. Atualiza log de auditoria com resultado do push
      if (currentExecId) {
        const httpSummary = httpCode ? ` [HTTP ${httpCode}]` : ""
        await supabase.rpc("admin_record_push_test_result", {
          p_execution_id: currentExecId,
          p_push_status: computedPushStatus,
          p_push_reports:
            reports as unknown as import("@/lib/supabase/types").Json,
          p_summary: `Notificação interna: gravada. Push do dispositivo: ${computedPushStatus}${httpSummary}. ${diagnosticMessage.slice(0, 150)}`,
        })
      }

      toast.success("Simulação executada!", {
        description:
          "Notificação interna gravada no sininho. Push do dispositivo processado com status independente.",
      })

      fetchAuditLogs()
    } catch (err) {
      console.error("Erro na simulação:", err)
      toast.error("Falha ao executar simulação controlada.")
    } finally {
      setIsDispatchingSim(false)
    }
  }

  // Consulta status do Modo C
  const handleCheckFlowStatus = async () => {
    if (!referrerId.trim() || !referredId.trim()) {
      toast.error("Informe os UUIDs do Indicador (A) e do Convidado (B).")
      return
    }

    setIsQueryingStatus(true)
    try {
      const { data, error } = await supabase.rpc("admin_referral_flow_status", {
        p_referrer_id: referrerId.trim(),
        p_referred_id: referredId.trim(),
      })

      if (error) {
        toast.error("Erro ao consultar fluxo:", { description: error.message })
      } else {
        setFlowStatus(data as unknown as ReferralFlowStatus)
        toast.info("Status do fluxo atualizado.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Erro ao consultar status.")
    } finally {
      setIsQueryingStatus(false)
    }
  }

  // Limpeza de artefatos com isolamento estrito
  const handleCleanupArtifacts = async () => {
    if (!referrerId.trim() || !referredId.trim()) {
      toast.error("Informe os UUIDs da Conta A e da Conta B para limpar.")
      return
    }

    if (
      !window.confirm(
        "Atenção: deseja limpar EXCLUSIVAMENTE os registros gerados por este teste entre Conta A e B (indicação, lançamento do ledger e notificação)? Nenhuma indicação legítima de outros usuários será afetada.",
      )
    ) {
      return
    }

    setIsCleaningUp(true)
    try {
      const { data, error } = await supabase.rpc(
        "admin_cleanup_referral_test_artifacts",
        {
          p_referrer_id: referrerId.trim(),
          p_referred_id: referredId.trim(),
          p_execution_id: null,
        },
      )

      if (error) {
        toast.error("Falha na limpeza:", { description: error.message })
      } else {
        const res = data as {
          deleted_referrals?: number
          deleted_transactions?: number
          deleted_notifications?: number
        }
        toast.success("Limpeza segura executada com sucesso!", {
          description: `Registros limpos: ${res?.deleted_referrals ?? 0} indicações, ${res?.deleted_transactions ?? 0} lançamentos no ledger, ${res?.deleted_notifications ?? 0} notificações.`,
        })
        handleCheckFlowStatus()
        fetchAuditLogs()
      }
    } catch (err) {
      console.error(err)
      toast.error("Erro ao limpar artefatos.")
    } finally {
      setIsCleaningUp(false)
    }
  }

  // Limpeza específica de uma simulação (Modo B) por execution_id
  const handleCleanupSimulationRun = async (execId: string) => {
    if (!execId) return
    try {
      const { data, error } = await supabase.rpc(
        "admin_cleanup_referral_test_artifacts",
        {
          p_referrer_id: null,
          p_referred_id: null,
          p_execution_id: execId,
        },
      )
      if (error) {
        toast.error("Falha ao limpar simulação:", {
          description: error.message,
        })
      } else {
        const res = data as { deleted_notifications?: number }
        toast.success("Notificação da simulação limpa!", {
          description: `${res?.deleted_notifications ?? 0} notificação(ões) de teste removida(s).`,
        })
        fetchAuditLogs()
      }
    } catch (err) {
      console.error(err)
    }
  }

  if (isCheckingAdmin) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-3">
          <RefreshCw className="h-6 w-6 animate-spin text-primary" />
          <span>Validando credenciais administrativas no servidor...</span>
        </CardContent>
      </Card>
    )
  }

  if (isAdmin === false) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" />
            Acesso Restrito ao Painel Administrativo
          </CardTitle>
          <CardDescription>
            Apenas usuários com privilégios de administrador (
            <code>is_admin = true</code>) têm autorização para acessar a Central
            de Testes de Notificação.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            A checagem foi recusada no servidor pelas RPCs{" "}
            <code>SECURITY DEFINER</code>.
          </p>
        </CardContent>
      </Card>
    )
  }

  const effectivePoints = previewPayload?.points || 200

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner Roxo Serenity + Dourado Soft */}
      <Card className="border-border/50 bg-gradient-to-br from-primary/15 via-gold/10 to-background shadow-sm overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-primary to-purple-800 text-white shadow-md">
                <Sparkles className="h-6 w-6 text-gold" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  Central de Testes de Notificação • MyPoints
                </CardTitle>
                <CardDescription className="text-xs">
                  Validação ponta a ponta: Notificação Interna × Push do
                  Dispositivo, auditoria administrativa e limpeza segura
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="border-gold/40 text-gold bg-gold/10 text-xs font-semibold px-2.5 py-1">
                Etapa 2.3 • Homologado
              </Badge>
              <Badge
                variant="outline"
                className="text-xs border-primary/40 text-primary"
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Admin Server Gate
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 text-xs text-muted-foreground space-y-2">
          <p>
            Esta central orquestra três modalidades seguras de teste da
            notificação de crédito por indicação:
            <strong> Prévia Visual</strong> (zero escrita),
            <strong> Simulação Controlada</strong> (avalia Notificação Interna
            In-App e Push FCM de forma 100% separada) e
            <strong> Teste Real A→B</strong> (orquestrador oficial com limpeza
            segura isolada).
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-foreground/80">
            <span>
              • Recompensa oficial:{" "}
              <strong className="text-gold">+{effectivePoints} MyPoints</strong>{" "}
              (via <code>app_configs</code>)
            </span>
            <span>
              • Canais:{" "}
              <strong className="text-primary">
                In-App (Central) + Web Push FCM (Dispositivo)
              </strong>
            </span>
            <span>
              • Ícone SW:{" "}
              <strong className="text-emerald-500">
                Oficial circular 192×192 (sem banner grande)
              </strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Main Mode Tabs */}
      <Tabs defaultValue="simulation" className="w-full space-y-4">
        <TabsList className="bg-secondary/60 p-1 rounded-xl grid grid-cols-2 md:grid-cols-4 w-full">
          <TabsTrigger
            value="preview"
            className="text-xs font-semibold gap-1.5"
          >
            <Eye className="w-4 h-4 text-primary" />
            A) Prévia Visual
          </TabsTrigger>
          <TabsTrigger
            value="simulation"
            className="text-xs font-semibold gap-1.5"
          >
            <Send className="w-4 h-4 text-amber-500" />
            B) Simulação Push
          </TabsTrigger>
          <TabsTrigger
            value="real_ab"
            className="text-xs font-semibold gap-1.5"
          >
            <Users className="w-4 h-4 text-emerald-500" />
            C) Teste Real A→B
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs font-semibold gap-1.5">
            <Layers className="w-4 h-4 text-blue-500" />
            Auditoria & SMS
          </TabsTrigger>
        </TabsList>

        {/* MODALIDADE A: PRÉVIA VISUAL */}
        <TabsContent value="preview" className="space-y-4 animate-fade-in">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Visual Phone Frame */}
            <Card className="border-border/60 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-primary" />
                    Aparência no PWA Mobile (Notificação Real)
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={fetchPreview}
                    disabled={isLoadingPreview}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 mr-1 ${
                        isLoadingPreview ? "animate-spin" : ""
                      }`}
                    />
                    Recarregar
                  </Button>
                </div>
                <CardDescription className="text-xs">
                  Sem gravação no banco. Montado a partir do{" "}
                  <code>app_configs.referral_points_reward</code>.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#201035] via-[#2d124d] to-[#1a0c2e] border-2 border-gold/40 shadow-lg text-white space-y-3 relative overflow-hidden">
                  <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-gold/10 rounded-full blur-xl pointer-events-none" />

                  <div className="flex items-center justify-between text-[11px] text-white/70">
                    <span className="flex items-center gap-1 font-semibold tracking-wide uppercase">
                      <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                      Goplay • Notificação do Sistema
                    </span>
                    <span>Agora</span>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-xl bg-gold/20 border border-gold/40 flex items-center justify-center text-gold shrink-0 shadow-inner">
                      <Flame className="h-6 w-6" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <h4 className="text-base font-black text-white leading-tight">
                        {previewPayload?.title || "Você ganhou pontos! 🎉"}
                      </h4>
                      <p className="text-xs text-white/85 leading-relaxed">
                        {previewPayload?.message ||
                          "Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite."}
                      </p>
                      <div className="pt-1.5 flex items-center gap-2">
                        <Badge className="bg-gold text-black font-extrabold text-[11px] hover:bg-gold px-2 py-0.5">
                          {previewPayload?.highlight ||
                            `+${effectivePoints} pontos • Crédito confirmado`}
                        </Badge>
                        <span className="text-[10px] text-gold/80 font-medium">
                          Destino: /gamification/my-points
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                    Aparência na Central In-App (Sininho)
                  </Label>
                  <div className="p-3 rounded-xl bg-secondary/40 border border-border/50 flex items-start gap-3 text-left">
                    <div className="mt-1 h-8 w-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="flex-1 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-foreground">
                          {previewPayload?.title || "Você ganhou pontos! 🎉"}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          há pouco
                        </span>
                      </div>
                      <p className="text-muted-foreground">
                        {previewPayload?.message ||
                          "Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite."}
                      </p>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-amber-500/30 text-amber-500 font-bold"
                      >
                        +{effectivePoints} pts
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Technical Specifications */}
            <Card className="border-border/60 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-500" />
                  Especificação Canônica do Payload (Auditoria PWA)
                </CardTitle>
                <CardDescription className="text-xs">
                  Garante conformidade com o Samsung Galaxy e padrão Service
                  Worker v14
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-muted/40 border border-border/50 font-mono text-[11px] space-y-1.5 overflow-x-auto">
                  <div>
                    <strong>title:</strong> "
                    {previewPayload?.title || "Você ganhou pontos! 🎉"}"
                  </div>
                  <div>
                    <strong>body:</strong> "
                    {previewPayload?.message ||
                      "Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite."}
                    "
                  </div>
                  <div>
                    <strong>highlight:</strong> "
                    {previewPayload?.highlight ||
                      `+${effectivePoints} pontos • Crédito confirmado`}
                    "
                  </div>
                  <div>
                    <strong>points:</strong> {effectivePoints} (lido
                    dinamicamente)
                  </div>
                  <div>
                    <strong>type:</strong> "referral_reward"
                  </div>
                  <div>
                    <strong>icon:</strong> "/icon-192-v3.png" (circular
                    transparente)
                  </div>
                  <div>
                    <strong>image:</strong>{" "}
                    <em>null (banner grande estritamente proibido)</em>
                  </div>
                  <div>
                    <strong>route:</strong> "/gamification/my-points"
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    <strong>Garantia de Zero Escrita:</strong> A RPC{" "}
                    <code>admin_referral_notification_payload</code> é marcada
                    como <code>STABLE</code> no Postgres. Ela não insere em{" "}
                    <code>notifications</code>, não cria transações em{" "}
                    <code>point_transactions</code> e não altera a tabela de{" "}
                    <code>referrals</code>.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* MODALIDADE B: SIMULAÇÃO CONTROLADA (COM SEPARAÇÃO NOTIFICAÇÃO × PUSH) */}
        <TabsContent value="simulation" className="space-y-4 animate-fade-in">
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Send className="w-4 h-4 text-amber-500" />
                    Simulação Controlada de Notificação (Somente para Conta do
                    Admin)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Dispara a notificação de teste avaliando separadamente a
                    gravação interna no Goplay e a entrega de Web Push no
                    aparelho.
                  </CardDescription>
                </div>
                <Badge className="border-amber-500/30 text-amber-500 bg-amber-500/10 text-xs">
                  Sem Ledger • Sem Crédito
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Princípio de Isolamento e Separação Técnica:
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-700 dark:text-amber-400">
                  <li>
                    <strong>Notificação Interna (In-App):</strong> Confirma que
                    o registro foi gravado na central do Goplay (tabela{" "}
                    <code>notifications</code>).
                  </li>
                  <li>
                    <strong>Push do Dispositivo:</strong> Relata o status de
                    envio pelo gateway Web Push FCM (enviado / falhou /
                    indisponível).
                    <strong className="text-foreground">
                      {" "}
                      Gravação no banco NUNCA é apresentada como prova de push.
                    </strong>
                  </li>
                  <li>
                    <strong>Saldo Intacto:</strong> Nenhum registro é gravado em{" "}
                    <code>point_transactions</code>.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground text-sm">
                    Conta Alvo da Simulação
                  </p>
                  <p className="text-muted-foreground text-xs font-mono">
                    {profile?.full_name || "Admin"} • {user?.id}
                  </p>
                </div>
                <Button
                  onClick={handleDispatchSimulation}
                  disabled={isDispatchingSim}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs gap-2 shrink-0"
                >
                  <Send
                    className={`w-3.5 h-3.5 ${
                      isDispatchingSim ? "animate-spin" : ""
                    }`}
                  />
                  {isDispatchingSim
                    ? "Executando Simulação..."
                    : "Disparar Simulação de Notificação"}
                </Button>
              </div>

              {/* PAINEL DE RESULTADOS SEPARADOS (GAP PRINCIPAL AUDITADO) */}
              {(lastInternalNotifStatus || lastPushStatus) && (
                <div className="space-y-3 p-4 rounded-xl bg-muted/40 border border-border/60">
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="font-bold text-foreground text-xs flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-gold" />
                      Resultado Independente por Canal
                    </span>
                    {lastExecutionId && (
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Exec ID: {lastExecutionId.slice(0, 8)}...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {/* Canal A: Notificação Interna */}
                    <div className="p-3 rounded-lg bg-background border border-border/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                          <BellRing className="w-3.5 h-3.5 text-primary" />
                          A) Notificação Interna (In-App)
                        </span>
                        {lastInternalNotifStatus === "recorded" ? (
                          <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                            Gravada na Central
                          </Badge>
                        ) : (
                          <Badge className="bg-destructive/20 text-destructive border-0 text-[10px]">
                            Falha na Gravação
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {lastInternalNotifStatus === "recorded"
                          ? "Disponível no sininho do Goplay da sua conta admin. Marcada como [TESTE ADMIN]."
                          : "Ocorreu uma falha ao persistir a notificação no banco de dados."}
                      </p>
                      {lastExecutionId && (
                        <div className="pt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[10px] text-destructive hover:bg-destructive/10 px-2"
                            onClick={() =>
                              handleCleanupSimulationRun(lastExecutionId)
                            }
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Remover esta notificação de teste do sininho
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Canal B: Push do Dispositivo */}
                    <div className="p-3 rounded-lg bg-background border border-border/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                          <Smartphone className="w-3.5 h-3.5 text-gold" />
                          B) Push do Dispositivo (Web Push/FCM)
                        </span>
                        <div className="flex items-center gap-1.5">
                          {lastPushStatusCode && (
                            <Badge
                              variant="outline"
                              className="font-mono text-[9px] px-1.5 py-0 h-4 border-border"
                            >
                              HTTP {lastPushStatusCode}
                            </Badge>
                          )}
                          {lastPushStatus === "delivered" ? (
                            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                              Enviado com Sucesso (201)
                            </Badge>
                          ) : lastPushStatus ===
                            "unavailable_no_subscription" ? (
                            <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border-0 text-[10px]">
                              Sem Assinatura Ativa
                            </Badge>
                          ) : lastPushStatus === "permission_denied" ? (
                            <Badge className="bg-destructive/20 text-destructive border-0 text-[10px]">
                              Não Autorizado (401/403)
                            </Badge>
                          ) : (
                            <Badge className="bg-destructive/20 text-destructive border-0 text-[10px]">
                              Falha no Envio Push
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {lastPushMessage || "Aguardando diagnóstico..."}
                      </p>
                      {lastPushReports.length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-border/30 font-mono text-[10px] text-muted-foreground">
                          <div className="text-[10px] font-semibold text-foreground/80 flex items-center justify-between pb-0.5">
                            <span>Resumo por Dispositivo / Gateway FCM:</span>
                            <span className="text-[9px] font-normal text-muted-foreground">
                              {lastPushReports.length} assinatura(s)
                            </span>
                          </div>
                          {lastPushReports.map((r, idx) => (
                            <div
                              key={idx}
                              className="p-1.5 rounded bg-muted/40 border border-border/30 space-y-0.5 text-[10px]"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-foreground/90 truncate max-w-[200px]">
                                  {r.host}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    r.status === "delivered"
                                      ? "text-emerald-500"
                                      : r.status === "pruned"
                                        ? "text-amber-500"
                                        : "text-destructive"
                                  }`}
                                >
                                  {r.status.toUpperCase()}{" "}
                                  {r.statusCode ? `(${r.statusCode})` : ""}
                                </span>
                              </div>
                              {r.error && (
                                <p className="text-[9.5px] text-destructive/90 break-words font-sans">
                                  {r.error}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MODALIDADE C: TESTE REAL A->B */}
        <TabsContent value="real_ab" className="space-y-4 animate-fade-in">
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-500" />
                    Orquestrador do Teste Real A→B (Idempotência & Limpeza)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Inspeciona o crédito real entre Conta A (indicador) e Conta
                    B (convidado) e executa limpeza isolada exclusiva daquele
                    teste.
                  </CardDescription>
                </div>
                <Badge className="border-emerald-500/30 text-emerald-500 bg-emerald-500/10 text-xs">
                  Ledger Oficial + Limpeza
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <span className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px]">
                      1
                    </span>
                    Conta A (Indicadora)
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Copia o código de convite da Conta A. O crédito de +
                    {effectivePoints} pts é concedido pelo banco.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <span className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px]">
                      2
                    </span>
                    Conta B (Convidada)
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Cadastra-se usando o link ou insere o código da Conta A. O
                    crédito é idempotente (repetir não duplica).
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center text-[10px]">
                      3
                    </span>
                    Validação & Limpeza
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Limpeza atinge estritamente os artefatos daquele par,
                    preservando indicações legítimas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-secondary/20 border border-border/50">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">
                    Conta A • UUID do Indicador (Referrer)
                  </Label>
                  <Input
                    placeholder="UUID do usuário que indicou..."
                    value={referrerId}
                    onChange={(e) => setReferrerId(e.target.value)}
                    className="font-mono text-xs h-9"
                  />
                  {referrerCode && (
                    <p className="text-[10px] text-gold font-mono">
                      Código de indicação da Conta A:{" "}
                      <strong>{referrerCode}</strong>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">
                    Conta B • UUID do Convidado (Referred)
                  </Label>
                  <Input
                    placeholder="UUID do novo usuário cadastrado..."
                    value={referredId}
                    onChange={(e) => setReferredId(e.target.value)}
                    className="font-mono text-xs h-9"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    UUID da conta secundária usada no teste de cadastro.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  onClick={handleCheckFlowStatus}
                  disabled={isQueryingStatus}
                  className="bg-primary text-white text-xs h-9 gap-1.5"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      isQueryingStatus ? "animate-spin" : ""
                    }`}
                  />
                  Inspecionar Status do Fluxo A→B
                </Button>

                <Button
                  onClick={handleCleanupArtifacts}
                  disabled={isCleaningUp}
                  variant="outline"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 text-xs h-9 gap-1.5"
                >
                  <Trash2
                    className={`w-3.5 h-3.5 ${
                      isCleaningUp ? "animate-spin" : ""
                    }`}
                  />
                  Limpeza Segura (Purge Isolado A→B)
                </Button>
              </div>

              {flowStatus && (
                <div className="space-y-3 p-4 rounded-xl bg-muted/40 border border-border/60">
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="font-bold text-foreground flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Status Consolidado do Fluxo
                    </span>
                    <Badge
                      className={
                        flowStatus.is_fully_credited
                          ? "bg-emerald-500/20 text-emerald-500 border-emerald-500/30"
                          : "bg-amber-500/20 text-amber-500 border-amber-500/30"
                      }
                    >
                      {flowStatus.is_fully_credited
                        ? "Crédito Concluído"
                        : "Pendente / Incompleto"}
                    </Badge>
                  </div>

                  <p className="text-xs font-medium text-foreground">
                    {flowStatus.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] pt-1">
                    <div className="p-2.5 rounded-lg bg-background border border-border/40 space-y-1">
                      <span className="text-muted-foreground font-semibold">
                        1. Registro de Indicação
                      </span>
                      <div>
                        Existe:{" "}
                        {flowStatus.has_referral_record ? "✅ Sim" : "❌ Não"}
                      </div>
                      <div>
                        Status: <code>{flowStatus.referral_status || "—"}</code>
                      </div>
                      <div>
                        Código:{" "}
                        <code>{flowStatus.referral_code_used || "—"}</code>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-background border border-border/40 space-y-1">
                      <span className="text-muted-foreground font-semibold">
                        2. Transação no Ledger
                      </span>
                      <div>
                        Lançamento:{" "}
                        {flowStatus.has_ledger_entry ? "✅ Sim" : "❌ Não"}
                      </div>
                      <div>
                        Pontos:{" "}
                        <strong>
                          {flowStatus.ledger_points
                            ? `+${flowStatus.ledger_points}`
                            : "—"}
                        </strong>
                      </div>
                      <div className="truncate">
                        Desc: {flowStatus.ledger_description || "—"}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-background border border-border/40 space-y-1">
                      <span className="text-muted-foreground font-semibold">
                        3. Notificação Real
                      </span>
                      <div>
                        Criada:{" "}
                        {flowStatus.has_notification ? "✅ Sim" : "❌ Não"}
                      </div>
                      <div className="truncate">
                        Título: {flowStatus.notification_title || "—"}
                      </div>
                      <div>
                        Data:{" "}
                        {flowStatus.notification_created_at
                          ? new Date(
                              flowStatus.notification_created_at,
                            ).toLocaleTimeString()
                          : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MODALIDADE AUDITORIA & WHATSAPP / SMS */}
        <TabsContent value="audit" className="space-y-4 animate-fade-in">
          {/* Audit Logs Table com Separação Notificação × Push */}
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-500" />
                    Trilha de Auditoria • admin_referral_test_runs
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Registro imutável protegido por RLS: usuário comum não
                    consegue ler nem gravar registros nesta tabela
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs border-border/60"
                  onClick={fetchAuditLogs}
                  disabled={isLoadingAudit}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 mr-1 ${
                      isLoadingAudit ? "animate-spin" : ""
                    }`}
                  />
                  Atualizar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {auditRuns.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-xs">
                  Nenhuma execução de teste registrada recentemente.
                </div>
              ) : (
                <div className="border border-border/50 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 border-b border-border/50 text-muted-foreground font-semibold text-[11px]">
                      <tr>
                        <th className="p-2.5">Horário</th>
                        <th className="p-2.5">Modalidade</th>
                        <th className="p-2.5">Notif. In-App</th>
                        <th className="p-2.5">Push Dispositivo</th>
                        <th className="p-2.5">Pontos</th>
                        <th className="p-2.5">Admin ID</th>
                        <th className="p-2.5">Resumo / Detalhes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {auditRuns.map((run) => (
                        <tr key={run.id} className="hover:bg-muted/20">
                          <td className="p-2.5 font-mono text-[11px] whitespace-nowrap">
                            {new Date(run.created_at).toLocaleString()}
                          </td>
                          <td className="p-2.5">
                            <Badge
                              variant="outline"
                              className={
                                run.mode === "controlled_simulation"
                                  ? "border-amber-500/40 text-amber-500 bg-amber-500/5 text-[10px]"
                                  : run.mode === "flow_cleanup"
                                    ? "border-destructive/40 text-destructive bg-destructive/5 text-[10px]"
                                    : run.mode === "real_ab_test"
                                      ? "border-emerald-500/40 text-emerald-500 bg-emerald-500/5 text-[10px]"
                                      : "border-blue-500/40 text-blue-500 text-[10px]"
                              }
                            >
                              {run.mode}
                            </Badge>
                          </td>
                          <td className="p-2.5">
                            {run.internal_notification_status === "recorded" ? (
                              <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                                Gravada
                              </Badge>
                            ) : run.internal_notification_status ===
                              "failed" ? (
                              <Badge className="bg-destructive/20 text-destructive border-0 text-[10px]">
                                Falha
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-[10px]">
                                —
                              </span>
                            )}
                          </td>
                          <td className="p-2.5">
                            {run.push_delivery_status === "delivered" ? (
                              <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                                Enviado (201)
                              </Badge>
                            ) : run.push_delivery_status ===
                              "unavailable_no_subscription" ? (
                              <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border-0 text-[10px]">
                                Sem Sub
                              </Badge>
                            ) : run.push_delivery_status === "failed" ? (
                              <Badge className="bg-destructive/20 text-destructive border-0 text-[10px]">
                                Falhou
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-[10px]">
                                —
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 font-bold text-gold">
                            +{run.points_reward}
                          </td>
                          <td className="p-2.5 font-mono text-[10px] text-muted-foreground truncate max-w-[100px]">
                            {run.admin_user_id?.slice(0, 8)}...
                          </td>
                          <td className="p-2.5 text-muted-foreground text-[11px] max-w-[220px] truncate">
                            {run.result_summary || "Execução registrada"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Relatório de Auditoria de Viabilidade: WhatsApp Business & SMS */}
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-500" />
                Auditoria de Viabilidade • WhatsApp Business Platform & SMS
              </CardTitle>
              <CardDescription className="text-xs">
                Parecer de arquitetura para expansão multicanal (documentado em{" "}
                <code>docs/whatsapp-sms-auditoria.md</code>)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 text-emerald-500" />
                      1. WhatsApp Cloud API (Meta)
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-emerald-500/30 text-emerald-500"
                    >
                      Recomendado p/ Futuro
                    </Badge>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>
                      <strong>Segurança de Segredos:</strong> Tokens residem
                      estritamente no servidor Supabase (Edge Functions). Zero
                      exposição no front.
                    </li>
                    <li>
                      <strong>Opt-In & LGPD:</strong> Consentimento explícito
                      mandatório; cadastrar telefone não autoriza disparo.
                    </li>
                    <li>
                      <strong>Templates Pré-Aprovados:</strong> Categoria
                      UTILITY exigida pela Meta para mensagens iniciadas pela
                      empresa.
                    </li>
                    <li>
                      <strong>Custo Unitário:</strong> ~US$ 0,03 a US$ 0,04 por
                      conversa de 24h no Brasil.
                    </li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Smartphone className="h-4 w-4 text-blue-500" />
                      2. Gateway SMS Transacional (Brasil)
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-blue-500/30 text-blue-500"
                    >
                      Fallback Secundário
                    </Badge>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>
                      <strong>Limitação Técnica:</strong> 160 caracteres (GSM-7)
                      ou 70 com emojis (Unicode). Sem botões interativos.
                    </li>
                    <li>
                      <strong>Filtros Anti-Spam:</strong> Requer Shortcode
                      homologado Anatel para evitar bloqueios de operadoras em
                      links.
                    </li>
                    <li>
                      <strong>Custo Unitário:</strong> R$ 0,08 a R$ 0,16 por
                      segmento de SMS enviado.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-foreground text-xs flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong>Conclusão da Auditoria:</strong> O canal{" "}
                  <strong>Web Push FCM</strong> já implantado no Goplay é
                  gratuito, instantâneo e totalmente funcional no PWA Samsung
                  Galaxy. O WhatsApp Cloud API é a melhor alternativa para
                  notificações acionáveis em fase futura com consentimento
                  voluntário.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
