import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ArrowLeft,
  Copy,
  Share2,
  Gift,
  MessageCircle,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { ShareDialog } from "@/components/ShareDialog"
import { useState, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { ReferralLevelProgress } from "@/components/ReferralLevelProgress"
import { ReferralStatusList } from "@/components/ReferralStatusList"
import {
  myPointsService,
  type MyPointsSummary,
  type ReferralRow,
} from "@/services/my-points"
import { useAuth } from "@/hooks/use-auth"
import { useAuthStore } from "@/stores/useAuthStore"

export default function ReferralProgram() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const profile = useAuthStore((state) => state.profile)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [summary, setSummary] = useState<MyPointsSummary | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(true)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  // Estado das indicações reais
  const [referralsList, setReferralsList] = useState<ReferralRow[]>([])
  const [loadingReferrals, setLoadingReferrals] = useState(true)
  const [referralsError, setReferralsError] = useState<string | null>(null)

  const loadSummaryData = useCallback(async () => {
    setLoadingSummary(true)
    setSummaryError(null)
    try {
      const { data, error } = await myPointsService.getSummary()
      if (error || !data) {
        throw new Error(
          error?.message ||
            "Não foi possível carregar seu código de indicação.",
        )
      }
      setSummary(data)
    } catch (err: any) {
      setSummaryError(err?.message || "Erro ao carregar dados de indicação.")
    } finally {
      setLoadingSummary(false)
    }
  }, [])

  const loadReferralsData = useCallback(async () => {
    if (!user?.id) {
      setReferralsList([])
      setLoadingReferrals(false)
      return
    }
    setLoadingReferrals(true)
    setReferralsError(null)
    try {
      const { data, error } = await myPointsService.getMyReferrals(user.id)
      if (error) {
        throw new Error(error.message)
      }
      setReferralsList(data || [])
    } catch (err: any) {
      setReferralsError(
        err?.message || "Erro ao carregar histórico de indicações.",
      )
    } finally {
      setLoadingReferrals(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadSummaryData()
  }, [loadSummaryData])

  useEffect(() => {
    loadReferralsData()
  }, [loadReferralsData])

  const totalEarned = summary ? summary.points_from_referrals : 0
  const referralsCount = summary ? summary.referral_count : 0

  // Código real exclusivo do usuário logado (sem fallback fictício)
  const referralCode = summary?.referral_code || profile?.referral_code || ""
  const inviteLink = referralCode
    ? `${window.location.origin}/invite/${referralCode}`
    : ""
  const inviteMessage = referralCode
    ? `Junte-se a mim no Goplay! Use meu código ${referralCode} ao cadastrar e participe da maior rede de talentos esportivos: ${inviteLink}`
    : ""

  const handleCopyCode = () => {
    navigator.clipboard.writeText(referralCode)
    setCopied(true)
    toast.success("Código copiado!")
    setTimeout(() => setCopied(false), 2000)
  }

  const handleWhatsappShare = () => {
    const text = encodeURIComponent(inviteMessage)
    window.open(`https://wa.me/?text=${text}`, "_blank")
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Convite Goplay",
          text: inviteMessage,
          url: inviteLink,
        })
        return
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setIsShareOpen(true)
        }
      }
    } else {
      setIsShareOpen(true)
    }
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary via-purple-700 to-indigo-800 text-white pb-10 rounded-b-[2.5rem] relative overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-[url('https://img.usecurling.com/p/1000/1000?q=abstract%20network&color=purple')] bg-cover opacity-10 mix-blend-overlay" />

        <div className="relative z-10 p-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-lg font-bold">Indique e Ganhe</h1>
        </div>

        <div className="flex flex-col items-center justify-center pt-6 pb-4 relative z-10 px-6 text-center">
          <div className="h-20 w-20 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-md mb-4 border border-white/20 shadow-lg">
            <Gift className="h-10 w-10 text-gold drop-shadow-md" />
          </div>
          <h2 className="text-3xl font-black tracking-tight mb-2">
            Ganhe pontos <br />
            <span className="text-gold">com amigos!</span>
          </h2>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/10">
            <span className="text-white/80 text-xs font-bold uppercase tracking-wider">
              Total Ganho:
            </span>
            <span className="text-white font-black">{totalEarned} pts</span>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-8 relative z-20 space-y-6">
        {/* Level Progress Component */}
        <ReferralLevelProgress currentReferrals={referralsCount} />

        {/* Code Card */}
        <Card className="border-none shadow-lg bg-card overflow-hidden">
          <CardContent className="p-6 flex flex-col items-center">
            <p className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
              Seu código exclusivo
            </p>

            {loadingSummary ? (
              <div className="w-full h-16 bg-secondary/50 rounded-xl flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : summaryError || !referralCode ? (
              <div className="w-full bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-xs text-destructive font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Não foi possível carregar seu código</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={loadSummaryData}
                  className="text-xs font-bold"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Tentar novamente
                </Button>
              </div>
            ) : (
              <>
                <div
                  className="w-full bg-secondary/50 rounded-xl p-4 flex items-center justify-between border border-dashed border-primary/30 cursor-pointer group hover:border-primary/60 transition-colors"
                  onClick={handleCopyCode}
                >
                  <span className="text-2xl font-black text-primary tracking-widest font-mono flex items-center gap-2">
                    {referralCode}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground group-hover:text-primary"
                  >
                    {copied ? (
                      <span className="text-green-500 font-bold text-xs">
                        OK
                      </span>
                    ) : (
                      <Copy className="h-5 w-5" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Toque para copiar
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Share Actions */}
        <div className="space-y-3">
          <Button
            className="w-full h-14 text-base font-bold rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white shadow-md transition-all active:scale-[0.98]"
            onClick={handleWhatsappShare}
            disabled={!referralCode}
          >
            <MessageCircle className="mr-2 h-6 w-6" />
            Convidar via WhatsApp
          </Button>

          <Button
            variant="outline"
            className="w-full h-12 font-bold rounded-xl border-2 hover:bg-secondary/50"
            onClick={handleNativeShare}
            disabled={!referralCode}
          >
            <Share2 className="mr-2 h-4 w-4" />
            Outras opções de compartilhamento
          </Button>
        </div>

        {/* Referral Status List (conectado ao getMyReferrals() real) */}
        <ReferralStatusList
          referrals={referralsList}
          loading={loadingReferrals}
          error={referralsError}
          onRetry={loadReferralsData}
        />
      </div>

      <ShareDialog
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        title="Convite Goplay"
        description={inviteMessage}
        url={inviteLink}
      />
    </div>
  )
}
