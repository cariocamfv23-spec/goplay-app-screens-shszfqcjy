import { runRankingFormulasUnitTests } from "./ranking-v1-test"
import { runRouteAndVisualAcceptanceTests } from "./profile-menu-navigation-test"

export function runAllQaVerificationTests() {
  const ranking = runRankingFormulasUnitTests()
  if (!ranking.passed) {
    console.error("Ranking V1 unit tests failed:", ranking.results)
  }
  const routeAndVisual = runRouteAndVisualAcceptanceTests()
  const allPassed = routeAndVisual.every((r) => r.passed)
  if (!allPassed) {
    console.error("Route & Visual tests failed:", routeAndVisual)
  }
  return { ranking, routeAndVisual }
}

if (typeof window !== "undefined" && import.meta.env.DEV) {
  runAllQaVerificationTests()
}
