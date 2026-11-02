import {
  calculateAthletePointsV1,
  isSportSupportedInRankingV1,
  getSportScoringRule,
  MIN_MATCHES_DEFAULT,
} from "@/services/ranking"
import { RankingTestResultItem } from "./ranking-test-types"

/**
 * Suite de testes das regras V1 do Ranking GoPlay:
 * - Futebol e Futsal: Vitória 3 pts, Empate 1 pt, MVP 2 pts
 * - Basquete: Vitória 2 pts, MVP 2 pts (sem pontos por derrota, sem empates)
 * - Vôlei: Vitória 3 pts, MVP 2 pts (sem empates)
 * - Natação, Judô e individuais: NÃO elegíveis para ranking V1 (isSupported = false)
 * - Mínimo de partidas configurável (default 5)
 */

export function runRankingFormulasUnitTests(): {
  passed: boolean
  results: RankingTestResultItem[]
} {
  const results: RankingTestResultItem[] = []

  // 1. Futebol
  const futPts = calculateAthletePointsV1("Futebol", {
    wins: 10,
    draws: 2,
    mvp: 3,
  })
  // 10 * 3 + 2 * 1 + 3 * 2 = 30 + 2 + 6 = 38
  results.push({
    test: "Futebol: 10V, 2E, 3MVP = 38 pts",
    ok: futPts === 38,
    details: `Esperado: 38, obtido: ${futPts}`,
  })

  // 2. Futsal
  const futsalPts = calculateAthletePointsV1("Futsal", {
    wins: 5,
    draws: 1,
    mvp: 1,
  })
  // 5 * 3 + 1 * 1 + 1 * 2 = 15 + 1 + 2 = 18
  results.push({
    test: "Futsal: 5V, 1E, 1MVP = 18 pts",
    ok: futsalPts === 18,
    details: `Esperado: 18, obtido: ${futsalPts}`,
  })

  // 3. Basquete (sem pontos por derrota, empates ignorados)
  const basqPts = calculateAthletePointsV1("Basquete", {
    wins: 8,
    draws: 2,
    mvp: 4,
  })
  // 8 * 2 + 0 + 4 * 2 = 16 + 8 = 24
  results.push({
    test: "Basquete: 8V, 2E (ignorado), 4MVP = 24 pts",
    ok: basqPts === 24,
    details: `Esperado: 24, obtido: ${basqPts}`,
  })

  // 4. Vôlei (vitória 3, mvp 2, sem empates)
  const voleiPts = calculateAthletePointsV1("Vôlei", {
    wins: 4,
    draws: 1,
    mvp: 2,
  })
  // 4 * 3 + 0 + 2 * 2 = 12 + 4 = 16
  results.push({
    test: "Vôlei: 4V, 1E (ignorado), 2MVP = 16 pts",
    ok: voleiPts === 16,
    details: `Esperado: 16, obtido: ${voleiPts}`,
  })

  // 5. Natação e Judô devem ser marcados como NÃO suportados
  const natSupported = isSportSupportedInRankingV1("Natação")
  const judoSupported = isSportSupportedInRankingV1("Judô")
  const natPts = calculateAthletePointsV1("Natação", {
    wins: 5,
    draws: 0,
    mvp: 1,
  })
  results.push({
    test: "Modalidades individuais: Natação e Judô isSupportedV1 === false e pontos === 0",
    ok: !natSupported && !judoSupported && natPts === 0,
    details: `Natação: ${natSupported}, Judô: ${judoSupported}, Pontos: ${natPts}`,
  })

  // 6. Mínimo de partidas padrão configurável
  results.push({
    test: "Mínimo de partidas default é 5",
    ok: MIN_MATCHES_DEFAULT === 5,
    details: `MIN_MATCHES_DEFAULT = ${MIN_MATCHES_DEFAULT}`,
  })

  // 7. Regras do catálogo
  const futRule = getSportScoringRule("Futebol")
  const basqRule = getSportScoringRule("Basquete")
  const voleiRule = getSportScoringRule("Vôlei")
  results.push({
    test: "Regras do catálogo correspondem aos pesos oficiais",
    ok:
      futRule?.winPts === 3 &&
      futRule?.drawPts === 1 &&
      futRule?.mvpPts === 2 &&
      basqRule?.winPts === 2 &&
      basqRule?.drawPts === 0 &&
      basqRule?.mvpPts === 2 &&
      voleiRule?.winPts === 3 &&
      voleiRule?.drawPts === 0 &&
      voleiRule?.mvpPts === 2,
  })

  const passed = results.every((r) => r.ok)
  return { passed, results }
}
