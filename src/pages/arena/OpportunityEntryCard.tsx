// Central de Oportunidades — Fase C1 — entrada visível na Arena Go.
// Card que aparece no fim da home da Arena (rota /arena), SOMENTE para quem
// passa na porta canSubmit() do serviço de oportunidades (sessão ativa +
// organizer_profiles com validation_state fora de rejeitado/suspenso — Fase 1
// da Arena Go 3.9). Usuário comum e visitante não veem nada. Visual premium
// coerente com o card "Sou organizador" (Roxo Serenity + Dourado Soft).
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  opportunityService,
  type OpportunityEligibility,
} from "@/services/opportunities"
import { cn } from "@/lib/utils"

export function OpportunityEntryCard() {
  const navigate = useNavigate()
  const [eligibility, setEligibility] = useState<OpportunityEligibility | null>(
    null,
  )

  useEffect(() => {
    let active = true
    void opportunityService.canSubmit().then((result) => {
      if (active) setEligibility(result)
    })
    return () => {
      active = false
    }
  }, [])

  // Porta de elegibilidade: enquanto verifica, nada é exibido; sem sessão ou
  // sem organizador válido, o card não existe na página.
  if (!eligibility?.eligible) return null

  return (
    <section
      className="rounded-2xl border border-purple-500/20 bg-gradient-to-br from-[#17102b] via-[#1d1338] to-[#241646] p-5 flex flex-col sm:flex-row sm:items-center gap-4 text-purple-50"
      aria-label="Enviar oportunidade na Central de Oportunidades"
    >
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
          <h2 className="font-bold text-lg">Enviar oportunidade</h2>
        </div>
        <p className="text-sm text-purple-200/70">
          Sua organização está apta a cadastrar peneiras, bolsas e vagas na
          Central de Oportunidades. Todo envio passa por verificação da equipe
          Goplay antes de ser publicado.
        </p>
      </div>
      <Button
        onClick={() => navigate("/oportunidades/enviar")}
        className="shrink-0 gap-2 bg-amber-400 text-purple-950 hover:bg-amber-300"
        aria-label="Abrir envio de oportunidade"
      >
        Enviar oportunidade
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </section>
  )
}
