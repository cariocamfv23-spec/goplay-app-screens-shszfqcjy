// Central de Oportunidades — Fase C1 — entrada visível na aba Painel Clube
// (ChampionshipsList.tsx) e na home da Arena Go. SOMENTE para quem passa na
// porta canSubmit() do serviço de oportunidades (sessão ativa +
// organizer_profiles com validation_state fora de rejeitado/suspenso — Fase 1
// da Arena Go 3.9). Usuário comum e visitante não veem nada.
// Visual: BOTÃO MÁGICO premium (pedido da usuária — "ME DEIXE DE BOCA
// ABERTA") usando o kit panel-visuals.tsx do Painel (PanelMagicButton):
// moldura dourada luminosa, degradê roxo→dourado, glow suave (2 ciclos),
// varredura de luz no hover/toque e sparkles ✨ em CSS puro.
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  opportunityService,
  type OpportunityEligibility,
} from "@/services/opportunities"
import { PanelMagicButton } from "@/pages/organizer/panel-visuals"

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
  // sem organizador válido, o botão não existe na página.
  if (!eligibility?.eligible) return null

  return (
    <PanelMagicButton
      onClick={() => navigate("/oportunidades/enviar")}
      icon="💼"
      title="✨ Enviar Oportunidade"
      subtitle="Conecte atletas à próxima grande chance — peneiras, bolsas e vagas"
      sparkleTop="✨"
      sparkleBottom="✦"
      ariaLabel="Enviar oportunidade na Central de Oportunidades"
    />
  )
}
