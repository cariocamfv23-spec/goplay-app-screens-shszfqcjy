// Goplay App - Service Worker with Robust Web Push & Background Support
// Version: 2026.10.27-v20 (Deep link navigation: notificationclick opens/navigates to event.notification.data.url /move?post=...; TikTok style push notifications: circular user avatar on RIGHT icon slot, official logo on LEFT, neutral human fallback if no photo, v3 versioned icons)

importScripts(
  "https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js",
)

// High-compatibility official raster icons for Android & OneUI (origin-relative URL)
const DEFAULT_NOTIFICATION_ICON = "/icon-192-v3.png"
const NOTIFICATION_BADGE_ICON = "/notification-badge-v3.png"
const DEFAULT_HUMAN_AVATAR =
  "https://img.usecurling.com/ppl/thumbnail?seed=athlete"
const SW_VERSION = "2026.10.27-v20"

// Automated update & lifecycle logic - immediate takeover
self.addEventListener("install", (event) => {
  // Immediately activate new service worker logic without waiting for reload
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      // Prune old caches on version bump to v20 (cleans legacy v1-v19 caches)
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith("goplay-") && !k.endsWith("-v20"))
              .map((k) => caches.delete(k)),
          ),
        ),
    ]),
  )
})

// Listen for messages from the client (skip-waiting or version queries)
self.addEventListener("message", (event) => {
  if (!event.data) return

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting()
  } else if (event.data.type === "GET_VERSION") {
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({
        version: SW_VERSION,
        scriptURL: self.location.href,
      })
    } else if (event.source && "postMessage" in event.source) {
      event.source.postMessage({
        type: "SW_VERSION_RESPONSE",
        version: SW_VERSION,
        scriptURL: self.location.href,
      })
    }
  }
})

// ==========================================
// PUSH EVENT HANDLER (Web Push / Background)
// ==========================================
self.addEventListener("push", (event) => {
  let data = {
    title: "Goplay App",
    body: "Você tem uma nova notificação no Goplay!",
    url: "/",
    tag: "goplay-alert",
    icon: DEFAULT_NOTIFICATION_ICON,
  }

  if (event.data) {
    try {
      const parsed = event.data.json()
      data = { ...data, ...parsed }
    } catch (_err) {
      try {
        const text = event.data.text()
        if (text) {
          data.body = text
        }
      } catch {
        // Fallback to default
      }
    }
  }

  // TikTok-style push notification layout for Android / Samsung OneUI:
  // 1. Official Goplay logo is kept at the left by the OS/PWA application identity.
  // 2. The `icon` property is rendered by Android/One UI on the RIGHT, aligned with the notification text.
  //    We set `icon` to the real profile photo of the user/actor who generated the event (like, comment, follower, message).
  //    If no actor photo is present, fallback to the official Goplay raster logo (/icon-192-v3.png).
  // 3. The `image` property is STRICTLY OMITTED to prevent the giant expanded photo banner below the text.
  // 4. The `badge` property uses the official monochrome badge icon (/notification-badge-v3.png).

  // Resolve actor avatar or fallback icon:
  // In the TikTok layout, Android automatically displays the Goplay logo on the LEFT.
  // The `icon` parameter in NotificationOptions is rendered on the RIGHT aligned with the text.
  // We resolve the actor's profile photo (data.avatarUrl, data.icon, data.image).
  // CRITICAL RULE: If the actor avatar is missing or invalid, fallback to a neutral human silhouette
  // (DEFAULT_HUMAN_AVATAR), NEVER duplicate the Goplay logo in this right-hand slot.
  const isAppLogoUrl = (urlStr) => {
    if (!urlStr || typeof urlStr !== "string") return false
    return (
      urlStr.includes("icon-192") ||
      urlStr.includes("icon-512") ||
      urlStr.includes("favicon") ||
      urlStr.includes("maskable")
    )
  }

  // Priority: avatarUrl (explicit photo) -> candidate icon (if not app logo) -> candidate image
  let candidateAvatar = null
  if (data.avatarUrl && typeof data.avatarUrl === "string") {
    candidateAvatar = data.avatarUrl
  } else if (
    data.icon &&
    typeof data.icon === "string" &&
    !isAppLogoUrl(data.icon)
  ) {
    candidateAvatar = data.icon
  } else if (
    data.image &&
    typeof data.image === "string" &&
    !isAppLogoUrl(data.image)
  ) {
    candidateAvatar = data.image
  }

  let resolvedIconUrl = null

  if (candidateAvatar && typeof candidateAvatar === "string") {
    const trimmed = candidateAvatar.trim()
    if (trimmed && !trimmed.endsWith(".svg")) {
      try {
        const parsed = new URL(trimmed, self.location.origin)
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          resolvedIconUrl = parsed.href
        }
      } catch {
        resolvedIconUrl = null
      }
    }
  }

  // Neutral human fallback if no profile avatar could be resolved
  // Ensures the right-hand icon shows a user/person photo, avoiding duplication of the Goplay app logo
  if (!resolvedIconUrl) {
    resolvedIconUrl = DEFAULT_HUMAN_AVATAR
  }

  // Resolve official monochrome badge for the status bar
  let resolvedBadgeUrl = null
  try {
    const candidateBadge = data.badge || NOTIFICATION_BADGE_ICON
    resolvedBadgeUrl = new URL(candidateBadge, self.location.origin).href
  } catch {
    resolvedBadgeUrl = new URL(NOTIFICATION_BADGE_ICON, self.location.origin)
      .href
  }

  // Complete NotificationOptions compliant with Android Notification Drawer & Heads-up banners.
  // Note: NO `image` property is included, matching the TikTok compact layout.
  const notificationOptions = {
    body: data.body || "",
    icon: resolvedIconUrl,
    badge: resolvedBadgeUrl,
    tag: data.tag || `goplay-${Date.now()}`,
    data: {
      url: data.url || "/",
      dateOfArrival: Date.now(),
      swVersion: SW_VERSION,
      hasActorPhoto:
        resolvedIconUrl !==
        new URL(DEFAULT_NOTIFICATION_ICON, self.location.origin).href,
    },
    // Vibrant pattern: [vibrate, pause, vibrate] to wake up Android vibration motors
    vibrate: [200, 100, 200],
    renotify: true,
    requireInteraction: false,
    silent: false,
  }

  // event.waitUntil guarantees the Service Worker process stays alive until Android posts notification
  event.waitUntil(
    self.registration
      .showNotification(data.title, notificationOptions)
      .catch((showErr) => {
        console.warn(
          "[SW] Push notification display failed, trying safe fallback:",
          showErr,
        )
        // Fallback without badge/vibration if device OS/browser rejects extended parameters
        const fallbackIcon = new URL(
          DEFAULT_NOTIFICATION_ICON,
          self.location.origin,
        ).href
        return self.registration.showNotification(data.title, {
          body: data.body || "",
          icon: fallbackIcon,
          data: { url: data.url || "/" },
        })
      }),
  )
})

