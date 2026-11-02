import { RankingEntry, SpecialAchievement, mockChallenges } from "@/lib/data"

/**
 * Utilitários legados de ranking preservados exclusivamente para as telas de
 * Desafios e Gamificação experimental que ainda não possuem tabela própria no banco.
 * O Ranking Global oficial foi desvinculado deste arquivo e agora consome a RPC get_ranking
 * via @/services/ranking.
 */

// Simple pseudo-random generator
const seededRandom = (seed: number) => {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

export const getLegacySimulatedRankings = (
  timeRange: string,
  metric: string,
): RankingEntry[] => {
  const extraUsers: RankingEntry[] = Array.from({ length: 10 }).map((_, i) => {
    const seed = i + 1000
    const hasAchievement = seededRandom(seed) > 0.75
    let achievement: SpecialAchievement | undefined

    if (hasAchievement) {
      const type = seededRandom(seed + 1)
      if (type > 0.8) achievement = { type: "mvp", label: "MVP da Rodada" }
      else if (type > 0.5) achievement = { type: "streak", label: "Em Chamas" }
      else if (type > 0.25) achievement = { type: "veteran", label: "Veterano" }
      else achievement = { type: "rising_star", label: "Revelação" }
    }

    return {
      id: `legacy_challenge_${i}`,
      position: i + 1,
      points: 1000 - i * 50,
      trend: "same" as const,
      user: {
        id: `u_chall_${i}`,
        name: `Desafiante ${i + 1}`,
        avatar: `https://img.usecurling.com/ppl/medium?gender=${
          i % 2 === 0 ? "male" : "female"
        }&seed=${i + 300}`,
        team: "Goplay Challenge",
      },
      specialAchievement: achievement,
    }
  })

  return extraUsers
}

export const getChallengeRankings = (challengeId: string): RankingEntry[] => {
  const challenge = mockChallenges.find((c) => c.id === challengeId)
  const metric = challenge?.metric || "points"
  return getLegacySimulatedRankings("all_time", metric)
}
