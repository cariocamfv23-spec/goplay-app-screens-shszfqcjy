import { useNavigate } from "react-router-dom"
import { Trophy, ArrowLeft, Home as HomeIcon, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

/**
 * Tela amigável exibida quando o usuário tenta acessar diretamente uma rota
 * do módulo Copa 2026 enquanto ele estiver temporariamente desativado.
 * Evita telas quebradas, erros 404 e loops de redirecionamento,
 * oferecendo navegação clara e segura de volta ao início.
 */
export default function CopaUnavailable() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative overflow-hidden animate-fade-in">
      {/* Background decorativo sutil com a identidade da Copa */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
      </div>

      <Card className="max-w-md w-full border-border/50 bg-card/80 backdrop-blur-xl shadow-xl relative z-10 text-center">
        <CardContent className="pt-8 pb-8 px-6 flex flex-col items-center">
          <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-6 shadow-inner relative">
            <Trophy className="w-10 h-10 text-amber-500" />
            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 items-center justify-center text-[9px] text-black font-black">
                26
              </span>
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Módulo Temporariamente Indisponível
          </div>

          <h1 className="text-2xl font-black tracking-tight mb-2">
            Hub Copa 2026
          </h1>

          <p className="text-sm text-muted-foreground leading-relaxed mb-6 max-w-xs">
            Esta área está em manutenção e reativação programada. Todo o seu
            progresso e dados permanecem salvos em segurança no GoPlay.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full">
            <Button
              className="flex-1 font-bold h-11"
              onClick={() => navigate("/home")}
            >
              <HomeIcon className="w-4 h-4 mr-2" />
              Ir para a Home
            </Button>
            <Button
              variant="outline"
              className="flex-1 font-semibold h-11 border-border/60"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
