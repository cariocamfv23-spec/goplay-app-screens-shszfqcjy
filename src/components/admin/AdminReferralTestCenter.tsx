import { useState, useEffect, useTransition } from "react"
import { supabase } from "@/lib/supabase/client"
import { useAuth } from "@/hooks/use-auth"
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
  ExternalLink,
  MessageSquare,
  Smartphone,
  Eye,
  Info,
  Layers,
  ArrowRight,
  Flame,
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

export interface ReferralTestRunRecord {
  id: string
  admin_id: string
  mode: "preview" | "controlled_simulation" | "real_ab_test"
  status: "success" | "partial" | "error"
  payload: Record<string, unknown>
  result: Record<string, unknown>
  target_user_id: string | null
  referrer_id: string | null
  referred_id: string | null
  points_reward: number
  notes: string | null
  created_at: string
}

export function AdminReferralTestCenter() {
  const { user, profile } = useAuth()
  const [, startTransition] = useTransition()

  // State
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true)

  // Mode A: Preview
  const [previewPayload, setPreviewPayload] =
    useState<ReferralNotificationPayload | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)

  // Mode B: Controlled simulation
  const [isDispatchingSim, setIsDispatchingSim] = useState(false)
  const [simResult, setSimResult] = useState<Record<string, unknown> | null>(
    null,
  )

  // Mode C: Real A->B flow
  const [referrerId, setReferrerId] = useState<string>("")
  const [referredId, setReferredId] = useState<string>("")
  const [referrerCode, setReferrerCode] = useState<string>("")
  const [isQueryingStatus, setIsQueryingStatus] = useState(false)
  const [flowStatus, setFlowStatus] = useState<ReferralFlowStatus | null>(null)
  const [isCleaningUp, setIsCleaningUp] = useState(false)

  // Audit list
  const [auditRuns, setAuditRuns] = useState<ReferralTestRunRecord[]>([])
  const [isLoadingAudit, setIsLoadingAudit] = useState(false)

  // Verificação de Admin no servidor
  useEffect(() => {
    let isMounted = true
    const checkServerAdmin = async () => {
      setIsCheckingAdmin(true)
      try {
        // Testa via RPC administrativa com assert_admin
        const { error } = await supabase.rpc(
          "admin_referral_tests_assert_admin",
        )
        if (isMounted) {
          if (error) {
            setIsAdmin(false)
          } else {
            setIsAdmin(true)
          }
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

  // Inicializa inputs de teste com dados da conta logada
  useEffect(() => {
    if (user?.id) {
      setReferrerId(user.id)
    }
    if (profile?.referral_code) {
      setReferrerCode(profile.referral_code)
    }
  }, [user?.id, profile?.referral_code])

  // Carrega Prévia Canônica do servidor (sem gravar nada)
  const fetchPreview = async () => {
    setIsLoadingPreview(true)
    try {
      // 1. Tenta a função canônica de payload sem escrita
      const { data, error } = await supabase.rpc(
        "admin_referral_notification_payload",
      )
      if (error) {
        // Fallback para get_referral_notification_payload caso a primeira não esteja exposta
        const { data: fallbackData, error: fallbackError } = await supabase.rpc(
          "admin_get_referral_notification_payload",
        )
        if (fallbackError) {
          toast.error("Erro ao obter payload canônico:", {
            description: fallbackError.message,
          })
          return
        }
        const notif = (fallbackData as {
          notification?: ReferralNotificationPayload
        })?.notification
        setPreviewPayload(
          notif || fallbackData as unknown as ReferralNotificationPayload,
        )
      } else {
        setPreviewPayload(data as unknown as ReferralNotificationPayload)
      }
      toast.success("Prévia canônica carregada!", {
        description:
          "Payload montado com a regra oficial do app_configs sem nenhuma gravação no ledger.",
      })
    } catch (err) {
      toast.error("Erro inesperado ao buscar prévia.")
      console.error(err)
    } finally {
      setIsLoadingPreview(false)
    }
  }

  // Carrega histórico de auditoria
  const fetchAuditLogs = async () => {
    setIsLoadingAudit(true)
    try {
      const { data, error } = await supabase
        .from("admin_referral_test_runs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20)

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

  // Auto-carrega prévia e auditoria se for admin
  useEffect(() => {
    if (isAdmin) {
      fetchPreview()
      fetchAuditLogs()
    }
  }, [isAdmin])

  // Disparo Modo B: Simulação controlada de Push (sem criar pontos, sem ledger)
  const handleDispatchSimulation = async () => {
    if (!user) {
      toast.error("Usuário não autenticado.")
      return
    }

    setIsDispatchingSim(true)
    setSimResult(null)

    try {
      // 1. Chama a RPC que registra auditoria e prepara o push
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "admin_dispatch_referral_test_notification",
      )

      if (rpcError) {
        toast.error("Falha na simulação controlada:", {
          description: rpcError.message,
        })
        setIsDispatchingSim(false)
        return
      }

      // 2. Dispara a Edge Function send-push com interactionType=referralTest e isTest=true
      const typedRpc = rpcData as {
        notification?: ReferralNotificationPayload
        target_user_id?: string
        push_subscriptions?: number
      }
      const points = typedRpc?.notification?.points || 200

      const pushBody = {
        userId: user.id,
        title: `[TESTE ADMIN] Você ganhou pontos! 🎉`,
        message: `[TESTE CONTROLADO] Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite. (+${points} pts simulados, saldo inalterado).`,
        interactionType: "referralTest",
        isTest: true,
        route: "/gamification/my-points",
        data: {
          testMode: "controlled_simulation",
          points,
          highlight: `+${points} pontos • Crédito confirmado (TESTE)`,
        },
      }

      const pushResponse = await supabase.functions.invoke("send-push", {
        body: pushBody,
      })

      const combinedResult = {
        rpc: rpcData,
        push: pushResponse.data || { error: pushResponse.error?.message },
      }
      setSimResult(combinedResult)

      toast.success("Simulação de push disparada com sucesso! 🚀", {
        description:
          "Notificação identificada como TESTE enviada ao seu aparelho. Nenhum ponto foi concedido ao seu saldo.",
      })

      // Atualiza auditoria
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

  // Limpeza de artefatos do Modo C
  const handleCleanupArtifacts = async () => {
    if (!referrerId.trim() || !referredId.trim()) {
      toast.error("Informe os UUIDs da Conta A e da Conta B para limpar.")
      return
    }

    if (
      !window.confirm(
        "Atenção: deseja limpar os registros de teste criados entre estas duas contas (indicação, lançamento de pontos e notificação)?",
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
        toast.success("Artefatos de teste removidos com sucesso!", {
          description: `Registros limpos: ${res?.deleted_referrals ?? 0} indicações, ${res?.deleted_transactions ?? 0} transações do ledger, ${res?.deleted_notifications ?? 0} notificações.`,
        })
        // Atualiza status e auditoria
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
            <code>SECURITY DEFINER</code>. Se você é o proprietário,
            certifique-se de estar conectado na conta administrativa oficial.
          </p>
        </CardContent>
      </Card>
    )
  }

  const effectivePoints = previewPayload?.points || 200

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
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
                  Validação ponta a ponta do crédito de indicação sem
                  contaminação do ledger de produção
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
            <strong> Simulação Controlada</strong> (push para a conta admin
            marcado como teste) e<strong> Teste Real A→B</strong> (orquestrador
            com verificação de idempotência e limpeza).
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-foreground/80">
            <span>
              • Recompensa oficial:{" "}
              <strong className="text-gold">+{effectivePoints} MyPoints</strong>{" "}
              (via <code>app_configs</code>)
            </span>
            <span>
              • Notificação:{" "}
              <strong className="text-primary">
                PUSH (Web Push/FCM) + In-App
              </strong>
            </span>
            <span>
              • Ícone SW:{" "}
              <strong className="text-emerald-500">
                Oficial circular (sem banner grande)
              </strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Main Mode Tabs */}
      <Tabs defaultValue="preview" className="w-full space-y-4">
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
                {/* Visual card in Serenity/Gold style simulating push banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#201035] via-[#2d124d] to-[#1a0c2e] border-2 border-gold/40 shadow-lg text-white space-y-3 relative overflow-hidden">
                  <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-gold/10 rounded-full blur-xl pointer-events-none" />

                  {/* System Header */}
                  <div className="flex items-center justify-between text-[11px] text-white/70">
                    <span className="flex items-center gap-1 font-semibold tracking-wide uppercase">
                      <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                      Goplay • Notificação do Sistema
                    </span>
                    <span>Agora</span>
                  </div>

                  {/* Body */}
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

                {/* Central In-App menu simulation */}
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

        {/* MODALIDADE B: SIMULAÇÃO CONTROLADA */}
        <TabsContent value="simulation" className="space-y-4 animate-fade-in">
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Send className="w-4 h-4 text-amber-500" />
                    Disparo de Push Controlado (Somente para Conta do Admin)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Envia um Web Push real para o seu aparelho atual marcado
                    expressamente como [TESTE ADMIN].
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
                  Regras de Proteção da Simulação:
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-700 dark:text-amber-400">
                  <li>
                    O push usa <code>interactionType = 'referralTest'</code> e{" "}
                    <code>isTest = true</code>.
                  </li>
                  <li>
                    O backend (Edge Function <code>send-push</code>) valida que
                    o usuário que chamou possui <code>is_admin = true</code> e
                    que o alvo é <strong>exatamente a sua própria conta</strong>
                    .
                  </li>
                  <li>
                    <strong>Nenhum registro</strong> é inserido em{" "}
                    <code>point_transactions</code> (saldo permanece intacto).
                  </li>
                  <li>
                    A ação é registrada na tabela de auditoria{" "}
                    <code>admin_referral_test_runs</code> para fins de
                    conformidade.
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
                    ? "Disparando Push..."
                    : "Disparar Push de Teste"}
                </Button>
              </div>

              {simResult && (
                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    Resposta do Servidor / Gateway FCM:
                  </Label>
                  <pre className="p-3 rounded-xl bg-muted/60 border border-border/50 font-mono text-[11px] text-foreground overflow-x-auto max-h-60">
                    {JSON.stringify(simResult, null, 2)}
                  </pre>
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
                    Guia o teste entre Conta A (indicadora) e Conta B
                    (convidada) usando a RPC oficial{" "}
                    <code>award_referral_points</code>.
                  </CardDescription>
                </div>
                <Badge className="border-emerald-500/30 text-emerald-500 bg-emerald-500/10 text-xs">
                  Ledger Oficial + Limpeza
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              {/* Wizard Steps Banner */}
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
                    {effectivePoints} pts será enviado para cá.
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
                    Cadastra-se usando o link ou insere o código da Conta A. A
                    trigger ou a chamada concede os pontos uma única vez.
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
                    O admin inspeciona o status atômico e, ao concluir a
                    homologação, executa a limpeza dos artefatos.
                  </p>
                </div>
              </div>

              {/* Form Input Parameters */}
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

              {/* Action Buttons */}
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
                  Limpar Artefatos do Teste (Purge)
                </Button>
              </div>

              {/* Status Report Card */}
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
          {/* Audit Logs Table */}
          <Card className="border-border/60 bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-500" />
                    Trilha de Auditoria • admin_referral_test_runs
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Registro imutável de todas as execuções de prévia, simulação
                    e limpeza efetuadas por administradores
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
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Pontos</th>
                        <th className="p-2.5">Admin ID</th>
                        <th className="p-2.5">Notas</th>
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
                                  : run.mode === "real_ab_test"
                                    ? "border-emerald-500/40 text-emerald-500 bg-emerald-500/5 text-[10px]"
                                    : "border-blue-500/40 text-blue-500 text-[10px]"
                              }
                            >
                              {run.mode}
                            </Badge>
                          </td>
                          <td className="p-2.5">
                            <Badge
                              className={
                                run.status === "success"
                                  ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]"
                                  : "bg-destructive/20 text-destructive border-0 text-[10px]"
                              }
                            >
                              {run.status}
                            </Badge>
                          </td>
                          <td className="p-2.5 font-bold text-gold">
                            +{run.points_reward}
                          </td>
                          <td className="p-2.5 font-mono text-[10px] text-muted-foreground truncate max-w-[100px]">
                            {run.admin_id?.slice(0, 8)}...
                          </td>
                          <td className="p-2.5 text-muted-foreground text-[11px] max-w-[200px] truncate">
                            {run.notes || "—"}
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
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                Auditoria de Viabilidade • WhatsApp Business Platform & SMS
              </CardTitle>
              <CardDescription className="text-xs">
                Parecer de arquitetura para expansão multicanal (sem contratação
                de serviço ou tokens no frontend)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Bloco WhatsApp */}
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
                      Recomendado p/ Fase Futura
                    </Badge>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>
                      <strong>Arquitetura de Segurança:</strong> Segredos (
                      <code>WHATSAPP_TOKEN</code>, <code>PHONE_NUMBER_ID</code>)
                      residem <em>exclusivamente</em> nos segredos do Supabase
                      (Deno Edge Function <code>send-whatsapp</code>). Jamais
                      expostos no front.
                    </li>
                    <li>
                      <strong>Opt-In & LGPD:</strong> Consentimento obrigatório
                      no cadastro (campo <code>opt_in_whatsapp</code> na tabela{" "}
                      <code>profiles</code>).
                    </li>
                    <li>
                      <strong>Templates Aprovados:</strong> A Meta exige
                      pré-aprovação de templates com variáveis, por exemplo "Olá
                      &#123;&#123;1&#125;&#125;, seu amigo
                      &#123;&#123;2&#125;&#125; entrou no Goplay...". Disparos
                      fora da janela de 24h sem template são recusados pela API.
                    </li>
                    <li>
                      <strong>Custo Aproximado:</strong> Categoria
                      Marketing/Utility cobrado por conversa iniciada (aprox.
                      $0.05 por conversa no Brasil).
                    </li>
                  </ul>
                </div>

                {/* Bloco SMS */}
                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Smartphone className="h-4 w-4 text-blue-500" />
                      2. Gateway SMS Transacional (Twilio / Zenvia)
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
                      <strong>Arquitetura:</strong> Edge Function intermediadora
                      com rate limiting estrito por IP e por telefone para
                      prevenir abuso de custos.
                    </li>
                    <li>
                      <strong>Limitações Técnicas:</strong> Limite de 160
                      caracteres (GSM-7) ou 70 caracteres com emojis
                      (Unicode/UCS-2). Não suporta botões interativos ricos.
                    </li>
                    <li>
                      <strong>Taxa de Entrega & Bloqueios:</strong> Operadoras
                      brasileiras aplicam filtros anti-spam pesados em links
                      curtos. Requer Shortcode homologado pela Anatel.
                    </li>
                    <li>
                      <strong>Custo Unitário:</strong> Custo fixo por segmento
                      (aprox. R$ 0,08 a R$ 0,15 por SMS enviado).
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-foreground text-xs flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong>Conclusão da Auditoria:</strong> O canal{" "}
                  <strong>Web Push FCM</strong> já implantado no Goplay é
                  gratuito, instantâneo, com suporte a ações e sem custo por
                  envio. Para a etapa de escala, o{" "}
                  <strong>WhatsApp Cloud API</strong> é a melhor opção para
                  mensagens acionáveis (resgates e convites), devendo ser
                  ativado via Edge Function sem alterar a lógica de pontos.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
