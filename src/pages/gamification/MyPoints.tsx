import { useEffect, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ArrowLeft,
  Trophy,
  ShoppingBag,
  TrendingUp,
  History,
  Star,
  Users,
  RefreshCw,
  Gift,
  AlertCircle,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth"
import {
  myPointsService,
  type MyPointsSummary,
  type PointTransactionRow,
} from "@/services/my-points"

const getTransactionLabel = (reason: string): {
  title: string
  isCredit: boolean
} => {
  switch (reason) {
    case "referral_reward":
      return { title: "Indicação de Amigo", isCredit: true }
    case "welcome_bonus":
      return { title: "Bônus de Boas-Vindas", isCredit: true }
    case "reward_redemption":
      return { title: "Resgate de Recompensa", isCredit: false }
    case "marketplace_purchase":
      return { title: "Compra no Marketplace", isCredit: false }
    default:
      return { title: "Movimentação MyPoints", isCredit: true }
  }
}

export default function MyPoints() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [summary, setSummary] = useState<MyPointsSummary | null>(null)
  const [transactions, setTransactions] = useState<PointTransactionRow[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  const loadData = useCallback(
    async (isManualRetry = false) => {
      if (isManualRetry) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setLoadError(null)

      try {
        const { data: sumData, error: sumError } =
          await myPointsService.getSummary()
        if (sumError || !sumData) {
          throw new Error(
            sumError?.message || "Não foi possível carregar o saldo.",
          )
        }
        setSummary(sumData)

        if (user?.id) {
          const { data: txData, error: txError } =
            await myPointsService.getTransactionHistory(user.id)
          if (txError) {
            // Erro no histórico não derruba a tela se o saldo foi carregado
            console.warn("Falha ao carregar histórico de pontos:", txError)
          } else if (txData) {
            setTransactions(txData)
          }
        }
      } catch (err: any) {
        setLoadError(
          err?.message || "Não foi possível carregar os dados de pontos.",
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [user?.id],
  )

  useEffect(() => {
    loadData()
  }, [loadData])

  // Dados reais exclusivamente do servidor
  const balance = summary ? summary.balance : 0
  const currentLevel = summary ? summary.current_level : 1
  const progressPct = summary ? summary.progress_pct : 0
  const pointsRemaining = summary ? summary.points_remaining : 100
  const nextLevel = currentLevel + 1
  const nextLevelMin = summary ? summary.next_level_min : 100

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="bg-primary text-white pb-10 rounded-b-[2.5rem] relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://img.usecurling.com/p/800/800?q=abstract%20purple%20waves')] bg-cover opacity-20 mix-blend-overlay" />
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center gap-4 z-10">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-lg font-bold">Meus Pontos</h1>
        </div>

        <div className="flex flex-col items-center justify-center pt-8 relative z-10">
          <div className="relative mb-4">
            <div className="h-32 w-32 rounded-full border-4 border-white/20 flex items-center justify-center bg-white/10 backdrop-blur-md shadow-[0_0_40px_rgba(255,255,255,0.3)] animate-[pulse_3s_ease-in-out_infinite]">
              <Trophy className="h-16 w-16 text-gold drop-shadow-lg" />
            </div>
            {!loading && !loadError && (
              <div className="absolute -bottom-2 -right-2 bg-gold text-white text-xs font-bold px-2.5 py-1 rounded-full border-2 border-primary shadow-sm">
                Nível {currentLevel}
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex flex-col items-center gap-2">
              <Skeleton className="h-12 w-36 bg-white/20 rounded-lg" />
              <Skeleton className="h-4 w-28 bg-white/20 rounded" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center text-center px-4">
              <div className="flex items-center gap-1.5 text-red-200 text-sm font-semibold mb-2">
                <AlertCircle className="h-4 w-4" />
                <span>Não foi possível carregar seu saldo</span>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="bg-white/20 hover:bg-white/30 text-white border border-white/30 text-xs font-bold"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5 mr-1.5",
                    refreshing && "animate-spin",
                  )}
                />
                Tentar novamente
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-5xl font-black tracking-tighter mb-1 text-transparent bg-clip-text bg-gradient-to-b from-white to-white/70">
                {balance.toLocaleString("pt-BR")}
              </h2>
              <p className="text-white/80 font-medium uppercase tracking-widest text-xs">
                Goplay Points
              </p>
            </>
          )}
        </div>
      </div>

      <div className="px-4 -mt-8 relative z-20 space-y-6">
        <Card className="border-none shadow-lg bg-card">
          <CardContent className="p-4 grid grid-cols-2 gap-4">
            <Button
              className="h-auto flex-col py-4 bg-secondary/50 hover:bg-secondary text-foreground border border-border/50"
              variant="ghost"
              onClick={() => navigate("/marketplace")}
            >
              <ShoppingBag className="h-6 w-6 text-primary mb-2" />
              <span className="font-bold text-sm">Trocar Pontos</span>
              <span className="text-[10px] text-muted-foreground">
                Ir para Loja
              </span>
            </Button>
            <Button
              className="h-auto flex-col py-4 bg-secondary/50 hover:bg-secondary text-foreground border border-border/50"
              variant="ghost"
              onClick={() => navigate("/ranking")}
            >
              <TrendingUp className="h-6 w-6 text-green-500 mb-2" />
              <span className="font-bold text-sm">Ranking</span>
              <span className="text-[10px] text-muted-foreground">
                Ver Posição
              </span>
            </Button>
          </CardContent>
        </Card>

        {/* Bloco de Nível e Progressão Real */}
        {loading ? (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-3 w-full rounded-full" />
            <Skeleton className="h-3 w-60" />
          </div>
        ) : !loadError ? (
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold">Nível {currentLevel}</span>
              <span className="text-xs text-muted-foreground font-semibold">
                {pointsRemaining} pts para Nível {nextLevel}
              </span>
            </div>
            <Progress value={progressPct} className="h-3 bg-secondary" />
            <p className="text-xs text-muted-foreground mt-2">
              Alcance {nextLevelMin.toLocaleString("pt-BR")} pontos para
              desbloquear o Nível {nextLevel}.
            </p>
          </div>
        ) : null}

        {/* Histórico Real de Pontos */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <History className="h-5 w-5" /> Histórico
            </h3>
            {summary && (
              <span className="text-xs text-muted-foreground">
                {transactions.length}{" "}
                {transactions.length === 1 ? "registro" : "registros"}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : transactions.length > 0 ? (
              transactions.map((tx) => {
                const isEarned = tx.amount > 0
                const formattedDate = new Date(
                  tx.created_at,
                ).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })
                const { title } = getTransactionLabel(tx.reason)

                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/50 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "h-10 w-10 rounded-full flex items-center justify-center",
                          isEarned
                            ? "bg-primary/10 text-primary"
                            : "bg-red-100 text-red-500 dark:bg-red-950/40",
                        )}
                      >
                        {tx.reason === "referral_reward" ? (
                          <Users className="h-5 w-5" />
                        ) : tx.reason === "welcome_bonus" ? (
                          <Gift className="h-5 w-5" />
                        ) : isEarned ? (
                          <Star className="h-5 w-5" />
                        ) : (
                          <ShoppingBag className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm">{title}</h4>
                        <p className="text-xs text-muted-foreground">
                          {formattedDate}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "font-bold text-sm",
                        isEarned
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-500",
                      )}
                    >
                      {tx.amount > 0 ? "+" : ""}
                      {tx.amount.toLocaleString("pt-BR")}
                    </span>
                  </div>
                )
              })
            ) : (
              <div className="p-8 text-center rounded-xl bg-card border border-border/50 shadow-sm">
                <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
                  <History className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Nenhuma movimentação registrada
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Seus pontos ganhos em indicações e atividades do GoPlay
                  aparecerão aqui.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
