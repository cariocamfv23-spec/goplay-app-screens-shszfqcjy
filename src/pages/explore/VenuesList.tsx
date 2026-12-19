import { Button } from "@/components/ui/button"
import { Trophy, MapPin, Construction } from "lucide-react"
import { useNavigate } from "react-router-dom"

// Fase 1: a lista de locais/estabelecimentos não possui backend real.
// Não apresentamos dados mockados como se fossem estabelecimentos reais —
// a página informa que o recurso está em preparação.
export default function VenuesList() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/40 px-4 py-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Quadras e Espaços
        </h2>
      </div>

      <div className="p-4">
        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center mb-2">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            O diretório de locais e estabelecimentos esportivos ainda não está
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
        <p className="mt-6 text-xs text-muted-foreground/70 flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          Enquanto isso, eventos reais com local e endereço podem ser
          encontrados na lista de eventos.
        </p>
      </div>
    </div>
  )
}
