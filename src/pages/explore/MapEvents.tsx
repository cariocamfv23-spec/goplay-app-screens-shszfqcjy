import { useNavigate } from "react-router-dom"
import { ArrowLeft, Map as MapIcon, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"

// Fase 1: não existe integração real de mapa geográfico nesta página.
// Não apresentamos pins, locais ou eventos fictícios — apenas o estado
// "recurso em preparação". A rota é preservada.
export default function MapEvents() {
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/50">
        <div className="flex items-center gap-2 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="-ml-2"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold flex-1 flex items-center gap-2">
            <MapIcon className="h-5 w-5 text-primary" />
            Mapa de Eventos
          </h1>
        </div>
      </div>

      {/* Estado: recurso em preparação */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
          <MapIcon className="h-8 w-8 text-muted-foreground/60" />
        </div>
        <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
          Recurso em preparação
          <Wrench className="h-4 w-4 text-muted-foreground/60" />
        </h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-1">
          O mapa geográfico de eventos ainda não está disponível no Goplay.
        </p>
        <p className="text-xs text-muted-foreground/80 max-w-sm">
          Não exibimos locais fictícios: quando o mapa entrar no ar, ele
          mostrará apenas eventos reais cadastrados no Supabase. Enquanto isso,
          descubra eventos na lista.
        </p>
        <Button
          className="mt-6 rounded-full font-semibold"
          onClick={() => navigate("/explore/events")}
        >
          Ver Lista de Eventos
        </Button>
      </div>
    </div>
  )
}
