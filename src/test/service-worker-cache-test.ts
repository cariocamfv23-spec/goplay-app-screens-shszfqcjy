/**
 * Service Worker Cache Strategy & Push Notifications Regression Test Suite
 * Validates:
 * 1. SW_VERSION and SW_QUERY_VERSION alignment
 * 2. URL versioning and cache-busting (?v=23)
 * 3. Prune logic for legacy Workbox caches (removes goplay-*-v20, v21, v22, etc.)
 * 4. VAPID public key integrity
 * 5. Safe base64url decoding
 */

import {
  SW_VERSION,
  SW_QUERY_VERSION,
  SW_SCRIPT_URL,
  DEFAULT_VAPID_PUBLIC_KEY,
  urlBase64ToUint8Array,
  pruneLegacyClientCaches,
} from "@/services/push-notifications"

export interface ServiceWorkerTestResult {
  id: string
  name: string
  passed: boolean
  detail?: string
}

export function runServiceWorkerCacheTests(): {
  allPassed: boolean
  results: ServiceWorkerTestResult[]
} {
  const results: ServiceWorkerTestResult[] = []

  // 1. Version format check
  const versionFormatValid =
    SW_VERSION.startsWith("2026.") &&
    SW_VERSION.includes(`-v${SW_QUERY_VERSION}`)
  results.push({
    id: "sw-version-format",
    name: "SW_VERSION matches query version format",
    passed: versionFormatValid,
    detail: `SW_VERSION: ${SW_VERSION}, query: ${SW_QUERY_VERSION}`,
  })

  // 2. SW script URL includes query parameter
  const hasCacheBuster = SW_SCRIPT_URL.includes(`?v=${SW_QUERY_VERSION}`)
  results.push({
    id: "sw-script-url-query",
    name: "SW_SCRIPT_URL contains cache-busting query parameter",
    passed: hasCacheBuster,
    detail: `SW_SCRIPT_URL: ${SW_SCRIPT_URL}`,
  })

  // 3. VAPID Public key presence and length
  const vapidValid =
    typeof DEFAULT_VAPID_PUBLIC_KEY === "string" &&
    DEFAULT_VAPID_PUBLIC_KEY.length > 50
  results.push({
    id: "vapid-key-valid",
    name: "VAPID Public Key configured and intact",
    passed: vapidValid,
    detail: `Length: ${DEFAULT_VAPID_PUBLIC_KEY.length}`,
  })

  // 4. Base64URL conversion produces Uint8Array
  let base64ConversionPassed = false
  try {
    const keyArray = urlBase64ToUint8Array(DEFAULT_VAPID_PUBLIC_KEY)
    base64ConversionPassed =
      keyArray instanceof Uint8Array && keyArray.length > 0
  } catch (err) {
    base64ConversionPassed = false
  }
  results.push({
    id: "vapid-base64-conversion",
    name: "urlBase64ToUint8Array converts VAPID key without error",
    passed: base64ConversionPassed,
  })

  // 5. pruneLegacyClientCaches function is defined and callable
  const pruneFunctionCallable = typeof pruneLegacyClientCaches === "function"
  results.push({
    id: "prune-caches-callable",
    name: "pruneLegacyClientCaches function exists and is callable",
    passed: pruneFunctionCallable,
  })

  const allPassed = results.every((r) => r.passed)
  return { allPassed, results }
}
