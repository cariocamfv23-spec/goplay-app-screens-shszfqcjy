import { Button } from "@/components/ui/button"
import { Dumbbell, Construction } from "lucide-react"
import { useNavigate } from "react-router-dom"

// Fase 1: a lista de academias/CTs não possui backend real.
// Não apresentamos dados mockados como se fossem estabelecimentos reais.
export default function GymsList() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 bg-background z-20 p-4 border-b border-border/50">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-primary" />
          Academias e CTs
        </h1>
      </div>
      <div className="p-4">
        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            O diretório de academias e centros de treinamento ainda não está
            disponível no Goplay. Não exibimos estabelecimentos fictícios:
            quando a lista entrar no ar, ela mostrará apenas locais verificados.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate("/explore")}
          >
            Voltar ao Explorar
          </Button>
        </div>
      </div>
    </div>
  )
}
