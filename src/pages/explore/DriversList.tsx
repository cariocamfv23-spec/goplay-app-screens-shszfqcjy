import { Button } from "@/components/ui/button"
import { Car, Construction } from "lucide-react"
import { useNavigate } from "react-router-dom"

// Fase 1: motoristas parceiros não possuem backend real.
// Não apresentamos dados mockados como se fossem reais.
export default function DriversList() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/40 px-4 py-4">
        <h1 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Car className="h-6 w-6 text-primary" /> Motoristas Goplay
        </h1>
      </div>

      <div className="p-4">
        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            A rede de motoristas parceiros ainda não está disponível no Goplay.
            Não exibimos motoristas fictícios: quando entrar no ar, mostrará
            apenas perfis verificados.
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
