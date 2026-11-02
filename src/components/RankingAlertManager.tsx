/**
 * RankingAlertManager
 *
 * RODADA ESTATÍSTICAS REAIS DO ATLETA — RANKING REAL V1:
 * - O alerta só pode disparar notificação quando houver alteração REAL de posição comprovada
 *   por dados anteriores e atuais salvos no useRankingStore.
 * - Se ainda não houver histórico real comprovado (lastWeeklyRank ou previousRank for nulo,
 *   ou se a posição for idêntica), NÃO disparar notificações.
 * - Preserva integralmente a infraestrutura de notificações reais de outras funcionalidades
 *   (mensagens, eventos, peneiras, convites, etc.).
 */
import { useEffect, useRef } from "react"
import { useRankingStore } from "@/stores/useRankingStore"
import { useToast } from "@/hooks/use-toast"

export function RankingAlertManager() {
  const { lastWeeklyRank, previousRank } = useRankingStore()
  const { toast } = useToast()
  const hasCheckedRef = useRef(false)

  useEffect(() => {
    if (hasCheckedRef.current) return

    // Só dispara se houver AMBOS registros reais e forem numéricos válidos
    if (
      typeof lastWeeklyRank === "number" &&
      typeof previousRank === "number" &&
      lastWeeklyRank > 0 &&
      previousRank > 0 &&
      lastWeeklyRank < previousRank
    ) {
      const positionsClimbed = previousRank - lastWeeklyRank
      hasCheckedRef.current = true

      toast({
        title: "Você subiu no Ranking Real!",
        description: `Parabéns! Você avançou ${positionsClimbed} posição(ões) e agora é o #${lastWeeklyRank}.`,
      })
    }
  }, [lastWeeklyRank, previousRank, toast])

  return null
}