// ==========================================
// NOTIFICATION CLICK HANDLER
// Focus existing window or open target URL
// ==========================================
self.addEventListener("notificationclick", (event) => {
  event.notification.close()

  // Use preferencialmente o campo url de event.notification.data
  // Se não existir, fallback para a raiz (home)
  const rawUrl = (event.notification.data && event.notification.data.url) || "/"
  const targetUrl = new URL(rawUrl, self.location.origin).href

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // 1. Procura se já há uma janela aberta exatamente na mesma URL completa (path + query)
        for (const client of windowClients) {
          if (client.url === targetUrl && "focus" in client) {
            return client.focus()
          }
        }
        // 2. Se houver uma janela aberta do mesmo app/origem, navega até a targetUrl e coloca em foco
        if (windowClients.length > 0 && "focus" in windowClients[0]) {
          const client = windowClients[0]
          if ("navigate" in client) {
            return client
              .navigate(targetUrl)
              .then((navigatedClient) => {
                return (navigatedClient || client).focus()
              })
              .catch(() => {
                return client.focus()
              })
          }
          return client.focus()
        }
        // 3. Caso contrário, abre uma nova janela no destino exato
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl)
        }
      }),
  )
})

// ==========================================
// WORKBOX ASSET ROUTING & CACHING
// ==========================================
if (typeof workbox !== "undefined" && workbox) {
  // Resource caching for specific extensions
  workbox.routing.registerRoute(
    ({ url }) => /\.(js|css|html|svg|png|ico|woff2)$/i.test(url.pathname),
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: "goplay-assets-v20",
    }),
  )

  // Cache manifest files
  workbox.routing.registerRoute(
    ({ url }) =>
      url.pathname === "/manifest.webmanifest" ||
      url.pathname === "/manifest.json",
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: "goplay-manifest-v20",
    }),
  )

  // Cache index.html specifically for fallback
  workbox.routing.registerRoute(
    ({ url }) => url.pathname === "/" || url.pathname === "/index.html",
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: "goplay-index-v20",
    }),
  )

  // Ensure application correctly handles navigation with fallback to /index.html
  workbox.routing.registerRoute(
    ({ request }) => request.mode === "navigate",
    async ({ request }) => {
      try {
        const response = await fetch(request)
        return response
      } catch (error) {
        const cache = await caches.open("goplay-index-v20")
        const cachedResponse =
          (await cache.match("/index.html")) || (await cache.match("/"))
        if (cachedResponse) {
          return cachedResponse
        }
        throw error
      }
    },
  )
}
