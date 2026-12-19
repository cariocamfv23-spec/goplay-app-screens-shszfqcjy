import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { MapPin, Construction } from "lucide-react"

// Fase 1: a página de detalhe de local não possui backend real.
// Não apresentamos dados mockados como se fossem estabelecimentos reais —
// a página informa que o recurso está em preparação.
export default function VenueDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background p-4 text-center">
      <div className="h-20 w-20 bg-secondary rounded-full flex items-center justify-center">
        <Construction className="h-10 w-10 text-muted-foreground/60" />
      </div>
      <h2 className="text-xl font-bold">Recurso em preparação</h2>
      <p className="text-muted-foreground text-center max-w-sm text-sm">
        A página de detalhe de locais e estabelecimentos ainda não está
        disponível no Goplay. Não exibimos estabelecimentos fictícios: quando o
        diretório entrar no ar, ele mostrará apenas locais verificados.
      </p>
      <Button variant="outline" onClick={() => navigate("/explore/venues")}>
        <MapPin className="mr-2 h-4 w-4" />
        Voltar para Locais
      </Button>
      <span className="text-xs text-muted-foreground/60">Referência: {id}</span>
    </div>
  )
}
