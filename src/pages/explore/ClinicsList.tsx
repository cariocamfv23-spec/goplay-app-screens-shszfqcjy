import { Construction, CreditCard, Stethoscope } from "lucide-react"
import { DigitalCard } from "@/components/DigitalCard"
import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"

// Fase 1: clínicas de fisioterapia/recovery não possuem backend real.
// Não apresentamos dados mockados como se fossem reais.
export default function ClinicsList() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 bg-background z-20 p-4 border-b border-border/50 shadow-sm backdrop-blur-md bg-background/95">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">Fisioterapia e Recovery</h1>
          <DigitalCard type="recovery" title="Health Pass">
            <Button
              variant="ghost"
              size="icon"
              className="text-primary hover:bg-primary/10 rounded-full"
            >
              <CreditCard className="h-5 w-5" />
            </Button>
          </DigitalCard>
        </div>
      </div>
      <div className="p-4">
        <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
          <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
            <Construction className="h-8 w-8 opacity-50" />
          </div>
          <p className="font-medium text-foreground">Recurso em preparação</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            O diretório de clínicas de fisioterapia e recovery ainda não está
            disponível no Goplay. Não exibimos clínicas fictícias: quando entrar
            no ar, mostrará apenas cadastros verificados.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate("/explore")}
          >
            Voltar ao Explorar
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted-foreground/70 flex items-center justify-center gap-1">
          <Stethoscope className="h-3 w-3" />
          Nenhum dado simulado é apresentado como real nesta seção.
        </p>
      </div>
    </div>
  )
}
