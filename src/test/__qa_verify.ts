import { runRankingFormulasUnitTests } from "./ranking-v1-test"

export function runAllQaVerificationTests() {
  const ranking = runRankingFormulasUnitTests()
  if (!ranking.passed) {
    console.error("Ranking V1 unit tests failed:", ranking.results)
  }
  return { ranking }
}

if (typeof window !== "undefined" && import.meta.env.DEV) {
  runAllQaVerificationTests()
}
