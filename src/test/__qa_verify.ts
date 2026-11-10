import { runRankingFormulasUnitTests } from "./ranking-v1-test"
import { runRouteAndVisualAcceptanceTests } from "./profile-menu-navigation-test"
import { runAllRegressionProtections } from "./regression-protections-test"
import { runMyPointsUnitTests } from "./mypoints-unit-test"
import { runReferralAdminTestCenterTests } from "./referral-admin-test"
import { runBirthdayArtTests } from "./birthday-art-test"
import { runBirthdayExperienceTests } from "./birthday-experience-test"
import { runMotionGalleryTests } from "./motion-gallery-test"
import { runThirdPartyProfileNullSafetyTests } from "./third-party-profile-null-safety-test"
import { runServiceWorkerCacheTests } from "./service-worker-cache-test"
import { runHomeSportSpinningTests } from "./spinning-icon-test"
import { runStoryTimingAndPortalAcceptanceTests } from "./story-timing-portal-test"
import { runStoryViewerRegressionTests } from "./story-viewer-regression-test"
import { runStoryPhase2AcceptanceTests } from "./story-phase2-likes-viewers-test"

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
  const referralAdmin = runReferralAdminTestCenterTests()
  if (!referralAdmin.allPassed) {
    console.error("Referral Admin tests failed:", referralAdmin.results)
  }
  const birthdayArt = runBirthdayArtTests()
  if (!birthdayArt.success) {
    console.error("Birthday Art tests failed:", birthdayArt.errors)
  }
  const birthdayExperience = runBirthdayExperienceTests()
  if (!birthdayExperience.allPassed) {
    console.error(
      "Birthday Experience tests failed:",
      birthdayExperience.results,
    )
  }
  const motionGallery = runMotionGalleryTests()
  if (!motionGallery.allPassed) {
    console.error("Motion Gallery tests failed:", motionGallery.results)
  }
  const thirdPartyProfileNullSafety = runThirdPartyProfileNullSafetyTests()
  if (!thirdPartyProfileNullSafety.allPassed) {
    console.error(
      "Third party profile null safety tests failed:",
      thirdPartyProfileNullSafety.results,
    )
  }
  const swCache = runServiceWorkerCacheTests()
  if (!swCache.allPassed) {
    console.error("Service Worker Cache tests failed:", swCache.results)
  }
  const spinningIcons = runHomeSportSpinningTests()
  if (!spinningIcons.allPassed) {
    console.error("Spinning Icons tests failed:", spinningIcons.results)
  }
  const storyTimingPortal = runStoryTimingAndPortalAcceptanceTests()
  if (!storyTimingPortal.allPassed) {
    console.error(
      "Story Timing & Portal tests failed:",
      storyTimingPortal.results,
    )
  }
  const storyViewerRegression = runStoryViewerRegressionTests()
  if (!storyViewerRegression.allPassed) {
    console.error(
      "Story Viewer Regression tests failed:",
      storyViewerRegression.results,
    )
  }
  const storyPhase2 = runStoryPhase2AcceptanceTests()
  if (!storyPhase2.allPassed) {
    console.error("Story Phase 2 tests failed:", storyPhase2.results)
  }
  return {
    ranking,
    routeAndVisual,
    regressions,
    myPoints,
    referralAdmin,
    birthdayArt,
    birthdayExperience,
    motionGallery,
    thirdPartyProfileNullSafety,
    swCache,
    spinningIcons,
    storyTimingPortal,
    storyViewerRegression,
    storyPhase2,
  }
}

if (typeof window !== "undefined" && import.meta.env.DEV) {
  runAllQaVerificationTests()
}
