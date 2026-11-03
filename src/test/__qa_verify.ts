import { runRankingFormulasUnitTests } from "./ranking-v1-test"
import { runRouteAndVisualAcceptanceTests } from "./profile-menu-navigation-test"
import { runAllRegressionProtections } from "./regression-protections-test"
import { runMyPointsUnitTests } from "./mypoints-unit-test"

export function runAllQaVerificationTests() {
  const ranking = runRankingFormulasUnitTests()
  if (!ranking.passed) {
    console.error("Ranking V1 unit tests failed:", ranking.results)
  }
  const routeAndVisual = runRouteAndVisualAcceptanceTests()
  const allPassedVisual = routeAndVisual.every((r) => r.passed)
  if (!allPassedVisual) {
    console.error("Route & Visual tests failed:", routeAndVisual)
  }
  const regressions = runAllRegressionProtections()
  if (!regressions.allPassed) {
    console.error("Regression protection tests failed:", regressions)
  }
  const myPoints = runMyPointsUnitTests()
  if (!myPoints.allPassed) {
    console.error("MyPoints tests failed:", myPoints.results)
  }
  return { ranking, routeAndVisual, regressions, myPoints }
}

if (typeof window !== "undefined" && import.meta.env.DEV) {
  runAllQaVerificationTests()
}
