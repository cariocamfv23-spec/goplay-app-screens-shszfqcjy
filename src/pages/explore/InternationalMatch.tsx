import { Button } from "@/components/ui/button"
import { ArrowLeft, Globe, Construction } from "lucide-react"
import { useNavigate } from "react-router-dom"

// Fase 1: match internacional não possui backend real (oponentes/ranking
// globais). Não apresentamos dados mockados como se fossem reais.
export default function InternationalMatch() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="p-4 flex items-center gap-4 border-b bg-background/95 backdrop-blur sticky top-0 z-20">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="font-bold text-xl flex items-center gap-2">
          <Globe className="h-5 w-5 text-blue-500" /> Match Internacional
        </h1>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl text-sm text-blue-700 dark:text-blue-300">
          Conecte-se com atletas ao redor do mundo para desafios amistosos.
        </div>

        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            O Match Internacional ainda não está disponível no Goplay. Não
            exibimos oponentes nem rankings fictícios: quando entrar no ar,
            mostrará apenas atletas reais da plataforma.
          </p>
        </div>
      </div>
    </div>
  )
}
