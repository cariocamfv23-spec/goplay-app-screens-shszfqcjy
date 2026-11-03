import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Logo } from "@/components/Logo"
import { SportsWallpaper } from "@/components/SportsWallpaper"
import { myPointsService, type InviterInfo } from "@/services/my-points"
import { Gift, ArrowRight, Sparkles, Trophy, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function InviteLanding() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [inviter, setInviter] = useState<InviterInfo | null>(null)
  const cleanCode = (code || "").trim().toUpperCase()

  useEffect(() => {
    if (!cleanCode) {
      navigate("/register", { replace: true })
      return
    }

    // Persiste o código de convite para uso em qualquer etapa do cadastro / OAuth
    try {
      localStorage.setItem("goplay_referral_code", cleanCode)
    } catch {
      // Safe fallback
    }

    let isMounted = true
    myPointsService
      .getInviterInfo(cleanCode)
      .then(({ data, error }) => {
        if (!isMounted) return
        if (error || !data) {
          toast.error("Código de convite não encontrado.", {
            description:
              "Você ainda pode criar sua conta normalmente no Goplay.",
          })
          setInviter(null)
        } else {
          setInviter(data)
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [cleanCode, navigate])

  const handleContinue = () => {
    navigate(`/register?ref=${encodeURIComponent(cleanCode)}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <SportsWallpaper />

      <div className="relative z-10 w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex justify-center mb-6">
          <Logo variant="full" className="scale-125" />
        </div>

        <Card className="border-border/50 shadow-2xl bg-background/95 backdrop-blur-xl overflow-hidden">
          {/* Header estilizado Goplay Serenity & Dourado */}
          <div className="bg-gradient-to-br from-primary via-purple-700 to-indigo-800 text-white p-6 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://img.usecurling.com/p/800/800?q=abstract%20purple%20waves')] bg-cover opacity-15 mix-blend-overlay" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-3 border border-white/20 backdrop-blur-sm shadow-inner">
                <Gift className="w-8 h-8 text-gold drop-shadow-md" />
              </div>
              <h1 className="text-2xl font-black tracking-tight">
                Você foi convidado!
              </h1>
              <p className="text-xs text-white/80 mt-1 max-w-xs">
                Junte-se à maior comunidade de talentos esportivos e ganhe bônus
                de boas-vindas no MyPoints.
              </p>
            </div>
          </div>

          <CardContent className="p-6 space-y-6">
            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">
                  Validando convite...
                </p>
              </div>
            ) : inviter ? (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-secondary/40 border border-primary/20">
                <Avatar className="h-14 w-14 border-2 border-primary shadow-md">
                  <AvatarImage
                    src={inviter.inviter_avatar || undefined}
                    alt={inviter.inviter_name}
                  />
                  <AvatarFallback className="bg-primary/20 text-primary font-black text-lg">
                    {inviter.inviter_name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Convite de
                  </span>
                  <h3 className="text-base font-black truncate text-foreground">
                    {inviter.inviter_name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {inviter.inviter_sport || "Atleta Goplay"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground">
                  Código de convite:{" "}
                  <span className="font-mono font-bold text-foreground">
                    {cleanCode}
                  </span>
                </p>
              </div>
            )}

            {/* Benefício em Dourado Soft */}
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-500 font-bold text-sm">
                <Trophy className="w-4 h-4 text-gold" />
                <span>Vantagem MyPoints</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ao completar seu cadastro confirmado no Goplay, seu convidador
                recebe pontos MyPoints e você já começa com perfil ativo na rede
                de atletas.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Button
                size="lg"
                className="w-full font-black text-base shadow-[0_4px_20px_rgba(124,58,237,0.35)]"
                onClick={handleContinue}
              >
                Criar Minha Conta Grátis
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                className="w-full text-xs text-muted-foreground"
                onClick={() => navigate("/login")}
              >
                Já tem uma conta? Entrar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
