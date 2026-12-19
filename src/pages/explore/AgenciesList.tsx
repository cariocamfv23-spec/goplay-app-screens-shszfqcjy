import { useNavigate } from "react-router-dom"
import { ArrowLeft, Plane, Construction } from "lucide-react"
import { Button } from "@/components/ui/button"

// Fase 1: agências de intercâmbio não possuem backend real.
// Não apresentamos dados mockados como se fossem reais.
export default function AgenciesList() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border/50">
        <div className="p-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 hover:bg-secondary/50 rounded-full"
            onClick={() => navigate("/explore")}
            aria-label="Voltar ao Explorar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="bg-sky-100 dark:bg-sky-900/30 p-1.5 rounded-lg">
              <Plane className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>
            <h1 className="font-bold text-lg">Agências de Intercâmbio</h1>
          </div>
        </div>
      </div>

      {/* Estado: recurso em preparação */}
      <div className="p-4">
        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            O diretório de agências de intercâmbio esportivo ainda não está
            disponível no Goplay. Não exibimos agências fictícias: quando entrar
            no ar, mostrará apenas cadastros verificados.
          </p>
        </div>
      </div>
    </div>
  )
}
