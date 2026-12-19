import { Construction, CreditCard, UtensilsCrossed } from "lucide-react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { DigitalCard } from "@/components/DigitalCard"
import { useNavigate } from "react-router-dom"

// Fase 1: nutricionistas e hortifrutis não possuem backend real.
// Não apresentamos dados mockados como se fossem reais.
export default function NutritionList() {
  const navigate = useNavigate()

  const preparing = (
    <div className="text-center py-10 text-muted-foreground bg-secondary/30 rounded-xl border border-dashed border-border p-6 space-y-2 flex flex-col items-center">
      <div className="h-16 w-16 bg-secondary rounded-full flex items-center justify-center">
        <Construction className="h-8 w-8 opacity-50" />
      </div>
      <p className="font-medium text-foreground">Recurso em preparação</p>
      <p className="text-sm text-muted-foreground max-w-sm">
        Este diretório ainda não está disponível no Goplay. Não exibimos
        profissionais ou parceiros fictícios: quando entrar no ar, mostrará
        apenas cadastros verificados.
      </p>
      <Button
        variant="outline"
        className="mt-2"
        onClick={() => navigate("/explore")}
      >
        Voltar ao Explorar
      </Button>
    </div>
  )

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 bg-background z-20 p-4 border-b border-border/50 shadow-sm backdrop-blur-md bg-background/95">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">Nutrição e Alimentação</h1>
          <DigitalCard type="market" title="Hortifruti Pass">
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

      <Tabs defaultValue="hortifrutis" className="w-full px-4 pt-4">
        <TabsList className="w-full grid grid-cols-2 mb-4 bg-secondary/50 rounded-xl p-1 h-auto">
          <TabsTrigger
            value="nutritionists"
            className="rounded-lg font-bold py-2"
          >
            Nutricionistas
          </TabsTrigger>
          <TabsTrigger
            value="hortifrutis"
            className="rounded-lg font-bold py-2"
          >
            Hortifrutis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="nutritionists" className="space-y-4 mt-0">
          {preparing}
        </TabsContent>

        <TabsContent value="hortifrutis" className="space-y-4 mt-0">
          {preparing}
        </TabsContent>
      </Tabs>
    </div>
  )
}
