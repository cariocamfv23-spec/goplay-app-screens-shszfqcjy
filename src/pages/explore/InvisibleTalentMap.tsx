import { useNavigate } from "react-router-dom"
import { ArrowLeft, Radar, Construction, Users } from "lucide-react"
import { Button } from "@/components/ui/button"

// Fase 1: o mapa de talentos invisíveis não possui backend real de
// geolocalização. Não apresentamos pins/talentos fictícios como reais.
export default function InvisibleTalentMap() {
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-slate-950 flex flex-col relative overflow-hidden">
      {/* Fundo decorativo (apenas visual, sem dados) */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,100,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,100,0.03)_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen animate-pulse" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-cyan-500/10 rounded-full blur-[80px] pointer-events-none mix-blend-screen animate-pulse delay-700" />
      </div>

      {/* Header */}
      <div className="relative z-30 flex items-center gap-2 p-4 bg-gradient-to-b from-black/90 to-transparent">
        <Button
          variant="secondary"
          size="icon"
          className="rounded-full bg-black/40 backdrop-blur-md border border-white/10 hover:bg-black/60 text-white"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Badge
          variant="outline"
          className="h-10 px-4 rounded-full border-primary/50 text-primary bg-primary/10 backdrop-blur-md gap-2"
        >
          <Radar className="h-4 w-4 animate-pulse" />
          <span className="font-bold">MAPA DE TALENTOS</span>
        </Badge>
      </div>

      {/* Estado: recurso em preparação */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-16 w-16 rounded-full bg-black/40 border border-white/10 flex items-center justify-center mb-4">
          <Construction className="h-8 w-8 text-white/50" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">
          Recurso em preparação
        </h2>
        <p className="text-sm text-white/70 max-w-sm mb-1">
          O mapa geográfico de talentos ainda não está disponível no Goplay.
        </p>
        <p className="text-xs text-white/50 max-w-sm">
          Não exibimos talentos ou posições fictícias: quando o mapa entrar no
          ar, ele mostrará apenas atletas reais da plataforma. Enquanto isso,
          descubra atletas na busca de talentos.
        </p>
        <Button
          className="mt-6 rounded-full font-semibold"
          onClick={() => navigate("/explore/talents")}
        >
          <Users className="mr-2 h-4 w-4" />
          Buscar Talentos
        </Button>
      </div>
    </div>
  )
}
